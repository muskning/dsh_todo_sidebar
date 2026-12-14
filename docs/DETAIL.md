# Personal todo sidebar

Personal todo sidebar adds a **个人待办** entry to the right sidebar of a session and registers three agent tools over one local todo vault.

## Usage

1. Open the right sidebar in a session with the expand button in the conversation header.
2. On the guide page, pick the **个人待办** entry box.
3. The panel lists the personal todos: tick a checkbox to finish or reopen an item, type a title and press Enter (or click **添加**) to create one, filter by 未完成 / 全部 / 已完成, and click **执行** to fill the item into the current conversation's input box.
4. Ask the agent things like "提醒我明天下午三点…" and it calls `hub_todo_add`; ask "我有哪些待办" and it calls `hub_todo_list`.

## Data flow

- **Host half (`index.js`)** owns the vault: `todos.json` is the source of truth (atomic temp-file + rename on every write) and `TODO.md` is regenerated as a human-readable mirror after each mutation. A first run with an existing `TODO.md` imports its `- [ ]` / `- [x]` lines.
- **Local API (`todo-api.js`)** serves `GET/POST /api/hub/todos`, `PATCH/DELETE /api/hub/todos/:id`, `GET /api/hub/info`, and `GET /api/hub/ping` on `127.0.0.1` starting at port 37891 (the next free port in a 10-port window is used when one is taken). CORS is open so the web surface can call it across loopback origins.
- **Client half (`client.js`)** registers one right-sidebar tab type and probes the same port window, polls the list every 4 seconds while visible, and renders with host theme tokens.
- **Agent tools** `hub_todo_add`, `hub_todo_list`, and `hub_todo_update` operate on the same store, so panel and model always see one list.
- **Fill into conversation**: the panel asks the client `sessions` service for the tab's session binding and appends the prompt to that session's composer draft (`whenDraftExists: 'append'`), leaving the final send to the user.

## Configuration

Defaults: `vaultDir = ~/dsh-vault`, `port = 37891`. Override them in the profile's `cordis.patch.yml` on the plugin row:

```yaml
- id: sidepanel
  name: "@local/sidepanel"
  config:
    vaultDir: "C:/Users/me/my-vault"
    port: 37901
```

## Limitations

- The panel talks to the Host over loopback HTTP; a browser profile and a desktop profile share the vault but each binds its own port.
- The agent-facing store is the plugin's personal vault; the session-scoped `todo_write` projection shown by the composer dock stays a separate list.