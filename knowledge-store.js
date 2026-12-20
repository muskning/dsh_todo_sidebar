/**
 * Host-side personal knowledge base for the dsh todo sidebar plugin.
 *
 * `knowledge.json` is the source of truth. Entries carry a title, body, tags,
 * and an optional source (for example `session:<id>` for a conversation
 * digest). Search is a local BM25 ranking over paragraph-sized chunks, so the
 * base stays useful without an embedding service or network access.
 *
 * The module imports node builtins only and is never loaded by the browser half.
 */

import { promises as fs } from 'node:fs'
import * as path from 'node:path'

/** Largest accepted body; the loopback API caps request bodies well below this. */
const MAX_BODY_CHARS = 200000
/** Target characters per searchable chunk. */
const CHUNK_CHARS = 650
/** BM25 tuning constants. */
const K1 = 1.2
const B = 0.75

/** Invalid caller input (title, body, tags). */
export class KnowledgeInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'KnowledgeInputError'
  }
}

/** No entry matches the id or keyword. */
export class KnowledgeNotFoundError extends Error {
  constructor(keyword) {
    super(`no knowledge entry matches "${keyword}"`)
    this.name = 'KnowledgeNotFoundError'
  }
}

/** A keyword matches more than one entry; the caller must be more specific. */
export class KnowledgeAmbiguousError extends Error {
  constructor(keyword, titles) {
    super(`several knowledge entries match "${keyword}": ${titles.map(title => `"${title}"`).join(', ')}`)
    this.name = 'KnowledgeAmbiguousError'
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
  if (title === null) throw new KnowledgeInputError('title must be a non-empty string')
  return title.length > 160 ? title.slice(0, 160) : title
}

/** A required non-empty body, capped at the stored maximum. */
function normalizeBody(value) {
  const body = cleanText(value)
  if (body === null) throw new KnowledgeInputError('body must be a non-empty string')
  if (body.length > MAX_BODY_CHARS) throw new KnowledgeInputError(`body exceeds ${MAX_BODY_CHARS} characters`)
  return body
}

/** Tags from an array or a comma-separated string; trimmed and deduplicated. */
function normalizeTags(value) {
  if (value === undefined || value === null) return []
  const source = Array.isArray(value) ? value : String(value).split(',')
  const tags = []
  for (const item of source) {
    const tag = cleanText(item)
    if (tag === null) continue
    const trimmed = tag.length > 32 ? tag.slice(0, 32) : tag
    if (!tags.includes(trimmed)) tags.push(trimmed)
    if (tags.length >= 12) break
  }
  return tags
}

/** One fresh entry id. */
function newId() {
  return `kb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/** Write one file through a temp sibling then rename, so readers never see half a file. */
async function writeAtomic(filePath, content) {
  const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(temp, content, 'utf8')
  await fs.rename(temp, filePath)
}

/** Keep the persisted shape trustworthy when the file was edited by hand. */
function normalizeStored(raw) {
  if (typeof raw !== 'object' || raw === null) return null
  const title = cleanText(raw.title)
  const body = cleanText(raw.body)
  if (title === null || body === null) return null
  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : newId(),
    title,
    body,
    tags: normalizeTags(raw.tags),
    source: cleanText(raw.source),
    sourceSessionId: cleanText(raw.sourceSessionId),
    status: raw.status === 'auto' ? 'auto' : 'user',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  }
}

/** Split one body into paragraph-sized chunks that fit the search window. */
function splitChunks(body) {
  const paragraphs = body.split(/\r?\n\s*\r?\n/)
  const chunks = []
  let current = ''
  const flush = () => {
    const text = current.trim()
    if (text.length > 0) chunks.push(text)
    current = ''
  }
  for (const paragraph of paragraphs) {
    const text = paragraph.trim()
    if (text.length === 0) continue
    if (text.length <= CHUNK_CHARS) {
      if (current.length + text.length + 2 > CHUNK_CHARS) flush()
      current = current.length === 0 ? text : `${current}\n${text}`
      continue
    }
    // A long paragraph is cut at sentence boundaries so a chunk stays readable.
    const sentences = text.split(/(?<=[。！？!?.\n])/)
    for (const sentence of sentences) {
      const part = sentence.trim()
      if (part.length === 0) continue
      if (current.length + part.length + 1 > CHUNK_CHARS) flush()
      if (part.length > CHUNK_CHARS) {
        for (let offset = 0; offset < part.length; offset += CHUNK_CHARS) {
          if (current.length > 0) flush()
          chunks.push(part.slice(offset, offset + CHUNK_CHARS))
        }
        continue
      }
      current = current.length === 0 ? part : `${current} ${part}`
    }
  }
  flush()
  return chunks
}

/**
 * Mixed-language tokenizer: ASCII words and CJK bigrams.
 * Chinese text has no spaces, so overlapping bigrams keep substring recall.
 */
function tokenize(text) {
  const lower = String(text).toLowerCase()
  const tokens = []
  for (const word of lower.match(/[a-z0-9_]{2,}/g) ?? []) tokens.push(word)
  for (const run of lower.match(/[\u4e00-\u9fff]+/g) ?? []) {
    if (run.length === 1) {
      tokens.push(run)
      continue
    }
    for (let index = 0; index < run.length - 1; index++) tokens.push(run.slice(index, index + 2))
  }
  return tokens
}

/** A short excerpt around the first matching token, or the chunk head. */
function snippetOf(text, terms, width = 180) {
  if (terms.length === 0) return text.slice(0, width)
  const lower = text.toLowerCase()
  let at = -1
  let length = 0
  for (const term of terms) {
    const index = lower.indexOf(term)
    if (index >= 0 && (at < 0 || index < at)) {
      at = index
      length = term.length
    }
  }
  if (at < 0) return text.slice(0, width)
  const start = Math.max(0, at - Math.floor((width - length) / 2))
  const piece = text.slice(start, start + width)
  return `${start > 0 ? '…' : ''}${piece}${start + width < text.length ? '…' : ''}`
}

/**
 * Deterministic personal knowledge base over one JSON file.
 *
 * Reads never block on each other; every mutation is serialized through one
 * queue and invalidates the in-memory search index.
 */
export class KnowledgeStore {
  /**
   * @param vaultDir - directory holding `knowledge.json`.
   * @param options - test seams (`now`).
   */
  constructor(vaultDir, options = {}) {
    this.vaultDir = vaultDir
    this.filePath = path.join(vaultDir, 'knowledge.json')
    this.personaPath = path.join(vaultDir, 'persona.md')
    this.now = options.now ?? (() => Date.now())
    this.items = null
    this.loading = null
    this.queue = Promise.resolve()
    this.index = null
  }

  /** Load (or create) the store; idempotent. */
  async init() {
    await this.ensureLoaded()
    return this
  }

  /** Paths the UI and tools report. */
  info() {
    return { vaultDir: this.vaultDir, filePath: this.filePath, personaPath: this.personaPath }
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

  /** Read the JSON file; a missing file starts an empty base. */
  async load() {
    await fs.mkdir(this.vaultDir, { recursive: true })
    let raw
    try {
      raw = await fs.readFile(this.filePath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
      this.items = []
      return
    }
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error(`knowledge file is not valid JSON: ${this.filePath}`)
    }
    const list = Array.isArray(parsed?.items) ? parsed.items : []
    this.items = list.map(normalizeStored).filter(item => item !== null)
  }

  /** Persist the JSON snapshot. */
  async persist() {
    const snapshot = {
      version: 1,
      updatedAt: new Date(this.now()).toISOString(),
      items: this.items,
    }
    await writeAtomic(this.filePath, `${JSON.stringify(snapshot, null, 2)}\n`)
  }

  /** Serialize one mutation behind every earlier mutation. */
  enqueue(task) {
    const run = this.queue.then(async () => {
      await this.ensureLoaded()
      const result = await task()
      this.index = null
      await this.persist()
      return result
    })
    this.queue = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  /** Load, filter, and sort a copy of the list. `keyword` matches title, body, tags, and source. */
  async list({ keyword, tag, status, limit = 200 } = {}) {
    await this.ensureLoaded()
    let items = this.items
    if (status === 'user' || status === 'auto') {
      items = items.filter(item => item.status === status)
    }
    if (typeof tag === 'string' && tag.trim().length > 0) {
      const needle = tag.trim().toLowerCase()
      items = items.filter(item => item.tags.some(value => value.toLowerCase() === needle))
    }
    if (typeof keyword === 'string' && keyword.trim().length > 0) {
      const needle = keyword.trim().toLowerCase()
      items = items.filter(item => [item.title, item.body, item.tags.join(' '), item.source ?? '']
        .some(text => text.toLowerCase().includes(needle)))
    }
    return [...items]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, Math.max(1, limit))
      .map(item => ({ ...item, tags: [...item.tags] }))
  }

  /** Every tag in use, with counts, most used first. `status` narrows to documents or distilled notes. */
  async tags({ status } = {}) {
    await this.ensureLoaded()
    const source = status === 'user' || status === 'auto' ? this.items.filter(item => item.status === status) : this.items
    const counts = new Map()
    for (const item of source) {
      for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  }

  /** One-line summary for tool output and headers. */
  async counts() {
    await this.ensureLoaded()
    return { entries: this.items.length, tags: (await this.tags()).length }
  }

  /** Build (or reuse) the chunk index and its document frequencies. */
  buildIndex() {
    if (this.index !== null) return this.index
    const chunks = []
    const df = new Map()
    let totalLength = 0
    for (const item of this.items) {
      const titleTokens = tokenize(item.title)
      const parts = splitChunks(item.body)
      if (parts.length === 0) parts.push(item.title)
      parts.forEach((text, chunkIndex) => {
        const tokens = tokenize(`${item.title}\n${text}`)
        const tf = new Map()
        for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1)
        for (const token of tf.keys()) df.set(token, (df.get(token) ?? 0) + 1)
        totalLength += tokens.length
        chunks.push({ entryId: item.id, chunkIndex, text, tf, length: tokens.length, titleTokens })
      })
    }
    this.index = {
      chunks,
      df,
      avgLength: chunks.length === 0 ? 0 : totalLength / chunks.length,
      total: chunks.length,
    }
    return this.index
  }

  /** Rank chunks with BM25 and return the strongest chunk per entry. */
  async search({ query, tag, limit = 8 } = {}) {
    const text = cleanText(query)
    if (text === null) return []
    const terms = [...new Set(tokenize(text))]
    if (terms.length === 0) return []
    const index = this.buildIndex()
    if (index.total === 0) return []
    const idf = new Map()
    for (const term of terms) {
      const df = index.df.get(term) ?? 0
      idf.set(term, Math.log(1 + (index.total - df + 0.5) / (df + 0.5)))
    }
    const tagNeedle = typeof tag === 'string' && tag.trim().length > 0 ? tag.trim().toLowerCase() : null
    const best = new Map()
    for (const chunk of index.chunks) {
      let score = 0
      for (const term of terms) {
        const tf = chunk.tf.get(term) ?? 0
        if (tf === 0) continue
        const weight = idf.get(term) ?? 0
        score += weight * (tf * (K1 + 1)) / (tf + K1 * (1 - B + B * chunk.length / index.avgLength))
      }
      if (score === 0) continue
      // A title hit is a strong relevance signal even when the body is long.
      for (const term of terms) {
        if (chunk.titleTokens.includes(term)) score += 0.6
      }
      const current = best.get(chunk.entryId)
      if (current === undefined || score > current.score) {
        best.set(chunk.entryId, { chunk, score })
      }
    }
    const results = []
    for (const [entryId, hit] of best) {
      const entry = this.items.find(item => item.id === entryId)
      if (entry === undefined) continue
      if (tagNeedle !== null && !entry.tags.some(value => value.toLowerCase() === tagNeedle)) continue
      results.push({
        id: entry.id,
        title: entry.title,
        tags: [...entry.tags],
        source: entry.source,
        updatedAt: entry.updatedAt,
        score: Math.round(hit.score * 1000) / 1000,
        snippet: snippetOf(hit.chunk.text, terms),
      })
    }
    return results.sort((a, b) => b.score - a.score).slice(0, Math.max(1, limit))
  }

  /** Read the about-me doc; a missing file reads as empty text. */
  async getPersona() {
    await fs.mkdir(this.vaultDir, { recursive: true })
    let content = ''
    try {
      content = await fs.readFile(this.personaPath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
    return { path: this.personaPath, content }
  }

  /** Replace the about-me doc; an empty string clears it. */
  async savePersona(content) {
    if (typeof content !== 'string') throw new KnowledgeInputError('content must be a string')
    if (content.length > MAX_BODY_CHARS) throw new KnowledgeInputError(`content exceeds ${MAX_BODY_CHARS} characters`)
    await fs.mkdir(this.vaultDir, { recursive: true })
    await writeAtomic(this.personaPath, content)
    return { path: this.personaPath, content }
  }

  /** Append one entry and return the created copy. */
  async add(input = {}) {
    const title = normalizeTitle(input.title)
    const body = normalizeBody(input.body)
    const tags = normalizeTags(input.tags)
    const source = cleanText(input.source)
    const sourceSessionId = cleanText(input.sourceSessionId)
    const status = input.status === 'auto' ? 'auto' : 'user'
    return this.enqueue(async () => {
      const now = new Date(this.now()).toISOString()
      const item = {
        id: newId(),
        title,
        body,
        tags,
        source,
        sourceSessionId,
        status,
        createdAt: now,
        updatedAt: now,
      }
      this.items.push(item)
      return { ...item, tags: [...item.tags] }
    })
  }

  /** Resolve one entry by exact id, else by unambiguous title keyword. */
  resolve(idOrKeyword) {
    const keyword = normalizeTitle(idOrKeyword)
    const byId = this.items.find(item => item.id === keyword)
    if (byId !== undefined) return byId
    const needle = keyword.toLowerCase()
    const matches = this.items.filter(item => item.title.toLowerCase().includes(needle))
    if (matches.length === 0) throw new KnowledgeNotFoundError(keyword)
    if (matches.length > 1) throw new KnowledgeAmbiguousError(keyword, matches.map(item => item.title))
    return matches[0]
  }

  /** Apply a partial patch to one entry and return the updated copy. */
  async update(idOrKeyword, patch = {}) {
    const title = patch.title === undefined ? undefined : normalizeTitle(patch.title)
    const body = patch.body === undefined ? undefined : normalizeBody(patch.body)
    const tags = patch.tags === undefined ? undefined : normalizeTags(patch.tags)
    const source = patch.source === undefined ? undefined : cleanText(patch.source)
    return this.enqueue(async () => {
      const item = this.resolve(idOrKeyword)
      if (title !== undefined) item.title = title
      if (body !== undefined) item.body = body
      if (tags !== undefined) item.tags = tags
      if (source !== undefined) item.source = source
      item.updatedAt = new Date(this.now()).toISOString()
      return { ...item, tags: [...item.tags] }
    })
  }

  /** Remove one entry and return the removed copy. */
  async remove(idOrKeyword) {
    return this.enqueue(async () => {
      const item = this.resolve(idOrKeyword)
      this.items = this.items.filter(entry => entry.id !== item.id)
      return { ...item, tags: [...item.tags] }
    })
  }
}