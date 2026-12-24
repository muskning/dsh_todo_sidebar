# 个人中心

个人中心在会话右侧栏增加一个 **个人中心** tab。面板围绕同一份本地 vault 组成一个个人档案库，用手机 App 式的底部四 tab 分区：**首页**（全局概览）、**待办**（一份列表的四个视角）、**知识库**（你自己写、导入和阅读的文档）、**我的**（跨对话提炼的回忆与自动整理的关于我 persona），另有十三个 Agent 工具读写同一份数据。长期方向是个人 Jarvis：Agent 在这里了解你、保存你的历史、管理你的事情；外部应用与智能家居的接入会建在同一份 vault 之上。

## 安装

本包是标准 DSH bundle：`package.json` 声明 `dsh.bundle.patch`、`dsh.client`（`platform: web`、`immediately: true` 及其依赖的客户端包）、`engines.dsh`、入口 `exports`、`files` 白名单、图标，以及 `locale/<语言>.json` 的 `meta`（其 `detail` 指向本文件）。在 **插件 → 添加插件** 中选择本目录，或让 Agent 调用 `plugin_manager` 的 `install_bundle` 指向本目录或 `git+https://github.com/muskning/dsh_todo_sidebar.git`；profile 会记录 `@local/sidepanel`，并从 `cordis.patch.yml` 加载 Host 半端。运行于 DSH 0.3.x，无需构建——`client.js` 按原样加载。

## 使用

