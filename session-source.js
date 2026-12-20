/**
 * Disk-backed session source for the todo sidebar plugin.
 *
 * The dsh desktop composition persists every conversation as
 * `~/.dsh/sessions/<workspace-slug>/<session-id>/session.v4.jsonl.zstd`.
 * The loopback API and the memory distiller read that corpus directly, so
 * recall and distillation keep working on hosts that do not mount the live
 * `sessionQuery` service.
 *
 * `zlib.zstdDecompressSync` exists on the Electron/Node 24 runtime the plugin
 * ships in; older test runtimes resolve the source as unavailable instead of
 * failing the panel.
 */

import { promises as fs } from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import * as zlib from 'node:zlib'

/** One session file per session directory. */
const SESSION_FILE = 'session.v4.jsonl.zstd'
/** Bounded characters per message when reading one transcript. */
const MAX_MESSAGE_CHARS = 4000
/** Bounded characters for the whole transcript. */
const MAX_TRANSCRIPT_CHARS = 12000
/** Newest sessions scanned per search call. */
const SEARCH_SCAN_LIMIT = 80
/** Parsed summaries kept in memory, keyed by session file path. */
const CACHE_LIMIT = 40

/** The disk corpus is missing or this runtime cannot decompress it. */
export class SessionSourceUnavailableError extends Error {
  constructor(reason) {
    super(reason ?? 'the on-disk session corpus is not available in this host')
    this.name = 'SessionSourceUnavailableError'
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

/** The platform zstd decompressor, or null on runtimes that lack it. */
function decompressor() {
  return typeof zlib.zstdDecompressSync === 'function' ? zlib.zstdDecompressSync : null
}

/**
 * Read-only view over the persisted session corpus.
 * @param options - `rootDir` override (tests) and `decompress` seam.
 */
export function createSessionSource(options = {}) {
  const rootDir = options.rootDir ?? path.join(os.homedir(), '.dsh', 'sessions')
  const decompress = options.decompress ?? decompressor()
  const cache = new Map()

  /** Remember one parsed summary, evicting the oldest beyond the cap. */
  function remember(file, stat, summary) {
    cache.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, summary })
    while (cache.size > CACHE_LIMIT) {
      const oldest = cache.keys().next().value
      cache.delete(oldest)
    }
  }

  /** Every session file on disk, newest activity first. */
  async function scan() {
    if (decompress === null) throw new SessionSourceUnavailableError('this runtime lacks zlib.zstdDecompressSync')
    let groups
    try {
      groups = await fs.readdir(rootDir, { withFileTypes: true })
    } catch (error) {
      throw new SessionSourceUnavailableError(`cannot read ${rootDir}: ${error?.code ?? String(error)}`)
    }
    const files = []
    for (const group of groups) {
      if (!group.isDirectory()) continue
      const groupDir = path.join(rootDir, group.name)
      let sessions
      try {
        sessions = await fs.readdir(groupDir, { withFileTypes: true })
      } catch {
        continue
      }
      for (const session of sessions) {
        if (!session.isDirectory()) continue
        const file = path.join(groupDir, session.name, SESSION_FILE)
        try {
          const stat = await fs.stat(file)
          if (stat.isFile()) {
            files.push({ id: session.name, group: group.name, file, mtimeMs: stat.mtimeMs, size: stat.size })
          }
        } catch {
          // A session without a persisted log yet is simply skipped.
        }
      }
    }
    files.sort((a, b) => b.mtimeMs - a.mtimeMs)
    return files
  }

