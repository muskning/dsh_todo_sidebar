/**
 * Standalone host-half smoke test: `node tests/smoke.mjs`.
 *
 * Exercises the store (legacy import, add/update/remove, Markdown mirror) and
 * the loopback API (create/patch/delete, CORS, error statuses) against a
 * throwaway vault — no dsh host needed.
 */

import { promises as fs } from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { TodoStore, formatLocal } from '../todo-store.js'
import { createHubApi } from '../todo-api.js'

let failures = 0
function check(label, ok, detail) {
  if (ok) {
    console.log(`PASS ${label}`)
    return
  }
  failures += 1
  console.log(`FAIL ${label}${detail === undefined ? '' : `: ${detail}`}`)
}

const root = path.join(os.tmpdir(), `dsh-todo-smoke-${Date.now()}`)
const vault = path.join(root, 'vault')
await fs.mkdir(vault, { recursive: true })
await fs.writeFile(path.join(vault, 'TODO.md'), '# 旧清单\n\n- [ ] 旧待办一\n- [x] **旧待办二**\n')

const store = new TodoStore(vault)
await store.init()
const imported = await store.list({ status: 'all' })
check('legacy TODO.md import', imported.length === 2 && imported.some(item => item.title === '旧待办二' && item.status === 'done'), JSON.stringify(imported))

const added = await store.add({ title: '买牛奶', priority: 'high', dueAt: '2026-12-15T09:00:00+08:00', project: '生活', notes: '低脂' })
check('add', added.id.startsWith('todo-') && added.status === 'pending' && added.dueAt !== null, JSON.stringify(added))

const active = await store.list({ status: 'active' })
check('active filter', active.length === 2 && active.every(item => item.status !== 'done'), JSON.stringify(active))

const updated = await store.update('牛奶', { status: 'done' })
check('update by keyword', updated.status === 'done' && updated.completedAt !== null, JSON.stringify(updated))

const reopened = await store.update(added.id, { status: 'pending' })
check('update by id', reopened.status === 'pending' && reopened.completedAt === null, JSON.stringify(reopened))

const started = await store.update(added.id, { status: 'in_progress' })
check('lifecycle in_progress', started.status === 'in_progress' && started.completedAt === null, JSON.stringify(started))

const inProgressList = await store.list({ status: 'in_progress' })
check('exact status filter', inProgressList.length === 1 && inProgressList[0].id === added.id, JSON.stringify(inProgressList))

const canceledTodo = await store.update(added.id, { status: 'canceled' })
check('lifecycle canceled', canceledTodo.status === 'canceled', JSON.stringify(canceledTodo))

const restored = await store.update(added.id, { status: 'pending' })
check('lifecycle restore', restored.status === 'pending', JSON.stringify(restored))

await store.add({ title: '旧待办一甲' })
let ambiguous = false
try {
  await store.update('旧待办一', { notes: 'x' })
} catch (error) {
  ambiguous = error.name === 'TodoAmbiguousError' && Array.isArray(error.titles)
}
check('ambiguous keyword guard', ambiguous)

const byKeyword = await store.list({ status: 'all', keyword: '牛奶' })
check('keyword search', byKeyword.length === 1 && byKeyword[0].id === added.id, JSON.stringify(byKeyword))

const removed = await store.remove(added.id)
const afterRemove = await store.list({ status: 'all' })
check('remove', removed.id === added.id && afterRemove.every(item => item.id !== added.id))

const json = JSON.parse(await fs.readFile(path.join(vault, 'todos.json'), 'utf8'))
check('todos.json snapshot shape', json.version === 1 && Array.isArray(json.items))
const md = await fs.readFile(path.join(vault, 'TODO.md'), 'utf8')
check('TODO.md mirror regenerated', !md.includes('买牛奶') && md.includes('旧待办一') && md.includes('共 '), md)
check('formatLocal', formatLocal('2026-12-15T01:00:00Z').length === 16, formatLocal('2026-12-15T01:00:00Z'))

const api = createHubApi({ store, port: 38931 })
const port = await api.start()
const base = `http://127.0.0.1:${port}/api/hub`
check('api ping identity', (await (await fetch(`${base}/ping`)).json()).app === 'dsh-todo-sidebar')

const created = await (await fetch(`${base}/todos`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'API 待办', priority: 'low' }),
})).json()
check('api create', created.ok === true && created.todo.title === 'API 待办' && created.counts.active >= 1, JSON.stringify(created))

const startedApi = await (await fetch(`${base}/todos/${encodeURIComponent(created.todo.id)}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ status: 'in_progress' }),
})).json()
check('api patch to in_progress', startedApi.todo.status === 'in_progress' && startedApi.counts.inProgress >= 1, JSON.stringify(startedApi))

const searched = await (await fetch(`${base}/todos?status=all&keyword=${encodeURIComponent('旧待办一')}`)).json()
check('api keyword filter', searched.items.length === 2 && searched.items.every(item => item.title.includes('旧待办一')), JSON.stringify(searched))

const patched = await (await fetch(`${base}/todos/${encodeURIComponent(created.todo.id)}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ status: 'done' }),
})).json()
check('api patch', patched.todo.status === 'done', JSON.stringify(patched))

const preflight = await fetch(`${base}/todos`, { method: 'OPTIONS' })
check('api CORS preflight', preflight.status === 204 && preflight.headers.get('access-control-allow-origin') === '*', String(preflight.status))

check('api invalid filter is 400', (await fetch(`${base}/todos?status=nope`)).status === 400)
check('api missing id is 404', (await fetch(`${base}/todos/does-not-exist`, { method: 'DELETE' })).status === 404)
const deleted = await (await fetch(`${base}/todos/${encodeURIComponent(created.todo.id)}`, { method: 'DELETE' })).json()
check('api delete', deleted.ok === true, JSON.stringify(deleted))

await api.close()
await fs.rm(root, { recursive: true, force: true })
console.log(failures === 0 ? 'DONE all passed' : `DONE ${failures} failure(s)`)
process.exitCode = failures === 0 ? 0 : 1