1. 在会话头部用展开按钮打开右侧栏，选择 **个人中心** 入口。面板打开在 **首页**，头部跟随当前底部 tab（首页 / 待办 / 知识库 / 我的）切换标题。四个 tab 固定在底部，各配一个内联图标。
2. **首页** 顶部是对话式待办输入框：说一句话（如「明天下午三点交周报」「把评审改到周五」「标记为高优先级」）就会把当前时间、时区、未完成待办与最近对话交给模型，解析成新增（add）或修改（update）并直接应用到待办清单，回答显示在输入框上方。其下是概览：今日未完成与逾期拆分、完成率、四张统计卡（未完成 / 进行中 / 已完成 / 逾期）、**最近完成**（最近完成的三项及完成日期，点击进入已完成列表）、**最近回忆**（最近三条提炼记忆，点击进入「我的」，查看全部回忆切到回忆视图），随后是进行中焦点（可一键 **执行**）、7 天完成趋势、即将到期，以及项目与分类 chips。所有数字都能下钻：统计卡打开「待办」对应筛选，逾期卡打开甘特图，即将到期打开列表中的那一条，chips 按该值搜索。
3. **待办 · 列表** 是按时间排序的唯一列表：已逾期 / 今天 / 明天 / 本周内 / 以后 / 无截止 分组，每条待办沿左侧竖直时间轴排列——左列是日期 / 时刻（今天 / 明天 / MM/DD 与 HH:mm），中间是带圆点的竖线（进行中蓝色、已完成绿色、逾期或高优先级红色），右侧是卡片。未完成 / 全部 / 已完成 切换，搜索标题、分类、项目与备注。分组是一等控制——按时间、项目、分类、优先级、状态或不分组，无项目 / 无分类桶排在最后；点击分组标题折叠该段（每种分组各自记住折叠状态）。卡片显示勾选圈、标题和一行元信息（截止 · 项目 · 分类 chip · 优先级），点击展开备注与生命周期操作；**执行** 固定在右缘。
4. **待办 · 日历** 同一屏有两个模式。**月** 是 Apple 风格月历，每天用当天事项的彩色 chip 采样（最多两条，其余 +n）而不是裸点，今天为实心胶囊、选中日带描边；点击上/下月的格子会跟随进入相邻月份。**周** 显示七日条带（星期、日期、事件点）和选中日的议程，翻周时保持同一星期几。关闭日详情或切换模式时，光标仍停在你正在看的那一天。
5. **待办 · 甘特图** 画出今天前后的周——一周历史加三周未来（共八周），带周网格、今天线与下方图例。每根条从创建到截止（完成后到完成日），逾期未完成的条目有红色逾期段。横向滚动时标签固定，点击一行在列表中打开该待办。
6. **待办 · 报告** 从待办存储生成确定性摘要——工作类待办不必问模型就能变成周报。切换 周报 / 月报 / 年报，用 ‹ › 翻期，并把范围收窄到一个分类或一个项目。报告显示 完成 / 新增 / 到期未完成 / 逾期 / 未完成 计数，每个分类（收窄到分类时为每个项目）一组，列出已完成与未完成条目，附高优先级未完成的关注列表；该周期保存过会话摘记时还有会话摘记。**保存 Markdown** 写入 `reports/<period>.md`（带范围后缀，两个范围不会互相覆盖），**交给 Agent** 把 Markdown 与润色指令填入输入框，已保存的报告列表可内联打开任一文件。
7. **我的 · 回忆** 是默认的记忆视图：跨对话提炼的条目列表（标题、标签、更新日期），每条带 `自动提炼` 徽标。状态条报告待提炼对话数、上次整理时间、上一轮新增条数（或错误），**立即整理** 按需触发；打开面板时若有待提炼对话会自动补跑一轮。卡片内联展开 Markdown 正文与 编辑 / 填入会话 / 删除，工具栏搜索标题、正文与标签。手写文档在 **知识库** tab，不在这里——回忆只列出模型提炼的内容。
8. **我的 · 关于我** 编辑 persona 文档：提示写明 `persona.md`，文本框载入已保存内容，**保存关于我** 在草稿变化前保持禁用；保存经 `PUT /api/hub/persona` 写入。打开该模式还会自动整理：当文档缺失、24 小时未动或比最新知识更新更旧时，面板调用 `POST /api/hub/persona/refresh`，模型根据当前待办、知识与回忆重写自我介绍，**整理于** 一行显示上次自动整理时间；**重新整理** 按需重跑。**让 Agent 帮我整理** 仍会填入一段提示，让 Agent 先 `hub_persona_read` 再通过 `hub_persona_update` 重写。
9. **知识库** 是你管理的文档架：每篇文档有标题、标签与 Markdown 正文，列表显示两行正文摘要、字数与更新时间。点击卡片进入 **阅读页**——正文由一个小型 Markdown 子集渲染（标题、带任务复选框的列表、引用、围栏代码、表格、分割线、粗体/斜体/行内代码与 http(s) 链接），顶部有 ← 返回 / 编辑 / 填入会话 / 复制 / 导出 .md / 删除（导出把正文下载为文件，复制把 Markdown 写回剪贴板）。**导入** 读取本地 `.md` / `.markdown` / `.txt`：单文件进入新建表单做最后修改，多文件一次批量入库（标题取各自文件名），**新建文档** 打开内联表单。提炼条目从不出现在这里——「我的」下的回忆才是模型对同一存储的另一份列表。
10. 在对话中创建待办：说「提醒我明天下午三点…」，Agent 调用 `hub_todo_add`，从这句话里提取标题、分类、项目、优先级、截止与备注；首页顶部的对话式输入框也能直接用一句话新增或修改待办。待办 tab 本身没有传统表单。
11. 点击 **执行** 只把待办原地推进到进行中（已在进行中时提示「这条待办已在进行中」），不会向当前会话输入框填入任何内容；面板下一次轮询即反映状态。Agent 仍可通过 `hub_todo_update` 读写同一份待办。
12. 问「我有哪些待办」「生活项目还有哪些没做」「我们之前研究过什么」「整理一下最近的对话」「存到知识库」「我是什么样的人」或「总结一下这周」，Agent 会使用对应工具——`hub_todo_list`（status / category / project / keyword）、`hub_kb_search` / `hub_kb_list` / `hub_kb_add` / `hub_kb_remove`、`hub_memory_distill`（跑一轮跨对话记忆提炼）、`hub_session_search` / `hub_session_read`、`hub_report_generate`、`hub_persona_read` / `hub_persona_update`。

## 知识库与检索

