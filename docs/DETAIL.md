# Personal hub sidebar

Personal hub adds a **个人中心** tab to the right sidebar of a session. The panel is a personal archive over one local vault, triaged by three phone-style bottom tabs: **首页** (a whole-life overview), **事项** (one todo list through four lenses), and **记忆** (knowledge base, cross-conversation recall, and the about-me persona) — plus twelve agent tools. The long-term direction is a personal Jarvis: the place where the agent learns who you are, keeps your history, and manages your things; a hub for external apps and smart-home integrations is planned on top of the same vault.

## Usage

1. Open the right sidebar in a session with the expand button in the conversation header, then pick the **个人中心** entry box. The panel opens on **首页**, and its header follows the active bottom tab (首页 / 事项 / 记忆) instead of repeating the host tab name. The three tabs sit at the bottom edge, phone-app style, one inline glyph each.
2. **首页** is the overview: today's open count with the due and overdue split, the completion rate, four stat cards (未完成 / 进行中 / 已完成 / 逾期), the **关于我** card (your persona preview; one tap opens the editor in 记忆), the **最近记忆** list (the three latest knowledge entries — tapping one opens it in 记忆, and 查看全部记忆 switches to the knowledge tab), then an in-progress focus list with one-click 执行, a 7-day completion trend, the next due items, and the project and category chips. Everything drills down — stats open the matching filter in 事项, the overdue stat opens the gantt, upcoming rows open that exact todo in the list, and chips search by that value.
3. **事项 · 列表** is a single list ordered by time: 已逾期 / 今天 / 明天 / 本周内 / 以后 / 无截止 buckets, a 未完成 / 全部 / 已完成 switch, and search over title, category, project, and notes. Grouping is a first-class control — by time, project, category, priority, status, or none — with the no-project / no-category bucket last; click a group header to collapse that section (each grouping mode remembers its own collapsed sections). A card shows the check circle, title, and one meta line (due · project · category chip · priority). Clicking a card expands its notes and lifecycle actions; 执行 stays on the right edge.
4. **事项 · 日历** has two separate modes on one screen. **月** is an Apple-style month grid where every day cell samples that day's items as colored chips (up to two, then +n) instead of bare dots, with today in a filled pill and the selected day ringed; clicking a leading/trailing cell follows it into the neighbouring month. **周** shows a seven-day strip (weekday, date, event dots) over the selected day's agenda, and paging weeks keeps the same weekday selected. Closing the day detail or switching modes keeps the cursor anchored to the day you were looking at.
5. **事项 · 甘特图** plots the weeks around today — one week of history plus three ahead, or eight weeks total — with a weekly grid, a today line, and the legend underneath. Every bar runs from creation to due (or to completion when done), and an open item past its due date gets a red overdue segment. Labels stay pinned while the chart scrolls horizontally; click a row to open that todo in the list.
6. **事项 · 报告** builds a deterministic summary from the todo store — this is how work-category todos become a weekly report without asking a model. Switch 周报 / 月报 / 年报, page periods with ‹ ›, and narrow the scope to one category or one project. It shows 完成 / 新增 / 到期未完成 / 逾期 / 未完成 counts, one group per category (or per project when a category is scoped) with completed and open items, a 关注 list of high-priority open items, and 会话摘记 when conversation digests were saved in that period. **保存 Markdown** writes `reports/<period>.md` (scope-suffixed so two scopes never overwrite each other), **交给 Agent** fills the Markdown plus polish instructions into the composer, and the 已保存的报告 list opens any saved file inline.
7. **记忆 · 知识库** lists knowledge entries (title, tags, updated date) and expands one inline to show its Markdown body with 编辑 / 填入会话 / 删除. The toolbar searches title, body, and tags, tag chips filter the list, and **新建** opens an inline form (title, comma-separated tags, Markdown body).
8. **记忆 · 对话** lists the profile's prior conversations newest first; typing searches them full-text and each hit shows its strongest snippet. Opening a conversation shows a bounded transcript with a local excerpt, plus 存为知识 (saves the excerpt as a `session:<id>`-sourced entry), 让 Agent 总结 (fills the transcript plus digest instructions into the composer), and 填入会话 (fills the transcript for reference).
9. **记忆 · 关于我** edits the persona document: the hint names `persona.md`, the textarea loads the saved content, and **保存关于我** stays disabled until the draft differs — saving writes through `PUT /api/hub/persona`. **让 Agent 帮我整理** fills a prompt that has the agent re-read `hub_persona_read`, the knowledge base, and session history, then rewrite the persona with `hub_persona_update`.
10. Create items from the conversation: say "提醒我明天下午三点…" and the agent calls `hub_todo_add`, extracting title, category, project, priority, due, and notes from that single sentence. The panel has no todo add form of its own (knowledge entries do have one).
11. Click **执行** to hand an item to the agent. The panel fills a structured prompt into the current conversation input — todo ID, title, project, priority, due time, notes, and the statement that this is an existing todo — and advances a pending item to 进行中. The agent continues the task and calls `hub_todo_update` to write the final status back, so the panel reflects the outcome on its next poll.
12. Ask "我有哪些待办", "生活项目还有哪些没做", "我们之前研究过什么", "存到知识库", "我是什么样的人", or "总结一下这周" and the agent uses the matching tool — `hub_todo_list` (status / category / project / keyword), `hub_kb_search` / `hub_kb_list` / `hub_kb_add` / `hub_kb_remove`, `hub_session_search` / `hub_session_read`, `hub_report_generate`, or `hub_persona_read` / `hub_persona_update`.

