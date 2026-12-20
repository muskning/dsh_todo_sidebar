/**
 * Host-side bridge to the dsh session corpus.
 *
 * The sidebar needs three things the browser half cannot reach: the list of
 * recent conversations, full-text hits across them, and one bounded transcript
 * for summarization. The live `ctx.sessionQuery` service serves them when the
 * composition mounts it; otherwise the bridge reads the persisted corpus under
 * `~/.dsh/sessions` through {@link createSessionSource}. When neither source is
 * available the bridge reports itself unavailable instead of failing the panel.
 *
 * Message extraction mirrors the first-party semantic text rules: user and
 * assistant `text` blocks only, so reasoning and tool envelopes never leak into
 * a digest.
 */

import { SessionSourceUnavailableError, createSessionSource } from './session-source.js'

/** Maximum messages kept for one transcript read. */
const MAX_MESSAGES = 80
/** Bounded characters per message, and for the whole transcript. */
const MAX_MESSAGE_CHARS = 4000
const MAX_TRANSCRIPT_CHARS = 12000
/** Recent conversations offered by the list endpoint. */
const DEFAULT_LIST_LIMIT = 15

/** The session service is not mounted in this composition. */
export class SessionBridgeUnavailableError extends Error {
  constructor() {
    super('session search is unavailable: the host did not mount ctx.sessionQuery')
    this.name = 'SessionBridgeUnavailableError'
  }
}

/** Concatenate text blocks from one message content array. */
function contentText(content) {
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim().length > 0) {
      parts.push(block.text.trim())
    }
  }
  return parts.join('\n')
}

/** One-line head of a longer text, with an ellipsis when cut. */
function head(text, limit) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  return clean.length > limit ? `${clean.slice(0, limit)}…` : clean
}

/**
 * Create the bridge over one host context. The query service is resolved on
 * every call so the bridge works regardless of plugin load order.
 * @param ctx - host context carrying `get`.
 * @param options - `source` seam over the on-disk corpus (tests).
 */
