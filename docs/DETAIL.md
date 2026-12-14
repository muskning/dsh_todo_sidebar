# Personal todo app sidebar

Personal hub adds a **个人中心** tab to the right sidebar of a session. The panel inside is a complete **待办** app — a dashboard, one time-ordered list, a month/week calendar, and a gantt over one local vault — plus three agent tools.

## Usage

1. Open the right sidebar in a session with the expand button in the conversation header.
2. On the guide page, pick the **个人中心** entry box; the **待办** panel opens on its **概览** dashboard.
3. **概览** is the summary screen: today's open count with the due and overdue split, completion rate, four stat cards (未完成 / 进行中 / 已完成 / 逾期), an in-progress focus list with one-click 执行, a 7-day completion trend, the next due items, and project distribution. Every number drills down — stats open the matching filter, the overdue stat opens the gantt, upcoming rows open that exact todo in the list, and project chips search by project.
4. **待办** is a single list ordered by time: 已逾期 / 今天 / 明天 / 本周内 / 以后 / 无截止 buckets, a 未完成 / 全部 / 已完成 switch, and search over title, project, and notes. Grouping is a first-class control — by time, project, priority, status, or none — with the no-project bucket last; click a group header to collapse that section (each grouping mode remembers its own collapsed sections). A card shows the check circle, title, and one meta line (due · project · priority). Clicking a card expands its notes and lifecycle actions; 执行 stays on the right edge.
5. **日历** has two separate modes on one screen. **月** is an Apple-style month grid where every day cell samples that day's items as colored chips (up to two, then +n) instead of bare dots, with today in a filled pill and the selected day ringed; clicking a leading/trailing cell follows it into the neighbouring month. **周** shows a seven-day strip (weekday, date, event dots) over the selected day's agenda, and paging weeks keeps the same weekday selected. Closing the day detail or switching modes keeps the cursor anchored to the day you were looking at.
6. **甘特图** plots the weeks around today — one week of history plus three ahead, or eight weeks total — with a weekly grid, a today line, and the legend underneath. Every bar runs from creation to due (or to completion when done), and an open item past its due date gets a red overdue segment. Labels stay pinned while the chart scrolls horizontally; click a row to open that todo in the list.
7. Create items from the conversation: say "提醒我明天下午三点…" and the agent calls `hub_todo_add`, extracting title, project, priority, due, and notes from that single sentence. The panel has no add form of its own.
8. Click **执行** to hand an item to the agent. The panel fills a structured prompt into the current conversation input — todo ID, title, project, priority, due time, notes, and the statement that this is an existing todo — and advances a pending item to 进行中. The agent continues the task and calls `hub_todo_update` to write the final status back, so the panel reflects the outcome on its next poll.
9. Ask "我有哪些待办", "生活项目还有哪些没做", or "找一下牛奶" and the agent calls `hub_todo_list` with status / project / keyword filters.

## Lifecycle

待办 (pending) → 进行中 (in_progress) → 已完成 (done) / 已取消 (canceled). **开始** and **暂停** move between pending and in_progress, the check circle finishes or reopens, **取消** ends an item, and **恢复** reopens it. Canceled items stay visible under 全部 and are excluded from the calendar and gantt.

## Data flow

- **Host half (`index.js`)** owns the vault: `todos.json` is the source of truth (atomic temp-file + rename on every write) and `TODO.md` is regenerated as a human-readable mirror after each mutation, with in-progress items marked. A first run with an existing `TODO.md` imports its `- [ ]` / `- [x]` lines.
- **Local API (`todo-api.js`)** serves `GET/POST /api/hub/todos` (with `status`, `project`, and `keyword` filters), `PATCH/DELETE /api/hub/todos/:id`, `GET /api/hub/info`, and `GET /api/hub/ping` on `127.0.0.1` starting at port 37891 (the next free port in a 10-port window is used when one is taken). CORS is open so the web surface can call it across loopback origins.
- **Client half (`client.js`)** polls `GET /api/hub/todos?status=all` every 4 seconds while visible and derives all four views — dashboard numbers, list buckets, calendar cells, and gantt bars — from that one list.
- **Agent tools** `hub_todo_add`, `hub_todo_list` (status / project / keyword), and `hub_todo_update` operate on the same store, so the panel and the model always see one list and one lifecycle.
- **Execution loop**: **执行** appends the structured prompt to the session composer draft (`requestDraftInitialization(..., { whenDraftExists: 'append' })`), keeping the user's own draft text, then advances the todo to 进行中; the agent writes the status back through `hub_todo_update`.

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

- `node tests/smoke.mjs` exercises the host half: legacy import, add/update/remove, every lifecycle transition, exact status and keyword filters, the markdown mirror, and the loopback API.
- `node tests/render.mjs` renders every view from `client.js` with a stubbed host and sample todos — overview, list in time/project grouping, calendar in month and week modes, and gantt — which catches view-builder crashes without starting dsh. It borrows React from the local harness and skips when React is absent (`DSH_REACT_DIR` / `DSH_REACT_DOM_DIR` override the lookup).
- `node tests/preview.mjs && node tests/serve.mjs` renders the same component into `tests/preview.html` and serves it on `http://127.0.0.1:4173/` for a visual design review at sidebar width, outside dsh. Panels cover the collapsed-group, expanded-card, and week-calendar states.
- `node tests/shot.mjs` screenshots each preview panel into `tests/shots/` with a local Playwright install (borrowed from the harness pnpm store; `DSH_PLAYWRIGHT_DIR` / `DSH_CHROME_PATH` override the lookup), which is how the calendar and list cells were reviewed at 380×760.

## Limitations

- The panel talks to the host over loopback HTTP; a browser profile and a desktop profile share the vault but each binds its own port.
- Reminders are visual for now: overdue highlighting in every view plus the badge tooltip. Proactive notifications are not sent yet.
- The gantt window is the weeks around today (one back, three ahead, or seven ahead); items entirely outside that window are not drawn.
- The agent-facing store is the plugin's personal vault; the session-scoped `todo_write` projection shown by the composer dock stays a separate list.