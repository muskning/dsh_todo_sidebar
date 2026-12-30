/**
 * Host half of the dsh todo sidebar plugin.
 *
 * Owns the personal todo store (`todos.json` + generated `TODO.md`), serves
 * the loopback JSON API the sidebar panel polls, and registers the hub tools
 * for todos, knowledge, conversations, memory distillation, and persona.
 * Rendering lives in `client.js`.
 */

import * as os from 'node:os'
import * as path from 'node:path'
import { TodoStore } from './todo-store.js'
import { KnowledgeStore } from './knowledge-store.js'
import { createSessionBridge } from './session-bridge.js'
import { createSessionSource } from './session-source.js'
import { createLlmBridge } from './llm-bridge.js'
import { createMemoryDistiller } from './extract.js'
import { createPersonaAuto } from './persona-auto.js'
import { createTodoChat } from './todo-chat.js'
import { createTodoImporter } from './todo-import.js'
import { createTodoAdjuster } from './todo-adjust.js'
import { createHubApi } from './todo-api.js'
import { registerExtraTools } from './hub-tools.js'

export const name = 'todo-sidebar'

/** The model-facing tool face needs the tool registry; the API needs nothing else. */
export const inject = ['tools']

/** Default vault directory, and the first port the panel probes. */
const DEFAULT_VAULT_DIR = path.join(os.homedir(), 'dsh-vault')
const DEFAULT_PORT = 37891

/**
 * Register the personal todo tools on `ctx.tools`.
 * @param ctx - registrant context carrying the tool registry.
 * @param store - the plugin's one todo store.
 * @returns disposers for the three registrations.
 */
function registerTools(ctx, store) {
  const disposers = []

  disposers.push(ctx.tools.register({
    name: 'hub_todo_add',
    host: 'independent',
    description:
      'Add one item to the user\'s personal todo list (the right-sidebar 个人中心 todo panel backed by ~/dsh-vault). '
      + 'Call it when the user says things like "提醒我…", "记一下…", "明天要…", or asks to be reminded. '
      + 'A single sentence usually carries every field: extract the title, project, priority, dueAt, and notes yourself '
      + 'instead of asking the user to repeat them. Set category when the user names an area (工作/生活/学习) and project '
      + 'when the item belongs to a concrete project. '
      + 'Convert relative times ("明天下午3点", "下周一") into an exact ISO 8601 timestamp with timezone '
      + '(e.g. 2026-12-15T15:00:00+08:00); when only a day is named use 09:00 local time.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', description: 'Short imperative todo title.' },
        dueAt: { type: 'string', description: 'Optional ISO 8601 due/reminder timestamp with timezone.' },
        priority: { type: 'string', enum: ['high', 'normal', 'low'], description: 'Priority; defaults to normal.' },
        category: { type: 'string', description: 'Optional life/work area, such as 工作, 生活, 学习.' },
        project: { type: 'string', description: 'Optional project or tag name.' },
        notes: { type: 'string', description: 'Optional details or context.' },
      },
      required: ['title'],
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          todo: { type: 'object' },
          message: { type: 'string' },
        },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Todo added.' }],
    },
    async execute(args) {
      const todo = await store.add(args ?? {})
      const count = await store.counts()
      return {
        ok: true,
        todo,
        message: `Added todo "${todo.title}" (${count.active} active, ${count.total} total).`,
      }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_todo_list',
    host: 'independent',
    description:
      'List or search the user\'s personal todo items from the right-sidebar 个人中心 panel. '
      + 'Use it to answer "我有哪些待办", "今天要做什么", to review a project, or to find the item before updating it. '
      + 'Filters: status picks a group (active = pending + in_progress, done, all) or one exact status; '
      + 'project matches exactly; keyword searches id, title, project, and notes case-insensitively.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: {
          type: 'string',
          enum: ['active', 'done', 'all', 'pending', 'in_progress', 'canceled'],
          description: 'Group or exact-status filter; defaults to active.',
        },
        project: { type: 'string', description: 'Optional exact project name filter.' },
        category: { type: 'string', description: 'Optional exact category filter (工作/生活/学习…).' },
        keyword: { type: 'string', description: 'Optional case-insensitive search over id, title, category, project, and notes.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          count: { type: 'integer' },
          items: { type: 'array', items: { type: 'object' } },
          text: { type: 'string' },
        },
        required: ['count', 'items'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text ?? `${value.count} todo item(s).` }],
    },
    async execute(args) {
      const status = args?.status ?? 'active'
      const items = await store.list({ status, project: args?.project, category: args?.category, keyword: args?.keyword })
      const lines = items.length === 0
        ? 'No matching todo items.'
        : items.map((item, index) => {
          const box = item.status === 'done'
            ? '[x]'
            : item.status === 'canceled' ? '[-]' : item.status === 'in_progress' ? '[~]' : '[ ]'
          const priority = item.priority === 'high' ? ' !high' : item.priority === 'low' ? ' low' : ''
          const project = item.project === null ? '' : ` @${item.project}`
          const category = item.category === null || item.category === undefined ? '' : ` #${item.category}`
          const due = item.dueAt === null ? '' : ` (due ${item.dueAt})`
          return `${index + 1}. ${box} ${item.title}${priority}${category}${project}${due}  id=${item.id}`
        }).join('\n')
      return { count: items.length, items, text: lines }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_todo_update',
    host: 'independent',
    description:
      'Update one personal todo: mark it in progress (status "in_progress"), done ("done"), reopen it ("pending"), '
      + 'cancel it ("canceled"), or change its title, due time, priority, project, or notes. Match the item by exact id '
      + 'first, else by an unambiguous title keyword.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        idOrKeyword: { type: 'string', description: 'Todo id or an unambiguous title keyword.' },
        status: { type: 'string', enum: ['pending', 'in_progress', 'done', 'canceled'] },
        title: { type: 'string' },
        dueAt: { type: 'string', description: 'ISO 8601 timestamp with timezone, or empty to clear.' },
        priority: { type: 'string', enum: ['high', 'normal', 'low'] },
        category: { type: 'string', description: 'Category (area) name, or empty to clear.' },
        project: { type: 'string' },
        notes: { type: 'string' },
      },
      required: ['idOrKeyword'],
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          todo: { type: 'object' },
          message: { type: 'string' },
        },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Todo updated.' }],
    },
    async execute(args) {
      const { idOrKeyword, ...patch } = args ?? {}
      const todo = await store.update(idOrKeyword, patch)
      return {
        ok: true,
        todo,
        message: `Updated todo "${todo.title}" (status ${todo.status}).`,
      }
    },
  }))

  return disposers
}

