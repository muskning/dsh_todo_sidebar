# 个人中心（dsh_todo_sidebar）

右侧栏个人档案中心：把待办、知识库文档和跨对话提炼的回忆收进一个手机 App 风格的面板，并让 Agent 通过 13 个工具读写同一份本地 vault。

- 插件包名：`@local/sidepanel`
- Host 入口：`index.js`（回环 JSON API + Agent 工具 + 数据存储）
- 浏览器入口：`client.js`（右侧栏「个人中心」面板）
- 数据目录：默认 `~/dsh-vault`，可用插件配置 `vaultDir` 覆盖；所有数据留在本机
- 兼容：DSH 0.3.x / 0.4.x（`engines.dsh` 为 `>=0.3.0-rc.4 <0.5.0-0`）

插件页详情按界面语言读取：中文 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)，英文 [docs/DETAIL.md](docs/DETAIL.md)。

## 功能

1. **底部四 tab**：首页 / 待办 / 知识库 / 我的，头部跟随当前 tab 切换标题。
2. **对话式待办输入框**：首页与待办页顶部共用同一个对话输入框（两个页面共享同一份对话记录），说一句话让模型解析成新增 / 修改操作并应用，如「明天下午三点交周报」「把评审改到周五」。
3. **首页**：输入框下方是今日未完成与逾期计数、完成率、四张统计卡（未完成 / 进行中 / 已完成 / 逾期）、最近完成、最近回忆、进行中焦点（可一键完成）、7 天完成趋势、即将到期，以及项目与分类 chips；所有数字可下钻到对应视图。
4. **待办**顶部是对话式输入框，四个视角复用同一份数据：
   - **列表**：已逾期 / 今天 / 明天 / 本周内 / 以后 / 无截止 分组；按时间分组时以左侧竖直时间轴排列——左列日期 / 时刻、中间带圆点的时间线、右侧卡片。每个时间分组标题下有一条**时段密度条**（今天 / 明天按 3 小时段、本周内按天、已逾期 / 以后按日期）：柱高与颜色随该时段待办数变化、柱顶标出数量、当前时段描边；同一时段多条待办时圆点放大并显示数量、竖线段加粗。支持按时间、项目、分类、优先级、状态或不分组的折叠分组，搜索标题 / 分类 / 项目 / 备注；卡片没有左侧复选框；右缘是一枚状态胶囊，平时显示当前状态（未开始 / 进行中 / 已完成 / 已取消），鼠标移上去（或键盘聚焦）才换成可点的动作——未开始→**开始**（原地标记为进行中）、进行中→**完成**（标记已完成）、已完成→**重开**、已取消→**恢复**；点击卡片展开备注、**单条调整输入框**（输入一句指令如「延后2天」「提前一天」「改到周五 15:00」「清除截止时间」「标为高优先级」「分类改为生活」「把标题改成…」「追加备注：…」「完成」并点 **应用** 或回车，宿主本地解析并应用到这一条；未识别的说法由宿主模型兜底，模型失败或不可用时安静提示）与生命周期操作（开始 / 暂停 / 取消 / 重开 / 恢复 / 删除）。这些操作都不会向会话输入框写入任何内容。
   - **导入文件创建待办**：列表工具栏的 **导入** 按钮读取本地 `.md` / `.markdown` / `.txt` / `.text` / `.csv` / `.tsv` / `.json`（一次最多 8 个文件）。Markdown / 文本优先本地解析：复选框清单（`- [ ]`）或普通列表项成为待办，嵌套列表 / 缩进行成为备注，识别 `[高]` / `!high` / 低优先级、`#分类`、`@项目`、`截止 …` / `due …`、相对日期（今天 / 明天下午3点 / 周五前 / 下周一）以及镜像元信息行（`分类 … · 项目 … · 截止 …`、`备注 …`）；CSV / TSV 按表头列逐行提取（无表头时第一列作标题）；JSON 支持根数组、`{ items | todos }` 或单个待办对象。已完成（`[x]`、`done`、`status=done/已完成`）、与现有待办或批内重复的标题会跳过；只有不含列表结构的 Markdown / 文本才交给宿主模型兜底提取，模型不可用或失败时安静降级，不影响导入。单批最多新增 80 条；单个文件解析失败只记入该文件错误，同批其它文件继续。
   - **日历**：月视图彩条采样 + 周视图七日条带与当日议程。
   - **甘特图**：今天前后若干周，进度条从创建到截止（完成后到完成日），逾期红段。
   - **报告**：周 / 月 / 年确定性摘要，按分类或项目收窄，保存为 `reports/<period>.md` 或交给 Agent 润色。
