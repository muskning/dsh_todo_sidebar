/**
 * Shared test harness: loads client.js against a stubbed host so the panel can
 * be rendered outside dsh — server-side for assertions, as HTML for previews.
 */
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const pnpm = 'E:/gitees/localharness/deepseek-harness/node_modules/.pnpm'
const reactDir = process.env.DSH_REACT_DIR ?? join(pnpm, 'react@19.3.1/node_modules/react')
const reactDomDir = process.env.DSH_REACT_DOM_DIR ?? join(pnpm, 'react-dom@19.3.1_react@19.3.1/node_modules/react-dom')

export const hasReact = () => existsSync(reactDir) && existsSync(reactDomDir)

export function loadReact() {
  const require = createRequire(import.meta.url)
  return {
    React: require(reactDir),
    renderToStaticMarkup: require(join(reactDomDir, 'server.node.js')).renderToStaticMarkup,
  }
}

const NOW = Date.now()
const iso = (offsetDays, hour = 9) => {
  const date = new Date(NOW + offsetDays * 86400000)
  date.setHours(hour, 30, 0, 0)
  return date.toISOString()
}

export const SAMPLE = [
  {
    id: 't-1', title: '逾期的高优先级任务', status: 'in_progress', priority: 'high',
    project: '工作', dueAt: iso(-2), notes: '这是一段比较长的备注，用来验证展开后的换行，同时确认备注里有中文和标点时也不会破坏布局。',
    createdAt: iso(-6), updatedAt: iso(-1), completedAt: null,
  },
  {
    id: 't-2', title: '今天的普通任务', status: 'pending', priority: 'normal',
    project: '生活', dueAt: iso(0), notes: null,
    createdAt: iso(-3), updatedAt: iso(-3), completedAt: null,
  },
  {
    id: 't-3', title: '没有项目也没有截止的低优先级任务', status: 'pending', priority: 'low',
    project: null, dueAt: null, notes: '',
    createdAt: iso(-1), updatedAt: iso(-1), completedAt: null,
  },
  {
    id: 't-4', title: '已经完成的任务', status: 'done', priority: 'normal',
    project: '工作', dueAt: iso(-1), notes: null,
    createdAt: iso(-8), updatedAt: iso(-1), completedAt: iso(-1),
  },
  {
    id: 't-5', title: '已取消的任务', status: 'canceled', priority: 'normal',
    project: '生活', dueAt: iso(3), notes: null,
    createdAt: iso(-4), updatedAt: iso(-2), completedAt: iso(-2),
  },
  {
    id: 't-6', title: '下周到期的任务', status: 'pending', priority: 'normal',
    project: '工作', dueAt: iso(6), notes: '补充说明',
    createdAt: iso(-2), updatedAt: iso(-2), completedAt: null,
  },
  {
    id: 't-7', title: '明天下午的评审', status: 'pending', priority: 'high',
    project: '工作', dueAt: iso(1, 15), notes: null,
    createdAt: iso(-1), updatedAt: iso(-1), completedAt: null,
  },
]

/** Force the component's own state so SSR can reach views it normally polls into. */
function makeReact(ReactReal, view, groupBy, expandedId, calMode, collapsedGroup) {
  const week = calMode === 'week'
  const forced = {
    0: 'ready', 1: SAMPLE, 2: { markdownPath: '~/dsh-vault/TODO.md' },
    7: view, 8: 'active', 9: groupBy, 10: '',
    11: week ? new Date(NOW) : new Date(new Date(NOW).getFullYear(), new Date(NOW).getMonth(), 1),
    12: new Date(NOW).toISOString().slice(0, 10),
    13: calMode ?? 'month',
    14: 4,
    15: expandedId ?? null,
  }
  if (collapsedGroup !== undefined) forced[16] = new Set([collapsedGroup])
  let index = 0
  return {
    ...ReactReal,
    useState(initial) {
      const slot = index++
      if (slot in forced) return [forced[slot], () => {}]
      return ReactReal.useState(initial)
    },
  }
}

/** Mount the plugin with a fake ctx and return its registered tab body. */
export function loadPanel(React, view, groupBy, expandedId, calMode, collapsedGroup) {
  const source = readFileSync(resolve(here, '../client.js'), 'utf8')
  let definition = null
  const window = {
    __ModuleLoader__: { load(value) { definition = value } },
  }
  new Function('window', source)(window)
  if (definition === null) throw new Error('client.js did not register a module')

  const dictionaries = new Map()
  const cleanups = []
  let component = null
  const ctx = {
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
      return cleanup
    },
    slots: {
      inject(_name, factory) { return factory() },
      register(_config, value) { component = value; return () => { component = null } },
    },
    sessions: { binding() { return null } },
    locale: {
      register(namespace, dicts) { dictionaries.set(namespace, dicts); return () => dictionaries.delete(namespace) },
      bind(namespace) {
        const bundle = dictionaries.get(namespace) ?? {}
        const dict = bundle[process.env.DSH_LOCALE ?? 'zh'] ?? {}
        return (key, params) => {
          const text = dict[key] ?? key
          if (params === undefined) return text
          return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
        }
      },
    },
    sidebarRightTabs: { register() { return () => {} } },
  }
  definition.factory((name) => {
    if (name === 'react') return makeReact(React, view, groupBy, expandedId, calMode, collapsedGroup)
    throw new Error(`unexpected require: ${name}`)
  }).apply(ctx)
  if (component === null) throw new Error('client.js did not register the tab body')
  return { component, cleanups }
}

export const VIEWS = [
  ['overview', 'time', ['今天', '近 7 天完成', '即将到期']],
  ['todos', 'time', ['按时间', '已逾期', '逾期的高优先级任务', 'tsw-group-chevron']],
  ['todos', 'project', ['按项目', '未分组']],
  ['calendar', 'time', ['tsw-cal-event', '今天']],
  ['calendar', 'time', ['tsw-week-strip', 'tsw-week-day'], 'week'],
  ['gantt', 'time', ['tsw-gantt-bar', 'tsw-gantt-today', 'tsw-gantt-legend']],
]