/**
 * Stand-in host for real-browser verification.
 *
 * Starts the real loopback API on a spare port with a throwaway seeded vault, a
 * scripted model stream, and a fake two-session corpus, so the panel's auto
 * distillation and persona organization can be exercised end to end from a
 * real browser without restarting dsh.
 *
 * Environment: STANDIN_PORT (default 37991), STANDIN_VAULT (default .standin-vault).
 */
import { promises as fs } from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TodoStore } from '../todo-store.js'
import { KnowledgeStore } from '../knowledge-store.js'
import { createHubApi } from '../todo-api.js'
import { createSessionBridge } from '../session-bridge.js'
import { createMemoryDistiller } from '../extract.js'
import { createPersonaAuto } from '../persona-auto.js'
import { createTodoChat } from '../todo-chat.js'
import { createTodoImporter } from '../todo-import.js'
import { createTodoAdjuster } from '../todo-adjust.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const vault = process.env.STANDIN_VAULT ?? path.join(here, '.standin-vault')
const port = Number(process.env.STANDIN_PORT ?? 37991)

await fs.rm(vault, { recursive: true, force: true })
await fs.mkdir(vault, { recursive: true })

const store = new TodoStore(vault)
await store.init()
const tomorrowAfternoon = new Date(Date.now() + 86400000)
tomorrowAfternoon.setHours(15, 0, 0, 0)
await store.add({
  title: '把记忆页改成跨对话提炼',
  priority: 'high',
  dueAt: tomorrowAfternoon.toISOString(),
  project: '个人中心',
})
/* Shares the same due slot as the item above so the timeline density reads 2. */
await store.add({
  title: '给时间轴加时段密度条',
  priority: 'normal',
  dueAt: tomorrowAfternoon.toISOString(),
  project: '个人中心',
})
await store.add({ title: '给「关于我」加自动整理', priority: 'normal' })

const knowledge = new KnowledgeStore(vault)
await knowledge.init()
await knowledge.add({ title: '回环 API 端口约定', body: '宿主从 37891 起探测十个端口，浏览器探测 ping 确认身份。', tags: ['插件', 'API'] })
await knowledge.savePersona('我是浏览器复现用的测试用户。\n')

const fakeLlm = {
  available: () => true,
  currentRoute: () => ({ provider: 'standin', model: 'standin-1' }),
  async complete({ task }) {
    if (task === 'persona-organize') {
      return '- 我是浏览器复现用的测试用户\n- 关注个人中心的「回忆」与「关于我」\n- 偏好确定性交付与中文沟通'
    }
    return 'ok'
  },
  async completeJson({ task, user } = {}) {
    if (task === 'todo-sidebar-import') {
      return { items: [{ title: '模型提取的待办', priority: 'normal' }] }
    }
    if (task === 'todo-sidebar-chat') {
      const payload = JSON.parse(user)
      const message = String(payload.message ?? '')
      if (message.includes('提醒我') || message.includes('添加')) {
        const title = message.replace(/^.*?(?:提醒我|添加)[，,：:]?/, '').trim().slice(0, 24) || '新待办'
        const due = new Date(Date.now() + 86400000)
        due.setHours(15, 0, 0, 0)
        return {
          reply: `已添加「${title}」，截止明天 15:00`,
          actions: [{ op: 'add', title, dueAt: due.toISOString(), priority: 'normal' }],
        }
      }
      const target = payload.todos.find(item => item.status !== 'done')
      if (message.includes('高优先级') && target !== undefined) {
        return {
          reply: `已把「${target.title}」标为高优先级`,
          actions: [{ op: 'update', id: target.id, priority: 'high' }],
        }
      }
      return { reply: '可以直接说「提醒我…」来添加待办，或「把某条改成高优先级」', actions: [] }
    }
    if (task === 'todo-sidebar-adjust') {
      const payload = JSON.parse(user)
      const message = String(payload.message ?? '')
      const todo = payload.todo ?? {}
      if (message.includes('周末') && typeof todo.title === 'string') {
        const due = new Date(Date.now() + 2 * 86400000)
        due.setHours(9, 0, 0, 0)
        return { reply: `已把「${todo.title}」改到周末`, patch: { dueAt: due.toISOString() } }
      }
      return { reply: '没太理解这条调整', patch: {} }
    }
    return {
      memories: [
        { title: '记忆改为跨对话提炼', body: '记忆页以提炼出的条目为主，原始对话只作为下钻来源。', tags: ['设计'], reason: '用户取舍' },
        { title: '打开即自动整理', body: '打开面板时自动补跑未提炼的对话；关于我过期才重算。', tags: ['偏好'], reason: '用户取舍' },
      ],
    }
  },
}

const source = {
  available: () => true,
  scan: async () => [
    { id: 'standin-a', group: 'g', file: 'a', mtimeMs: 1000, size: 10 },
    { id: 'standin-b', group: 'g', file: 'b', mtimeMs: 2000, size: 20 },
  ],
  summaryOf: async (file) => ({
    title: file === 'a' ? '面板改造讨论' : '自动整理讨论',
    header: { createdAt: Date.now() },
    messages: [
      { role: 'user', text: '记忆不要只列对话，要跨对话整理出有用的部分。' },
      { role: 'assistant', text: '已把记忆页改成回忆视图，只列提炼出的条目。' },
    ],
  }),
  list: async () => [
    { id: 'standin-a', title: '面板改造讨论', createdAt: new Date(Date.now() - 3600000).toISOString(), updatedAt: new Date().toISOString(), cwd: null },
    { id: 'standin-b', title: '自动整理讨论', createdAt: new Date(Date.now() - 7200000).toISOString(), updatedAt: new Date(Date.now() - 3600000).toISOString(), cwd: null },
  ],
  search: async () => [],
  read: async (id) => ({
    id,
    title: id === 'standin-b' ? '自动整理讨论' : '面板改造讨论',
    createdAt: new Date().toISOString(),
    messages: [],
    excerpt: '',
    transcript: '',
    truncated: false,
  }),
}

const sessions = createSessionBridge({ get: () => undefined }, { source })
const memories = createMemoryDistiller({ knowledge, llm: fakeLlm, source, vaultDir: vault })
const persona = createPersonaAuto({ knowledge, store, llm: fakeLlm })
const chat = createTodoChat({ store, llm: fakeLlm })
const importer = createTodoImporter({ store, llm: fakeLlm })
const adjuster = createTodoAdjuster({ store, llm: fakeLlm })
const api = createHubApi({ store, knowledge, sessions, memories, persona, chat, importer, adjuster, port })
const bound = await api.start()
console.log(`standin hub http://127.0.0.1:${bound}/api/hub`)

const stop = async () => {
  await api.close()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)