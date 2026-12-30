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
    project: '工作', category: '工作', dueAt: iso(-2), notes: '这是一段比较长的备注，用来验证展开后的换行，同时确认备注里有中文和标点时也不会破坏布局。',
    createdAt: iso(-6), updatedAt: iso(-1), completedAt: null,
  },
  {
    id: 't-2', title: '今天的普通任务', status: 'pending', priority: 'normal',
    project: '生活', category: '生活', dueAt: iso(0), notes: null,
    createdAt: iso(-3), updatedAt: iso(-3), completedAt: null,
  },
  {
    id: 't-3', title: '没有项目也没有截止的低优先级任务', status: 'pending', priority: 'low',
    project: null, category: null, dueAt: null, notes: '',
    createdAt: iso(-1), updatedAt: iso(-1), completedAt: null,
  },
  {
    id: 't-4', title: '已经完成的任务', status: 'done', priority: 'normal',
    project: '工作', category: '工作', dueAt: iso(-1), notes: null,
    createdAt: iso(-8), updatedAt: iso(-1), completedAt: iso(-1),
  },
  {
    id: 't-5', title: '已取消的任务', status: 'canceled', priority: 'normal',
    project: '生活', category: '生活', dueAt: iso(3), notes: null,
    createdAt: iso(-4), updatedAt: iso(-2), completedAt: iso(-2),
  },
  {
    id: 't-6', title: '下周到期的任务', status: 'pending', priority: 'normal',
    project: '工作', category: '工作', dueAt: iso(6), notes: '补充说明',
    createdAt: iso(-2), updatedAt: iso(-2), completedAt: null,
  },
  {
    id: 't-7', title: '明天下午的评审', status: 'pending', priority: 'high',
    project: '工作', category: '学习', dueAt: iso(1, 15), notes: null,
    createdAt: iso(-1), updatedAt: iso(-1), completedAt: null,
  },
]

/** Clustered deadlines for the timeline density assertions: two items share a slot, three share another. */
export const SAMPLE_DENSE = [
  ['d-1', '明天上午一', 'normal', iso(1, 9)],
  ['d-2', '明天上午二', 'normal', iso(1, 9)],
  ['d-3', '明天下午一', 'high', iso(1, 15)],
  ['d-4', '明天下午二', 'normal', iso(1, 15)],
  ['d-5', '明天下午三', 'normal', iso(1, 15)],
  ['d-6', '这周五前评审', 'normal', iso(4, 10)],
  ['d-7', '这周五前交付', 'normal', iso(4, 10)],
  ['d-8', '下月复盘', 'normal', iso(20, 11)],
].map(([id, title, priority, dueAt]) => ({
  id, title, status: 'pending', priority, project: null, category: null, dueAt,
  notes: null, createdAt: iso(-3), updatedAt: iso(-3), completedAt: null,
}))

/** Knowledge entries shaped like `GET /knowledge` items. */
export const KNOWLEDGE = [
  {
    id: 'kb-1', title: 'DSH 插件回环 API 约定',
    body: '插件宿主在 127.0.0.1 的 37891 起 10 个端口内监听，浏览器端探测 /api/hub/ping 确认身份。\n所有数据留在本机。',
    tags: ['插件', 'API'], source: null, createdAt: iso(-9), updatedAt: iso(-2),
  },
  {
    id: 'kb-2', title: '会话摘要：待办面板设计',
    body: '- 提问：如何把待办统一到一个侧栏？\n- 结论：四个视图加分类分组，知识库和报告共享同一个存储。',
    tags: ['会话摘要', '设计'], source: 'session:s-1', sourceSessionId: 's-1', status: 'auto',
    createdAt: iso(-3), updatedAt: iso(-3),
  },
  {
    id: 'kb-3', title: '发布检查清单',
    body: '1. node --check 全部宿主文件\n2. smoke / render\n3. 截图逐张审查',
    tags: ['发布'], source: null, createdAt: iso(-1), updatedAt: iso(-1),
  },
  {
    id: 'kb-4', title: '解析器选型对比',
    body: '| 方案 | 依赖 | 结论 |\n| --- | --- | --- |\n| 自研轻量正则 | 无 | 只做笔记够用 |\n| pdf.js 解析 | 重 | 留给资料空间插件 |\n\n- [x] 表格渲染\n- [ ] 帮助文档',
    tags: ['选型'], source: null, createdAt: iso(-4), updatedAt: iso(-4),
  },
]