## Knowledge base and retrieval

- Entries live in `knowledge.json` as `{ id, title, body, tags, source, createdAt, updatedAt }`. Writes are atomic (temp file + rename) and serialized through one queue, so concurrent tool and panel mutations cannot interleave.
- Search is local and offline: bodies are split into ~650-character chunks, text is tokenized into ASCII words plus overlapping CJK bigrams, and chunks are ranked with BM25 (k1 = 1.2, b = 0.75) with a title-hit bonus. The panel shows the best chunk per entry with a snippet; no embedding service or network call is involved.
- Conversation digests are ordinary entries whose `source` is `session:<id>`; the report's 会话摘记 section is built from that marker.

## Conversations across sessions

The host's `sessionQuery` service (`ctx.sessionQuery`, the SQLite FTS5 backend mounted by the web and desktop surfaces) provides the conversation list, full-text search, and transcript reads. The plugin takes it lazily through `ctx.get('sessionQuery')` instead of declaring it as an inject, so an older host simply reports `available: false` and the 记忆 > 对话 mode shows a fallback note instead of failing the panel. Transcripts are bounded: the opening and the most recent messages are kept, each message is truncated, and the whole transcript is capped — enough for a digest, never a full replay.

## Persona

`persona.md` in the vault is the about-me document — a plain Markdown self-introduction the agent reads to understand the user. It is a first-class store next to `knowledge.json`: the panel reads it with `GET /api/hub/persona` and saves it with `PUT /api/hub/persona` (the knowledge store owns the file, with the same body-size limit and atomic write), the home card and the memory editor render the same document, and two agent tools — `hub_persona_read` and `hub_persona_update` — let the model read and rewrite it. An empty document is reported to the agent as such, with a hint to ask the user for a self-introduction first. The persona joins the knowledge base and the conversation recall under the same 记忆 tab: everything the agent needs to know about you lives in one place.

## Reports

`report.js` resolves one half-open period (a Monday-based ISO week, a calendar month, or a calendar year), filters the store by the chosen category/project scope, and aggregates counts and item lists deterministically. Nothing consults a model: the numbers and Markdown are reproducible from `todos.json`, and "交给 Agent" is the only step that involves one.

## Lifecycle

待办 (pending) → 进行中 (in_progress) → 已完成 (done) / 已取消 (canceled). **开始** and **暂停** move between pending and in_progress, the check circle finishes or reopens, **取消** ends an item, and **恢复** reopens it. Canceled items stay visible under 全部 and are excluded from the calendar and gantt. A category (工作/生活/学习…) is orthogonal to a project: the category names the life area, the project names the concrete effort.

## Data flow