5. **知识库**是你管理的文档工作台（不是提炼记忆）：
   - 列表卡片带两行正文摘要、标签、字数与更新时间；搜索标题 / 正文 / 标签，标签过滤。
   - 点击进入 **Markdown 阅读页**（标题、列表、任务复选框、表格、引用、代码块、链接），可返回 / 编辑 / 填入会话 / 复制 / 导出 `.md` / 删除。
   - **新建文档**（标题 + 标签 + Markdown 正文）；**导入** `.md` / `.markdown` / `.txt`：单文件进表单可先改再存，多文件一次批量入库。
6. **我的 · 回忆**：跨对话自动提炼的条目（带 `自动提炼` 徽标），状态条显示待提炼对话数 / 上次整理 / 新增或错误，**立即整理**按需触发；打开面板时若有待提炼对话会自动补跑一轮。卡片展开 Markdown 正文与 编辑 / 填入会话 / 删除。
7. **我的 · 关于我**：编辑 `persona.md`；文档缺失、超过 24 小时未动或比知识库更旧时自动调用模型重写，并显示「整理于」；也可让 Agent 读取并重写。
8. **13 个 Agent 工具**读写同一份 vault，面板与模型永远看到同一份数据（见下）。
9. **本地回环 API**：面板每 4 秒轮询待办；知识库 / 回忆 / 关于我 / 报告按视图加载。

## 安装

本插件是一个独立的 DSH bundle：

1. 把本目录放到本地任意位置，例如 `D:\DSH\plugins\dsh_todo_sidebar`。
2. 在 DSH 的 **插件 → 添加插件** 中选择该目录；或让 Agent 调用 `plugin_manager` 的 `install_bundle`，目标为该目录的绝对路径。
3. 重启后右侧栏出现「个人中心」入口（会话头部展开按钮 → 右侧栏 → 个人中心）。

`package.json` 通过 `dsh.bundle.patch` 声明 `cordis.patch.yml`，安装器会据此把插件登记进 profile 的 bundles 列表并加载 Host 半端。

也可以直接从 Git 安装：`plugin_manager` 的 `install_bundle` 目标填 `git+https://github.com/muskning/dsh_todo_sidebar.git`（可带 `#<commit>` 固定版本）；仓库未发布到 npm，市场索引需要包声明 `dsh.bundle` 且不设 `private`，本包已满足。

## 插件清单（DSH 读取的字段）

| 字段 | 值 | 用途 |
| --- | --- | --- |
| `dsh.bundle.patch` | `./cordis.patch.yml` | 声明 Host 半端的 bundle patch |
| `dsh.client.platform` | `web` | 面板只在 Web 客户端加载 |
| `dsh.client.immediately` | `true` | 首屏即注册右侧栏 tab，不等按需加载 |
| `dsh.client.inject` | `@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-session`、`@deepseek-ai/dsh-client-ui-sidebar-right`、`@deepseek-ai/dsh-client-ui-slots` | 预载本插件用到的客户端服务提供方 |
| `engines.dsh` | `>=0.3.0-rc.4 <0.5.0-0` | 安装与启动时的 DSH 版本检查（范围不满足的 bundle 会被跳过、整个插件不加载） |
| `exports` | `.` / `./client` / `./cordis.patch.yml` / `./locale/*.json` / `./icon` | 入口与资源路径 |
| `files` | Host/Client 模块、`locale`、`docs`、`icon.svg`、`README.md`、`LICENSE` | 打包白名单（不含 tests） |
| `locale/<lang>.json` 的 `meta` | `title` / `description` / `detail` | 插件页标题、一句话简介与详情文档；中文指向 `docs/DETAIL.zh.md`，英文指向 `docs/DETAIL.md`，缺语言时按语言链回退 |
| `icon` | `./icon.svg` | 插件列表与详情页图标 |
| `license` | `MIT` | 许可证，仓库附 [LICENSE](LICENSE) |

