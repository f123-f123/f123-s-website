# 手写微型 SQLite 上篇：从一行命令到页内字节

## 目录

1. [数据库为什么要分层](#数据库为什么要分层)
2. [一行究竟占多少字节](#一行究竟占多少字节)
3. [整除找页取余找位置](#整除找页取余找位置)
4. [十分钟跨页实验](#十分钟跨页实验)
5. [边界和排错](#边界和排错)
6. [三道自测与解析](#三道自测与解析)
7. [关联与延伸](#关联与延伸)

## 数据库为什么要分层

键盘送来的是文本，例如 `insert 7 alice a@example.test`。程序屏幕上看到三个参数，存储层却只看到一段字节，两边都不应该猜对方的规则。最小 REPL 可以用三个步骤组织：读入一整行并处理空行、退出与 EOF；解析关键字和参数，形成带类型的语句；调用执行层做追加或扫描。执行层只接收已经校验的数据，不应重新解释字符串。像 `.exit` 这样的元命令由 REPL 处理，不是行数据，也不需要走 insert。若输入是未知命令，应报告错误并保持表状态不变。

拿到一条 insert 后，执行层先检查容量，再算下一个槽、序列化，最后增加逻辑行数；最小 select 则从零读到行数减一，解码之后才格式化输出。这样把「如何理解输入」「如何操作一条记录」「如何存放字节」分开。以后增加语法需要改解析；改用磁盘页需要改存储；若引入索引或规划，执行也会变化，不能说所有扩展只碰一层。本课只实现追加内存表的存储核心，既不声称支持完整 SQL，也不会在退出以后保留数据。

## 一行究竟占多少字节

| 字段 | 字节数 | 起点（从 0 数） | 最后一个字节 |
| --- | ---: | ---: | ---: |
| ID | 4 | 0 | 3 |
| 用户名 | 32 | 4 | 35 |
| 邮箱 | 255 | 36 | 290 |

起点是前面字段宽度的累加，末尾之后第一个字节是 291。因此每条序列化记录的步长是 291，不是 C 编译器输出的 `sizeof(Row)`。即便三个字段恰好边挨边，结构体的尾部也可能为了在数组里对齐下一条而补位；换编译器或定义，布局还可能变。结构体是进程中的表示，序列化格式是读写双方的约定，两者应独立。

固定宽文本槽按**字节**而非汉字数计算。一个字段恰好用满，不保证槽内有结束符；把槽直接交给字符串打印，可能越过这一字段。下面写入先清槽，解码时复制到多一个字节的缓冲区并补零。整数也不能靠把未对齐的地址强转成整数指针来读取；示例明确用四个小端字节。原教程内存演示通过复制整数对象的字节完成，这不等于约定跨机器都用小端，本例对此额外做了约定。

## 整除找页取余找位置

这里的页是数据库自己定义的存储块，不必等于操作系统的虚拟内存页。cstack Part 3 选择每页 4096 字节且**不设页内行数头**，行数在表级，页是按需分配的一组指针。每页可完整容纳 `4096 // 291 = 14` 行，使用 4074 字节，剩 22 字节不能放下完整记录。对零基行号 i，先用 i 除以 14 的整数商找到页，再用余数乘 291 找到页内字节偏移。编号 13 是第 14 行，位置是第 0 页的 3783；编号 14 是第 15 行，应该在第 1 页起点。只有整个表达到设定的页数上限才满，不是第一页写满就拒绝第 15 行。

为什么不能直接把 i 乘 291？算到第 15 行会得到 4074，第一页只剩 22 字节。下一页即使紧邻，写进去也会破坏约定；真实的两块独立分配的内存甚至可能完全不相邻。把这一点画出来：页 0 前 14 格画实线，最后 22 字节涂灰，第 15 行箭头跳到页 1 的起始处。若未来改用有头的页面格式，需要重算容量和基地址，不能把新旧格式混用。

## 十分钟跨页实验

下面是两页定长数组，省略 REPL 和按需分配，把注意力留给读写布局。把它存为 `page_table.c`，运行 `cc -std=c11 -O2 -Wall -Wextra -pedantic page_table.c -o page_table && ./page_table`。不要加 `-DNDEBUG`，否则会跳过断言。先在纸上算出第 14、15 行的位置，再对照代码。插入 15 条可区分记录，逐条读回键和两个文本字段，同时检查两种越界：尚未插入的行不许读，容量用完不许写。

```c
#include <assert.h>   // 检查边界和往返一致性
#include <stdint.h>   // 固定宽度整数
#include <stdio.h>    // 打印可验收结果
#include <string.h>   // 按字节复制与填充

enum { PAGE = 4096, ID = 4, USER = 32, MAIL = 255,
       ROW = ID + USER + MAIL, SLOTS = PAGE / ROW, PAGES = 2 };
static unsigned char buf[PAGES][PAGE];       // 为演示而预分配两页
static size_t count;                         // 表级行数，不占页内字节

static unsigned char *slot(size_t i) {        // 调用前确认 i 在表容量内
    return buf[i / SLOTS] + i % SLOTS * ROW;  // 先找页，再找页内位置
}

static int append(uint32_t key, const char *name, const char *mail) {
    size_t n = strlen(name), m = strlen(mail); // 此接口只接收合法 C 字符串
    if (count >= PAGES * SLOTS || n > USER || m > MAIL) return 0;
    unsigned char *p = slot(count);           // 所有校验先于写入
    memset(p, 0, ROW);                        // 固定槽中剩余字节补零
    for (unsigned i = 0; i < ID; ++i)
        p[i] = (unsigned char)(key >> (8 * i)); // 教学格式明定为小端
    memcpy(p + ID, name, n);                  // 写入用户名，不抄结构体
    memcpy(p + ID + USER, mail, m);           // 邮箱起点为第 36 字节
    ++count;                                  // 写完一行后再提交逻辑行数
    return 1;
}

static int decode(size_t i, uint32_t *key, char name[USER + 1],
                  char mail[MAIL + 1]) {
    if (i >= count) return 0;                 // 不读未写入的槽
    const unsigned char *p = slot(i);         // 地址公式与写入一致
    *key = 0;                                 // 从零开始拼回整数
    for (unsigned j = 0; j < ID; ++j)
        *key |= (uint32_t)p[j] << (8 * j);     // 先转无符号定宽再移位
    memcpy(name, p + ID, USER); name[USER] = 0; // 出槽后补字符串结束符
    memcpy(mail, p + ID + USER, MAIL); mail[MAIL] = 0;
    return 1;
}

int main(void) {
    memset(buf, 0xa5, sizeof buf);             // 页尾若被写坏将被检测
    char name[USER + 1], mail[MAIL + 1], want[USER + 1];
    uint32_t key;
    for (uint32_t i = 0; i < 15; ++i) {
        snprintf(want, sizeof want, "u%u", (unsigned)i);
        if (!append(0x01020300u + i, want, "x@example.test")) return 1;
    }
    assert(slot(13) == buf[0] + 3783 && slot(14) == buf[1]);
    assert(buf[0][0] == 0 && buf[0][1] == 3 && buf[0][2] == 2 && buf[0][3] == 1);
    for (size_t i = SLOTS * ROW; i < PAGE; ++i) assert(buf[0][i] == 0xa5);
    for (size_t i = 0; i < count; ++i) {       // 模拟 select 的逐行扫描
        snprintf(want, sizeof want, "u%zu", i);
        if (!decode(i, &key, name, mail)) return 1;
        assert(key == 0x01020300u + i && !strcmp(name, want));
        assert(!strcmp(mail, "x@example.test"));
    }
    assert(!decode(15, &key, name, mail));
    for (size_t i = count; i < PAGES * SLOTS; ++i)
        if (!append(0, "extra", "")) return 1;
    assert(!append(0, "overflow", "") && count == 28);
    puts("roundtrip=15; row13=(0,3783); row14=(1,0); tail=22; capacity=28");
    return 0;
}
```

预期输出 `roundtrip=15; row13=(0,3783); row14=(1,0); tail=22; capacity=28`。通过条件还包括页尾的 22 字节哨兵都没变，首行 ID 的四个原始字节顺序正确。注意容量 28 是**此示例**两页的上限；教程选了更多页，算法相同。读写都使用同一个地址函数，因此只测「写完能读回」可能掩盖两边同时写错；位置断言和独立的页尾哨兵正是补这个盲点。

## 边界和排错

- **REPL 输入不能等于内部字符串约定。** 示例的参数由程序构造，是合法的零终止字符串。如果接入键盘，先区分整行超长和字段超长，再处理 ID 的正负号、范围、缺参和多余参数。不要让未限制宽度的字符串转换写入小缓冲区，也不要让截断输入的剩余字符被当成下一条命令。若限制按字节，遇到 UTF-8 不要按字符数猜长度。
- **边界值比第一条记录有说服力。** 用行号 0、13、14 和最后可写行做测试；再试一次溢出，确认行数和已有内容不变。即便栈上看起来正常，也不要把越界读取的偶然结果当作正确。
- **页布局不是持久化协议。** 内存数组随进程退出丢失；跑通跨页不能证明磁盘格式、并发隔离或断电恢复。后续至少分开验证正常关闭后重开及索引命中/未命中，别把两项当一个测试。

## 三道自测与解析

1. **第 28 条记录的位置是什么？** 它的零基号为 27。除以 14 得 1 余 13，因此是第 1 页偏移 3783。示例第 29 条才超容量。
2. **若真的加 4 字节页头，行号 14 还在第 1 页吗？偏移多少？** 剩余 4092 字节仍能放 14 行；行号 14 是该页第一行，偏移改为 4，而不是 0。页尾空闲也从 22 字节降为 18 字节。这是另一种布局，不是本课用的格式。
3. **为什么只对写入和读回做相等测试不够？** 它们若用了同一个错误地址，数据仍可能往返相等。加上独立的地址、填充值和错误状态检查，才能发现将记录写入页尾、污染相邻记录等问题。

## 关联与延伸

- [手写 C Shell](02-手写一个C语言Shell.md)：都用循环分离输入、解析和执行；Shell 主线是进程生命周期，这一课的执行层维护的是表状态与存储不变量。
- [cstack Part 1：REPL](https://cstack.github.io/db_tutorial/parts/part1.html) 与 [Part 3：内存表](https://cstack.github.io/db_tutorial/parts/part3.html)；接下来以 [Part 5：初步持久化](https://cstack.github.io/db_tutorial/parts/part5.html) 对照正常重开时哪些状态必须被写出，再读 [Part 7：B-tree 简介](https://cstack.github.io/db_tutorial/parts/part7.html)。