- 条目存放在 `knowledge.json`，结构为 `{ id, title, body, tags, source, sourceSessionId, status, createdAt, updatedAt }`。`status` 为 `user` 表示手写条目，`auto` 表示从对话提炼的笔记；`sourceSessionId` 把提炼笔记链回来源会话。写入是原子的（临时文件 + rename）并串行化，工具与面板的并发修改不会交错。
- 检索完全本地、离线：正文切成约 650 字符的块，文本按 ASCII 分词并叠加 CJK 二元组，用 BM25（k1 = 1.2，b = 0.75）排序并给标题命中加成。面板显示每条命中的最佳块与摘要；不涉及向量服务或网络调用。
- 会话摘记是普通条目，`source` 为 `session:<id>`；报告的会话摘记部分由这个标记构建。

## 记忆提炼

`extract.js` 把原始对话变成可长期保存的记忆笔记——面板对「对话列表不等于记忆」的回答。一轮提炼扫描会话来源，跳过已被增量检查点（`memories-state.json`，按会话 id 与 mtime 记录）覆盖的会话，把未处理的转录经 `llm-bridge.js` 发给模型，要求返回结构化 JSON 列表（`title`、`body`、`tags`、`reason`）。每条笔记与既有知识标题去重后，作为普通知识条目保存，`status: 'auto'`、`sourceSessionId` 已设置，因此回忆搜索、报告和所有知识工具看到的提炼笔记与手写文档完全一致。提炼串行执行（第二个请求看到 `running: true`），每次调用限制在少量对话内。面板在记忆视图打开且有待提炼对话时自动触发一轮，`GET /api/hub/memories/status` 暴露状态，`POST /api/hub/memories/run` 手动触发；Agent 通过 `hub_memory_distill` 使用同一入口。

## 跨会话对话

宿主的 `sessionQuery` 服务（`ctx.sessionQuery`，Web 与桌面端挂载的 SQLite FTS5 后端）提供会话搜索与转录读取——面板不再列出会话，但记忆提炼和两个会话工具依赖它。插件通过 `ctx.get('sessionQuery')` 惰性获取，而不是声明为 inject。服务缺失时，`session-source.js` 回退到 `~/.dsh/sessions` 的磁盘会话文件（用宿主 zstd 支持解压 `session.v4.jsonl.zstd`，缓存最近摘要），提炼照常工作；只有两条路径都不可用时，两个会话工具才报告不可用。转录长度受限：保留开头与最近消息，每条消息截断，整体封顶——够做摘记，但不会完整回放。

## 关于我

vault 中的 `persona.md` 是关于我文档——一段纯 Markdown 自我介绍，Agent 通过它了解用户。它与 `knowledge.json` 并列为一等存储：面板经 `GET /api/hub/persona` 读取、`PUT /api/hub/persona` 保存（由知识存储持有该文件，同样的正文大小限制与原子写），记忆编辑器渲染同一份文档，两个 Agent 工具 `hub_persona_read` 与 `hub_persona_update` 让模型读写它。空文档会如实告知 Agent，并提示先向用户询问自我介绍。`persona-auto.js` 自动整理：从 `persona-meta.json` 判断是否过期（缺失、24 小时未动、或比最新知识更新更旧），根据当前待办、知识与回忆构建一次模型调用，用模型自己的文笔重写 `persona.md`，并记录 `generatedAt` 与来源计数。`POST /api/hub/persona/refresh` 执行一轮；打开「我的 > 关于我」时保留编辑器但显示整理后的文本与「整理于」一行，手动保存会记录时间戳，让下一次自动整理等待真实变化。persona 与回忆同在「我的」tab 下，知识库保持独立 tab：Agent 需要了解的关于你的一切仍来自同一份 vault。

## 报告

`report.js` 解析一个半开周期（周一起算的 ISO 周、日历月或日历年），按所选分类/项目范围过滤存储，确定性地聚合计数与条目列表。全程不询问模型：数字与 Markdown 都能从 `todos.json` 复现，「交给 Agent」是唯一涉及模型的步骤。

## 生命周期

