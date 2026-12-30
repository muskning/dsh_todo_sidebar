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
import { TodoInputError, TodoNotFoundError, TodoStore, formatLocal } from '../todo-store.js'
import { KnowledgeStore } from '../knowledge-store.js'
import { createHubApi } from '../todo-api.js'
import { createLlmBridge, parseJsonLoosely } from '../llm-bridge.js'
import { createMemoryDistiller } from '../extract.js'
import { createPersonaAuto } from '../persona-auto.js'
import { createTodoChat } from '../todo-chat.js'
import { createTodoImporter, extractTodosFromFile } from '../todo-import.js'
import { createTodoAdjuster } from '../todo-adjust.js'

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
/* Documents (user) and distilled notes (auto) are two lists over one store. */
const kbAuto = await knowledge.add({ title: '自动记忆条目', body: '从对话提炼的结论。', tags: ['记忆'], status: 'auto' })
const kbUserList = await knowledge.list({ status: 'user' })
check('kb status filter user', kbUserList.length === 1 && kbUserList.every(item => item.status === 'user'), JSON.stringify(kbUserList.map(item => item.id)))
const kbAutoList = await knowledge.list({ status: 'auto' })
check('kb status filter auto', kbAutoList.length === 1 && kbAutoList[0].id === kbAuto.id, JSON.stringify(kbAutoList.map(item => item.id)))
const kbUserTags = await knowledge.tags({ status: 'user' })
check('kb tag status filter', kbUserTags.length > 0 && kbUserTags.every(entry => entry.tag !== '记忆'), JSON.stringify(kbUserTags))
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
/* No limit param: the route default (200) must apply, not 0/1. */
check('api kb list defaults to full list', kbList.items.length === 3 && kbList.counts.entries === 3, JSON.stringify({ items: kbList.items.length, counts: kbList.counts }))
const kbAutoApi = await (await fetch(`${base}/knowledge?status=auto`)).json()
check('api kb status filter', kbAutoApi.items.length === 1 && kbAutoApi.items[0].status === 'auto' && kbAutoApi.tags.every(tag => tag.tag !== '报告'), JSON.stringify(kbAutoApi.tags))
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

/* --------------------- memory distiller and auto persona --------------------- */

check('llm parse fenced json', parseJsonLoosely('```json\n{"a":1}\n```').a === 1)
const streamCalls = []
const fakeLlm = {
  listProviders: () => [{ id: 'fake' }],
  listModels: () => [{ id: 'fake-model' }],
  stream(options) {
    streamCalls.push(options)
    return (async function* generate() {
      yield { type: 'text-delta', text: '{"memories":[]}' }
    })()
  },
}
const bridge = createLlmBridge({ get: name => (name === 'llm' ? fakeLlm : undefined) })
check('llm bridge auto route', (await bridge.pickRoute()).model === 'fake-model')
check('llm bridge completeJson', (await bridge.completeJson({ system: 's', user: 'u' })).memories.length === 0)
check('llm bridge request shape', streamCalls.length === 1 && streamCalls[0].provider === 'fake' && streamCalls[0].messages[0].content[0].text === 'u')

const distillerFiles = [{ id: 'sess-a', group: 'g', file: 'file-a', mtimeMs: 1000, size: 20 }]
let extraSession = false
const fakeSource = {
  available: () => true,
  scan: async () => (extraSession
    ? [...distillerFiles, { id: 'sess-b', group: 'g', file: 'file-b', mtimeMs: 2000, size: 30 }]
    : [...distillerFiles]),
  summaryOf: async (file) => ({
    title: file === 'file-a' ? '偏好讨论' : '发布讨论',
    header: { createdAt: 1766000000000 },
    messages: [{ role: 'user', text: '以后都用中文回答我' }, { role: 'assistant', text: '好的，之后默认中文。' }],
  }),
}
const distillerLlm = {
  available: () => true,
  currentRoute: () => ({ provider: 'fake', model: 'fake-model' }),
  completeJson: async () => ({ memories: [{ title: '默认中文沟通', body: '用户要求以后都用中文回答。', tags: ['偏好'] }] }),
}
const distiller = createMemoryDistiller({ knowledge, llm: distillerLlm, source: fakeSource, vaultDir: vault })
const distillStatus = await distiller.status()
check('distill status pending', distillStatus.available === true && distillStatus.pending === 1, JSON.stringify(distillStatus))
const firstRun = await distiller.run({ limit: 2 })
check('distill first run', firstRun.processed === 1 && firstRun.created === 1, JSON.stringify(firstRun))
const autoEntries = await knowledge.list({ keyword: '默认中文沟通' })
check('distill stores auto entry', autoEntries.length === 1 && autoEntries[0].status === 'auto' && autoEntries[0].sourceSessionId === 'sess-a', JSON.stringify(autoEntries))
const stateFile = JSON.parse(await fs.readFile(path.join(vault, 'memories-state.json'), 'utf8'))
check('distill checkpoint written', stateFile.sessions['sess-a']?.created === 1 && typeof stateFile.lastRunAt === 'string')
extraSession = true
const dedupeRun = await distiller.run({ limit: 2 })
check('distill dedupe and process', dedupeRun.processed === 1 && dedupeRun.created === 0 && dedupeRun.skipped === 1, JSON.stringify(dedupeRun))
check('distill settled', (await distiller.status()).pending === 0)

