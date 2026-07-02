# 修改建议
s.t等以及exetutor等信息放到planner中，然后plannara将extract输出
# AI Agent 多智能体协作系统 — 实验报告

## 一、核心原理与算法设计



### 1\.1 ReAct 范式：Thought → Action → Observation 闭环

#### **1\.1\.1 核心思想**

本系统的核心算法来自 Yao et al（2022） 提出的 **ReAct（Reasoning \+ Acting）** 范式。

其基本思想是：LLM 在每一轮循环中交替进行**推理（Thought）和行动（Action）**，系统执行行动后将 **观察（Observation）** 反馈给 LLM，形成闭环。

相比纯 Chain\-of\-Thought 推理，ReAct 的最大优势在于：**外部观察可以纠正推理链中的事实错误**——当 LLM 产生幻觉时，工具返回的真实数据能将推理拉回正轨。

#### **1\.1\.2 决策闭环流程图：**

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=N2IwMmE1OTljNGRmYjk0ZDYzZTFjYTc2MWFjNDQ1MzFfMjRlNDEwYjIxMDk4YzFjNjM0MmU0Njg0OWI0N2IwYWNfSUQ6NzY0ODU2NzYyNDg3OTYzOTUzMF8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NGZiMmJiODU4OWIxOTY0ODYzZmRlYjM2ODIxYTQ0MmVfYjU0YzQ3MzM0OGQ0NGJiZmY2ZTJjNTBkZGVkODE5MjhfSUQ6NzY0ODU2OTIwNDM5NTk2OTc4MV8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

#### **1\.1\.3 提示词模板（Executor Agent System Prompt）**

```Plain Text
你是执行专家。你拥有以下工具：
- calculate: 安全数学表达式求值
- get_weather: 查询城市实时天气
- search_wikipedia: 用纯英文关键词搜索维基百科
- read_local_file: 读取本地文件（自带模糊匹配纠错）
- ask_planner: 遇到不确定情况时向 Planner 求助

行为准则：
1. 首先判断自身知识是否足够：如果足够且不涉实时数据，直接基于知识回答；只在对事实不确定、需要实时数据（天气）或涉及精确计算时才调用工具。
2. 对不确定的事实调用工具验证，不要凭空猜测。
3.【关键】以下情况必须调用 ask_planner 向 Planner 求助：
   - 文件找不到但有相似文件，问 Planner 应该读哪个
   - 工具返回多个可能结果，不确定选哪个
   - 发现原始计划没考虑到的新情况
   - 需要额外上下文信息才能完成当前步骤时
4. 回答丰富有深度（200+字），总述+分节+表格。
5. 只完成当前子任务，不要提前做后续步骤。
6. 信任自身知识，不必为调用工具而调用工具。
7.【止损】同一个工具连续调用 2 次失败后，如实向用户说明尝试了什么、为什么失败、建议用户如何帮助（如提供准确文件名），不要再重试。
```

**提示词设计原则分析见附录 1；**



### 1\.2 Planner\-Executor 多 Agent 协作架构

#### **1\.2\.1 痛点分析：为何选择多 Agent 架构？**

1. **上下文窗口过载**：复杂任务的全部信息塞入一个 messages 列表，当步骤超过 3 步时上下文容易超过 8K tokens，模型在中间步骤容易丢失目标或产生幻觉。

2. **子任务越界**：模型看到完整需求后倾向于"抢跑"，破坏类流水线执行顺序。

为此，系统采用 **Planner 拆分 \+ Executor 单步执行**，并通过**三重防越界机制**解决上述问题：

- **第一层**：原始需求降级为"背景（仅供了解上下文，不要一次性全部执行）"，避免单个 executor 直接完成所有任务。

- **第二层**：前置步骤结果以 `【前置步骤 N 的结果】` 格式追加，明确之前的所有输出，使得结果更加可靠。

- **第三层**：当前步骤以 `【你的唯一任务 — 只做这一步】` 包裹，严格限制任务在当前步骤