## 发布到插件市场

DSH 插件市场读取一个静态 `index.json`，官方生成器直接从包文件里取标题、简介、图标、作者与版本，本包已满足它的全部输入要求：

- 公开的 https Git 仓库，默认分支根目录就是本包，且不设 `"private": true`
- `dsh.bundle.patch`、`dsh.client`、`engines.dsh`、`exports`、`files`
- `locale/en.json` 与 `locale/zh.json` 的 `meta.title` / `meta.description` / `meta.detail`
- `icon`、`author`、`homepage`、`repository`、`keywords`

在 DSH 源码仓库中生成索引（`plugins.txt` 每行一个 npm 包名或 https Git 地址）：

```bash
# plugins.txt
https://github.com/muskning/dsh_todo_sidebar

pnpm --filter @deepseek-ai/dsh-plugin-market-generator start \
  --input plugins.txt --output site/index.json --title "My DSH plugins"
```

把整个 `site/` 目录（`index.json` 与 `icons/`）发布到任意静态站点，然后在 DSH 插件页 **Discover → Add index source** 填入 `index.json` 的 URL。版本来自 Git tag（`v1.10.0`、`1.10.0`、`@local/sidepanel@1.10.0` 三种写法均可）和默认分支上的 `package.json`；发布新版本时更新 `version` 并打 tag。不建索引也可以直接用 Git 地址安装。

## 配置

`cordis.patch.yml` 中的行可以附加配置（均可省略）：

```yaml
- insert:
    - id: sidepanel
      name: '@local/sidepanel'
      config:
        vaultDir: 'D:\dsh-data\personal-hub'  # 数据目录，默认 ~/dsh-vault
        port: 37901                           # 回环 API 起始端口，默认 37891
```

面板从 `port` 起在 10 个端口内探测 `/api/hub/ping` 确认宿主身份。

## 数据布局

```text
<vaultDir>/
  todos.json            # 待办唯一数据源（原子写）
  TODO.md               # 自动生成的 Markdown 镜像（可从旧文件导入）
  knowledge.json        # 文档与提炼记忆（status: user | auto）
  persona.md            # 关于我
  persona-meta.json     # 上次自动整理时间与来源计数
  memories-state.json   # 提炼增量检查点（每个会话一条记录）
  reports/<period>.md   # 保存的周 / 月 / 年报告
```

## 工作流