export function createSessionBridge(ctx, options = {}) {
  const source = options.source ?? createSessionSource()

  /** The query service, or undefined when the composition lacks it. */
  function service() {
    try {
      return typeof ctx.get === 'function' ? ctx.get('sessionQuery') : undefined
    } catch {
      return undefined
    }
  }

  /** Whether the host mounted the query service or the disk corpus is usable. */
  function available() {
    return service() !== undefined || source.available()
  }

  /** Run one disk-source call, mapping a missing corpus onto "unavailable". */
  async function fromSource(task) {
    try {
      return await task()
    } catch (error) {
      if (error instanceof SessionSourceUnavailableError) throw new SessionBridgeUnavailableError()
      throw error
    }
  }

  /** A title from the projection cache when present; null otherwise. */
  function cachedTitle(header) {
    try {
      const projections = ctx.get?.('sessionProjections')
      if (projections === undefined || projections === null) return null
      const live = ctx.get('sessions')?.get?.(header.id)
      if (live !== undefined && live !== null) {
        const snapshot = projections.getProjections?.(live, ['title'])
        if (snapshot !== undefined && snapshot !== null && !('error' in snapshot)) return snapshot.values?.title ?? null
        return null
      }
      const snapshot = projections.getProjectionsFromCache?.(header, ['title', 'sessionListMetadata'])
      return snapshot?.values?.title ?? null
    } catch {
      return null
    }
  }

  /** Latest human prompt time from the projection cache, or null. */
  function cachedPromptTime(header) {
    try {
      const projections = ctx.get?.('sessionProjections')
      const snapshot = projections?.getProjectionsFromCache?.(header, ['sessionListMetadata'])
      return snapshot?.values?.sessionListMetadata?.lastPromptAt ?? null
    } catch {
      return null
    }
  }

  /** Fill missing titles for a page of headers through one batch observation. */
  async function titleMap(headers) {
    const titles = new Map()
    const missing = []
    for (const header of headers) {
      const cached = cachedTitle(header)
      if (cached !== null) titles.set(header.id, cached)
      else missing.push(header.id)
    }
    if (missing.length === 0) return titles
    const query = service()
    if (query === undefined || typeof query.readTitleSnapshots !== 'function') return titles
    try {
      const results = await query.readTitleSnapshots(missing)
      for (const result of results) {
        if (result?.status === 'fulfilled') {
          const title = result.value?.title?.title
          if (typeof title === 'string' && title.length > 0) titles.set(result.sessionId, title)
        }
      }
    } catch {
      // Titles are decoration; the list still renders without them.
    }
    return titles
  }

  /** Recent conversations, newest activity first, subagent sessions excluded. */
  async function list({ limit = DEFAULT_LIST_LIMIT } = {}) {
    const query = service()
    if (query === undefined) {
      if (!source.available()) throw new SessionBridgeUnavailableError()
      return fromSource(() => source.list({ limit }))
    }
    const records = await query.listSessions()
    const headers = records
      .map(record => record.header)
      .filter(header => header.origin !== 'subagent')
    const withTime = headers.map(header => ({
      header,
      updatedAt: Math.max(header.createdAt, cachedPromptTime(header) ?? 0),
    }))
    withTime.sort((a, b) => b.updatedAt - a.updatedAt || String(a.header.id).localeCompare(String(b.header.id)))
    const page = withTime.slice(0, Math.max(1, limit))
    const titles = await titleMap(page.map(entry => entry.header))
    return page.map(entry => ({
      id: entry.header.id,
      title: titles.get(entry.header.id) ?? null,
      createdAt: new Date(entry.header.createdAt).toISOString(),
      updatedAt: new Date(entry.updatedAt).toISOString(),
      cwd: entry.header.cwd ?? null,
    }))
  }

  /** Full-text search across sessions; hits keep the strongest snippet. */
  async function search({ query: text, limit = 10 } = {}) {
    const query = service()
    if (query === undefined) {
      if (!source.available()) throw new SessionBridgeUnavailableError()
      return fromSource(() => source.search({ query: text, limit }))
    }
    const needle = typeof text === 'string' ? text.trim() : ''
    if (needle.length === 0) return []
    const page = await query.searchSessions({ query: needle, limit: Math.max(1, limit) })
    const items = page?.items ?? []
    const headers = items.map(item => item.header)
    const titles = await titleMap(headers)
    return items
      .filter(item => item.header.origin !== 'subagent')
      .map(item => ({
        id: item.header.id,
        title: titles.get(item.header.id) ?? null,
        createdAt: new Date(item.header.createdAt).toISOString(),
        snippet: typeof item.bestMatch?.snippet === 'string' ? item.bestMatch.snippet : '',
        seq: item.bestMatch?.seq ?? null,
        time: item.bestMatch?.time ?? null,
      }))
  }

  /** Read one conversation into bounded user/assistant text turns. */
  async function read(id, { limit = MAX_MESSAGES } = {}) {
    const query = service()
    if (query === undefined) {
      if (!source.available()) throw new SessionBridgeUnavailableError()
      return fromSource(() => source.read(id, { limit }))
    }
    const snapshot = await query.readSession(id)
    const rows = []
    for (const event of snapshot.events) {
      let role = null
      let text = ''
      if (event.type === 'user/message') {
        role = 'user'
        text = contentText(event.data?.content)
      } else if (event.type === 'assistant/message') {
        role = 'assistant'
        text = contentText(event.data?.message?.content)
      }
      if (role === null || text.length === 0) continue
      rows.push({ role, time: event.time, text })
    }
    let kept = rows
    if (rows.length > limit) {
      // Keep the opening (goal) and the tail (conclusions) when a log is long.
      const headCount = Math.min(16, Math.max(1, Math.floor(limit / 5)))
      kept = rows.slice(0, headCount).concat(rows.slice(rows.length - (limit - headCount)))
    }
    const messages = kept.map(row => ({
      role: row.role,
      time: row.time,
      text: row.text.length > MAX_MESSAGE_CHARS ? `${row.text.slice(0, MAX_MESSAGE_CHARS)}…` : row.text,
    }))
    const title = cachedTitle(snapshot.session) ?? null
    const asks = messages.filter(message => message.role === 'user')
    const answers = messages.filter(message => message.role === 'assistant')
    const excerptLines = []
    for (const message of asks.slice(0, 5)) excerptLines.push(`- 提问：${head(message.text, 120)}`)
    for (const message of answers.slice(-3)) excerptLines.push(`- 结论：${head(message.text, 200)}`)
    const excerpt = excerptLines.length === 0 ? '（这段会话还没有可摘录的文本）' : excerptLines.join('\n')
    const transcriptLines = []
    for (const message of messages) {
      const label = message.role === 'user' ? '用户' : '助手'
      transcriptLines.push(`${label}：${head(message.text, 600)}`)
      if (transcriptLines.join('\n').length > MAX_TRANSCRIPT_CHARS) break
    }
    let transcript = transcriptLines.join('\n')
    const truncated = transcript.length > MAX_TRANSCRIPT_CHARS || rows.length > messages.length
    if (transcript.length > MAX_TRANSCRIPT_CHARS) transcript = `${transcript.slice(0, MAX_TRANSCRIPT_CHARS)}…`
    return {
      id,
      title,
      createdAt: new Date(snapshot.session.createdAt).toISOString(),
      messages,
      excerpt,
      transcript,
      truncated,
    }
  }

  return { available, list, search, read }
}