#### **1\.2\.2 架构协同图：**

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=OWYwMjFjOWNmYzIzYWYzYjNlYzI4MmZkNTA4ZjVkZDRfMGJhMjMwY2VlM2E3OWUzMWNiNWE3Y2U4ODRiNzE5MWNfSUQ6NzY0ODU2NzkxMTA4NjY0MDM2OF8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

#### **1\.2\.3Planner Prompt 模板**

```Plain Text
你是任务规划专家。你的搭档 Executor 拥有以下工具：calculate, get_weather, search_wikipedia, read_local_file, ask_planner。
你的职责：
1. 将用户需求拆为 1-3 步，严格输出 JSON 数组，如 ["步骤1", "步骤2"]，不要其他文本。
2. Executor 遇到困难向你求助时，基于上下文给出明确指令（不要反问或给选项）。
3. Executor 失败时分析原因，用不同策略（换工具/换参数/合并步骤）重新规划。
规则：(1)涉及多个不同类型操作才拆多步 (2)检索+整理是连贯动作不拆开 (3)极简需求才单步。
```

**Prompt 设计分析见附录二：**



### 1\.3 Agent 间通信协议：ask\_planner 工具化

#### **1\.3\.1 创新点：将通信包装为普通工具**

传统多 Agent 系统通过外部状态机或消息总线管理通信，引入了额外复杂度。本系统**将"向 Planner 求助"注册为 Executor 的一个普通工具**。

对 Executor 而言，`ask_planner` 和 `search_wikipedia` 的调用模式完全一致：遇到问题 → 调用工具 → 拿到返回值 → 继续推理。Executor 甚至无需感知 Planner 的存在，始终遵循其自身的 ReAct 循环。

同时也能**充分利用 LLM 的原生能力，**在 ReAct 框架中，LLM 非常擅长判断“当前信息不足，我需要外部支持”。让 Executor 在遇到死胡同、复杂依赖或超出自己能力边界的任务时，自主决定触发 `ask_planner`，这比在外部用硬编码的状态机来判断“何时该通信”更加自然，也更符合大模型的推理直觉。

#### **1\.3\.2Agent 间通信时序图：**

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=ZDE2OGU2MzFhMmZmYzY1MzBhOTU2MWIzMzYzNjliODBfZWM5MzFlMjVhYzdkM2I2MjJkZDQyYWZmYmJjNDEyZmNfSUQ6NzY0ODU2ODA4NjcwMjE0ODU1M18xNzgxMTg2Njc1OjE3ODEyNzMwNzVfVjM)





## 二、工程实现细节

### 2\.1 模块总览与数据流

#### **2\.1\.1 跨模块数据格式**

- **消息格式**：严格遵循 OpenAI 标准 `{"role": "system|user|assistant|tool", "content": "..."}`。

- **工具 Schema**：标准 Function Calling 格式。

- **回调签名**：`(tool_name: str, arguments: dict) -> str`

- **通信消息**：`AgentMessage(from_agent, to_agent, msg_type, content, metadata)`

系统由四层五个模块构成：

- **UI 层**：`app.py` （Streamlit 前端）

- **协作层**：`agent.py` （Coordinator \+ Planner \+ Executor）

- **引擎层**：`llm_engine.py` （ReAct 循环 \+ API 调用）

- **数据层**：`tools.py` （4 工具 \+ Schema） / `memory_manager.py` （记忆与会话）

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NWNkNGYxZDFlYWJkZmRlOTQ1MzAxM2RhNDk0ZTcwYjFfZDI0YTY0Mzk0MjE1NDM4OWE5Mjk2NDFmNzlhMTNmOGZfSUQ6NzY0OTI2MTg3Nzk4OTgwNTA0NF8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



### 2\.2 tools\.py — 无状态工具层



#### 2\.2\.1 `calculate`：AST 抽象语法树