- 面板每 4 秒轮询 `GET /api/hub/todos?status=all`，四个待办视角都由这一份列表派生。
- 知识库按 `status=user` 读取文档，回忆与首页「最近回忆」按 `status=auto` 读取提炼条目——同一存储的两个过滤读。
- 打开「我的 · 回忆」时轮询整理状态（运行中 2.5s、空闲 15s、模型不可用 30s），有待提炼对话会自动跑一轮。
- 打开「我的 · 关于我」时判断 persona 是否过期并自动重写。
- 状态胶囊上的 **开始 / 完成 / 重开 / 恢复** 只把待办原地切换状态（未开始→进行中→已完成，或重开 / 恢复回未开始），不向会话输入框填入任何内容；**填入会话** / **交给 Agent** / **让 Agent 帮我整理** 仍通过 `requestDraftInitialization(..., { whenDraftExists: 'append' })` 把提示追加进当前会话输入框，不覆盖用户草稿。
- 首页与待办页的输入框经 `POST /api/hub/todos/chat` 把一句话交给宿主模型：模型只返回 `{ reply, actions }`，其中 actions 仅允许 add / update，由 `todo-chat.js` 逐条校验后应用到待办存储。
- 待办页工具栏的 **导入** 按钮在浏览器里读取文件文本，经 `POST /api/hub/todos/import` 交给 `todo-import.js`：本地确定性解析优先，仅在无结构文本时用 `llm-bridge` 兜底；结果逐条经 `TodoStore.add` 落盘，返回 `{ created, skipped, items, files, errors, counts }`，面板据此提示并刷新列表。
- 展开待办卡片里的调整输入框经 `POST /api/hub/todos/:id/adjust` 交给 `todo-adjust.js`：本地确定性解析优先（延后 / 提前 N 分钟 / 小时 / 天 / 周 / 月、改到或清除截止时间、优先级、分类 / 项目、标题、备注、状态，以及用逗号或「并 / 然后」组合的指令），只调整这一条待办；只有未识别的说法才经 `llm-bridge` 以 `todo-sidebar-adjust` 让模型返回 `{ reply, patch }`，模型失败、不可用或 patch 被拒绝时安静降级为提示，响应为 `{ ok, applied, source, reply, todo, counts }`。

## HTTP API

