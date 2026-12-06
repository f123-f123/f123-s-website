# 用 C 写一个小 Shell：读命令、派生进程、回收退出状态

一个 shell 最基本的任务，不是把输入字符串原样交给操作系统，而是把文本解释成「命令名和参数」，再决定是修改自己，还是创建一个进程替自己执行。下面只做前台执行与两个内建命令，不实现引号、管道、重定向、通配符或作业控制。可以用它理解 Unix 进程模型，不要拿它处理不可信输入，也不应把它当成系统 shell 的替代品。

## 目录

1. [前置基础：进程和参数](#前置基础进程和参数)
2. [从一行输入推导到退出状态](#从一行输入推导到退出状态)
3. [最小可运行示例](#最小可运行示例)
4. [与已有笔记的联系和边界](#与已有笔记的联系和边界)
5. [三道自测题](#三道自测题)
6. [来源与进阶](#来源与进阶)

## 前置基础：进程和参数

进程有自己的地址空间、当前工作目录和环境。当前工作目录决定相对路径从哪里解释，并不是提示符里那段文本；环境变量是传递给程序的一组字符串；可执行程序所看到的命令行参数则是一组独立的字符串。比如输入 `echo hi`，最小解析器构造 `{"echo", "hi", NULL}`。每个字符串以空字节结尾，参数指针数组以空指针结尾，两个终止符不在同一层。许多程序习惯从第一个参数取自己的名字，真正要执行什么则由传给 `execvp` 的第一个实参指定。

## 从一行输入推导到退出状态

**第一步：读一行并拆参数。** 每次用 `getline` 读完整的一行，由它按需扩容。把分隔处改写为空字节，就不必为每个 token 单独分配内存：参数指针都借用这段缓冲区。要先完成执行，再让下一轮读取覆盖这段内存。空行不启动程序；参数过多明确失败，而不是默默只执行前半条命令。这里的「语法」只有空白切分，所以不能把两个字之间的空格当成参数内部的一部分。

**第二步：派生，让子进程替换映像。** `fork` 失败时返回负数，成功时父进程得到子进程的 PID，子进程得到零。两个进程都从调用之后继续走；所以必须用返回值分流。子进程继承了执行命令所需的工作目录、环境和参数快照。它调用 `execvp`；命令名不含斜杠时按 `PATH` 查找，含斜杠时按给出的路径处理。成功会用新程序映像替换子进程，PID 不因这次替换而改变，也不会再回到 shell 的这段 C 代码。失败时才打印错误并用 `_exit` 结束；不能在子进程继续读循环。

**第三步：父进程只等这次创建的子进程。** `waitpid(pid, &status, 0)` 让脚本按顺序执行，并回收该子进程的退出信息。状态字不等于用户理解的退出码：先判断 `WIFEXITED`，才能用 `WEXITSTATUS` 解码正常退出；若由信号终止，则先检查 `WIFSIGNALED`。本例采用常见的「128 加信号编号」约定，且遇到 `EINTR` 重试。等待失败时别读取尚未初始化的状态字。若不等待前台命令，下一行可能先运行；若也不安排别的回收机制，退出的子进程还可能留下僵尸进程。

**第四步：把改变 shell 本身的命令放在父进程。** 若在子进程调用 `chdir`，父进程的目录没有改变，下一条命令仍从旧位置启动。因此 `cd` 必须在派生前分流，在父进程执行。无参数时读 `HOME`；目标不存在时报告失败，再继续读。类似地，在子进程执行「退出」只会结束那次子进程，不会结束 shell。把内建命令看作对 shell 状态的操作，把外部命令看作一次带输入与退出状态的调用，就能自然决定放在哪一边。

## 最小可运行示例

保存为 `mini_shell.c`。在 Linux、macOS 或 WSL 用 `cc -std=c11 -Wall -Wextra -Werror mini_shell.c -o mini_shell` 编译；这个 POSIX 示例不能直接用 Windows 原生 C 运行库编译。

```c
#define _POSIX_C_SOURCE 200809L  /* 启用 getline、strtok_r 等 POSIX 声明。 */
#include <errno.h>      /* 用 errno 判断系统调用是否被信号中断。 */
#include <stdio.h>      /* getline、perror、fprintf。 */
#include <stdlib.h>     /* free 和 getenv。 */
#include <string.h>     /* strcmp 和 strtok_r。 */
#include <sys/wait.h>   /* waitpid 和退出状态宏。 */
#include <unistd.h>     /* fork、execvp、chdir、_exit。 */

int main(void) {
    char *line = NULL;                    /* getline 会分配并反复复用这块缓冲区。 */
    size_t cap = 0;                       /* 初始没有已分配容量。 */
    int last = 0;                         /* 保存上一条命令的退出状态。 */
    while (getline(&line, &cap, stdin) >= 0) {  /* 读到 EOF 或错误时离开循环。 */
        char *args[33], *save = NULL;      /* 最多 32 个参数，再留一个空指针。 */
        size_t n = 0;                     /* 参数计数不包含结尾空指针。 */
        char *tok = strtok_r(line, " \t\r\n", &save);  /* 仅按空白拆分。 */
        while (tok && n < 32) {
            args[n++] = tok;               /* 保存指向缓冲区中词首的指针。 */
            tok = strtok_r(NULL, " \t\r\n", &save);  /* 继续扫描当前这一行。 */
        }
        if (tok) { fprintf(stderr, "too many arguments\n"); last = 2; continue; }
        args[n] = NULL;                     /* execvp 用空指针识别数组结尾。 */
        if (!n) continue;                   /* 空行不启动进程。 */
        if (!strcmp(args[0], "exit")) break; /* 在父进程退出循环。 */
        if (!strcmp(args[0], "cd")) {
            if (n > 2) { fprintf(stderr, "usage: cd [dir]\n"); last = 2; continue; }
            const char *target = n == 2 ? args[1] : getenv("HOME");
            if (!target) { fprintf(stderr, "HOME not set\n"); last = 1; }
            else if (chdir(target) < 0) { perror("cd"); last = 1; }
            else last = 0;                  /* 成功时父进程的目录已改变。 */
            continue;
        }
        pid_t pid = fork();                  /* 分出执行外部命令的子进程。 */
        if (pid < 0) { perror("fork"); last = 1; continue; }
        if (!pid) {
            execvp(args[0], args);           /* 成功就不会返回。 */
            int err = errno;                /* 保留 execvp 的错误原因。 */
            perror(args[0]);                /* 只有失败才会走到这两行。 */
            _exit(err == ENOENT ? 127 : 126); /* 退出子进程，不再读命令。 */
        }
        int status;                          /* waitpid 写入编码后的退出信息。 */
        pid_t got;                           /* 保存等待是否真正完成。 */
        do { got = waitpid(pid, &status, 0); } while (got < 0 && errno == EINTR);
        if (got < 0) { perror("waitpid"); last = 1; }
        else if (WIFEXITED(status)) last = WEXITSTATUS(status);
        else if (WIFSIGNALED(status)) last = 128 + WTERMSIG(status);
        else last = 1;
    }
    if (ferror(stdin)) { perror("read"); last = 1; } /* 区分干净 EOF 与输入错误。 */
    free(line);                              /* 释放 getline 分配的缓冲区。 */
    return last;                             /* 无参数 exit 返回最后一条命令的状态。 */
}
```

用 `printf 'echo hi\ncd /\npwd\nexit\n' | ./mini_shell`，经实际编译和运行，依次输出 `hi` 和 `/`，状态为 0。再分别输入 `false` 和不存在的命令，实际核验状态 1 和 127。下面的返回码是本示例的约定，不承诺复现系统 shell 在所有文件、解释器异常和权限边界上的决策。输入重定向是用宿主 shell 搭测试，不是该示例自身实现了管道。

## 与已有笔记的联系和边界

- **与 [micrograd](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F07-%E5%8A%A8%E6%89%8B%E9%80%A0%E8%BD%AE%E5%AD%90%E5%AE%9E%E6%88%98%2F01-%E6%89%8B%E5%86%99%E5%BE%AE%E5%9E%8B%E8%87%AA%E5%8A%A8%E5%BE%AE%E5%88%86%E5%BC%95%E6%93%8Emicrograd.md) 的联系**：上节计算图的节点和变量名不同；这里也要区分参数文本、指向它的指针和进程本身。可以同样先写一个能抓 bug 的输入，再扩展功能：前一课用共享节点校验累加，这一课用 `cd /\npwd` 验证变的是父状态而不是子状态。
- **不要过早扩展语法**：普通 `strtok_r` 不认识引号、反斜杠和空字符串参数，不能用它实现完整 shell。实现引号时应改为逐字符、有状态的词法扫描，单测参数数组，再接进程层。当前不拦截信号，也不管理进程组；在真实交互式终端处理 Ctrl-C 与后台作业还需要单独设计。
- **生命周期比命令字符串重要**：子进程若在执行失败后返回读循环，两个进程就可能读同一份输入。参数指针也不能保存到下一轮，因下一次 `getline` 可覆盖缓冲区甚至换地址。这些边界在功能看似正常时也值得测。

## 三道自测题

**1.** 把 `cd /` 移进子进程，随后运行 `pwd`，会打印什么？  
**解析：** 在没有其他目录变更时，打印父 shell 原来的目录。派生时目录被继承，但子进程改变目录不会写回父进程。

**2.** 看到紧接 `execvp` 的错误处理被执行，可以推断什么？  
**解析：** 进程映像没有成功替换。成功不会返回到旧程序，故这一位置可直接读取 `errno`，结束子进程并由父进程回收。

**3.** 为什么不能直接把 `status` 当作退出码？  
**解析：** 它也是给信号终止等多种情形编码的数据。正常退出先用 `WIFEXITED` 区分，再读 `WEXITSTATUS`；被信号终止走另外的状态分支。测试时应同时断言状态类型与数值约定。

## 来源与进阶

- [Stephen Brennan：Write a Shell in C](https://brennan.io/2015/01/16/write-a-shell-in-c/)
- [Linux man-pages：exec(3)](https://man7.org/linux/man-pages/man3/exec.3.html)
- 下一步先为词法分析加引号和转义，再按「先建管道、派生各级、关闭不使用的描述符、回收各级」顺序理解管道。