- **实现方法**：本项目中没有采用 `eval()`，转而利用 Python 的 `ast`（Abstract Syntax Tree）模块，避免`eval()`毫无保留的执行 LLM 可能产生的幻觉输出。

    - **白名单**：将输入的数学表达式解析为 AST 树，然后递归遍历每一个节点。系统在底层预设了严格的白名单（如 `_SAFE_FUNCTIONS: {"sqrt": math.sqrt}` 和 `_BINOPS: {ast.Add: op.add}`）。

    - **拦截机制**：对于任何未在白名单中的节点（如试图访问对象属性的 `ast.Attribute` 或未知关键字参数），直接抛出异常并拦截。这从编译原理的层面，物理隔绝了模型执行恶意代码的可能性，确保了主宿主机的绝对安全。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NmE5MWE2MzVjYWFlMWY5N2YyMzE4MWM3ODIxZTViMDZfMzBlY2ZmZTNjY2RhZGFlYzE0MDVkNzFmM2FjMDUyZGNfSUQ6NzY0OTI4MTg3NTI0MDU4NjE4NV8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



#### 2\.2\.2 `read_local_file`：动态模糊感知文件读取

- **问题**：用户输入的要求读取文件名和地址很可能不完全准确，如果没有模糊感知，很可能仅仅因为少了一些字符导致文件读取失败，极大影响用户体验。

- **实现方法**：

    - **模糊纠错机制**：当精确路径未命中触发异常时，工具并未直接阻断，而是调用 `os.listdir()` 获取当前工作目录的文件树，并引入 `difflib.get_close_matches(cutoff=0.4)` 算法进行字符串相似度比对。自动将模型的错误意图重定向至最可能的真实文件。

    - **防 Token 溢出保护**：针对长文本（如 PDF、Word），强制设置了 8000 字符的截断阈值（Truncation Limit）。一旦超过，仅返回文件的前半部分与尾部摘要，防止超大文件直接冲爆 `ConversationBuffer` 的 Token 窗口导致 API 拒绝服务。

#### 2\.2\.3 `search_wikipedia`：自动消歧义与静默异常处理

- **问题：**维基百科的条目极度精确，当 LLM 传入一个宽泛的词（如 "Apple"）时，维基百科接口会抛出消歧义异常，要求用户从“苹果公司”、“苹果树”等列表中重新选择，这会导致当前 ReAct 步骤直接溃败。

- **实现**：封装了对 `wikipedia` 库的异常捕获机制。当捕获到歧义时，底层逻辑会自动截取报错列表中的第一个选项（`e.options[0]`）进行静默重试；当遇到 `PageError` 时，会将错误提示字符串作为 Observation 返回给大模型，引导其更换英文关键词再次尝试，而不是让整个 Python 进程崩溃。

#### **2\.2\.4****`get_weather`****：高并发下的轻量级网络降级保护**

- 选用轻量级的`wttr.in`接口。通过强制注入`format=j1`或单行格式化参数，确保返回结构化的轻量级 JSON。同时，在`urllib.request` 中强制设定了严格的 `timeout=10`。如果外部网络波动，工具会在 10 秒后准时掐断，并返回“网络超时”字符串给大模型，触发`llm_engine`的上层异常处理逻辑，保障了前端 Streamlit 界面不会永久假死。



### 2\.3 ReAct 循环要点（`llm_engine.py`）

参照本项目 `llm_engine.py` 中 `run_react_loop()` 的底层设计，核心工程要点与实现方法如下：

#### 2\.3\.1 要点 1：有限状态循环

**目标：**防止 LLM 产生逻辑死循环和工具幻觉调用导致 Token 消耗量暴涨

**实现方法：**在 `run_react_loop `内部维护一个显式的计数器，严格限制单次任务的最大迭代轮数`（max_rounds=10）`。每轮循环递增，一旦超过阈值则强制打断并抛出 `RuntimeError`。

#### 2\.3\.2 要点 2：状态分流与`Tool Call`解析

**目标：**

判定 ReAct 的终止条件`(Termination Condition)`，判定当前属于“思考——行动”的过程阶段，还是总结输出阶段。同时由于不同模型的`Tool call`返回格式不同，需对返回内容进行处理；

**实现方法：**

