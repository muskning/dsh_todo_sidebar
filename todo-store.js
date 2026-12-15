/**
 * Host-side personal todo store for the dsh todo sidebar plugin.
 *
 * `todos.json` is the source of truth; every mutation replaces it atomically
 * and regenerates `TODO.md` as a human-readable mirror. The module imports
 * node builtins only and is never loaded by the browser half.
 */

import { promises as fs } from 'node:fs'
import * as path from 'node:path'

/** Lifecycle states a todo may hold. */
export const STATUSES = ['pending', 'in_progress', 'done', 'canceled']
/** Priorities a todo may hold. */
export const PRIORITIES = ['high', 'normal', 'low']
/** List filters: groups (`active`, `done`, `all`) or one exact status. */
export const FILTERS = ['active', 'done', 'all', 'pending', 'in_progress', 'canceled']

/** Unfinished states, the `active` filter. */
const ACTIVE_STATUSES = new Set(['pending', 'in_progress'])

/** Invalid caller input (title, status, priority, timestamp). */
export class TodoInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'TodoInputError'
  }
}

/** No todo matches the id or keyword. */
export class TodoNotFoundError extends Error {
  constructor(keyword) {
    super(`no todo matches "${keyword}"`)
    this.name = 'TodoNotFoundError'
  }
}

/** A keyword matches more than one todo; the caller must be more specific. */
export class TodoAmbiguousError extends Error {
  constructor(keyword, titles) {
    super(`several todos match "${keyword}": ${titles.map(title => `"${title}"`).join(', ')}`)
    this.name = 'TodoAmbiguousError'
    this.titles = titles
  }
}

/** Trimmed text, or null when absent or blank. */
function cleanText(value) {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text.length > 0 ? text : null
}

/** A required non-empty title. */
function normalizeTitle(value) {
  const title = cleanText(value)
  if (title === null) throw new TodoInputError('title must be a non-empty string')
  return title
}

/** An ISO 8601 timestamp, normalized to UTC, or null. */
function normalizeDue(value) {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  if (text.length === 0) return null
  const parsed = Date.parse(text)
  if (Number.isNaN(parsed)) throw new TodoInputError(`dueAt is not a valid ISO 8601 timestamp: ${text}`)
  return new Date(parsed).toISOString()
}

/** A priority from {@link PRIORITIES}; absent means `normal`. */
function normalizePriority(value) {
  if (value === undefined || value === null || value === '') return 'normal'
  if (!PRIORITIES.includes(value)) throw new TodoInputError(`priority must be one of ${PRIORITIES.join('/')}`)
  return value
}

/** A status from {@link STATUSES}. */
function normalizeStatus(value) {
  if (!STATUSES.includes(value)) throw new TodoInputError(`status must be one of ${STATUSES.join('/')}`)
  return value
}

