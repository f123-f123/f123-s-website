# 手写微型 SQLite 下篇：重开能读，索引还能找到吗？

## 目录

1. [两项验收不是一回事](#两项验收不是一回事)
2. [从文件偏移到页](#从文件偏移到页)
3. [分裂后如何保住每条记录](#分裂后如何保住每条记录)
4. [十分钟关闭重开与查找](#十分钟关闭重开与查找)
5. [常见误判](#常见误判)
6. [三道自测与解析](#三道自测与解析)
7. [关联与延伸](#关联与延伸)

## 两项验收不是一回事

上一篇把第十五行移到下一页，但进程退出，所有页就没了。把同一批逻辑页写进文件，接下来要解决两个独立问题：**关闭重开以后，原字节能否读回？给一个键，能否定位到正确叶子并返回正确记录？** 前者验证编码和文件边界，后者验证索引不变量。字节完整并不保证路由正确；同样，在当前进程里查得到也不表示写到了文件。

cstack Part 5 先以按页缓存和正常关闭写出来建立持久化。Part 7 主要解释树的结构，不提供完成版；Part 9 的查找限于叶子，Part 10 才演示叶子分裂，Part 11 再接上递归查找。把它们连起来读，能分清每一步改变了什么，不把「有 B-tree 这一章」理解成「已经支持通用磁盘数据库」。

## 从文件偏移到页

定义页大小为 P、页号 p 从零开始，页 p 对应半开区间 `[p * P, (p + 1) * P)`。先乘再定位，是因为页号是一块的索引，不是字节偏移。Pager 可以按页号把需要的页面读进缓冲区，用已缓存的页面服务后续访问；有写操作的页须在协议规定的时机写回。4096 是这个教学布局选择的逻辑单位，不是磁盘只能以 4096 字节为单位访问。生产 Pager 还得处理短读、容量、异常和落盘约束。正常 close 的往返并不能验证重启后断电恢复，更不能证明半次写入也安全。

和上一课的不同点：定长内存表只需要表级行数和连续槽，新格式的叶子需要知道自己装了几条，内部节点需要有分隔键与子页号。把旧页字节当新格式解，起始位置就会错。下面为教学定义一个**独立小格式**：根页编号 0，两个叶子是页 1、2，页中的整数写成固定小端。它不是教程代码的完整实现，也不能拿 SQLite 打开。

## 分裂后如何保住每条记录

用叶子容量 2 的小例子看清规则。起初一个叶子装着键 1、3。加入 5 后，把三个键排序，在两个叶子之间切分成左边 `[1,3]`、右边 `[5]`；值跟着键一起移动。选「左子最大键」3 作为分隔键放进根，并记录两个子页号。它在根里是路标，却仍在左叶保留原记录。在这个约定下，目标键小于等于 3 走左，大于 3 走右。然后在叶子做二分：找第一个大于等于目标的键，再检查是否相等。目标 2 会走左、落在键 3 之前，但 3 不等于 2，结果应是未找到，不是命中。目标 3 恰等于分隔键，必须读到左叶的记录。如果另一种格式用右子最小键，路由比较也必须随约定改变。

内部页主要存索引和页号，通常比大记录紧凑。若平均每个内部页可分到 B 个孩子、每叶装 L 条记录，根到叶经过 h 次分叉时大致可覆盖 `L × B^h` 条记录；读一条记录通常走约 `h + 1` 个逻辑页。这里 B 是有效分叉数，不是最大容量；缓存命中可能根本不触发物理读盘。父节点满了也需要分裂；只有根分裂才让整树多一层。示例只做一次根分裂，不推断大库一定三层。

## 十分钟关闭重开与查找

存为 `tiny_pages.py`，执行 `python tiny_pages.py`。先预测键 2、3、5 会去哪些页，再对照执行结果。代码用临时文件真正执行正常关闭和重开；分裂是确定的两叶演示，不用外部库，也没有并发写入。

```python
from bisect import bisect_left       # 返回第一个大于等于目标的位置
from pathlib import Path             # 只在临时目录创建教学文件
from struct import Struct            # 固定字节序和宽度
from tempfile import TemporaryDirectory

PAGE = 4096                          # 教学页大小，用字节计
U32 = Struct("<I")                    # 小端无符号 32 位整数
PAIR = Struct("<II")                  # 叶子记录：(key, value)
ROOT = Struct("<III")                 # 根：(左子最大键, 左页号, 右页号)

def encode_leaf(rows):
    page = bytearray(PAGE)            # 所有填充字节明确置零
    U32.pack_into(page, 0, len(rows))  # 页头记录叶子条数
    for i, row in enumerate(rows):
        PAIR.pack_into(page, U32.size + i * PAIR.size, *row)
    return page

def read_page(handle, index, touched):
    handle.seek(index * PAGE)         # 页号先换算成字节位置
    page = handle.read(PAGE)          # 检查短读，不把截断当正常数据
    if len(page) != PAGE:
        raise ValueError("truncated page")
    touched.append(index)             # 只统计逻辑页读取
    return page

def lookup(handle, key):
    touched = []
    boundary, left, right = ROOT.unpack_from(read_page(handle, 0, touched))
    page = read_page(handle, left if key <= boundary else right, touched)
    n, = U32.unpack_from(page)        # 叶子头
    if n > (PAGE - U32.size) // PAIR.size:
        raise ValueError("invalid count")
    rows = [PAIR.unpack_from(page, U32.size + i * PAIR.size) for i in range(n)]
    i = bisect_left([k for k, _ in rows], key)
    value = rows[i][1] if i < len(rows) and rows[i][0] == key else None
    return value, touched

with TemporaryDirectory() as tmp:
    path = Path(tmp) / "demo.bin"      # 自动清理，不接触已有数据库
    leaf = sorted([(5, 50), (1, 10), (3, 30)])  # 容量人为设为 2，第三条触发演示分裂
    left, right = leaf[:2], leaf[2:]   # 分裂后保留三条完整记录
    root = bytearray(PAGE)
    ROOT.pack_into(root, 0, left[-1][0], 1, 2)  # 根用左子最大键 3
    with path.open("wb") as writer:
        writer.write(root + encode_leaf(left) + encode_leaf(right))
    assert path.stat().st_size == 3 * PAGE      # 正常关闭之后再打开
    with path.open("rb") as reader:
        assert reader.read() == root + encode_leaf(left) + encode_leaf(right)
        expected = [(1, 10, [0, 1]), (2, None, [0, 1]),
                    (3, 30, [0, 1]), (5, 50, [0, 2]),
                    (7, None, [0, 2])]
        for key, value, pages in expected:
            got = lookup(reader, key)
            assert got == (value, pages)
            print(key, *got)
```

通过条件分两段：第一，正常重开后文件长度为 12288 字节，整个文件内容逐字节相等；第二，键 1、3、5 返回 10、30、50，键 2、7 返回未找到，分别经过根和预期叶子。页访问列表只是调用轨迹，不是磁盘 I/O 计数。若把路由里的 `<=` 改成 `<` 再跑，文件往返照样通过，但键 3 就会被分到错误页。这正好把两个验收项的区别变成可见的失败。

## 常见误判

- **把分隔键从叶子拿走。** 这里的根只记录边界，实际值仍属于叶子，不应丢键或把未命中返回为邻居。先核对排序和边界，再测左右子页、恰好等于分隔键及两个空档。
- **用「正常重开」代替断电实验。** 本例没有日志、同步顺序、恢复重放、损坏页校验，也没有真实 SQLite 文件格式。断电时可能只改了根或部分叶子，不能由一次正常执行推断原子提交。
- **把一条路径访问两页当作性能结论。** 这是人为只有两层的布局；页缓存、填充率、页分裂和查询分布都会改变实际成本。

## 三道自测与解析

1. **为什么 3 应走左而不是右？** 根记录左子最大键而不是右子最小键，因此边界自身归左；叶里还有值 30。
2. **为什么查询 2 会读左页但找不到？** 路由只排除不可能的子树，不承诺目标存在。二分给出的是插入位置，必须检查命中位置的键正好等于目标。
3. **文件长度正确却重开后查不到 5，先查什么？** 先对比完整字节和右叶中的 `(5,50)`；若字节对，再记录查询访问页号，核查根里的边界和右子指针。把写出错与路由错分开，避免先猜缓存性能。

## 关联与延伸

- [SQLite 上篇：REPL 与定长页](03-手写微型SQLite上篇REPL与内存表.md)：两篇都有页号到字节偏移的约定；这里只是用树决定要哪一页，而不由行序号直接计算。
- cstack：[Part 5 持久化](https://cstack.github.io/db_tutorial/parts/part5.html)、[Part 7 树概念](https://cstack.github.io/db_tutorial/parts/part7.html)、[Part 9 叶内二分](https://cstack.github.io/db_tutorial/parts/part9.html)、[Part 10 叶分裂](https://cstack.github.io/db_tutorial/parts/part10.html)、[Part 11 递归查找](https://cstack.github.io/db_tutorial/parts/part11.html)。
- [SQLite 官方：Atomic Commit](https://www.sqlite.org/atomiccommit.html)：对照为什么正常关闭写回还不足以保证故障发生后的完整性。