- `Tool call`解析

    不盲信 SDK 对象的标准属性，而是采用组合式检查：利用 `hasattr(tc, "id")` 判定对象属性是否存在，或使用原生 `getattr(tc.function, "name")` 及字典 `get()` 方式兼容提取参数，有效规避`attributeError`。

- 状态分流

    检测`tool_calls`结构，如果工具调用，则说明尚未处于输出阶段，则继续进行 action，否则，处于最终输出阶段，进行文本输出。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=OTg2OTE3MDBiYTU1MDk3NjA1ODQ0MzQ3ZDRkODg4ZmJfZGNiM2Y1MmMwYjk2YjVkMDhhYWZmNTk3MjYzOWExMmJfSUQ6NzY0OTM1MTY2NjUwNDQ2OTczMl8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



#### 2\.3\.3 要点 3：异常回传与 LLM 自我修复

**原因：**React 过程中可能会将错误的环境反馈，导致最后对话中断。例如：action 读取了不存在的路径并将其返回，很可能导致最终 `Read_local_file`失败

**解决方法：**

当本地工具沙箱执行失败（如计算器传入非法字符、文件找不到等）触发 Exception 时，系统不中断进程，而是将异常文本格式化为字符串，作为 role: "tool" 的消息体拼接回 messages 列表。通过高亮报错文本，让 LLM 在下一轮 Thought 中自主感知错误并自动修正参数。

#### 2\.3\.4 要点 4：输出时终止工具调用

原因：

模型在结束工具调用、转入纯文本生成时，由于惯性残留导致内部标签（如 \<｜｜DSML｜｜tool\_calls\>）泄露至前端。如下图所示

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=YWQzYzJiMmZhMDNlMTYwMWY0ZjczODZlODA0YzZiOGZfNDY2Y2IzZWEwZmY5YWQxYjk1NmFiZDlhMTIwMWIzOGJfSUQ6NzY0OTM1MTY2NjU1NDY3MDAxMF8xNzgxMTg2Njc1OjE3ODEyNzMwNzVfVjM)

解决方法：

在 Executor 确定结束 ReAct 进入最终自然语言流式渲染时，系统在二次请求中彻底移除 tools 参数，并在消息队列尾部临时注入一条高强度 System 护栏指令：\*“【系统强制指令】你现在只能输出最终的自然语言回答。严禁尝试调用任何工具，严禁输出任何 XML 标签\.\.\.”\*，从语义深层斩断模型的工具调用惯性。



### 2\.4 记忆中枢与状态持久化 （`memory_manager.py`）

- **三级记忆架构设计**：

    1. **短期记忆 （**`ConversationBuffer`**）**：管理当前会话上下文，支持基于消息条数（`<=100`）或 Token 容量（`>100`）的双轨滑动窗口截断。

    2. **长期记忆 （**`LongTermMemory`**）**：基于 `user_profile.json` 持久化存储。在 `app.py` 每次对话结束时，通过后台静默调用一个小参数模型提取用户画像事实，并可通过`get_system_prompt_injection()` 将事实动态挂载到 Agent 的 System 提示词中。

    3. **会话管理 （**`SessionManager`**）**：实现对完整 ReAct 事件树、工具调用历史和最终回答的 CRUD 全生命周期管理。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NTQwOTFmNTViZGU1MDViNTg5YTQyZGNiODRmNjAwNjRfMmY1MTZkYzRlYjE5NWRjYjk4NDdiYTYwZjY4MjBmZDdfSUQ6NzY0OTM1NDkxMjQxMzMwNjA2M18xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



### 2\.5 多智能体协作与通信路由 （`agent.py`）

系统摒弃了单体 Agent 的臃肿设计，实现了基于 Planner\-Executor 架构的多智能体（Multi\-Agent）对等通信系统。

- **内存独立**：

    - `PlannerAgent` 与 `ExecutorAgent` 均继承自基类 `Agent`。它们在内存中各自维护着完全独立的 `self.memory` 上下文列表和身份提示词（System Prompt）。这避免了传统链式调用中“规划指令”与“执行细节”相互污染导致模型发散的问题。具体的提示词已在 1\.2 中分析。