/** Local `YYYY-MM-DD HH:mm` for a stored ISO timestamp, or empty text. */
export function formatLocal(iso) {
  if (typeof iso !== 'string' || iso.length === 0) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** One fresh todo id. */
function newId() {
  return `todo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/** Keep the persisted shape trustworthy when the file was edited by hand. */
function normalizeStored(raw) {
  if (typeof raw !== 'object' || raw === null) return null
  const title = cleanText(raw.title)
  if (title === null) return null
  const status = STATUSES.includes(raw.status) ? raw.status : 'pending'
  const priority = PRIORITIES.includes(raw.priority) ? raw.priority : 'normal'
  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : newId(),
    title,
    status,
    priority,
    category: cleanText(raw.category),
    project: cleanText(raw.project),
    dueAt: typeof raw.dueAt === 'string' && raw.dueAt.length > 0 ? raw.dueAt : null,
    notes: cleanText(raw.notes),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : null,
  }
}

/** Write one file through a temp sibling then rename, so readers never see half a file. */
async function writeAtomic(filePath, content) {
  const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(temp, content, 'utf8')
  await fs.rename(temp, filePath)
}

/** Display order: in progress, pending, done, canceled; earliest due first. */
function sortForDisplay(items) {
  const rank = item => (item.status === 'in_progress' ? 0 : item.status === 'pending' ? 1 : item.status === 'done' ? 2 : 3)
  const due = item => (item.dueAt === null ? Number.MAX_SAFE_INTEGER : Date.parse(item.dueAt))
  return [...items].sort((a, b) => rank(a) - rank(b) || due(a) - due(b) || a.createdAt.localeCompare(b.createdAt))
}

/**
 * Deterministic personal todo list over two files in one vault directory.
 *
 * Reads never block on each other; every mutation is serialized through one
 * queue so the JSON file and the Markdown mirror always agree.
 */
export class TodoStore {
  /**
   * @param vaultDir - directory holding `todos.json` and `TODO.md`.
   * @param options - test seams (`now`).
   */
  constructor(vaultDir, options = {}) {
    this.vaultDir = vaultDir
    this.filePath = path.join(vaultDir, 'todos.json')
    this.markdownPath = path.join(vaultDir, 'TODO.md')
    this.now = options.now ?? (() => Date.now())
    this.items = null
    this.loading = null
    this.queue = Promise.resolve()
  }

  /** Load (or create) the store; idempotent. */
  async init() {
    await this.ensureLoaded()
    return this
  }

  /** Paths the UI and tools report. */
  info() {
    return {
      vaultDir: this.vaultDir,
      filePath: this.filePath,
      markdownPath: this.markdownPath,
    }
  }

  ensureLoaded() {
    if (this.items !== null) return Promise.resolve()
    if (this.loading === null) {
      this.loading = this.load().catch((error) => {
        this.loading = null
        throw error
      })
    }
    return this.loading
  }

  /** Read the JSON file; a missing file seeds from a legacy TODO.md when present. */
  async load() {
    await fs.mkdir(this.vaultDir, { recursive: true })
    let raw
    try {
      raw = await fs.readFile(this.filePath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
      this.items = await this.importLegacyMarkdown()
      await this.persist()
      return
    }
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error(`todos file is not valid JSON: ${this.filePath}`)
    }
    const list = Array.isArray(parsed?.items) ? parsed.items : []
    this.items = list.map(normalizeStored).filter(item => item !== null)
  }

  /** First-run continuity: adopt `- [ ]` / `- [x]` lines from an existing TODO.md. */
  async importLegacyMarkdown() {
    let text
    try {
      text = await fs.readFile(this.markdownPath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      throw error
    }
    const now = new Date(this.now()).toISOString()
    const items = []
    for (const line of text.split(/\r?\n/)) {
      const match = /^\s*[-*]\s+\[( |x|X)\]\s+(.+)$/.exec(line)
      if (match === null) continue
      const title = match[2].replace(/\*\*/g, '').replace(/`/g, '').trim()
      if (title.length === 0) continue
      const done = match[1] !== ' '
      items.push({
        id: newId(),
        title,
        status: done ? 'done' : 'pending',
        priority: 'normal',
        category: null,
        project: null,
        dueAt: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
        completedAt: done ? now : null,
      })
    }
    return items
  }

  /** Persist the JSON snapshot, then regenerate the Markdown mirror. */
  async persist() {
    const snapshot = {
      version: 1,
      updatedAt: new Date(this.now()).toISOString(),
      items: this.items,
    }
    await writeAtomic(this.filePath, `${JSON.stringify(snapshot, null, 2)}\n`)
    await writeAtomic(this.markdownPath, this.renderMarkdown())
  }

  /** Serialize one mutation behind every earlier mutation. */
  enqueue(task) {
    const run = this.queue.then(async () => {
      await this.ensureLoaded()
      const result = await task()
      await this.persist()
      return result
    })
    this.queue = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  /** Load, filter, and sort a copy of the list. `keyword` matches id, title, category, project, and notes. */
  async list({ status = 'active', category, project, keyword } = {}) {
    await this.ensureLoaded()
    if (!FILTERS.includes(status)) throw new TodoInputError(`status must be one of ${FILTERS.join('/')}`)
    let items = this.items
    if (status === 'active') items = items.filter(item => ACTIVE_STATUSES.has(item.status))
    else if (status !== 'all') items = items.filter(item => item.status === status)
    if (typeof category === 'string' && category.trim().length > 0) {
      const needle = category.trim().toLowerCase()
      items = items.filter(item => (item.category ?? '').toLowerCase() === needle)
    }
    if (typeof project === 'string' && project.trim().length > 0) {
      const needle = project.trim().toLowerCase()
      items = items.filter(item => (item.project ?? '').toLowerCase() === needle)
    }
    if (typeof keyword === 'string' && keyword.trim().length > 0) {
      const needle = keyword.trim().toLowerCase()
      items = items.filter(item => [item.id, item.title, item.category ?? '', item.project ?? '', item.notes ?? '']
        .some(text => text.toLowerCase().includes(needle)))
    }
    return sortForDisplay(items).map(item => ({ ...item }))
  }

  /** Counts for the header badge and tool results. */
  async counts() {
    await this.ensureLoaded()
    const count = status => this.items.filter(item => item.status === status).length
    const done = count('done')
    const canceled = count('canceled')
    const inProgress = count('in_progress')
    const pending = count('pending')
    return { pending, inProgress, done, canceled, active: pending + inProgress, total: this.items.length }
  }

  /** Append one todo and return the created item. */
  async add(input = {}) {
    const title = normalizeTitle(input.title)
    const dueAt = normalizeDue(input.dueAt)
    const priority = normalizePriority(input.priority)
    const category = cleanText(input.category)
    const project = cleanText(input.project)
    const notes = cleanText(input.notes)
    return this.enqueue(async () => {
      const now = new Date(this.now()).toISOString()
      const item = {
        id: newId(),
        title,
        status: 'pending',
        priority,
        category,
        project,
        dueAt,
        notes,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      }
      this.items.push(item)
      return { ...item }
    })
  }

  /** Resolve one todo by exact id, else by unambiguous title keyword. */
  resolve(idOrKeyword) {
    const keyword = normalizeTitle(idOrKeyword)
    const byId = this.items.find(item => item.id === keyword)
    if (byId !== undefined) return byId
    const needle = keyword.toLowerCase()
    const matches = this.items.filter(item => item.title.toLowerCase().includes(needle))
    if (matches.length === 0) throw new TodoNotFoundError(keyword)
    if (matches.length > 1) throw new TodoAmbiguousError(keyword, matches.map(item => item.title))
    return matches[0]
  }

  /** Apply a partial patch to one todo and return the updated copy. */
  async update(idOrKeyword, patch = {}) {
    const status = patch.status === undefined ? undefined : normalizeStatus(patch.status)
    const title = patch.title === undefined ? undefined : normalizeTitle(patch.title)
    const dueAt = patch.dueAt === undefined ? undefined : normalizeDue(patch.dueAt)
    const priority = patch.priority === undefined ? undefined : normalizePriority(patch.priority)
    const category = patch.category === undefined ? undefined : cleanText(patch.category)
    const project = patch.project === undefined ? undefined : cleanText(patch.project)
    const notes = patch.notes === undefined ? undefined : cleanText(patch.notes)
    return this.enqueue(async () => {
      const item = this.resolve(idOrKeyword)
      const now = new Date(this.now()).toISOString()
      if (title !== undefined) item.title = title
      if (priority !== undefined) item.priority = priority
      if (category !== undefined) item.category = category
      if (project !== undefined) item.project = project
      if (dueAt !== undefined) item.dueAt = dueAt
      if (notes !== undefined) item.notes = notes
      if (status !== undefined) {
        item.status = status
        item.completedAt = status === 'done' ? (item.completedAt ?? now) : null
      }
      item.updatedAt = now
      return { ...item }
    })
  }

  /** Remove one todo and return the removed copy. */
  async remove(idOrKeyword) {
    return this.enqueue(async () => {
      const item = this.resolve(idOrKeyword)
      this.items = this.items.filter(entry => entry.id !== item.id)
      return { ...item }
    })
  }

  /** Regenerate the Markdown mirror from the current items. */
  renderMarkdown() {
    const active = sortForDisplay(this.items.filter(item => ACTIVE_STATUSES.has(item.status)))
    const finished = [...this.items.filter(item => item.status === 'done')]
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
    const canceled = this.items.filter(item => item.status === 'canceled')
    const lines = [
      '# 个人待办',
      '',
      '> 本文件由 dsh todo sidebar 根据 todos.json 自动生成；请通过右侧栏面板或 Agent 工具修改。',
      '',
      '## 未完成',
      '',
    ]
    if (active.length === 0) lines.push('（暂无）')
    for (const item of active) {
      lines.push(`- [ ] ${lineTitle(item)}`)
      lines.push(...lineMeta(item))
    }
    lines.push('', '## 已完成', '')
    if (finished.length === 0) lines.push('（暂无）')
    for (const item of finished) {
      lines.push(`- [x] ${lineTitle(item)}${item.completedAt === null ? '' : `（${formatLocal(item.completedAt)}）`}`)
      lines.push(...lineMeta(item))
    }
    if (canceled.length > 0) {
      lines.push('', '## 已取消', '')
      for (const item of canceled) lines.push(`- [-] ${lineTitle(item)}`, ...lineMeta(item))
    }
    const counts = { active: active.length, done: finished.length, canceled: canceled.length }
    lines.push('', '---', `共 ${this.items.length} 项 · 未完成 ${counts.active} 项 · 更新于 ${formatLocal(new Date(this.now()).toISOString())}`, '')
    return lines.join('\n')
  }
}

/** One bullet title with its status and priority markers. */
function lineTitle(item) {
  const priority = item.priority === 'high' ? '[高] ' : item.priority === 'low' ? '[低] ' : ''
  const marker = item.status === 'in_progress' ? '[进行中] ' : ''
  return `${marker}${priority}${item.title}`
}

/** Indented metadata and note lines under one bullet. */
function lineMeta(item) {
  const parts = []
  if (item.category !== null) parts.push(`分类 ${item.category}`)
  if (item.project !== null) parts.push(`项目 ${item.project}`)
  if (item.dueAt !== null) parts.push(`截止 ${formatLocal(item.dueAt)}`)
  const lines = []
  if (parts.length > 0) lines.push(`  - ${parts.join(' · ')}`)
  if (item.notes !== null) {
    for (const noteLine of item.notes.split(/\r?\n/)) lines.push(`  - 备注 ${noteLine}`)
  }
  return lines
}