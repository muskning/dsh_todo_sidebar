/**
 * Deterministic period reports for the dsh todo sidebar plugin.
 *
 * One report covers a week, month, or year and can be narrowed to one category
 * or one project. The payload is both structured (for the panel) and Markdown
 * (for `reports/*.md` in the vault and for handing to the Agent). Nothing here
 * consults the network or a model: counts and lists come straight from the
 * todo store.
 */

import { promises as fs } from 'node:fs'
import * as path from 'node:path'

/** Report periods in navigation order. */
export const REPORT_RANGES = ['week', 'month', 'year']
/** Files live under one directory inside the vault. */
const REPORT_DIR = 'reports'
const DAY_MS = 86400000

/** Invalid report input (range, scope). */
export class ReportInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ReportInputError'
  }
}

const pad2 = value => String(value).padStart(2, '0')
const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

/** ISO week number and its week-year; a week belongs to the year of its Thursday. */
function isoWeek(date) {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const weekday = day.getUTCDay() || 7
  day.setUTCDate(day.getUTCDate() + 4 - weekday)
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((day.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7)
  return { year: day.getUTCFullYear(), week }
}

/** Monday 00:00 of the week containing `date`. */
function startOfWeek(date) {
  const start = startOfDay(date)
  return addDays(start, -((start.getDay() + 6) % 7))
}

/** Resolve one period into a half-open [start, end) range and a file base name. */
export function resolvePeriod(range, offset = 0, now = Date.now()) {
  if (!REPORT_RANGES.includes(range)) throw new ReportInputError(`range must be one of ${REPORT_RANGES.join('/')}`)
  const base = new Date(now)
  if (range === 'week') {
    const start = addDays(startOfWeek(base), offset * 7)
    const { year, week } = isoWeek(start)
    return {
      range,
      start: start.getTime(),
      end: addDays(start, 7).getTime(),
      fileBase: `${year}-W${pad2(week)}`,
      label: `${year} W${pad2(week)}`,
      index: week,
      year,
    }
  }
  if (range === 'month') {
    const start = new Date(base.getFullYear(), base.getMonth() + offset, 1)
    return {
      range,
      start: start.getTime(),
      end: new Date(start.getFullYear(), start.getMonth() + 1, 1).getTime(),
      fileBase: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}`,
      label: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}`,
      index: start.getMonth(),
      year: start.getFullYear(),
    }
  }
  const start = new Date(base.getFullYear() + offset, 0, 1)
  return {
    range,
    start: start.getTime(),
    end: new Date(start.getFullYear() + 1, 0, 1).getTime(),
    fileBase: String(start.getFullYear()),
    label: String(start.getFullYear()),
    index: start.getFullYear(),
    year: start.getFullYear(),
  }
}

/** Localized period title. */
function periodTitle(period, lang) {
  const start = new Date(period.start)
  const end = new Date(period.end - 1)
  if (period.range === 'week') {
    return lang === 'zh' ? `${period.year} 年第 ${period.index} 周` : `Week ${period.index}, ${period.year}`
  }
  if (period.range === 'month') {
    return lang === 'zh' ? `${period.year} 年 ${start.getMonth() + 1} 月` : `${period.year}-${pad2(start.getMonth() + 1)}`
  }
  return lang === 'zh' ? `${period.year} 年` : String(period.year)
}

/** Localized date range line. */
function rangeLine(period, lang) {
  const start = new Date(period.start)
  const end = new Date(period.end - 1)
  const left = `${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`
  const right = `${pad2(end.getMonth() + 1)}-${pad2(end.getDate())}`
  return lang === 'zh' ? `${left} 至 ${right}` : `${left} to ${right}`
}

/** Short local timestamp for one item line. */
function shortDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** Case-insensitive exact scope match. */
function inScope(item, scope) {
  if (scope.category !== null && (item.category ?? '').toLowerCase() !== scope.category.toLowerCase()) return false
  if (scope.project !== null && (item.project ?? '').toLowerCase() !== scope.project.toLowerCase()) return false
  return true
}