- **输出降级解析机制**：

    - 在 Planner 拆解任务输出 JSON 数组时，针对模型输出格式的不确定性，`_try_parse_plan` 构建了四重降级解析：首先尝试正则匹配 Markdown 代码块 → 其次尝试直接 `json.loads` → 再次尝试跨行正则提取 `\[.*?\]` → 最后降级为将全文作为单一任务。极大地提升了规划器指令解析的鲁棒性。

- `ask_planner`** 工具化**：

    - 为 Executor 挂载了一个名为 `ask_planner` 的虚假本地工具。当 Executor 遇到异常调用此工具时，底层的 `Coordinator` 会拦截该调用，将其转化为标准 `AgentMessage` 投递给 Planner。Planner 思考后给出决策，再次伪装成工具的结果返回给 Executor。这种对等协商机制完美契合了 ReAct 范式的本能。

- **异常捕获与动态重规划**：

    - `Coordinator` 持续监控 Executor 的执行状态。一旦某步骤返回异常或空值（`step_failed`），调度器将暂停后续队列，收集已完成步骤的上下文以及当前错误日志，向上抛给 Planner 触发 `replan()` 进行策略降级或路径重构。





### 2\.6 前端展示与可视化层 （`app.py`）

#### 1\. 气泡外视图：思考过程（默认折叠）

在生成最终回答前，系统会将 Agent 的整个执行生命周期按层级拆解，并通过 `st.expander`（折叠面板）进行分类呈现，避免海量日志造成视觉污染：

- **🤖 Agent 执行详情（按步骤聚合）**（如 `✅ 步骤 1 / 2：检索历史`）。面板内部调用 `_render_react_event`，以彩色气泡（💭 Thought， 🔧 Tool， 📋 Result）细粒度渲染该步骤内的完整 ReAct 循环链条。

- **🔍 全局思考过程**：提供一个扁平化的全局事件流视角，将所有步骤的事件合并，方便跨步骤排查上下文断裂问题。

- **🔍 Agent 通信日志**：专供架构调试的控制台。不仅打印 Planner 输出的原始 JSON 结构，还以箭头日志的形式（`🧠 ↔ ⚙️`）直观展现 Planner 与 Executor 之间（包括 `ask_planner` 触发的重规划）的底层双向通信信件。

- **📌 前序子任务结果**：在执行多步任务时，将第 1 步到第 N\-1 步的中间文本结果进行摘要持久化存储，清晰展示上下文是如何在子任务间接力流转的（最后一步则巧妙提示“见下方最终回答”）。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NjEyNTc5NDdhNjc1ZTYyOGZiOTllMjAxYTM3ZTgwODhfMzAxYjVlMmJlYWU0N2I3ODAzZTEzZWFhNTM4YzA3ZDdfSUQ6NzY0OTM1ODE2NTY5MTY2NTM4Ml8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

#### 2\. 气泡内视图：最终答案与溯源统计（始终可见）

- **💬 流式纯净回答**：通过 `st.write_stream` 处理底层大模型传回的 Generator，实现平滑的打字机输出效果，同时调用 `_sanitize_br` 自动清洗底层混入的 HTML 标签。

- **📎 动态信息溯源**：系统不仅给出答案，还会基于底层日志提取 `tool_names_used`。如果调用了外部工具，会明确标注“✅ read\_local\_file（已验证）”；如果部分回答仅依赖大模型预训练权重，会标注“🧠 模型知识库”。实现了高度的回答透明度和可信度。

- **📊 运行数据统计看板**：在最底部提供本次任务的算力消耗全景图（如：`Planner 拆解: X 步 | Executor 执行: Y 步 | ReAct 轮次: Z | 工具调用: W 次`），完美量化了 Multi\-Agent 架构解决复杂问题的实际工作量。

## 三、实验测试结果与分析

### 3\.1 测试场景一：多步知识类任务

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=YWM2ZDkyOTYzYTRmODc2NGQ3NjkwNTI1NjhjNjk4M2VfNWQ1M2YzZmZkNmJkZDViYTBhYzY2NjQ3ZTU1NjNiZTlfSUQ6NzY0OTM2MTA4NzAyODI2ODI0OV8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