const personaAuto = createPersonaAuto({
  knowledge,
  store,
  llm: { available: () => true, complete: async () => '- 我是测试用户\n- 关注插件开发与知识整理' },
})
check('persona stale before auto', (await personaAuto.isStale()) === true)
const personaRefresh = await personaAuto.refresh()
check('persona auto refresh stores', personaRefresh.content.includes('测试用户') && (await knowledge.getPersona()).content.includes('插件开发'))
check('persona fresh after refresh', (await personaAuto.isStale()) === false)
await personaAuto.touch({ manual: true })
check('persona touch records meta', typeof (await personaAuto.getMeta())?.generatedAt === 'string')

/* ------------------------ memory and persona API routes ------------------------ */

const wiredApi = createHubApi({ store, knowledge, memories: distiller, persona: personaAuto, port: 38941 })
const wiredPort = await wiredApi.start()
const wiredBase = `http://127.0.0.1:${wiredPort}/api/hub`
const memoryStatusApi = await (await fetch(`${wiredBase}/memories/status`)).json()
check('api memories status', memoryStatusApi.ok === true && memoryStatusApi.available === true && memoryStatusApi.pending === 0, JSON.stringify(memoryStatusApi))
const memoryRunApi = await (await fetch(`${wiredBase}/memories/run`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ limit: 1, wait: true }),
})).json()
check('api memories run wait', memoryRunApi.ok === true && memoryRunApi.processed === 0, JSON.stringify(memoryRunApi))
const personaApi = await (await fetch(`${wiredBase}/persona`)).json()
check('api persona meta', personaApi.ok === true && typeof personaApi.generatedAt === 'string' && personaApi.stale === false, JSON.stringify(personaApi))
const refreshedApi = await (await fetch(`${wiredBase}/persona/refresh`, { method: 'POST' })).json()
check('api persona refresh', refreshedApi.ok === true && refreshedApi.content.includes('测试用户'), JSON.stringify(refreshedApi))
await wiredApi.close()

/* --------------------------- session degradation --------------------------- */