/** A safe file-name suffix for one scope value. */
function scopeSlug(value) {
  return String(value).replace(/[<>:"/\\|?*\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
}

/** How the report groups its items: a scoped report drills into the other dimension. */
function groupDimension(scope) {
  if (scope.category !== null && scope.project === null) return 'project'
  return 'category'
}

/** Labels for the grouping dimension. */
function dimensionLabel(key, lang) {
  if (key === '__none') return lang === 'zh' ? '未分类' : 'Uncategorized'
  return key
}

/**
 * Build one report from the current todo list.
 * @param items - every stored todo.
 * @param knowledge - optional knowledge entries for the session-digest section.
 * @param options - range, offset, category, project, lang, now.
 * @returns structured payload plus Markdown.
 */
export function buildReport(items, knowledge, options = {}) {
  const lang = options.lang === 'en' ? 'en' : 'zh'
  const period = resolvePeriod(options.range ?? 'week', Number(options.offset ?? 0), options.now ?? Date.now())
  const scope = {
    category: typeof options.category === 'string' && options.category.trim().length > 0 ? options.category.trim() : null,
    project: typeof options.project === 'string' && options.project.trim().length > 0 ? options.project.trim() : null,
  }
  const now = options.now ?? Date.now()
  const cutoff = Math.min(period.end, now)
  const scoped = items.filter(item => inScope(item, scope))
  const activeStatus = item => item.status === 'pending' || item.status === 'in_progress'

  const created = scoped.filter(item => {
    const time = Date.parse(item.createdAt)
    return !Number.isNaN(time) && time >= period.start && time < period.end
  })
  const completed = scoped.filter(item => {
    if (item.status !== 'done' || item.completedAt === null || item.completedAt === undefined) return false
    const time = Date.parse(item.completedAt)
    return !Number.isNaN(time) && time >= period.start && time < period.end
  })
  const canceled = scoped.filter(item => {
    if (item.status !== 'canceled') return false
    const time = Date.parse(item.updatedAt)
    return !Number.isNaN(time) && time >= period.start && time < period.end
  })
  const dueOpen = scoped.filter(item => {
    if (!activeStatus(item) || item.dueAt === null || item.dueAt === undefined || item.dueAt === '') return false
    const time = Date.parse(item.dueAt)
    return !Number.isNaN(time) && time >= period.start && time < period.end
  })
  const overdue = scoped.filter(item => {
    if (!activeStatus(item) || item.dueAt === null || item.dueAt === undefined || item.dueAt === '') return false
    const time = Date.parse(item.dueAt)
    return !Number.isNaN(time) && time < cutoff
  })
  const active = scoped.filter(activeStatus)

  const dimension = groupDimension(scope)
  const groupMap = new Map()
  const groupOf = (item) => {
    const key = dimension === 'project' ? (item.project ?? '__none') : (item.category ?? '__none')
    if (!groupMap.has(key)) groupMap.set(key, { key, label: dimensionLabel(key, lang), done: [], open: [] })
    return groupMap.get(key)
  }
  for (const item of completed) groupOf(item).done.push(item)
  for (const item of dueOpen) groupOf(item).open.push(item)
  for (const item of overdue) groupOf(item).open.push(item)

  const groups = [...groupMap.values()]
    .map((group) => {
      const open = []
      const seen = new Set()
      for (const item of group.open) {
        if (seen.has(item.id)) continue
        seen.add(item.id)
        open.push(item)
      }
      open.sort((a, b) => Date.parse(a.dueAt ?? '') - Date.parse(b.dueAt ?? ''))
      const done = group.done
        .slice()
        .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
      return {
        key: group.key,
        label: group.label,
        doneCount: done.length,
        openCount: open.length,
        done: done.map(item => ({ id: item.id, title: item.title, completedAt: item.completedAt, priority: item.priority })),
        open: open.map(item => ({
          id: item.id,
          title: item.title,
          dueAt: item.dueAt,
          priority: item.priority,
          status: item.status,
        })),
      }
    })
    .sort((a, b) => b.doneCount + b.openCount - (a.doneCount + a.openCount) || a.label.localeCompare(b.label))

  const highlights = active
    .filter(item => item.priority === 'high')
    .sort((a, b) => Date.parse(a.dueAt ?? '') - Date.parse(b.dueAt ?? ''))
    .slice(0, 6)
    .map(item => ({ id: item.id, title: item.title, dueAt: item.dueAt, status: item.status }))

  const digests = (knowledge ?? [])
    .filter(entry => typeof entry.source === 'string' && entry.source.startsWith('session:'))
    .filter(entry => {
      const time = Date.parse(entry.createdAt)
      return !Number.isNaN(time) && time >= period.start && time < period.end
    })
    .slice(0, 6)
    .map(entry => ({ id: entry.id, title: entry.title, createdAt: entry.createdAt }))

  const stats = {
    done: completed.length,
    created: created.length,
    canceled: canceled.length,
    dueOpen: dueOpen.length,
    overdue: overdue.length,
    active: active.length,
  }

  const title = periodTitle(period, lang)
  const scopeLine = [
    scope.category === null ? null : lang === 'zh' ? `分类：${scope.category}` : `Category: ${scope.category}`,
    scope.project === null ? null : lang === 'zh' ? `项目：${scope.project}` : `Project: ${scope.project}`,
  ].filter(Boolean).join(lang === 'zh' ? ' · ' : ' · ')

  const lines = [
    `# ${title}${lang === 'zh' ? ' 总结' : ' report'}`,
    '',
    `> ${lang === 'zh' ? '范围' : 'Range'} ${rangeLine(period, lang)}${scopeLine.length === 0 ? '' : ` · ${scopeLine}`}`,
    `> ${lang === 'zh' ? '由个人中心自动生成，数据来源 todos.json' : 'Generated by the personal hub from todos.json'}`,
    '',
    `## ${lang === 'zh' ? '概览' : 'Overview'}`,
    '',
    `- ${lang === 'zh' ? '完成' : 'Completed'}：${stats.done}`,
    `- ${lang === 'zh' ? '新增' : 'Created'}：${stats.created}`,
    `- ${lang === 'zh' ? '到期未完成' : 'Due, still open'}：${stats.dueOpen}`,
    `- ${lang === 'zh' ? '逾期未完成' : 'Overdue'}：${stats.overdue}`,
    `- ${lang === 'zh' ? '取消' : 'Canceled'}：${stats.canceled}`,
    `- ${lang === 'zh' ? '当前未完成' : 'Open now'}：${stats.active}`,
    '',
    `## ${lang === 'zh' ? (dimension === 'project' ? '项目进展' : '分类进展') : (dimension === 'project' ? 'Projects' : 'Categories')}`,
    '',
  ]
  if (groups.length === 0) {
    lines.push(lang === 'zh' ? '（本期没有相关待办）' : '(No matching todos in this period)', '')
  }
  for (const group of groups) {
    lines.push(`### ${group.label} · ${lang === 'zh' ? `完成 ${group.doneCount} / 未完成 ${group.openCount}` : `${group.doneCount} done / ${group.openCount} open`}`, '')
    for (const item of group.done) {
      lines.push(`- [x] ${item.title}${item.completedAt === null ? '' : `（${shortDate(item.completedAt)}）`}`)
    }
    for (const item of group.open) {
      const due = item.dueAt === null || item.dueAt === undefined ? '' : `（${lang === 'zh' ? '截止' : 'due'} ${shortDate(item.dueAt)}）`
      const mark = item.status === 'in_progress' ? (lang === 'zh' ? '[进行中] ' : '[in progress] ') : ''
      lines.push(`- [ ] ${mark}${item.title}${due}`)
    }
    lines.push('')
  }
  lines.push(`## ${lang === 'zh' ? '关注' : 'Watchlist'}`, '')
  if (highlights.length === 0) {
    lines.push(lang === 'zh' ? '（没有高优先级未完成事项）' : '(No high-priority open items)', '')
  } else {
    for (const item of highlights) {
      const due = item.dueAt === null || item.dueAt === undefined ? '' : `（${lang === 'zh' ? '截止' : 'due'} ${shortDate(item.dueAt)}）`
      lines.push(`- ${item.title}${due}`)
    }
    lines.push('')
  }
  if (digests.length > 0) {
    lines.push(`## ${lang === 'zh' ? '会话摘记' : 'Conversation digests'}`, '')
    for (const entry of digests) lines.push(`- ${entry.title}（${shortDate(entry.createdAt)}）`)
    lines.push('')
  }

  const markdown = `${lines.join('\n')}\n`
  return {
    range: period.range,
    offset: Number(options.offset ?? 0),
    label: title,
    fileBase: period.fileBase,
    rangeLine: rangeLine(period, lang),
    start: new Date(period.start).toISOString(),
    end: new Date(period.end).toISOString(),
    scope,
    dimension,
    stats,
    groups,
    highlights,
    digests,
    markdown,
  }
}

/** Append the scope suffix so two reports of one period never overwrite each other. */
export function reportFileBase(report) {
  const parts = [report.fileBase]
  if (report.scope.category !== null) parts.push(`cat-${scopeSlug(report.scope.category)}`)
  if (report.scope.project !== null) parts.push(`proj-${scopeSlug(report.scope.project)}`)
  return parts.join('-')
}

/** Write one report Markdown file into `<vault>/reports/`. */
export async function saveReport(vaultDir, report) {
  const dir = path.join(vaultDir, REPORT_DIR)
  await fs.mkdir(dir, { recursive: true })
  const name = `${reportFileBase(report)}.md`
  const filePath = path.join(dir, name)
  const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(temp, report.markdown, 'utf8')
  await fs.rename(temp, filePath)
  return { name, filePath }
}

/** List saved reports, newest first. */
export async function listReports(vaultDir) {
  const dir = path.join(vaultDir, REPORT_DIR)
  let names
  try {
    names = await fs.readdir(dir)
  } catch (error) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
  const items = []
  for (const name of names) {
    if (!name.endsWith('.md')) continue
    const stat = await fs.stat(path.join(dir, name))
    items.push({
      name,
      size: stat.size,
      updatedAt: new Date(stat.mtimeMs).toISOString(),
    })
  }
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** Read one saved report by file name; rejects path traversal. */
export async function readReport(vaultDir, name) {
  if (typeof name !== 'string' || !name.endsWith('.md') || name.includes('/') || name.includes('\\') || name.includes('..')) {
    throw new ReportInputError('report name must be a plain .md file name')
  }
  const filePath = path.join(vaultDir, REPORT_DIR, name)
  try {
    return { name, content: await fs.readFile(filePath, 'utf8') }
  } catch (error) {
    if (error?.code === 'ENOENT') throw new ReportInputError(`no saved report named ${name}`)
    throw error
  }
}