> **👤 用户需求**："请你查找人工智能的历史并给出严谨的时间线"
> 
> **🧠 Planner 拆解**：
> 
> 1. 检索人工智能的发展历史、关键人物和标志性事件。
> 
> 2. 基于检索结果，梳理并给出严谨的人工智能发展时间线。
> 
> 

**⚙️ 执行情况分析：**

- **步骤 1**：Executor 准确判断需要维基百科验证，使用纯英文 Query（`History of artificial intelligence timeline key events`）检索，总结出 800 字的 6 个阶段。

- **步骤 2**：拿到步骤 1 结果后，Executor **信任自身知识且未盲目调用工具**，直接将前置文本重组为详细答案并最终流式输出。



### 3\.2 测试场景二：跨类型组合任务

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=MmY1MzM4ZDRjOWY2YThhODIxZDIyZDQ4NDM5ZTUwMmZfMzZjZjJjYTVjMDI3ZTkzZDY2NzAyNDdkNWNjMmNlODBfSUQ6NzY0OTM2MjA2NDY2OTk1MzIyMV8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



> **👤 用户需求**："帮我计算 sqrt（256） \- 6\*2 的结果，然后查一下杭州今天的天气并根据天气和计算结果写诗"
> 
> **🧠 Planner 拆解**：拆分为互不干扰的三步（计算、查天气、写诗）。
> 
> 

**⚙️ 执行情况分析：**

- 成功隔离上下文。步骤 2 能够顺畅引用步骤 1 的结果（4）进行最终合并，但执行过程完全没有被干扰。防越界机制生效。步骤 3 也能成功根据步骤 12 的输出完成创作



### 3\.3 测试场景三：文件读取 \+ 内容总结

![Image](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NzBiNDA3MTAxNDhkY2EyODQzMjBlZWMxMWExYjlhMjFfNDNlZGJkNmEzMzkwYzJjYzE5MWQ2Y2FkZTI0ZjFlNzBfSUQ6NzY0OTM2NzQxODc0NTIyODQ3NF8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)



> **👤 用户需求**："请你阅读那个叫记录修改的文件并总结其中内容"
> 
> 

**⚙️  执行情况分析：**

- 第一轮查询精确路径失败。

- 工具主动返回了当前目录文件树。Executor 发现存在 `项目记录/` 子目录。

- 第二轮查询 `\项目记录\记录修改`，触发底层 `difflib.get_close_matches` 模糊匹配，成功读取真实的 `UI修改记录.md`。

## 四、异常情况

### 4\.1Planner 惰性拆分任务

具体表现：复杂任务仍然只拆分一步

原因：Prompt 中“简单就单步”被模型滥用，任务大部分任务都是简单的所以仅拆一步；

修复方案：完善提示词，强调“涉及到不同类型操作时拆分多步”

### 4\.2Wikipedia 检索失败

原因：中英混合 Query 导致匹配失败，从而使得维基百科匹配出错误结果或者不能匹配

修复：Query 时强制 LLM 使用纯英文 Query，保证 Query 时的规范性

### 4\.3 实时输出渲染失败

原因：输出时 LLM 仍然想要出调用工具导致内部标签（如 \<｜｜DSML｜｜tool\_calls\>）泄露至前端。如下图所示

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NzJjMGVkZTAwMjkwMGMxZDRiNmM0Y2U2OTExZjRlYjJfZjBkNzQzZDc4YThjN2Q4ZDQzY2IxNWIzZjYwN2E0NDJfSUQ6NzY0OTM3MDQ2NDA3ODkwODM5Ml8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

修复：补充提示词，当判定处于输出阶段时禁止调用工具。

### 4\.4 实时渲染与历史渲染不匹配

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=MzQyN2Q0Njk2YTJiODNkNzE2Y2FiNTc5YWQ0YmNhMTJfOWExODAwOWNjYjVhM2JhODhjYTlkNWE4MjQ4YTZmOWZfSUQ6NzY0OTM3MDkxOTg2OTM1MjkzNV8xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