待办（pending）→ 进行中（in_progress）→ 已完成（done）/ 已取消（canceled）。**开始** 与 **暂停** 在 pending 与 in_progress 之间移动，勾选圈完成或重开，**取消** 结束事项，**恢复** 重新打开；首页与卡片上的 **执行** 同样把 pending 推进到 in_progress。已取消事项在「全部」下可见，且不计入日历与甘特图。分类（工作/生活/学习…）与项目正交：分类命名生活领域，项目命名具体的事。

## 数据流

- **Host 半端（`index.js`）** 持有 vault：`todos.json` 是唯一数据源（每次写入原子 temp + rename），`TODO.md` 在每次变更后重新生成可读镜像，并标记进行中事项。首次运行若已有 `TODO.md`，会导入其中的 `- [ ]` / `- [x]` 行。
- **知识（`knowledge-store.js`）** 在待办存储旁维护 `knowledge.json`，提供 CRUD 与上述 BM25 检索；同一存储持有 `persona.md` 并报告两者的路径。
- **会话（`session-bridge.js`）** 包装宿主 `sessionQuery`——最近列表（排除子代理会话）、全文搜索与一次受限转录读取——服务缺失时回退到 `session-source.js`（`~/.dsh/sessions` 的磁盘文件）。标题批量解析并缓存在面板进程。
- **模型桥（`llm-bridge.js`）** 通过 `ctx.get('llm')` 惰性解析宿主 llm 服务，选一条 provider/model 路由（可用插件配置 `llm` 覆盖），提供 `complete` / `completeJson` 与宽容的 JSON 解析。服务未挂载时抛 `LlmUnavailableError`，API 映射为 503，面板显示明确的不可用状态。
- **记忆提炼（`extract.js`）** 扫描未处理对话，向模型请求结构化笔记，按标题去重后以 `status: 'auto'` 追加到知识存储，增量检查点保存在 `memories-state.json`。
- **关于我自动整理（`persona-auto.js`）** 从 `persona-meta.json` 判断过期（缺失、24 小时、或比最新知识更新更旧），一次模型调用重写 `persona.md`，记录 `generatedAt` 与来源计数；`touch()` 记录手动保存与 Agent 重写，让下一轮自动整理等待。
- **报告（`report.js`）** 生成周期数据并写 `reports/*.md`；面板、API 与 `hub_report_generate` 共用同一模块，对周期理解一致。
- **对话式待办（`todo-chat.js`）** 接收首页输入框的一句话，把当前时间、时区、未完成待办与最近对话历史交给宿主模型，要求模型只返回 `{ reply, actions }` JSON；模块逐条校验并应用 add / update，未知 id 或非法字段只记入 `failures`，不影响其它操作与清单。模型未挂载时返回 503。
- **本地 API（`todo-api.js`）** 在 `127.0.0.1` 从 37891 起监听（被占用时在 10 个端口窗口内取下一个空闲端口），提供上述 todos / knowledge / persona / memories / sessions / reports 路由；CORS 开放，便于 Web 端跨回环源访问。todos 路由含 `POST /api/hub/todos/chat`（首页对话式待办）。
- **Client 半端（`client.js`）** 每 4 秒轮询 `GET /api/hub/todos?status=all` 并派生四个待办视角；知识库按 `status=user` 加载文档，「我的 > 回忆」与首页预览按 `status=auto` 加载提炼笔记，persona 在「我的 > 关于我」加载，报告仅在「待办 > 报告」挂载时加载（搜索框 200 ms 防抖）。回忆打开时轮询 `GET /api/hub/memories/status`（运行中 2.5 s、空闲 15 s、模型不可用 30 s），有待提炼对话时每次访问自动跑一轮；关于我过期时自动刷新。
- **执行与填入**：**执行**只把待办原地推进到进行中，不触碰会话输入框；**填入会话** / **让 Agent 总结** / **交给 Agent** / **让 Agent 帮我整理** 仍把生成的提示追加到会话输入框（`requestDraftInitialization(..., { whenDraftExists: 'append' })`），保留用户自己的草稿；Agent 通过 `hub_todo_update` 写回状态。