const sessionsFallback = await (await fetch(`${base}/sessions`)).json()
check('api sessions degrade', sessionsFallback.ok === true && sessionsFallback.available === false, JSON.stringify(sessionsFallback))
check('api session detail is 503', (await fetch(`${base}/sessions/whatever`)).status === 503)
const info = await (await fetch(`${base}/info`)).json()
check('api info paths', typeof info.knowledgePath === 'string' && typeof info.personaPath === 'string' && typeof info.reportsDir === 'string', JSON.stringify(info))
const degradedStatus = await (await fetch(`${base}/memories/status`)).json()
check('api memories degrade', degradedStatus.ok === true && degradedStatus.available === false, JSON.stringify(degradedStatus))
check('api memories run unconfigured is 503', (await fetch(`${base}/memories/run`, { method: 'POST' })).status === 503)
check('api persona refresh unconfigured is 503', (await fetch(`${base}/persona/refresh`, { method: 'POST' })).status === 503)
check('api todos chat unconfigured is 503', (await fetch(`${base}/todos/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'hi' }),
})).status === 503)
check('api todos import unconfigured is 503', (await fetch(`${base}/todos/import`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ files: [] }),
})).status === 503)
check('api todos adjust unconfigured is 503', (await fetch(`${base}/todos/anything/adjust`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: '延后2天' }),
})).status === 503)

/* --------------------------- conversational todos --------------------------- */

const chatTarget = await store.add({ title: '聊天要改的待办', priority: 'normal' })
let chatAvailable = true
let chatAnswer = { reply: '', actions: [] }
const chatCalls = []
const chatLlm = {
  available: () => chatAvailable,
  currentRoute: () => ({ provider: 'fake', model: 'fake-model' }),
  completeJson: async (options) => {
    chatCalls.push(options)
    if (typeof chatAnswer === 'function') return chatAnswer(options)
    return chatAnswer
  },
}
const chat = createTodoChat({ store, llm: chatLlm, now: () => Date.parse('2026-12-24T10:00:00+08:00') })
const chatApi = createHubApi({ store, knowledge, chat, port: 38951 })
const chatPort = await chatApi.start()
const chatBase = `http://127.0.0.1:${chatPort}/api/hub`
const postChat = (body) => fetch(`${chatBase}/todos/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
check('api chat rejects empty message', (await postChat({ message: '   ' })).status === 400)

chatAnswer = {
  reply: '已添加「交周报」并把「聊天要改的待办」标为高优先级',
  actions: [
    { op: 'add', title: '交周报', dueAt: '2026-12-25T15:00:00+08:00', priority: 'high', category: '工作', project: '周会', notes: '发给组长' },
    { op: 'update', id: chatTarget.id, priority: 'high', dueAt: '2026-12-26T09:00:00+08:00' },
  ],
}
const chatReply = await (await postChat({
  message: '明天下午三点提醒我交周报，把聊天要改的待办改到周六上午九点并标为高优先级',
  history: [{ role: 'assistant', text: '你好' }, { role: 'system', text: 'ignore' }],
  lang: 'zh',
})).json()
check('api chat add and update', chatReply.ok === true && chatReply.reply.includes('交周报') && chatReply.actions.length === 2 && chatReply.actions[0].op === 'add' && chatReply.actions[1].op === 'update' && chatReply.failures.length === 0, JSON.stringify(chatReply))
const chatAdded = (await store.list({ status: 'all', keyword: '交周报' }))[0]
check('api chat action applied to store', chatAdded?.priority === 'high' && chatAdded?.category === '工作' && chatAdded?.project === '周会' && chatAdded?.notes === '发给组长' && chatAdded?.dueAt === new Date('2026-12-25T15:00:00+08:00').toISOString(), JSON.stringify(chatAdded))
const chatUpdated = (await store.list({ status: 'all', keyword: '聊天要改的待办' }))[0]
check('api chat update applied', chatUpdated?.priority === 'high' && chatUpdated?.dueAt === new Date('2026-12-26T09:00:00+08:00').toISOString(), JSON.stringify(chatUpdated))
const chatPrompt = JSON.parse(chatCalls[0].user)
check('api chat prompt carries clock todos and message', chatCalls[0].task === 'todo-sidebar-chat' && chatCalls[0].system.includes('只输出 JSON') && chatPrompt.now.startsWith('2026-12-24T10:00:00') && chatPrompt.timezone.startsWith('UTC') && chatPrompt.message.includes('交周报') && chatPrompt.todos.some(item => item.id === chatTarget.id), JSON.stringify({ now: chatPrompt.now, todos: chatPrompt.todos.length }))
check('api chat history filters roles', chatPrompt.history.length === 1 && chatPrompt.history[0].role === 'assistant', JSON.stringify(chatPrompt.history))

chatAnswer = {
  reply: '',
  actions: [
    { op: 'update', id: 'todo-missing', priority: 'low' },
    { op: 'add', title: '部分生效的待办' },
    { op: 'delete', id: chatTarget.id },
  ],
}
const partial = await (await postChat({ message: '加一个部分生效的待办' })).json()
check('api chat isolates bad actions', partial.ok === true && partial.actions.length === 1 && partial.actions[0].op === 'add' && partial.failures.length === 2 && partial.reply.includes('部分生效的待办'), JSON.stringify(partial))
check('api chat keeps store intact on bad actions', (await store.list({ status: 'all', keyword: '聊天要改的待办' })).length === 1)

chatAnswer = () => { throw new Error('bad json') }
const badAnswer = await postChat({ message: '会解析失败的请求' })
const badAnswerBody = await badAnswer.json()
check('api chat malformed model answer is 500', badAnswer.status === 500 && badAnswerBody.ok === false && badAnswerBody.error.includes('could not parse'), JSON.stringify(badAnswerBody))

chatAvailable = false
const unavailableAnswer = await postChat({ message: '模型没挂载' })
const unavailableBody = await unavailableAnswer.json()
check('api chat unavailable is 503', unavailableAnswer.status === 503 && unavailableBody.unavailable === true, JSON.stringify(unavailableBody))
await chatApi.close()

/* ------------------------------ todo file import ------------------------------ */

const NOW = new Date(2026, 11, 24, 10, 0, 0).getTime()
const localIso = (y, mo, d, h, mi = 0) => new Date(y, mo - 1, d, h, mi, 0, 0).toISOString()

const mdImport = extractTodosFromFile({
  name: '周清单.md',
  content: [
    '# 周清单',
    '',
    '- [ ] [高] 整理插件发布说明 #工作 @个人中心 截止 2026-12-26 09:30',
    '  - 附上更新日志',
    '- [ ] 明天下午3点 评审设计',
    '- [ ] 周五前 交报告',
    '- [ ] [进行中] 迁移旧清单',
    '  - 分类 工作 · 项目 个人中心 · 截止 2026-12-26 09:00',
    '  - 备注 第一行',
    '  - 第二行',
    '- [x] 已经完成的事',
    '- [ ] 整理插件发布说明',
  ].join('\n'),
}, { now: NOW })
check('import md parses checklist and dedupes', mdImport.items.length === 4 && mdImport.skipped === 2 && mdImport.sawTasks === true, JSON.stringify(mdImport))
const mdFirst = mdImport.items.find(item => item.title === '整理插件发布说明')
check('import md inline tokens', mdFirst?.priority === 'high' && mdFirst?.category === '工作' && mdFirst?.project === '个人中心' && mdFirst?.dueAt === localIso(2026, 12, 26, 9, 30) && mdFirst?.notes === '附上更新日志', JSON.stringify(mdFirst))
const mdReview = mdImport.items.find(item => item.title === '评审设计')
check('import md relative date', mdReview?.dueAt === localIso(2026, 12, 25, 15, 0), JSON.stringify(mdReview))
const mdReport = mdImport.items.find(item => item.title === '交报告')
check('import md weekday date', mdReport?.dueAt === localIso(2026, 12, 25, 9, 0), JSON.stringify(mdReport))
const mdMirror = mdImport.items.find(item => item.title === '迁移旧清单')
check('import md mirror meta lines', mdMirror?.category === '工作' && mdMirror?.project === '个人中心' && mdMirror?.dueAt === localIso(2026, 12, 26, 9, 0) && mdMirror?.notes === '第一行\n第二行', JSON.stringify(mdMirror))

const plainMd = extractTodosFromFile({ name: '说明.md', content: '# 说明\n\n这是一段说明文字。\n\n```md\n- [ ] 围栏里的不算\n```\n' }, { now: NOW })
check('import md without list is empty', plainMd.items.length === 0 && plainMd.skipped === 0 && plainMd.sawTasks === false, JSON.stringify(plainMd))

const txtImport = extractTodosFromFile({ name: '随手记.txt', content: '交水电费\n买咖啡豆 #生活\n' }, { now: NOW })
check('import txt lines fallback', txtImport.items.length === 2 && txtImport.items[0].title === '交水电费' && txtImport.items[1].title === '买咖啡豆' && txtImport.items[1].category === '生活' && txtImport.skipped === 0, JSON.stringify(txtImport))

const csvImport = extractTodosFromFile({
  name: '表格.csv',
  content: 'title,priority,due,category,notes,status\n"写周报, 含图表",高,2026-12-25 15:00,工作,附上数据,pending\n买咖啡豆,low,,生活,周末去,\n已完成的事,normal,,, ,done\n取消的事,,,,,canceled\n',
}, { now: NOW })
check('import csv quoted rows and skips finished', csvImport.items.length === 2 && csvImport.skipped === 2 && csvImport.items[0].title === '写周报, 含图表' && csvImport.items[0].priority === 'high' && csvImport.items[0].dueAt === localIso(2026, 12, 25, 15, 0) && csvImport.items[0].category === '工作' && csvImport.items[0].notes === '附上数据' && csvImport.items[1].title === '买咖啡豆' && csvImport.items[1].priority === 'low', JSON.stringify(csvImport))

const tsvImport = extractTodosFromFile({ name: '表.tsv', content: 'title\tpriority\n事项A\thigh\n' }, { now: NOW })
check('import tsv', tsvImport.items.length === 1 && tsvImport.items[0].title === '事项A' && tsvImport.items[0].priority === 'high', JSON.stringify(tsvImport))
const bareCsv = extractTodosFromFile({ name: 'bare.csv', content: '第一件事\n第二件事\n' }, { now: NOW })
check('import csv without header', bareCsv.items.length === 2 && bareCsv.items[1].title === '第二件事', JSON.stringify(bareCsv))

const jsonImport = extractTodosFromFile({
  name: '导入.json',
  content: JSON.stringify({
    todos: [
      { title: '接口联调', dueAt: '2026-12-30T10:00:00+08:00', priority: 'high', category: '工作', project: '个人中心', notes: ['带文档', '约半小时'] },
      { 标题: '中文键待办', 优先级: '低', 截止: '2026-12-28 09:00' },
      '[ ] 字符串待办',
      '[x] 字符串已完成',
      { title: '[x] 对象已完成' },
      { title: '已完成字段', done: true },
      { title: '状态完成', status: '已完成' },
      { title: '   ' },
      { title: '接口联调', priority: 'low' },
    ],
  }),
}, { now: NOW })
check('import json objects and strings', jsonImport.items.length === 3 && jsonImport.skipped === 6, JSON.stringify(jsonImport))
const jsonApiItem = jsonImport.items.find(item => item.title === '接口联调')
check('import json fields', jsonApiItem?.dueAt === new Date('2026-12-30T10:00:00+08:00').toISOString() && jsonApiItem?.priority === 'high' && jsonApiItem?.category === '工作' && jsonApiItem?.project === '个人中心' && jsonApiItem?.notes === '带文档\n约半小时', JSON.stringify(jsonApiItem))
const jsonZhItem = jsonImport.items.find(item => item.title === '中文键待办')
check('import json chinese keys', jsonZhItem?.priority === 'low' && jsonZhItem?.dueAt === localIso(2026, 12, 28, 9, 0), JSON.stringify(jsonZhItem))
const jsonArray = extractTodosFromFile({ name: 'arr.json', content: JSON.stringify(['甲', { title: '乙' }]) }, { now: NOW })
check('import json root array', jsonArray.items.length === 2 && jsonArray.items[0].title === '甲' && jsonArray.items[1].title === '乙', JSON.stringify(jsonArray))

const rejects = (fn) => {
  try {
    fn()
    return false
  } catch (error) {
    return error instanceof TodoInputError
  }
}
check('import json invalid is rejected', rejects(() => extractTodosFromFile({ name: 'bad.json', content: '{oops' }, { now: NOW })))
check('import json bad shape is rejected', rejects(() => extractTodosFromFile({ name: 'shape.json', content: '{"foo":1}' }, { now: NOW })))
check('import file argument validated', rejects(() => extractTodosFromFile({ name: 'a.txt' })) && rejects(() => extractTodosFromFile(null)))
check('import file size limit', rejects(() => extractTodosFromFile({ name: 'big.txt', content: 'x'.repeat(80001) }, { now: NOW })))

const importVault = path.join(root, 'import-vault')
const importStore = new TodoStore(importVault)
await importStore.init()
await importStore.add({ title: '已有的待办' })
let importAvailable = true
let importThrow = false
let importAnswer = null
const importCalls = []
const importLlm = {
  available: () => importAvailable,
  completeJson: async (options) => {
    importCalls.push(options)
    if (importThrow) throw new Error('model down')
    if (typeof importAnswer === 'function') return importAnswer(options)
    return importAnswer
  },
}
const importer = createTodoImporter({ store: importStore, llm: importLlm, now: () => NOW, logger: { warn() {} } })
const batch = await importer.importFiles([
  { name: '清单.md', content: '- [ ] 已有的待办\n- [ ] 新待办甲 [高]\n- [x] 已完成\n- [ ] 清单.md 里再加一条 #工作\n' },
  { name: 'bad.json', content: '{oops' },
], { lang: 'zh' })
check('import batch dedupes store and isolates bad file', batch.ok === true && batch.created === 2 && batch.skipped === 2 && batch.errors.length === 1 && batch.errors[0].name === 'bad.json' && batch.files[0].created === 2 && batch.files[0].skipped === 2 && batch.files[1].error !== null && importCalls.length === 0, JSON.stringify(batch))
const batchNew = batch.items.find(item => item.title === '新待办甲')
check('import batch stores fields', batchNew?.priority === 'high' && batchNew?.status === 'pending' && batch.items.some(item => item.title === '清单.md 里再加一条' && item.category === '工作'), JSON.stringify(batch.items))
check('import batch counts', batch.counts.total === 3 && batch.counts.pending === 3, JSON.stringify(batch.counts))

importAvailable = true
importAnswer = () => ({ items: [{ title: '模型提取的待办', priority: 'high', notes: '来自模型' }, { title: '' }, { title: '模型提取的待办' }] })
const llmBatch = await importer.importFiles([{ name: '会议记录.md', content: '# 会议记录\n\n讨论了下一阶段的计划。\n' }], { lang: 'zh' })
check('import llm fallback extracts unstructured text', llmBatch.created === 1 && llmBatch.skipped === 2 && importCalls.length === 1 && importCalls[0].task === 'todo-sidebar-import' && importCalls[0].maxTokens === 1600 && importCalls[0].temperature === 0 && importCalls[0].system.includes('只输出 JSON'), JSON.stringify(llmBatch))
const llmPayload = JSON.parse(importCalls[0].user)
check('import llm payload carries clock and file', llmPayload.filename === '会议记录.md' && llmPayload.content.includes('下一阶段的计划') && llmPayload.now.startsWith('2026-12-24T10:00:00') && llmPayload.weekday === '星期四' && llmPayload.timezone.startsWith('UTC'), JSON.stringify(llmPayload))
check('import llm result stored', llmBatch.items[0]?.title === '模型提取的待办' && llmBatch.items[0]?.priority === 'high' && llmBatch.items[0]?.notes === '来自模型', JSON.stringify(llmBatch.items))

importThrow = true
importAnswer = null
const degradedImport = await importer.importFiles([{ name: '访谈.txt', content: '# 访谈\n' }])
check('import llm failure degrades quietly', degradedImport.ok === true && degradedImport.created === 0 && degradedImport.skipped === 0 && degradedImport.errors.length === 0 && importCalls.length === 2, JSON.stringify(degradedImport))

importAvailable = false
importThrow = false
const unavailableImport = await importer.importFiles([{ name: '无结构.md', content: '# 无结构\n\n只有说明\n' }])
check('import skips model fallback when unavailable', unavailableImport.ok === true && unavailableImport.created === 0 && unavailableImport.skipped === 0 && importCalls.length === 2, JSON.stringify(unavailableImport))

const rejectsAsync = async (fn) => {
  try {
    await fn()
    return false
  } catch (error) {
    return error instanceof TodoInputError
  }
}
check('import rejects empty files', await rejectsAsync(() => importer.importFiles([])) && await rejectsAsync(() => importer.importFiles(null)))
check('import rejects too many files', await rejectsAsync(() => importer.importFiles(Array.from({ length: 9 }, (_, index) => ({ name: `f${index}.txt`, content: 'x' })))))
check('import rejects bad file shape', await rejectsAsync(() => importer.importFiles([{ name: '   ', content: 'x' }])) && await rejectsAsync(() => importer.importFiles([{ name: 'a.txt', content: 42 }])))
check('import rejects oversize file', await rejectsAsync(() => importer.importFiles([{ name: 'big.txt', content: 'x'.repeat(80001) }])))
check('import rejects oversize total', await rejectsAsync(() => importer.importFiles(Array.from({ length: 4 }, (_, index) => ({ name: `t${index}.txt`, content: 'a'.repeat(70000) })))))

const capVault = path.join(root, 'import-cap')
const capStore = new TodoStore(capVault)
await capStore.init()
const capImporter = createTodoImporter({ store: capStore, now: () => NOW })
const crossFile = await capImporter.importFiles([
  { name: '一.md', content: '- [ ] 重复条目\n- [ ] 条目A\n' },
  { name: '二.md', content: '- [ ] 重复条目\n- [ ] 条目B\n' },
])
check('import batch dedupes across files', crossFile.created === 3 && crossFile.skipped === 1 && crossFile.counts.total === 3, JSON.stringify({ created: crossFile.created, skipped: crossFile.skipped }))
const many = Array.from({ length: 81 }, (_, index) => `- [ ] 批量条目 ${index + 1}`).join('\n')
const capped = await capImporter.importFiles([{ name: 'many.md', content: many }])
check('import caps at 80 new items', capped.created === 80 && capped.skipped === 1 && capped.items.length === 80 && capped.files[0].created === 80, JSON.stringify({ created: capped.created, skipped: capped.skipped }))

/* ------------------------------- import API ------------------------------- */

const importApi = createHubApi({ store: importStore, knowledge, importer, port: 38961 })
const importPort = await importApi.start()
const importBase = `http://127.0.0.1:${importPort}/api/hub`
const postImport = (body) => fetch(`${importBase}/todos/import`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
check('api import rejects missing files', (await postImport({})).status === 400)
check('api import rejects empty files', (await postImport({ files: [] })).status === 400)
check('api import rejects nine files', (await postImport({ files: Array.from({ length: 9 }, (_, index) => ({ name: `f${index}.txt`, content: 'x' })) })).status === 400)
check('api import rejects non-string content', (await postImport({ files: [{ name: 'a.txt', content: 7 }] })).status === 400)
const apiImport = await (await postImport({
  files: [{ name: 'api.md', content: '- [ ] API 导入事项 #工作\n- [x] 跳过项\n' }],
  lang: 'zh',
})).json()
check('api import creates todos', apiImport.ok === true && apiImport.created === 1 && apiImport.skipped === 1 && apiImport.items[0]?.title === 'API 导入事项' && apiImport.items[0]?.category === '工作' && apiImport.items[0]?.status === 'pending' && apiImport.files[0]?.name === 'api.md' && apiImport.errors.length === 0 && typeof apiImport.counts?.total === 'number', JSON.stringify(apiImport))
const apiImportStored = (await importStore.list({ status: 'all', keyword: 'API 导入事项' }))[0]
check('api import persists to store', apiImportStored?.title === 'API 导入事项' && apiImportStored?.dueAt === null, JSON.stringify(apiImportStored))
const apiImportPartial = await (await postImport({
  files: [
    { name: 'broken.json', content: '{' },
    { name: 'ok.csv', content: 'title,priority\nCSV API 事项,high\n' },
  ],
})).json()
check('api import isolates broken file', apiImportPartial.ok === true && apiImportPartial.created === 1 && apiImportPartial.errors.length === 1 && apiImportPartial.errors[0].name === 'broken.json' && apiImportPartial.files[0].error !== null && apiImportPartial.files[1].created === 1 && apiImportPartial.items[0]?.priority === 'high', JSON.stringify(apiImportPartial))
await importApi.close()

/* ---------------------------- single-todo adjust ---------------------------- */

const adjustVault = path.join(root, 'adjust')
const adjustStore = new TodoStore(adjustVault, { now: () => NOW })
await adjustStore.init()
const adjustDue = await adjustStore.add({ title: '调整截止的待办', dueAt: localIso(2026, 12, 24, 15, 0), priority: 'normal' })
const adjustNoDue = await adjustStore.add({ title: '没有截止的待办' })
const adjustFull = await adjustStore.add({ title: '完整字段的待办', dueAt: localIso(2026, 12, 25, 9, 0), priority: 'normal', category: '工作', project: '旧项目', notes: '第一行' })
const adjustCombo = await adjustStore.add({ title: '组合调整的待办', dueAt: localIso(2026, 12, 24, 15, 0), priority: 'normal' })
const adjustEn = await adjustStore.add({ title: 'English todo', dueAt: localIso(2026, 12, 24, 15, 0), priority: 'normal' })
let adjustAvailable = true
let adjustThrow = false
let adjustAnswer = null
const adjustCalls = []
const adjustLlm = {
  available: () => adjustAvailable,
  completeJson: async (options) => {
    adjustCalls.push(options)
    if (adjustThrow) throw new Error('model down')
    if (typeof adjustAnswer === 'function') return adjustAnswer(options)
    return adjustAnswer
  },
}
const adjuster = createTodoAdjuster({ store: adjustStore, llm: adjustLlm, now: () => NOW, logger: { warn() {} } })
const adjust = (id, message, lang) => adjuster.adjust(id, { message, lang })

const noDueAdvance = await adjust(adjustNoDue.id, '提前2天')
check('adjust without due refuses to advance', noDueAdvance.ok === true && noDueAdvance.applied === false && noDueAdvance.source === 'local' && noDueAdvance.reply.includes('没有截止时间') && adjustCalls.length === 0 && noDueAdvance.counts.total === 5, JSON.stringify(noDueAdvance))
const postpone = await adjust(adjustDue.id, '延后2天')
check('adjust postpone days', postpone.ok === true && postpone.applied === true && postpone.source === 'local' && postpone.reply.includes('延后 2 天') && postpone.reply.includes('2026-12-26 15:00') && postpone.todo.dueAt === localIso(2026, 12, 26, 15, 0) && postpone.todo.priority === 'normal' && adjustCalls.length === 0 && postpone.counts.total === 5, JSON.stringify(postpone))
const advance = await adjust(adjustDue.id, '提前一天')
check('adjust advance chinese numeral', advance.applied === true && advance.source === 'local' && advance.todo.dueAt === localIso(2026, 12, 25, 15, 0) && advance.reply.includes('提前 1 天'), JSON.stringify(advance))
const postponeWeek = await adjust(adjustNoDue.id, '推迟一周')
check('adjust postpone without due uses now', postponeWeek.applied === true && postponeWeek.todo.dueAt === localIso(2026, 12, 31, 10, 0) && postponeWeek.reply.includes('延后 1 周'), JSON.stringify(postponeWeek))
const enPostpone = await adjust(adjustEn.id, 'postpone 2 days', 'en')
check('adjust english postpone', enPostpone.applied === true && enPostpone.source === 'local' && enPostpone.todo.dueAt === localIso(2026, 12, 26, 15, 0) && enPostpone.reply.includes('Postponed by 2 days') && enPostpone.reply.includes('2026-12-26 15:00'), JSON.stringify(enPostpone))
const clearedDue = await adjust(adjustNoDue.id, '清除截止时间')
check('adjust clear due', clearedDue.applied === true && clearedDue.source === 'local' && clearedDue.todo.dueAt === null && clearedDue.reply.includes('已清除截止时间'), JSON.stringify(clearedDue))
const setTomorrow = await adjust(adjustDue.id, '改到明天下午3点')
check('adjust due set relative', setTomorrow.applied === true && setTomorrow.source === 'local' && setTomorrow.todo.dueAt === localIso(2026, 12, 25, 15, 0) && setTomorrow.reply.includes('2026-12-25 15:00'), JSON.stringify(setTomorrow))
const setNextMonday = await adjust(adjustDue.id, '改到下周一')
check('adjust due set weekday', setNextMonday.applied === true && setNextMonday.todo.dueAt === localIso(2026, 12, 28, 9, 0), JSON.stringify(setNextMonday))
const setExplicit = await adjust(adjustDue.id, '把截止时间改到2027-01-05 09:30')
check('adjust due set explicit', setExplicit.applied === true && setExplicit.todo.dueAt === localIso(2027, 1, 5, 9, 30) && setExplicit.reply.includes('2027-01-05 09:30'), JSON.stringify(setExplicit))
const setFriday = await adjust(adjustDue.id, '推迟到周五')
check('adjust due set postpone-to weekday', setFriday.applied === true && setFriday.todo.dueAt === localIso(2026, 12, 25, 9, 0), JSON.stringify(setFriday))

const prHigh = await adjust(adjustFull.id, '标为高优先级')
check('adjust priority high', prHigh.applied === true && prHigh.todo.priority === 'high' && prHigh.reply.includes('高优先级'), JSON.stringify(prHigh))
const prLow = await adjust(adjustFull.id, '优先级改为低')
check('adjust priority low', prLow.applied === true && prLow.todo.priority === 'low', JSON.stringify(prLow))
const prNormal = await adjust(adjustFull.id, '中优先级')
check('adjust priority normal bare', prNormal.applied === true && prNormal.todo.priority === 'normal', JSON.stringify(prNormal))
const catSet = await adjust(adjustFull.id, '分类改为生活')
check('adjust category set', catSet.applied === true && catSet.todo.category === '生活' && catSet.reply.includes('生活'), JSON.stringify(catSet))
const catTag = await adjust(adjustFull.id, '#学习')
check('adjust category hashtag', catTag.applied === true && catTag.todo.category === '学习', JSON.stringify(catTag))
const catClear = await adjust(adjustFull.id, '清除分类')
check('adjust category clear', catClear.applied === true && catClear.todo.category === null && catClear.reply.includes('已清除分类'), JSON.stringify(catClear))
const projSet = await adjust(adjustFull.id, '项目改成新项目')
check('adjust project set', projSet.applied === true && projSet.todo.project === '新项目' && projSet.reply.includes('新项目'), JSON.stringify(projSet))
const projTag = await adjust(adjustFull.id, '@个人中心')
check('adjust project at-tag', projTag.applied === true && projTag.todo.project === '个人中心', JSON.stringify(projTag))
const projClear = await adjust(adjustFull.id, '清除项目')
check('adjust project clear', projClear.applied === true && projClear.todo.project === null, JSON.stringify(projClear))
const renamed = await adjust(adjustFull.id, '把标题改成「发布计划」')
check('adjust title rename', renamed.applied === true && renamed.todo.title === '发布计划' && renamed.reply.includes('发布计划'), JSON.stringify(renamed))
const noteAppend = await adjust(adjustFull.id, '追加备注：第二行')
check('adjust notes append', noteAppend.applied === true && noteAppend.todo.notes === '第一行\n第二行' && noteAppend.reply.includes('追加备注'), JSON.stringify(noteAppend))
const noteSet = await adjust(adjustFull.id, '备注改为重写后的备注')
check('adjust notes set', noteSet.applied === true && noteSet.todo.notes === '重写后的备注', JSON.stringify(noteSet))
const noteClear = await adjust(adjustFull.id, '清除备注')
check('adjust notes clear', noteClear.applied === true && noteClear.todo.notes === null, JSON.stringify(noteClear))
const doneAdjust = await adjust(adjustFull.id, '完成')
check('adjust status done', doneAdjust.applied === true && doneAdjust.todo.status === 'done' && doneAdjust.todo.completedAt !== null && doneAdjust.reply.includes('已完成'), JSON.stringify(doneAdjust))
const startedAdjust = await adjust(adjustFull.id, '开始')
check('adjust status in_progress', startedAdjust.applied === true && startedAdjust.todo.status === 'in_progress' && startedAdjust.todo.completedAt === null, JSON.stringify(startedAdjust))
const reopenedAdjust = await adjust(adjustFull.id, '重开')
check('adjust status pending', reopenedAdjust.applied === true && reopenedAdjust.todo.status === 'pending', JSON.stringify(reopenedAdjust))
const canceledAdjust = await adjust(adjustFull.id, '取消这条待办')
check('adjust status canceled', canceledAdjust.applied === true && canceledAdjust.todo.status === 'canceled' && canceledAdjust.reply.includes('已取消'), JSON.stringify(canceledAdjust))
const restoredAdjust = await adjust(adjustFull.id, '恢复')
check('adjust status restored', restoredAdjust.applied === true && restoredAdjust.todo.status === 'pending', JSON.stringify(restoredAdjust))
const combo = await adjust(adjustCombo.id, '延后2天，标为高优先级')
check('adjust combined sentence', combo.applied === true && combo.source === 'local' && combo.todo.dueAt === localIso(2026, 12, 26, 15, 0) && combo.todo.priority === 'high' && combo.reply.includes('；') && adjustCalls.length === 0, JSON.stringify(combo))

adjustAvailable = true
adjustThrow = false
adjustAnswer = { reply: '已把截止改到周末', patch: { dueAt: localIso(2026, 12, 26, 9, 0) } }
const llmAdjust = await adjust(adjustDue.id, '改到周末')
check('adjust llm fallback applies patch', llmAdjust.ok === true && llmAdjust.applied === true && llmAdjust.source === 'model' && llmAdjust.reply === '已把截止改到周末' && llmAdjust.todo.dueAt === localIso(2026, 12, 26, 9, 0) && adjustCalls.length === 1, JSON.stringify(llmAdjust))
const adjustPrompt = JSON.parse(adjustCalls[0].user)
check('adjust llm prompt carries clock todo and message', adjustCalls[0].task === 'todo-sidebar-adjust' && adjustCalls[0].maxTokens === 800 && adjustCalls[0].temperature === 0 && adjustCalls[0].timeoutMs === 60000 && adjustCalls[0].system.includes('只输出 JSON') && adjustPrompt.now.startsWith('2026-12-24T10:00:00') && adjustPrompt.weekday === '星期四' && adjustPrompt.timezone.startsWith('UTC') && adjustPrompt.todo.id === adjustDue.id && adjustPrompt.todo.title === '调整截止的待办' && adjustPrompt.message === '改到周末', JSON.stringify({ task: adjustCalls[0].task, prompt: adjustPrompt }))
adjustAnswer = { reply: '想怎么调整这条待办？', patch: {} }
const llmNoPatch = await adjust(adjustDue.id, '用点魔法')
check('adjust llm empty patch keeps todo', llmNoPatch.ok === true && llmNoPatch.applied === false && llmNoPatch.source === 'model' && llmNoPatch.reply === '想怎么调整这条待办？' && llmNoPatch.todo.dueAt === localIso(2026, 12, 26, 9, 0) && adjustCalls.length === 2, JSON.stringify(llmNoPatch))
adjustThrow = true
const llmFailed = await adjust(adjustDue.id, '用点魔法')
check('adjust llm failure degrades to hint', llmFailed.ok === true && llmFailed.applied === false && llmFailed.source === 'none' && llmFailed.reply.includes('没太理解') && adjustCalls.length === 3, JSON.stringify(llmFailed))
adjustThrow = false
adjustAvailable = false
const llmOff = await adjust(adjustDue.id, '用点魔法')
check('adjust skips model when unavailable', llmOff.ok === true && llmOff.applied === false && llmOff.source === 'none' && llmOff.reply.includes('没太理解') && adjustCalls.length === 3, JSON.stringify(llmOff))
adjustAvailable = true
adjustAnswer = { reply: '已调整', patch: { priority: 'urgent' } }
const llmBad = await adjust(adjustDue.id, '用点魔法')
check('adjust rejected patch degrades to hint', llmBad.ok === true && llmBad.applied === false && llmBad.source === 'none' && llmBad.reply.includes('没太理解') && llmBad.todo.priority === 'normal' && adjustCalls.length === 4, JSON.stringify(llmBad))

let adjustMissingError = null
try {
  await adjuster.adjust('不存在的待办xyz', { message: '延后2天' })
} catch (error) {
  adjustMissingError = error
}
check('adjust unknown id throws not found', adjustMissingError instanceof TodoNotFoundError, adjustMissingError?.message)
check('adjust rejects bad message', await rejectsAsync(() => adjuster.adjust(adjustDue.id, { message: '   ' })) && await rejectsAsync(() => adjuster.adjust(adjustDue.id, { message: 42 })) && await rejectsAsync(() => adjuster.adjust(adjustDue.id, {})))
check('adjust rejects oversize message', await rejectsAsync(() => adjuster.adjust(adjustDue.id, { message: 'x'.repeat(2001) })))
check('adjust rejects empty todo id', await rejectsAsync(() => adjuster.adjust('   ', { message: '延后2天' })) && await rejectsAsync(() => adjuster.adjust(null, { message: '延后2天' })))

/* ------------------------------- adjust API ------------------------------- */

const adjustApi = createHubApi({ store: adjustStore, knowledge, adjuster, port: 38971 })
const adjustPort = await adjustApi.start()
const adjustBase = `http://127.0.0.1:${adjustPort}/api/hub`
const postAdjust = (id, body) => fetch(`${adjustBase}/todos/${encodeURIComponent(id)}/adjust`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
check('api adjust rejects empty message', (await postAdjust(adjustDue.id, { message: '  ' })).status === 400)
check('api adjust unknown todo is 404', (await postAdjust('todo-missing', { message: '延后2天' })).status === 404)
const apiAdjusted = await (await postAdjust(adjustDue.id, { message: '延后2天', lang: 'zh' })).json()
check('api adjust applies local instruction', apiAdjusted.ok === true && apiAdjusted.applied === true && apiAdjusted.source === 'local' && apiAdjusted.todo.dueAt === localIso(2026, 12, 28, 9, 0) && apiAdjusted.reply.includes('延后 2 天') && typeof apiAdjusted.counts?.total === 'number' && adjustCalls.length === 4, JSON.stringify(apiAdjusted))
const apiEnAdjusted = await (await postAdjust(adjustDue.id, { message: 'postpone 1 day', lang: 'en' })).json()
check('api adjust honors lang', apiEnAdjusted.applied === true && apiEnAdjusted.todo.dueAt === localIso(2026, 12, 29, 9, 0) && apiEnAdjusted.reply.includes('Postponed by 1 day'), JSON.stringify(apiEnAdjusted))
await adjustApi.close()

await api.close()
await fs.rm(root, { recursive: true, force: true })
console.log(failures === 0 ? 'DONE all passed' : `DONE ${failures} failure(s)`)
process.exitCode = failures === 0 ? 0 : 1