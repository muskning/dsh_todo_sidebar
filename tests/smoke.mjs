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
import { KnowledgeStore } from '../knowledge-store.js'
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

/* ------------------------------- categories ------------------------------- */

const categorized = await store.add({ title: '分类测试', category: '学习' })
check('category stored', categorized.category === '学习', JSON.stringify(categorized))
const byCategory = await store.list({ status: 'all', category: '学习' })
check('category filter', byCategory.length === 1 && byCategory[0].id === categorized.id, JSON.stringify(byCategory))
const recategorized = await store.update(categorized.id, { category: '工作' })
check('category update', recategorized.category === '工作', JSON.stringify(recategorized))
const byKeywordCategory = await store.list({ status: 'all', keyword: '工作' })
check('keyword covers category', byKeywordCategory.some(item => item.id === categorized.id))

/* ----------------------------- knowledge base ----------------------------- */

const knowledge = new KnowledgeStore(vault)
await knowledge.init()
const kbEntry = await knowledge.add({ title: '插件端口约定', body: '回环 API 从 37891 开始扫十个端口，浏览器探测 ping 确认身份。', tags: ['插件'] })
check('kb add', kbEntry.id.startsWith('kb-') && kbEntry.tags.length === 1, JSON.stringify(kbEntry))
const kbHit = await knowledge.search({ query: '端口' })
check('kb bm25 search', kbHit.length === 1 && kbHit[0].id === kbEntry.id && kbHit[0].snippet.length > 0, JSON.stringify(kbHit))
const kbUpdated = await knowledge.update('插件端口', { body: '更新后的正文：37891 起十个端口。', tags: ['插件', 'API'] })
check('kb update by keyword', kbUpdated.tags.length === 2, JSON.stringify(kbUpdated))
check('kb json snapshot', Array.isArray(JSON.parse(await fs.readFile(path.join(vault, 'knowledge.json'), 'utf8')).items))
const personaSaved = await knowledge.savePersona('# 关于我\n\n- 独立开发者，偏好中文。\n')
const personaRead = await knowledge.getPersona()
check('kb persona roundtrip', personaSaved.path.endsWith('persona.md') && personaRead.content.includes('独立开发者'), JSON.stringify(personaRead))
let personaRejected = false
try {
  await knowledge.savePersona(42)
} catch (error) {
  personaRejected = error.name === 'KnowledgeInputError'
}
check('kb persona rejects non-string', personaRejected)

/* ----------------------------- report helpers ----------------------------- */

const api = createHubApi({ store, knowledge, port: 38931 })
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

/* ------------------------------- categories ------------------------------- */

const createdCat = await (await fetch(`${base}/todos`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'API 分类待办', category: '学习' }),
})).json()
check('api category create', createdCat.todo.category === '学习', JSON.stringify(createdCat))
const catFiltered = await (await fetch(`${base}/todos?status=all&category=${encodeURIComponent('学习')}`)).json()
check('api category filter', catFiltered.items.length === 1 && catFiltered.items[0].id === createdCat.todo.id, JSON.stringify(catFiltered))

/* ------------------------------ knowledge API ------------------------------ */

const kbCreated = await (await fetch(`${base}/knowledge`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'API 知识', body: '报告按月生成 Markdown。', tags: ['报告'] }),
})).json()
check('api kb create', kbCreated.ok === true && kbCreated.entry.title === 'API 知识', JSON.stringify(kbCreated))
const kbList = await (await fetch(`${base}/knowledge`)).json()
check('api kb list shape', kbList.ok === true && Array.isArray(kbList.items) && kbList.tags.some(tag => tag.tag === '报告'), JSON.stringify(kbList.tags))
const kbSearch = await (await fetch(`${base}/knowledge/search?q=${encodeURIComponent('Markdown')}`)).json()
check('api kb search', kbSearch.items.length === 1 && kbSearch.items[0].title === 'API 知识', JSON.stringify(kbSearch))
const kbPatched = await (await fetch(`${base}/knowledge/${encodeURIComponent(kbCreated.entry.id)}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ tags: ['报告', '月度'] }),
})).json()
check('api kb patch', kbPatched.entry.tags.length === 2, JSON.stringify(kbPatched))
check('api kb missing is 404', (await fetch(`${base}/knowledge/nope`, { method: 'DELETE' })).status === 404)
const kbDeleted = await (await fetch(`${base}/knowledge/${encodeURIComponent(kbCreated.entry.id)}`, { method: 'DELETE' })).json()
check('api kb delete', kbDeleted.ok === true, JSON.stringify(kbDeleted))

/* ------------------------------- persona API ------------------------------- */

const personaGet = await (await fetch(`${base}/persona`)).json()
check('api persona read', personaGet.ok === true && personaGet.content.includes('独立开发者') && personaGet.path.endsWith('persona.md'), JSON.stringify(personaGet))
const personaPut = await (await fetch(`${base}/persona`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ content: '# 关于我\n\n我是测试用户。\n' }),
})).json()
check('api persona save', personaPut.ok === true, JSON.stringify(personaPut))
check('api persona roundtrip', (await (await fetch(`${base}/persona`)).json()).content.includes('测试用户'))
check('api persona rejects non-string', (await fetch(`${base}/persona`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ content: 42 }),
})).status === 400)

/* ------------------------------- reports API ------------------------------- */

const preview = await (await fetch(`${base}/reports/preview?range=week&offset=0`)).json()
check('api report preview', preview.ok === true && preview.report.range === 'week' && Array.isArray(preview.report.groups), JSON.stringify(preview.report?.stats))
const saved = await (await fetch(`${base}/reports`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ range: 'week', offset: 0 }),
})).json()
check('api report save', saved.ok === true && saved.saved.name.endsWith('.md'), JSON.stringify(saved.saved))
const reportList = await (await fetch(`${base}/reports`)).json()
check('api report list', reportList.items.some(item => item.name === saved.saved.name), JSON.stringify(reportList))
const reportFile = await (await fetch(`${base}/reports/file?name=${encodeURIComponent(saved.saved.name)}`)).json()
check('api report file', reportFile.content.includes('总结'), String(reportFile.content).slice(0, 80))
check('api report file traversal is 400', (await fetch(`${base}/reports/file?name=..%2Fevil.md`)).status === 400)
const scoped = await (await fetch(`${base}/reports/preview?range=month&category=${encodeURIComponent('工作')}`)).json()
check('api report scoped', scoped.ok === true && scoped.report.scope.category === '工作' && scoped.report.dimension === 'project', JSON.stringify(scoped.report?.scope))

/* --------------------------- session degradation --------------------------- */

const sessionsFallback = await (await fetch(`${base}/sessions`)).json()
check('api sessions degrade', sessionsFallback.ok === true && sessionsFallback.available === false, JSON.stringify(sessionsFallback))
check('api session detail is 503', (await fetch(`${base}/sessions/whatever`)).status === 503)
const info = await (await fetch(`${base}/info`)).json()
check('api info paths', typeof info.knowledgePath === 'string' && typeof info.personaPath === 'string' && typeof info.reportsDir === 'string', JSON.stringify(info))

await api.close()
await fs.rm(root, { recursive: true, force: true })
console.log(failures === 0 ? 'DONE all passed' : `DONE ${failures} failure(s)`)
process.exitCode = failures === 0 ? 0 : 1