/** Prior conversations shaped like `GET /sessions` items; consumed by host-side tests, not the panel. */
export const SESSIONS = [
  { id: 's-1', title: '待办面板四视图改造', createdAt: iso(-3), updatedAt: iso(-1), cwd: 'E:/gitees/localharness' },
  { id: 's-2', title: '会话检索服务调研', createdAt: iso(-6), updatedAt: iso(-5), cwd: null },
  { id: 's-3', title: null, createdAt: iso(-8), updatedAt: iso(-8), cwd: null },
]

/** One conversation shaped like `GET /sessions/:id`. */
export const SESSION_DETAIL = {
  id: 's-1',
  title: '待办面板四视图改造',
  createdAt: iso(-3),
  messages: [
    { role: 'user', time: NOW - 3 * 86400000, text: '把侧栏统一成一个待办面板：概览、清单、日历、甘特图。' },
    { role: 'assistant', time: NOW - 3 * 86400000 + 60000, text: '已实现四视图；日历拆成月/周两种模式，分组支持折叠。' },
    { role: 'user', time: NOW - 86400000, text: '再加分类和报告。' },
    { role: 'assistant', time: NOW - 86400000 + 60000, text: '分类字段已贯通 store/API/工具/UI；周报按月报年报都可生成 Markdown。' },
  ],
  excerpt: '- 提问：把侧栏统一成一个待办面板：概览、清单、日历、甘特图。\n- 结论：分类字段已贯通 store/API/工具/UI；周报按月报年报都可生成 Markdown。',
  transcript: '用户：把侧栏统一成一个待办面板：概览、清单、日历、甘特图。\n助手：已实现四视图；日历拆成月/周两种模式，分组支持折叠。',
  truncated: false,
}

/** A week report shaped like `buildReport`'s payload. */
export const REPORT = {
  range: 'week',
  offset: 0,
  label: '2026 年第 50 周',
  fileBase: '2026-W50',
  rangeLine: '12-07 至 12-13',
  start: iso(-7), end: iso(0),
  scope: { category: null, project: null },
  dimension: 'category',
  stats: { done: 1, created: 3, canceled: 1, dueOpen: 2, overdue: 1, active: 4 },
  groups: [
    {
      key: '工作', label: '工作', doneCount: 1, openCount: 2,
      done: [{ id: 't-4', title: '已经完成的任务', completedAt: iso(-1), priority: 'normal' }],
      open: [
        { id: 't-1', title: '逾期的高优先级任务', dueAt: iso(-2), priority: 'high', status: 'in_progress' },
        { id: 't-6', title: '下周到期的任务', dueAt: iso(6), priority: 'normal', status: 'pending' },
      ],
    },
    {
      key: '学习', label: '学习', doneCount: 0, openCount: 1,
      done: [],
      open: [{ id: 't-7', title: '明天下午的评审', dueAt: iso(1, 15), priority: 'high', status: 'pending' }],
    },
  ],
  highlights: [
    { id: 't-1', title: '逾期的高优先级任务', dueAt: iso(-2), status: 'in_progress' },
    { id: 't-7', title: '明天下午的评审', dueAt: iso(1, 15), status: 'pending' },
  ],
  digests: [{ id: 'kb-2', title: '会话摘要：待办面板设计', createdAt: iso(-3) }],
  markdown: '# 2026 年第 50 周 总结\n',
}

/** A month report so the period controls show a matching label in previews. */
export const REPORT_MONTH = {
  ...REPORT,
  range: 'month',
  label: '2026 年 12 月',
  fileBase: '2026-12',
  rangeLine: '12-01 至 12-31',
}

/** The about-me doc shown on the home peek and the memory tab. */
export const PERSONA = '我是 ning，独立开发者。\n偏好中文沟通与确定性交付；当前目标是先把自己的 dsh 做成个人档案中心。'

/** Saved report files shaped like `GET /reports` items. */
export const SAVED_REPORTS = [
  { name: '2026-W50.md', size: 1200, updatedAt: iso(-1) },
  { name: '2026-11.md', size: 900, updatedAt: iso(-20) },
]

/** A loaded report file shaped like `GET /reports/file`. */
export const REPORT_FILE = { name: '2026-W50.md', content: '# 2026 年第 50 周 总结\n\n- 完成：1\n' }

