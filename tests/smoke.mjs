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
import { createLlmBridge, parseJsonLoosely } from '../llm-bridge.js'
import { createMemoryDistiller } from '../extract.js'
import { createPersonaAuto } from '../persona-auto.js'
import { createTodoChat } from '../todo-chat.js'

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

await api.close()
await fs.rm(root, { recursive: true, force: true })
console.log(failures === 0 ? 'DONE all passed' : `DONE ${failures} failure(s)`)
process.exitCode = failures === 0 ? 0 : 1