- **Host half (`index.js`)** owns the vault: `todos.json` is the source of truth (atomic temp-file + rename on every write) and `TODO.md` is regenerated as a human-readable mirror after each mutation, with in-progress items marked. A first run with an existing `TODO.md` imports its `- [ ]` / `- [x]` lines.
- **Knowledge (`knowledge-store.js`)** keeps `knowledge.json` beside the todo store and serves CRUD plus the BM25 search described above. The same store owns `persona.md` (get/save with validation) and reports both paths through its `info()` payload.
- **Sessions (`session-bridge.js`)** wraps the host `sessionQuery` service: recent list (subagent sessions excluded), full-text search, and one bounded transcript read. It resolves titles in batches and caches them in the panel process.
- **Reports (`report.js`)** builds the period payload and writes `reports/*.md`; the same module backs the panel, the API, and `hub_report_generate`, so all three agree on a period.
- **Local API (`todo-api.js`)** serves `GET/POST /api/hub/todos` (with `status`, `category`, `project`, and `keyword` filters), `PATCH/DELETE /api/hub/todos/:id`, `GET/POST /api/hub/knowledge`, `GET /api/hub/knowledge/search`, `PATCH/DELETE /api/hub/knowledge/:id`, `GET/PUT /api/hub/persona`, `GET /api/hub/sessions` (and `/:id`), `GET /api/hub/reports`, `GET /api/hub/reports/preview`, `GET /api/hub/reports/file`, `GET /api/hub/info`, and `GET /api/hub/ping` on `127.0.0.1` starting at port 37891 (the next free port in a 10-port window is used when one is taken). CORS is open so the web surface can call it across loopback origins.
- **Client half (`client.js`)** polls `GET /api/hub/todos?status=all` every 4 seconds while visible and derives all four 事项 lenses from that one list; knowledge loads on 首页 (a three-entry peek) and on 记忆 > 知识库, persona loads on 首页 and 记忆 > 关于我, conversations load on 记忆 > 对话, and reports only while 事项 > 报告 is mounted (200 ms debounce on the search boxes).
- **Agent tools** — `hub_todo_add`, `hub_todo_list`, `hub_todo_update`, `hub_kb_add`, `hub_kb_search`, `hub_kb_list`, `hub_kb_remove`, `hub_session_search`, `hub_session_read`, `hub_report_generate`, `hub_persona_read`, and `hub_persona_update` (in `hub-tools.js`) — operate on the same stores, so the panel and the model always see one vault.
- **Execution loop**: **执行** (and 填入会话 / 让 Agent 总结 / 交给 Agent) appends the generated prompt to the session composer draft (`requestDraftInitialization(..., { whenDraftExists: 'append' })`), keeping the user's own draft text, then advances the todo to 进行中; the agent writes the status back through `hub_todo_update`.

## Configuration

Defaults: `vaultDir = ~/dsh-vault`, `port = 37891`. Override them in the profile's `cordis.patch.yml` on the plugin row:

```yaml
- id: sidepanel
  name: "@local/sidepanel"
  config:
    vaultDir: "C:/Users/me/my-vault"
    port: 37901
```

## Verification

- `node tests/smoke.mjs` exercises the host half: legacy import, add/update/remove, every lifecycle transition, exact status and keyword filters, category storage/filtering/update, the markdown mirror, knowledge add/search/update plus its JSON snapshot, the persona store roundtrip and its non-string rejection, and the loopback API — todos CRUD and CORS, category filters, knowledge CRUD and search, persona read/save/roundtrip/rejection, report preview/save/list/file plus path-traversal rejection and scoped reports, session degradation (503 / `available: false`), and the info paths (including `personaPath`).
- `node tests/render.mjs` renders every view from `client.js` with a stubbed host and sample data — 首页, 事项 in list/collapsed/project/category/detail states, calendar in month and week modes, gantt, 记忆 in knowledge (list, expanded, form, conversations list, conversation detail) and persona states, and reports in week and month periods — which catches view-builder crashes without starting dsh. It borrows React from the local harness and skips when React is absent (`DSH_REACT_DIR` / `DSH_REACT_DOM_DIR` override the lookup).
- `node tests/preview.mjs && node tests/serve.mjs` renders the same component into `tests/preview.html` and serves it on `http://127.0.0.1:4173/` for a visual design review at sidebar width, outside dsh. Panels cover 17 states: 首页, the 事项 list in collapsed/project/category/detail states, month and week calendars, the gantt, knowledge (list, expanded, new-entry form), conversations (list, detail), 关于我, and week/month reports.
- `node tests/shot.mjs` screenshots each preview panel into `tests/shots/` with a local Playwright install (borrowed from the harness pnpm store; `DSH_PLAYWRIGHT_DIR` / `DSH_CHROME_PATH` override the lookup), which is how the calendar and list cells were reviewed at 420×800.

## Limitations

- The panel talks to the host over loopback HTTP; a browser profile and a desktop profile share the vault but each binds its own port.
- Reminders are visual for now: overdue highlighting in every view plus the badge tooltip. Proactive notifications are not sent yet.
- The gantt window is the weeks around today (one back, three ahead, or seven ahead); items entirely outside that window are not drawn.
- Retrieval is lexical (BM25 over CJK bigrams), not semantic; it is fast and offline, but a question phrased with unrelated vocabulary will not find a paraphrase.
- Conversation recall depends on the host mounting `sessionQuery`; when it is absent the 记忆 > 对话 mode and the two session tools report that clearly instead of failing.
- The persona is a single Markdown document: no versioning and no per-section structure; the vault's own file backups are the only history.
- Reports aggregate from `todos.json` only; the knowledge section lists conversation digests saved in the period, but report prose quality depends on the user asking the agent to polish it.
- The agent-facing store is the plugin's personal vault; the session-scoped `todo_write` projection shown by the composer dock stays a separate list.
- The hub is local-only for now: connecting other apps and smart-home devices is planned on top of the same vault, not implemented yet.