/** Force the component's own state so SSR can reach views it normally polls into. */
function makeReact(ReactReal, view, groupBy, expandedId, calMode, collapsedGroup, extra) {
  const week = calMode === 'week'
  const forced = {
    0: 'ready', 1: extra.items ?? SAMPLE,
    2: { markdownPath: '~/dsh-vault/TODO.md', knowledgePath: '~/dsh-vault/knowledge.json', reportsDir: '~/dsh-vault/reports' },
    7: view, 8: 'active', 9: groupBy, 10: '',
    11: week ? new Date(NOW) : new Date(new Date(NOW).getFullYear(), new Date(NOW).getMonth(), 1),
    12: new Date(NOW).toISOString().slice(0, 10),
    13: calMode ?? 'month',
    14: 4,
    15: extra.expandedId ?? expandedId ?? null,
    17: extra.knowledgeMode ?? 'recall',
    18: KNOWLEDGE,
    19: extra.knowledgeTags ?? ['会话摘要', '发布', '插件', '设计'],
    20: '',
    21: null,
    22: 'ready',
    23: extra.knowledgeOpenId ?? null,
    24: extra.knowledgeForm ?? null,
    25: extra.knowledgeDraft ?? { title: '会话摘要：待办面板设计', tags: '会话摘要, 设计', body: '- 提问：如何把待办统一到一个侧栏？\n- 结论：四个视图加分组，知识库和报告共享同一个存储。' },
    26: extra.reportRange ?? 'week',
    27: extra.reportOffset ?? 0,
    28: '',
    29: extra.reportRange === 'month' ? REPORT_MONTH : REPORT,
    30: 'ready',
    31: SAVED_REPORTS,
    32: extra.reportView ?? null,
    33: extra.taskMode ?? 'list',
    34: extra.personaContent ?? PERSONA,
    35: extra.personaDraft ?? extra.personaContent ?? PERSONA,
    36: 'ready',
    37: extra.memoryStatus ?? {
      available: true, running: false, pending: 2, lastRunAt: iso(-1), lastError: null,
      lastResult: { at: iso(-1), started: true, processed: 1, created: 2, skipped: 0, failures: [] },
      route: { provider: 'deepseek', model: 'deepseek-chat' },
    },
    38: extra.memoryPhase ?? 'ready',
    39: 0,
    40: extra.personaMeta ?? { generatedAt: iso(-1), sources: { knowledge: 3, todos: 4 } },
    41: extra.personaAuto ?? 'idle',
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
export function loadPanel(React, view, groupBy, expandedId, calMode, collapsedGroup, extra = {}) {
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
    if (name === 'react') return makeReact(React, view, groupBy, expandedId, calMode, collapsedGroup, extra)
    throw new Error(`unexpected require: ${name}`)
  }).apply(ctx)
  if (component === null) throw new Error('client.js did not register the tab body')
  return { component, cleanups }
}