  /** Parse one session file into events; results are cached per mtime+size. */
  async function summaryOf(file, stat) {
    const cached = cache.get(file)
    if (cached !== undefined && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.summary
    let raw
    try {
      raw = decompress(await fs.readFile(file))
    } catch (error) {
      throw new SessionSourceUnavailableError(`cannot decompress ${file}: ${error?.message ?? String(error)}`)
    }
    const events = []
    for (const line of raw.toString('utf8').split('\n')) {
      if (line.trim().length === 0) continue
      try {
        events.push(JSON.parse(line))
      } catch {
        // A torn trailing line is skipped; the rest of the log stays usable.
      }
    }
    const summary = summarize(events)
    remember(file, stat, summary)
    return summary
  }

  /** Fold raw events into the header, title, and text turns the panel shows. */
  function summarize(events) {
    let header = null
    let title = null
    let lastTime = 0
    const messages = []
    for (const event of events) {
      if (event?.type === 'session' && header === null) {
        header = event
        continue
      }
      if (event?.type === 'session/title') {
        const value = event.data?.title ?? event.data?.text ?? event.data?.value
        if (typeof value === 'string' && value.trim().length > 0) title = value.trim()
        continue
      }
      if (typeof event?.time === 'number' && event.time > lastTime) lastTime = event.time
      let role = null
      let text = ''
      if (event?.type === 'user/message') {
        role = 'user'
        text = contentText(event.data?.content)
      } else if (event?.type === 'assistant/message') {
        role = 'assistant'
        text = contentText(event.data?.message?.content)
      }
      if (role === null || text.length === 0) continue
      messages.push({ role, time: event.time ?? 0, text })
    }
    return { header, title, messages, lastTime }
  }

  /** Locate one session file by id (directory name) across all groups. */
  async function locate(id) {
    const files = await scan()
    const found = files.find(entry => entry.id === id || entry.id.endsWith(id))
    if (found === undefined) throw new SessionSourceUnavailableError(`no persisted session matches "${id}"`)
    return found
  }

  /** Whether the corpus exists on this host and can be decompressed. */
  function available() {
    if (decompress === null) return false
    return true
  }

  /** Recent conversations, newest activity first, subagent sessions excluded. */
  async function list({ limit = 15 } = {}) {
    const files = await scan()
    const items = []
    for (const entry of files) {
      if (items.length >= Math.max(1, limit)) break
      let summary
      try {
        summary = await summaryOf(entry.file, entry)
      } catch {
        continue
      }
      if ((summary.header?.delegationDepth ?? 0) > 0) continue
      if (summary.messages.length === 0) continue
      const firstAsk = summary.messages.find(message => message.role === 'user')
      items.push({
        id: entry.id,
        title: summary.title ?? (firstAsk === undefined ? null : head(firstAsk.text, 40)),
        createdAt: new Date(summary.header?.createdAt ?? entry.mtimeMs).toISOString(),
        updatedAt: new Date(Math.max(summary.lastTime, entry.mtimeMs)).toISOString(),
        cwd: summary.header?.cwd ?? null,
      })
    }
    return items
  }

  /** Substring search over the newest sessions; one strongest snippet per hit. */
  async function search({ query, limit = 10 } = {}) {
    const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
    if (needle.length === 0) return []
    const files = (await scan()).slice(0, SEARCH_SCAN_LIMIT)
    const hits = []
    for (const entry of files) {
      if (hits.length >= Math.max(1, limit)) break
      let summary
      try {
        summary = await summaryOf(entry.file, entry)
      } catch {
        continue
      }
      if ((summary.header?.delegationDepth ?? 0) > 0) continue
      let best = null
      for (const message of summary.messages) {
        const at = message.text.toLowerCase().indexOf(needle)
        if (at >= 0) {
          best = { message, at }
          break
        }
      }
      if (best === null) continue
      const firstAsk = summary.messages.find(message => message.role === 'user')
      hits.push({
        id: entry.id,
        title: summary.title ?? (firstAsk === undefined ? null : head(firstAsk.text, 40)),
        createdAt: new Date(summary.header?.createdAt ?? entry.mtimeMs).toISOString(),
        snippet: head(best.message.text.slice(Math.max(0, best.at - 60), best.at + 160), 160),
        seq: null,
        time: best.message.time,
      })
    }
    return hits
  }

  /** Read one conversation into bounded user/assistant text turns. */
  async function read(id, { limit = 80 } = {}) {
    const entry = await locate(id)
    const summary = await summaryOf(entry.file, entry)
    const rows = summary.messages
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
    const asks = messages.filter(message => message.role === 'user')
    const answers = messages.filter(message => message.role === 'assistant')
    const excerptLines = []
    for (const message of asks.slice(0, 5)) excerptLines.push(`- 提问：${head(message.text, 120)}`)
    for (const message of answers.slice(-3)) excerptLines.push(`- 结论：${head(message.text, 200)}`)
    const excerpt = excerptLines.length === 0 ? '（这段会话还没有可摘录的文本）' : excerptLines.join('\n')
    const transcriptLines = []
    let transcript = ''
    for (const message of messages) {
      const label = message.role === 'user' ? '用户' : '助手'
      transcriptLines.push(`${label}：${head(message.text, 600)}`)
      transcript = transcriptLines.join('\n')
      if (transcript.length > MAX_TRANSCRIPT_CHARS) break
    }
    const truncated = transcript.length > MAX_TRANSCRIPT_CHARS || rows.length > messages.length
    if (transcript.length > MAX_TRANSCRIPT_CHARS) transcript = `${transcript.slice(0, MAX_TRANSCRIPT_CHARS)}…`
    return {
      id: entry.id,
      title: summary.title ?? null,
      createdAt: new Date(summary.header?.createdAt ?? entry.mtimeMs).toISOString(),
      messages,
      excerpt,
      transcript,
      truncated,
    }
  }

  return { available, list, read, search, scan, summaryOf }
}