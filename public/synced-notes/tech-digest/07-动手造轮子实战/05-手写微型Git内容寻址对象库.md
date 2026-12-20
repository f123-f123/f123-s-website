# 手写微型 Git 内容寻址对象库

## 目录

- [从三个问题看 Git 的三层对象](#从三个问题看-git-的三层对象)
- [从文件字节到可读回的对象](#从文件字节到可读回的对象)
- [最小可运行实验](#最小可运行实验)
- [边界与三道自测](#边界与三道自测)
- [知识关联与延伸阅读](#知识关联与延伸阅读)

## 从三个问题看 Git 的三层对象

你改了构建配置的文件名，一行文字都没改，为什么 Git 仍能记录一次有效的变更？反过来，为什么又能新增一个提交，却没有改变快照里的任何文件？这两个现象并不矛盾，因为 Git 把「字节是什么」「这些字节放在哪里」「这份快照怎样进入历史」拆成三种对象。

| 层级 | 记录什么 | 单纯改名 | 空提交 |
| --- | --- | --- | --- |
| blob | 文件内容的原始字节，不存文件名 | 相同 | 相同 |
| tree | 目录条目：模式、文件名及 blob 或子树的 ID | 不同 | 相同 |
| commit | 根 tree、父提交、作者、提交者和消息等 | 不同 | 不同 |

前置概念只有三个。**字节串**是保存的数据，显示出来的字符只是一次解码；**对象 ID** 是对完整对象计算得到的标识；**引用**如分支名是可移动的标签，通常指向提交，并不承载文件本身。读取「提交中某路径的文件」，实际要先找到提交的根 tree，再按路径逐层找到条目，最后取 blob。对象之间只引用已存在的对象；两个 commit 可以复用同一棵 tree，两个路径也可以引用同一个 blob。常见图画成三层方框，但有子目录时 tree 会指向另一棵 tree，历史也可以因合并出现多个父提交。

工作区、暂存区和 HEAD 是另一组容易混淆的概念。工作区是你现在编辑的文件，暂存区记录下一份快照的候选条目，HEAD 则指向当前提交。修改工作区不会改写之前的提交；通常是 `git add` 先更新暂存区，`git commit` 再从暂存区生成新 tree 和提交。分支头往前移动时，旧提交和它指向的对象也不会被就地改写。文件删了但旧对象还读得到，前提是它曾进入该仓库对象库、对象仍存在，而且你有相应对象 ID 或可达引用；仅在工作区写了未入库的草稿，没有这个保证。

## 从文件字节到可读回的对象

以下只复现 Git 的 **SHA-1 格式松散 blob**。设文件数据是字节串 D、其字节长度是 n。先构造 ASCII 对象头：类型 `blob`、空格、n 的十进制表示、一个值为零的字节 NUL；随后原样拼接 D。例如英文 `hello` 加换行是 6 个字节，头要写长度 6；「发布」用 UTF-8 也是 6 个字节，但它只有两个字符。用字符串长度写头，英文字母的小样例可能全过，到中文才暴露错误。正文内部允许出现 NUL，解析时只能拿第一个 NUL 划开头与正文。

对上述**未压缩**的完整记录用标准库计算 Git 所需的对象 ID，而不是只算 D，也不是算压缩结果。先有地址，随后把原记录用 zlib 压缩写进对象目录；ID 前两个十六进制字符用于分目录，后面的字符做文件名。读回时按地址找到文件，解压，分割头和正文，检查类型、声明字节数和对象 ID，最后返回原字节。这样验证的是对象与格式是否一致，不证明来源可信、作者身份或内容一定安全。本课用全长 ID，省略短 ID 查找。

tree 的条目不是简单的文本清单：在这里使用的 SHA-1 仓库格式里，条目由模式、空格、文件名、NUL、20 个二进制对象 ID 字节组成，不能把最后一段当成 40 个可打印字符。比如 `draft.txt` 换成 `build.txt`，tree 里的名称字节变了；即使条目仍然指向同一 blob，也需要新的 tree。在嵌套目录中，相应子树的地址变化再沿目录引用反映到根 tree。不要把这误解为旧提交也被重算：新提交记录新的快照与旧提交的父指针，旧历史保持不变。

## 最小可运行实验

需要 Python 3 和支持 `git init --object-format=sha1` 的 Git；将代码保存为 `mini_git_demo.py` 后运行 `python mini_git_demo.py`。只用系统标准库，不联网，在自动清理的临时目录里做实验，不碰真实仓库。Git 自己负责写 tree、commit 与 index，我们只手写 blob 的读写。

```python
from hashlib import sha1
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
import zlib

def write_blob(objects, data):
    # 对象头记录类型与字节长度；NUL 将头和正文隔开。
    frame = b"blob " + str(len(data)).encode("ascii") + b"\0" + data
    # 用标准库复现 SHA-1 格式仓库的对象 ID。
    oid = sha1(frame).hexdigest()
    # 只有存储需要压缩；地址来自未压缩的完整对象。
    file = objects / oid[:2] / oid[2:]
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_bytes(zlib.compress(frame))
    return oid

def read_blob(objects, oid):
    # 此演示只接受完整的小写十六进制 ID。
    if len(oid) != 40 or any(ch not in "0123456789abcdef" for ch in oid):
        raise ValueError("invalid object ID")
    raw = zlib.decompress((objects / oid[:2] / oid[2:]).read_bytes())
    head, sep, data = raw.partition(b"\0")
    # 明确拒绝类型和长度不匹配的对象。
    if not sep or head != b"blob " + str(len(data)).encode("ascii"):
        raise ValueError("invalid blob header")
    if sha1(raw).hexdigest() != oid:
        raise ValueError("object ID mismatch")
    return data

with TemporaryDirectory() as tmp:
    root = Path(tmp)

    def git(*args, data=None):
        # 所有 Git 操作仅在临时仓库执行；不访问网络。
        return check_output(["git", "-C", str(root), *args], input=data)

    git("init", "-q", "--object-format=sha1")
    git("config", "user.name", "Demo")
    git("config", "user.email", "demo@example.invalid")
    git("config", "commit.gpgsign", "false")
    objects = root / ".git" / "objects"

    payload = "发布=dist\n".encode("utf-8")
    oid = write_blob(objects, payload)
    # 两个独立对照：Git 计算同一 ID，Git 能读取 Python 写出的字节。
    assert oid == git("hash-object", "--stdin", data=payload).decode().strip()
    assert git("cat-file", "blob", oid) == payload == read_blob(objects, oid)
    # 反向验证：Python 读取由 Git 生成的另一个对象。
    native = git("hash-object", "-w", "--stdin", data=b"\0abc").decode().strip()
    assert read_blob(objects, native) == b"\0abc"
    print("blob: bidirectional Git check passed")

    (root / "draft.txt").write_bytes(payload)
    git("add", "draft.txt")
    git("commit", "-qm", "draft")
    git("mv", "draft.txt", "build.txt")
    git("commit", "-qm", "rename")
    # 内容相同，但记录文件名的树不同。
    assert git("rev-parse", "HEAD^:draft.txt") == git("rev-parse", "HEAD:build.txt")
    assert git("rev-parse", "HEAD^^{tree}") != git("rev-parse", "HEAD^{tree}")
    print("rename: same blob, different tree")

    git("commit", "--allow-empty", "-qm", "record decision")
    # 空提交记录新的历史节点，不产生新文件快照。
    assert git("rev-parse", "HEAD^^{tree}") == git("rev-parse", "HEAD^{tree}")
    assert git("rev-parse", "HEAD^") != git("rev-parse", "HEAD")
    print("empty commit: same tree, different commit")

    (root / "build.txt").write_bytes(b"publish=other\n")
    # 任一侧都不能作另一侧的代理：分别查 HEAD 和工作区。
    assert git("status", "--porcelain") == b" M build.txt\n"
    assert git("show", "HEAD:build.txt") == payload
    print("unstaged edit: committed snapshot unchanged")
```

已用 Git 2.56.1 实跑，四行依次是 `blob: bidirectional Git check passed`、`rename: same blob, different tree`、`empty commit: same tree, different commit`、`unstaged edit: committed snapshot unchanged`。第一行有两种独立检查：Git 计算的 ID 与 Python 一致，且 Git 与 Python 可以互读不同方向写出的对象。若只用手写的读函数验手写的写函数，它们可能共享同一个错误，尤其是对象头长度和二进制分隔符。最后一行同时查工作区状态和 HEAD 内容，不能用其中一项代替另一项。

## 边界与三道自测

这是对象格式实验，不是完整 Git 客户端：未实现 packfile、替代对象库、SHA-256 格式、提交签名验证、并发写入或不可信压缩输入的大小限制。真正仓库中的对象可能只在 pack 中；脚本读不到松散文件，不代表对象不存在。另外 Git 在某些设置下会按属性和过滤器转换工作区内容；如需比较存储字节，请用 Git 读出 blob，而不是从编辑器外观推断。这次临时仓库的样例不使用过滤器。

1. **两个不同文件名分别保存同样的二进制字节；tree 会有几个条目，是否要存两个 blob？** 参考：有两个目录条目，名称各自独立，但在本例相同对象格式下两者引用同一个 blob。删掉其中一条不等于删除唯一一份对象数据或所有历史引用。
2. **如果把对象头里的长度换成 Python 字符串长度，什么用例最先暴露它？怎样用 Git 而不是自己的读函数定位？** 参考：用 `"发布".encode("utf-8")`；字符数是 2，字节数是 6。用 `git hash-object --stdin` 对同一字节串算 ID，再用 `git cat-file blob <ID>` 比正文。若两个自写函数都误用了字符计数，单纯自写往返不会给出独立证据。
3. **配置文件在本地显示新版，发布记录却指向一个旧提交。你先验哪三件事？** 参考：查 `git status --porcelain` 判断本地改动是否仍未入库；用 `git show <发布记录的提交>:<路径>` 读取发布所指的文件，再单独核对托管平台记的源提交和线上实际页面。分支当前的头后来可能已移动；提交或构建成功也不能替代线上核验。空提交只能证明多了一个历史节点，不能证明配置有变化。

## 知识关联与延伸阅读

- 对照[微型 SQLite 下篇：磁盘索引](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F07-%E5%8A%A8%E6%89%8B%E9%80%A0%E8%BD%AE%E5%AD%90%E5%AE%9E%E6%88%98%2F04-%E6%89%8B%E5%86%99%E5%BE%AE%E5%9E%8BSQLite%E4%B8%8B%E7%AF%87BTree%E7%A3%81%E7%9B%98%E7%B4%A2%E5%BC%95.md)：SQLite 由页号映射文件位置，再用树中的分隔键选择子页；本课由对象 ID 找记录，再用 tree 条目中的名字选择引用。两者都是间接寻址，选择下一跳的依据不同；可读回记录也不等于证明崩溃后一致。
- 对照[手写 C Shell](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F07-%E5%8A%A8%E6%89%8B%E9%80%A0%E8%BD%AE%E5%AD%90%E5%AE%9E%E6%88%98%2F02-%E6%89%8B%E5%86%99%E4%B8%80%E4%B8%AAC%E8%AF%AD%E8%A8%80Shell.md)：Shell 负责执行外部命令，而这里的 Python 仅把真实 Git 当独立对照；直接传参数数组，不经 Shell 拼接或解释输入。
- [Write yourself a Git!](https://wyag.thb.lt/)（对象读写、tree 与 commit） · [Pro Git：Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)。进阶时读 [git cat-file 手册](https://git-scm.com/docs/git-cat-file)，练习用 `git ls-tree HEAD` 和 `git cat-file -p HEAD` 分别查看目录条目与提交记录，而不尝试从工作区反向推断历史。