export const VIEWS = [
  ['home', 'time', ['今天', '近 7 天完成', '即将到期', '最近完成', '最近回忆', '待办', '我的', 'tsw-tab', 'class="tsw-chat-input"', 'class="tsw-chat-send"', '对话式待办', 'class="tsw-run" data-status="in_progress" data-action="done"', 'aria-label="进行中"', 'class="tsw-run-state">进行中</span>', 'class="tsw-run-action" aria-hidden="true">完成</span>', '!tsw-check', '!执行']],
  ['tasks', 'time', ['按时间', '已逾期', '逾期的高优先级任务', 'class="tsw-ghost tsw-import" title="从 Markdown / TXT / CSV / JSON 文件提取待办"', 'accept=".md,.markdown,.txt,.text,.csv,.tsv,.json,text/markdown,text/plain,text/csv,text/tab-separated-values,application/json"', 'tsw-group-chevron', 'class="tsw-timeline"', 'class="tsw-tl-item"', 'class="tsw-tl-when"', 'class="tsw-tl-date"', 'class="tsw-tl-clock"', 'class="tsw-tl-dot"', 'class="tsw-tl-rail"', 'class="tsw-tl-card"', 'class="tsw-chat-input"', 'class="tsw-chat-send"', 'class="tsw-tl-heat"', 'class="tsw-tl-heat-col" data-level="0"', 'class="tsw-tl-heat-col" data-level="1"', 'class="tsw-tl-heat-bar"', 'class="tsw-tl-heat-label"', 'class="tsw-run" data-status="pending" data-action="start"', 'class="tsw-run" data-status="in_progress" data-action="done"', 'class="tsw-run-state">未开始</span>', 'class="tsw-run-state">进行中</span>', 'class="tsw-run-action" aria-hidden="true">开始</span>', 'class="tsw-run-action" aria-hidden="true">完成</span>', '!tsw-check', '!class="tsw-adjust-input"', '!执行']],
  ['tasks', 'time', ['class="tsw-card-detail"', 'class="tsw-detail-notes"', 'class="tsw-adjust-form"', 'class="tsw-adjust-input"', 'placeholder="输入调整，如：延后2天"', 'class="tsw-adjust-send"', '>应用</button>', '!tsw-check', '!执行'], undefined, { expandedId: 't-1' }],
  ['tasks', 'time', ['按时间', 'class="tsw-tl-heat"', 'class="tsw-tl-heat-col" data-level="1"', 'class="tsw-tl-heat-col" data-level="2"', 'class="tsw-tl-heat-col" data-level="3"', 'data-id="d-1" data-status="pending" data-prio="normal" data-density="2"', 'data-id="d-3" data-status="pending" data-prio="high" data-density="3"', 'title="同一时段共 3 项"', 'class="tsw-tl-dot" data-status="pending" data-prio="high" data-late="false" data-density="3" title="同一时段共 3 项">3</span>', 'class="tsw-run-state">未开始</span>', 'class="tsw-run-action" aria-hidden="true">开始</span>', '!class="tsw-run" data-action="done"', '!tsw-check', '!执行'], undefined, { items: SAMPLE_DENSE }],
  ['tasks', 'project', ['按项目', '未分组', 'class="tsw-chat-input"', '!class="tsw-check"', '!class="tsw-timeline"']],
  ['tasks', 'category', ['按分类', '未分类']],
  ['tasks', 'time', ['tsw-cal-event', '今天'], undefined, { taskMode: 'calendar' }],
  ['tasks', 'time', ['tsw-week-strip', 'tsw-week-day'], 'week', { taskMode: 'calendar' }],
  ['tasks', 'time', ['tsw-gantt-bar', 'tsw-gantt-today', 'tsw-gantt-legend'], undefined, { taskMode: 'gantt' }],
  ['memory', 'time', ['回忆', '关于我', '会话摘要', 'tsw-kb-card', 'tsw-memory-strip', '自动提炼', '待提炼 2 个对话', '立即整理']],
  ['memory', 'time', ['会话摘要', 'tsw-kb-card'], undefined, { knowledgeTags: [{ tag: '会话摘要', count: 2 }, { tag: '发布', count: 1 }] }],
  ['memory', 'time', ['tsw-kb-title'], undefined, { knowledgeOpenId: 'kb-2' }],
  ['memory', 'time', ['编辑', '填入会话', '删除'], undefined, { knowledgeOpenId: 'kb-2' }],
  ['memory', 'time', ['模型服务不可用', '立即整理'], undefined, { memoryPhase: 'error' }],
  ['knowledge', 'time', ['搜索文档标题 / 正文 / 标签', '新建文档', '导入', 'tsw-doc-card', '字', 'DSH 插件回环 API 约定', '发布检查清单', '!会话摘要：待办面板设计', '!自动提炼'], undefined, { knowledgeTags: ['插件', 'API', '发布'] }],
  ['knowledge', 'time', ['tsw-form', '正文（支持 Markdown）'], undefined, { knowledgeForm: 'new', knowledgeDraft: { title: '', tags: '', body: '' }, knowledgeTags: ['插件', 'API', '发布'] }],
  ['knowledge', 'time', ['tsw-doc-body', '返回', '编辑', '填入会话', '复制', '导出 .md', '删除', '所有数据留在本机'], undefined, { knowledgeOpenId: 'kb-1', knowledgeTags: ['插件', 'API', '发布'] }],
  ['knowledge', 'time', ['tsw-doc-body', 'tsw-md-list', 'node --check 全部宿主文件'], undefined, { knowledgeOpenId: 'kb-3', knowledgeTags: ['插件', 'API', '发布'] }],
  ['knowledge', 'time', ['tsw-md-table', '自研轻量正则', 'tsw-md-check'], undefined, { knowledgeOpenId: 'kb-4', knowledgeTags: ['插件', 'API', '发布'] }],
  ['memory', 'time', ['tsw-form', 'persona.md', '保存关于我', '重新整理', '让 Agent 帮我整理', '整理于'], undefined, { knowledgeMode: 'persona' }],
  ['tasks', 'time', ['周报', 'tsw-stats', '已保存的报告', '2026-W50.md'], undefined, { taskMode: 'reports' }],
  ['tasks', 'time', ['月报', 'tsw-report-group'], undefined, { taskMode: 'reports', reportRange: 'month' }],
]