原因：第一次是因为采用了不同的渲染函数出错；第二次是数据采集过晚，导致中间过程以及清除。

解决方法：将实时渲染和历史渲染合并成一个函数，并且在实时渲染阶段把整个 Agent 的“思维拓扑图”打包成了 JSON 字符串，一并落盘到了 `chat_history.json` 中，之后用这些数据进行历史渲染；

### 4\.5Executor 跨步记忆丢失

原因：记忆时采取暴力覆盖，`self.memory=...[-20]`

修复：将直接覆盖修正为`append`累计，保证跨步骤的连贯性。



## 附录

### 附录 1

提示词的每一个部分都是经过多次迭代之后才得到的；

**第一部分：工具列表**，主要是我在初期测试过程中，发现让其调用 API，他总是回复“我没有该功能”之类的话语，所以我明确列出了其功能，既避免了 executor 不知道做什么，又避免了其给出未经过处理的数据；例如，让其根据天气写诗，他直接推测是晴天/或者直接把各种天气的诗都输出等问题。

**第二部分：行为准则，**这个更是重新生成了很多次。

1. 自身知识库的调用（规则 1，6）

    因为 AI 本身的能力极为强大，如果仅仅调用 API 不利用其知识库，输出就会极为简单；例如：“请你调查人工智能的起源”，不去强迫 executor 使用其知识库时，agent 会调用维基百科 API 给出短短几行的结果，远远达不到预期。（规则 4 的字数限制也是为了提高回答的质量）。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=ZmUwNTBjNWZhNmM4ZGRlMjFiMTNiMzVkZmNlMTc1YTBfZmM1YjIyMmQ1NzI0MGVlNGI5MjFmOTEzYWE0YzU2MmFfSUQ6NzY0OTM4MTAwNjA1ODc4NjAzNV8xNzgxMTg2Njc1OjE3ODEyNzMwNzVfVjM)

2. 调用工具

    如果不加以限制，agent 会“偷懒”不去调用 API 而给出虚假的数据

3. 双向交流

    我认为这是我这个实验最关键的一点，如果没有这一条 planner 和 executor 中没有反向交流的话那么这个 agent 和直接开对话窗口没有区别（第一个 plan，之后把 plan 结果依次交给 executor），即便 plan 失败，也不会有任何反馈，最后只能得到一个错误的结果；尤其是让其在读取本地文件时，假如我给出的文件在文件夹深处，但是 planer 仅仅要求在浅层的文件中搜寻，肯定找不到结果，但是加上反向交流之后，executor 可以将文件目录反馈个 planner，之后 planner 就可以作出进入文件夹搜索的决策，最终找到文件。

![](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/authcode/?code=NTNmYmM5NDg5ZDc4MjFkMTQ1OGVmNDMyY2Q2MWRjYmJfZjBjODIzY2ZmMTA0Y2Y5OTBhZmIzNjA5YWM2YjYwZGJfSUQ6NzY0OTM4MTAwNTQyNTQ3ODYxM18xNzgxMTg2Njc2OjE3ODEyNzMwNzZfVjM)

4. 只做分配的任务（规则 5）

为了增强回答的一致性，planer 在将命令传输给 executor 是会将用户问题作为上下文来传输，在这个背景下 executor 极可能会直接处理整个任务；例如，调用天气并写诗，第一个获取天气的 executor 可能直接写诗。

5. 中断机制：避免持续调用 API，无法给出回复。



### 附录 2

>**第一部分：工具列表**，便于 planner 分配任务时可以要求 executor 调用相关
>
>**第二部分：职责**——作出合理分配并不断调整决策
>
>1. 拆分任务
>
>2. 调整决策（职责 2\.3）
>
>    本实验中的 agent 具有双向交流功能，所以当 executor 无法执行任务时会将错误报告返回 planner，planner 会重新规划任务； 
>
**第三部分：规则**——简单任务不要拆分，连贯任务不拆分

