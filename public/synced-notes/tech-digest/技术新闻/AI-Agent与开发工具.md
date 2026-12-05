# AI Agent 与开发工具：前沿动态

## 2026-12-02｜Grafana 公布开源编码 Agent 可观测工具 agento11y

- **核心**：把不同编码 Agent 的工具调用、会话和开销归到同一视图，支持本地记录；可为覆盖到的操作配置事前拦截或敏感信息遮盖。可以选择是否向 Grafana Cloud 转发。
- **为什么值得留**：同一台机器使用多个 Agent 时，跨工具诊断不必各自找日志。可把工具调用、变更范围、成本和最终结果对齐，再决定哪些场景值得自动化。
- **边界**：记录和规则不是沙箱，也不能证明所有间接行为都被捕获。接入前先确认记录内容、访问范围和保留时间，不默认开启远程转发。
- **来源**：[Grafana 原文](https://grafana.com/blog/agento11y-open-source-safety-and-observability-for-local-coding-agents-by-grafana-labs/)