前缀 `/api/hub`，监听 `127.0.0.1`，从 37891 起 10 个端口窗口内取空闲端口；CORS 开放便于 web 端跨回环源访问。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/todos` | 列表（`status` / `category` / `project` / `keyword`）与新建 |
| PATCH / DELETE | `/todos/:id` | 更新与删除 |
| POST | `/todos/chat` | 对话式待办：一句话解析为新增 / 修改并应用（模型不可用时 503） |
| POST | `/todos/import` | 从导入文件（Markdown / 文本 / CSV / TSV / JSON）提取待办并创建（本地解析 + 可选模型兜底；每批最多 8 个文件 / 80 条，未配置导入器时 503） |
| POST | `/todos/:id/adjust` | 单条待办调整：一句指令（如「延后2天」「改到周五」「标为高优先级」）本地解析并应用到该条；未识别的说法由模型兜底，模型失败 / 不可用时安静返回提示（未配置调整器时 503） |
| GET / POST | `/knowledge` | 列表（`q` / `tag` / `status=user\|auto`）与新建 |
| GET | `/knowledge/search` | BM25 检索（标题、正文、标签） |
| PATCH / DELETE | `/knowledge/:id` | 更新与删除 |
| GET / PUT | `/persona` | 读取与保存关于我 |
| POST | `/persona/refresh` | 模型重写关于我 |
| GET / POST | `/memories/status`、`/memories/run` | 提炼状态与触发一轮提炼 |
| GET | `/sessions`、`/sessions/:id` | 会话列表与转录（受限长度） |
| GET | `/reports`、`/reports/preview`、`/reports/file` | 已保存报告、预览、打开文件 |
| GET | `/info`、`/ping` | 数据路径信息与身份探测 |

## Agent 工具

`hub_todo_add`、`hub_todo_list`、`hub_todo_update`、`hub_kb_add`、`hub_kb_search`、`hub_kb_list`、`hub_kb_remove`、`hub_memory_distill`、`hub_session_search`、`hub_session_read`、`hub_report_generate`、`hub_persona_read`、`hub_persona_update`。

示例：「提醒我明天下午三点交周报」、「我有哪些待办」、「存到知识库」、「整理一下最近的对话」、「总结一下这周」、「我是什么样的人」。

## 安全

- API 只监听回环地址；数据不出本机，模型调用走宿主 `llm` 服务。
- Markdown 阅读器只输出文本节点，从不使用 `innerHTML`；链接仅放行 `http(s)`，不执行脚本。
- 导入的知识库文档与待办文件都在浏览器内读取文本后经同一回环 API 交给宿主，不上传到任何远端。
- 单条待办调整的常见指令（延后 / 提前、改期、清除、优先级、分类、项目、标题、备注、状态）完全本地解析，不调用模型；只有未识别的说法才走宿主模型，且模型只能修改给定的那一条待办的允许字段。
- 模型提炼、关于我整理与对话式待办在未配置模型时返回 503 并在面板显示「模型服务不可用」，其余功能不受影响。

## 目录结构

```text
index.js            # Host：回环 API、Agent 工具、整理与提炼调度
todo-store.js       # 待办存储（todos.json 原子写 + TODO.md 镜像）
todo-api.js         # /api/hub 路由
todo-chat.js        # 首页 / 待办页对话式待办（把一句话解析成新增 / 修改并校验应用）
todo-import.js      # 待办文件导入（从 Markdown / 文本 / CSV / TSV / JSON 提取待办）
todo-adjust.js      # 单条待办调整（展开卡片里的一句话指令解析并应用）
knowledge-store.js  # 文档与提炼记忆（status: user | auto）
hub-tools.js        # 10 个知识库 / 会话 / 报告 / persona 工具
session-bridge.js   # 会话读取桥（宿主服务可用时）
session-source.js   # 会话来源探测
extract.js          # 跨对话记忆提炼
persona-auto.js     # 关于我自动整理
report.js           # 周 / 月 / 年报告
llm-bridge.js       # 宿主 llm 服务桥
client.js           # 右侧栏面板（单文件 React，无构建步骤）
cordis.patch.yml    # bundle patch（插入 Host 行）
locale/             # meta（标题 / 简介 / 详情文档）
docs/DETAIL.md      # 插件页详情（英文）
docs/DETAIL.zh.md   # 插件页详情（中文）
tests/              # SSR / smoke / preview / 浏览器复现（不随包发布）
```

## 测试

```bash
node tests/smoke.mjs        # Host 半端：存储、生命周期、知识库、persona、模型桥、提炼、对话式待办、文件导入、单条待办调整、回环 API
node tests/render.mjs       # 全部视图的 SSR 渲染断言（React 缺失时跳过）
node tests/preview.mjs && node tests/serve.mjs   # http://127.0.0.1:4173/ 面板预览
node tests/shot.mjs         # Playwright 截图到 tests/shots/
node tests/hub-standin.mjs && node tests/browser-repro.mjs   # 真实浏览器端到端复现
```

## 已知限制

- 知识库只收 Markdown / 纯文本；PDF、DOCX、XLSX、PPTX 的解析与 Wiki 化属于「资料空间」类插件，二者可并存。
- 待办没有传统表单；首页与待办页都提供对话式输入框添加或修改待办，也可以在会话里让 Agent 创建，或在待办页工具栏导入文件提取待办；点击待办卡片展开后还能对该条输入调整指令（如「延后2天」）。
- 单条待办调整本地支持常见的延后 / 提前与改期、清除字段、优先级、分类、项目、标题、备注、状态及逗号分隔的组合；更自由的说法依赖宿主模型，模型不可用或失败时只给出提示，不改动待办。
- 待办文件导入只读文本文件（`.md` / `.txt` / `.csv` / `.tsv` / `.json`），不支持 PDF / DOCX 等二进制；每批最多 8 个文件、新增 80 条，单文件 80,000 字符、总计 200,000 字符；仅当 Markdown / 文本没有可识别的列表结构时才调用模型兜底。
- 提炼与关于我整理需要可用模型；模型服务不可用时相关视图显示明确降级状态。
- 面板与宿主经回环 HTTP 通信；浏览器 profile 与桌面 profile 共享 vault，但各自绑定自己的端口。

## 卸载

在 DSH 插件页停用或移除本插件即可。数据目录不会被自动删除；如需清理请手动删除 `<vaultDir>`。

## 许可

MIT，见 [LICENSE](LICENSE)。