/**
 * Plugin body: start the loopback API, then register the tools.
 * @param ctx - host context holding `logger`, `effect`, and the tool registry.
 * @param config - optional `vaultDir` and `port` overrides from the profile patch.
 */
export function apply(ctx, config = {}) {
  const vaultDir = typeof config.vaultDir === 'string' && config.vaultDir.trim().length > 0
    ? config.vaultDir.trim()
    : DEFAULT_VAULT_DIR
  const port = Number.isInteger(config.port) && config.port > 0 ? config.port : DEFAULT_PORT
  const store = new TodoStore(vaultDir)
  const knowledge = new KnowledgeStore(vaultDir)
  const source = createSessionSource()
  const sessions = createSessionBridge(ctx, { source })
  const llm = createLlmBridge(ctx, typeof config.llm === 'object' && config.llm !== null ? config.llm : {})
  const memories = createMemoryDistiller({ knowledge, llm, source, vaultDir, logger: ctx.logger })
  const persona = createPersonaAuto({ knowledge, store, llm, logger: ctx.logger })
  const chat = createTodoChat({ store, llm, logger: ctx.logger })
  const importer = createTodoImporter({ store, llm, logger: ctx.logger })
  const adjuster = createTodoAdjuster({ store, llm, logger: ctx.logger })
  const api = createHubApi({ store, knowledge, sessions, memories, persona, chat, importer, adjuster, port, logger: ctx.logger })

  ctx.effect(() => {
    let closed = false
    api.start().then(
      () => {
        if (!closed) ctx.logger.info(`[todo-sidebar] vault: ${vaultDir}`)
        if (!closed) ctx.logger.info(`[todo-sidebar] knowledge: ${knowledge.info().filePath}`)
      },
      (error) => {
        if (!closed) ctx.logger.warn(`[todo-sidebar] local API failed to start: ${error?.message ?? String(error)}`)
      },
    )
    return () => {
      closed = true
      void api.close()
    }
  }, 'todo-sidebar: local API')

  ctx.effect(() => {
    const disposers = [
      ...registerTools(ctx, store),
      ...registerExtraTools(ctx, { knowledge, sessions, store, vaultDir, memories, persona }),
    ]
    return () => {
      for (const dispose of disposers) dispose()
    }
  }, 'todo-sidebar: agent tools')
}