## 配置

默认值：`vaultDir = ~/dsh-vault`，`port = 37891`。在 profile 的 `cordis.patch.yml` 中按插件行覆盖：

```yaml
- id: sidepanel
  name: "@local/sidepanel"
  config:
    vaultDir: "C:/Users/me/my-vault"
    port: 37901
```

面板从 `port` 起在 10 个端口内探测 `/api/hub/ping` 确认宿主身份。

## 验证

- `node tests/smoke.mjs` 覆盖 Host 半端：旧文件导入、增删改、全部生命周期、状态与关键词筛选、分类存储/筛选/更新、Markdown 镜像、知识增搜改与 JSON 快照、persona 存储往返与非字符串拒绝、模型桥（路由选择、请求形状、宽容 JSON 解析）、记忆提炼器（检查点、去重、`status: 'auto'`）、persona 自动整理（过期 → 刷新 → 新鲜 → touch）与回环 API（todos CRUD 与 CORS、知识 CRUD/搜索、persona、报告预览/保存/列表/文件与路径穿越拒绝、memories 状态/运行、persona refresh、会话降级、info 路径、对话式待办：未配置 503、空消息 400、add/update 应用与提示词载荷、非法 action 隔离、模型输出解析失败 500、模型不可用 503）。
- `node tests/render.mjs` 用桩宿主与样例数据渲染 `client.js` 的每个视图：首页、待办的列表/折叠/项目/分类/详情、月/周日历、甘特图、我的（回忆列表、运行中的提炼、展开的回忆、新建表单、persona 编辑与整理中）、知识库（文档列表/阅读页/新建；阅读覆盖 Markdown 列表、表格与任务复选框、复制与导出操作；提炼笔记必须缺席）与周/月报告，能在不启动 dsh 的情况下捕获视图崩溃。
- `node tests/preview.mjs && node tests/serve.mjs` 把同一组件渲染到 `tests/preview.html` 并在 `http://127.0.0.1:4173/` 提供 19 个面板状态，用于侧栏宽度下的视觉审查。
- `node tests/shot.mjs` 用本地 Playwright 把每个预览面板截到 `tests/shots/`。
- `node tests/hub-standin.mjs` + `node tests/browser-repro.mjs` 在备用端口上用一次性种子宿主与脚本化模型跑真实浏览器端到端（自动提炼、persona 整理、知识库阅读/新建/导入/批量导入/导出/复制、首页对话式待办、执行不写入输入框），截图落在 `tests/shots/browser-repro-*.png`。

## 限制

- 面板经回环 HTTP 与宿主通信；浏览器 profile 与桌面 profile 共享 vault，但各自绑定自己的端口。
- 提醒目前是视觉的：各视图的逾期高亮与徽标提示，尚未主动推送通知。
- 甘特图窗口是今天前后若干周；完全在窗口外的事项不绘制。
- 检索是词法的（BM25 + CJK 二元组），不是语义检索；速度快且离线，但用完全不同词汇的提问找不到改写。
- 会话回忆优先宿主 `sessionQuery`；缺失时读磁盘会话文件，两者都不可用时两个会话工具会明确报告。
- persona 是单份 Markdown 文档，没有版本与分节结构；vault 自身的文件备份是唯一历史。自动整理需要宿主 `llm` 服务，缺失时编辑器保持手动并说明原因。
- 记忆提炼有界且依赖模型质量：一轮最多十段对话，去重按标题，第一段对话不再适用的笔记不会自动重写。
- 报告只聚合 `todos.json`；知识部分列出周期内保存的会话摘要，正文质量取决于用户是否让 Agent 润色。
- 对话式待办依赖宿主 `llm` 服务；模型只输出 add / update 两类动作，不删除待办，未知 id 或非法字段会被拒绝并在 `failures` 中报告。
- 插件面向的个人 vault 与 composer dock 展示的会话级 `todo_write` 投影仍是两份列表。
- hub 目前仅限本地：连接其他应用与智能家居的计划建在同一 vault 之上，尚未实现。