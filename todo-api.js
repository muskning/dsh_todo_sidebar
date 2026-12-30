/**
 * Local JSON API for the todo sidebar plugin.
 *
 * The browser half cannot reach host services directly, so the host plugin
 * serves one loopback-only HTTP endpoint the panel polls. CORS is open because
 * the dsh web surface runs on a different loopback origin; binding to
 * 127.0.0.1 keeps the data off the network.
 */

import * as http from 'node:http'
import * as path from 'node:path'
import {
  FILTERS,
  TodoAmbiguousError,
  TodoInputError,
  TodoNotFoundError,
} from './todo-store.js'
import {
  KnowledgeAmbiguousError,
  KnowledgeInputError,
  KnowledgeNotFoundError,
} from './knowledge-store.js'
import {
  ReportInputError,
  buildReport,
  listReports,
  readReport,
  saveReport,
} from './report.js'
import { SessionBridgeUnavailableError } from './session-bridge.js'
import { LlmUnavailableError } from './llm-bridge.js'

/** Requests are tiny JSON documents; anything larger is a bug or abuse. */
const MAX_BODY_BYTES = 256 * 1024
/** Import batches carry up to 8 files and 200k characters before JSON escaping. */
const MAX_IMPORT_BODY_BYTES = 1024 * 1024

/** Report the plugin identity so a probing client can tell servers apart. */
const APP_ID = 'dsh-todo-sidebar'

/** Read one JSON request body, rejecting anything above `maxBytes`. */
function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxBytes) {
        reject(new TodoInputError('request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (raw.length === 0) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new TodoInputError('request body is not valid JSON'))
      }
    })
    req.on('error', reject)
  })
}

/** Write one JSON response with the CORS headers the web surface needs. */
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

/** Map one thrown store error onto its HTTP status. */
function failureOf(error) {
  if (error instanceof TodoInputError) return { status: 400, body: { ok: false, error: error.message } }
  if (error instanceof TodoNotFoundError) return { status: 404, body: { ok: false, error: error.message } }
  if (error instanceof TodoAmbiguousError) {
    return { status: 409, body: { ok: false, error: error.message, candidates: error.titles } }
  }
  if (error instanceof KnowledgeInputError || error instanceof ReportInputError) {
    return { status: 400, body: { ok: false, error: error.message } }
  }
  if (error instanceof KnowledgeNotFoundError) return { status: 404, body: { ok: false, error: error.message } }
  if (error instanceof KnowledgeAmbiguousError) {
    return { status: 409, body: { ok: false, error: error.message, candidates: error.titles } }
  }
  if (error instanceof SessionBridgeUnavailableError || error instanceof LlmUnavailableError) {
    return { status: 503, body: { ok: false, error: error.message, unavailable: true } }
  }
  if (error?.code === 'SESSION_QUERY_SESSION_NOT_FOUND') {
    return { status: 404, body: { ok: false, error: error.message } }
  }
  if (error?.code === 'SESSION_QUERY_INVALID_FILTER') {
    return { status: 400, body: { ok: false, error: error.message } }
  }
  return { status: 500, body: { ok: false, error: error?.message ?? String(error) } }
}

/** Whether a value is one of the fixed filter names. */
function isFilter(value) {
  return FILTERS.includes(value)
}

/** A non-negative integer query parameter; `fallback` when absent or malformed. */
function intParam(value, fallback = 0) {
  /* searchParams.get() returns null when absent; Number(null) is 0, which
     would silently defeat the fallback. */
  if (value === null || value === undefined || value === '') return fallback
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback
}

/** A trimmed string query parameter, or undefined when blank. */
function textParam(value) {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text.length > 0 ? text : undefined
}

/**
 * One HTTP server around one {@link TodoStore} plus the optional knowledge,
 * session, memory-distiller, persona, and report services.
 *
 * `start()` walks the configured port and the next few when the first is
 * taken (several dsh surfaces may run at once); the resolved port is what the
 * panel discovers. `close()` is idempotent.
 */
export function createHubApi({ store, knowledge, sessions, memories, persona, chat, importer, adjuster, port = 37891, portSpan = 10, logger }) {
  let server = null
  let activePort = null
  let disabled = false

  /** Route one request; the store owns all business validation. */
  async function handle(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
      })
      res.end()
      return
    }

    const url = new URL(req.url ?? '/', `http://127.0.0.1:${activePort}`)
    const route = url.pathname

    if (req.method === 'GET' && route === '/api/hub/ping') {
      sendJson(res, 200, { app: APP_ID, ok: true, port: activePort, vaultDir: store.vaultDir })
      return
    }

    if (req.method === 'GET' && route === '/api/hub/info') {
      sendJson(res, 200, {
        ok: true,
        ...store.info(),
        knowledgePath: knowledge === undefined ? null : knowledge.info().filePath,
        personaPath: knowledge === undefined ? null : knowledge.info().personaPath,
        reportsDir: path.join(store.vaultDir, 'reports'),
      })
      return
    }

    if (req.method === 'GET' && route === '/api/hub/todos') {
      const status = url.searchParams.get('status') ?? 'active'
      if (!isFilter(status)) {
        sendJson(res, 400, { ok: false, error: `status must be one of ${FILTERS.join('/')}` })
        return
      }
      const project = url.searchParams.get('project') ?? undefined
      const category = url.searchParams.get('category') ?? undefined
      const keyword = url.searchParams.get('keyword') ?? undefined
      const items = await store.list({ status, project, category, keyword })
      const counts = await store.counts()
      sendJson(res, 200, { ok: true, items, counts })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/todos') {
      const body = await readJsonBody(req)
      const todo = await store.add(body)
      sendJson(res, 201, { ok: true, todo, counts: await store.counts() })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/todos/chat') {
      if (chat === undefined) {
        sendJson(res, 503, { ok: false, error: 'the conversational todo assistant is not configured', unavailable: true })
        return
      }
      const body = await readJsonBody(req)
      const result = await chat.chat({
        message: body?.message,
        history: body?.history,
        lang: body?.lang === 'en' ? 'en' : 'zh',
      })
      sendJson(res, 200, { ok: true, ...result })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/todos/import') {
      if (importer === undefined) {
        sendJson(res, 503, { ok: false, error: 'the todo file importer is not configured', unavailable: true })
        return
      }
      const body = await readJsonBody(req, MAX_IMPORT_BODY_BYTES)
      const result = await importer.importFiles(body?.files, { lang: body?.lang === 'en' ? 'en' : 'zh' })
      sendJson(res, 200, result)
      return
    }

    const adjustMatch = /^\/api\/hub\/todos\/([^/]+)\/adjust$/.exec(route)
    if (req.method === 'POST' && adjustMatch !== null) {
      if (adjuster === undefined) {
        sendJson(res, 503, { ok: false, error: 'the todo adjuster is not configured', unavailable: true })
        return
      }
      const body = await readJsonBody(req)
      const result = await adjuster.adjust(decodeURIComponent(adjustMatch[1]), {
        message: body?.message,
        lang: body?.lang === 'en' ? 'en' : 'zh',
      })
      sendJson(res, 200, result)
      return
    }

    const match = /^\/api\/hub\/todos\/([^/]+)$/.exec(route)
    if (match !== null && req.method === 'PATCH') {
      const body = await readJsonBody(req)
      const todo = await store.update(decodeURIComponent(match[1]), body)
      sendJson(res, 200, { ok: true, todo, counts: await store.counts() })
      return
    }

    if (match !== null && req.method === 'DELETE') {
      const todo = await store.remove(decodeURIComponent(match[1]))
      sendJson(res, 200, { ok: true, todo, counts: await store.counts() })
      return
    }

    /* ------------------------------ knowledge base ------------------------------ */

    const kb = knowledge
    if (req.method === 'GET' && route === '/api/hub/knowledge/search') {
      if (kb === undefined) {
        sendJson(res, 503, { ok: false, error: 'knowledge store is not configured' })
        return
      }
      const query = textParam(url.searchParams.get('q'))
      const tag = textParam(url.searchParams.get('tag'))
      const items = query === undefined ? [] : await kb.search({ query, tag, limit: intParam(url.searchParams.get('limit'), 8) })
      sendJson(res, 200, { ok: true, query: query ?? '', items })
      return
    }

    if (req.method === 'GET' && route === '/api/hub/knowledge') {
      if (kb === undefined) {
        sendJson(res, 503, { ok: false, error: 'knowledge store is not configured' })
        return
      }
      const statusParam = url.searchParams.get('status')
      const status = statusParam === 'user' || statusParam === 'auto' ? statusParam : undefined
      const items = await kb.list({
        keyword: textParam(url.searchParams.get('q')),
        tag: textParam(url.searchParams.get('tag')),
        status,
        limit: intParam(url.searchParams.get('limit'), 200),
      })
      sendJson(res, 200, { ok: true, items, tags: await kb.tags({ status }), counts: await kb.counts() })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/knowledge') {
      if (kb === undefined) {
        sendJson(res, 503, { ok: false, error: 'knowledge store is not configured' })
        return
      }
      const body = await readJsonBody(req)
      const entry = await kb.add(body)
      sendJson(res, 201, { ok: true, entry, counts: await kb.counts() })
      return
    }

    const knowledgeMatch = /^\/api\/hub\/knowledge\/([^/]+)$/.exec(route)
    if (knowledgeMatch !== null && kb !== undefined && req.method === 'PATCH') {
      const body = await readJsonBody(req)
      const entry = await kb.update(decodeURIComponent(knowledgeMatch[1]), body)
      sendJson(res, 200, { ok: true, entry, counts: await kb.counts() })
      return
    }

    if (knowledgeMatch !== null && kb !== undefined && req.method === 'DELETE') {
      const entry = await kb.remove(decodeURIComponent(knowledgeMatch[1]))
      sendJson(res, 200, { ok: true, entry, counts: await kb.counts() })
      return
    }

    /* ---------------------------------- persona ---------------------------------- */

    if (req.method === 'GET' && route === '/api/hub/persona') {
      if (kb === undefined) {
        sendJson(res, 503, { ok: false, error: 'knowledge store is not configured' })
        return
      }
      const detail = persona === undefined
        ? { ...await kb.getPersona(), generatedAt: null, stale: false, available: false }
        : await persona.read()
      sendJson(res, 200, { ok: true, ...detail })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/persona/refresh') {
      if (kb === undefined || persona === undefined) {
        sendJson(res, 503, { ok: false, error: 'automatic persona organization is not configured', unavailable: true })
        return
      }
      /* An unmounted llm service surfaces as LlmUnavailableError → 503. */
      sendJson(res, 200, { ok: true, ...await persona.refresh() })
      return
    }

    if (req.method === 'PUT' && route === '/api/hub/persona') {
      if (kb === undefined) {
        sendJson(res, 503, { ok: false, error: 'knowledge store is not configured' })
        return
      }
      const body = await readJsonBody(req)
      const saved = await kb.savePersona(body?.content)
      if (persona !== undefined) await persona.touch({ manual: true })
      sendJson(res, 200, { ok: true, ...saved })
      return
    }

    /* ----------------------------- memory distiller ----------------------------- */

    if (req.method === 'GET' && route === '/api/hub/memories/status') {
      if (memories === undefined) {
        sendJson(res, 200, { ok: true, available: false, running: false, pending: 0, lastRunAt: null, lastError: null, lastResult: null, route: null })
        return
      }
      sendJson(res, 200, { ok: true, ...await memories.status() })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/memories/run') {
      if (memories === undefined) {
        sendJson(res, 503, { ok: false, error: 'memory distiller is not configured', unavailable: true })
        return
      }
      const body = await readJsonBody(req)
      const limit = Math.min(10, Math.max(1, intParam(body?.limit, 2)))
      if (body?.wait === true) {
        sendJson(res, 200, { ok: true, ...await memories.run({ limit }) })
        return
      }
      /* Background pass: the panel polls /memories/status for completion. */
      void memories.run({ limit }).catch((error) => {
        logger?.warn?.(`[todo-sidebar] memory distill rejected: ${error?.message ?? String(error)}`)
      })
      sendJson(res, 202, { ok: true, started: true, ...await memories.status() })
      return
    }

    /* -------------------------- conversations (sessionQuery) -------------------------- */

    if (req.method === 'GET' && route === '/api/hub/sessions') {
      if (sessions === undefined || !sessions.available()) {
        sendJson(res, 200, { ok: true, available: false, mode: 'list', items: [] })
        return
      }
      const query = textParam(url.searchParams.get('query'))
      const limit = intParam(url.searchParams.get('limit'), query === undefined ? 15 : 10)
      const items = query === undefined
        ? await sessions.list({ limit })
        : await sessions.search({ query, limit })
      sendJson(res, 200, { ok: true, available: true, mode: query === undefined ? 'list' : 'search', items })
      return
    }

    const sessionMatch = /^\/api\/hub\/sessions\/([^/]+)$/.exec(route)
    if (sessionMatch !== null && req.method === 'GET') {
      if (sessions === undefined || !sessions.available()) {
        sendJson(res, 503, { ok: false, error: 'session search is not available in this host', unavailable: true })
        return
      }
      const limit = Math.min(200, Math.max(1, intParam(url.searchParams.get('limit'), 80)))
      const detail = await sessions.read(decodeURIComponent(sessionMatch[1]), { limit })
      sendJson(res, 200, { ok: true, ...detail })
      return
    }

    /* ---------------------------------- reports ---------------------------------- */

    /** Build one report from the current store contents. */
    async function reportFor(params) {
      const items = await store.list({ status: 'all' })
      const entries = knowledge === undefined ? [] : await knowledge.list({ limit: 1000 })
      return buildReport(items, entries, params)
    }

    if (req.method === 'GET' && route === '/api/hub/reports/preview') {
      const report = await reportFor({
        range: url.searchParams.get('range') ?? 'week',
        offset: intParam(url.searchParams.get('offset'), 0),
        category: textParam(url.searchParams.get('category')),
        project: textParam(url.searchParams.get('project')),
        lang: url.searchParams.get('lang') === 'en' ? 'en' : 'zh',
      })
      sendJson(res, 200, { ok: true, report })
      return
    }

    if (req.method === 'GET' && route === '/api/hub/reports/file') {
      const report = await readReport(store.vaultDir, url.searchParams.get('name') ?? '')
      sendJson(res, 200, { ok: true, ...report })
      return
    }

    if (req.method === 'GET' && route === '/api/hub/reports') {
      sendJson(res, 200, { ok: true, items: await listReports(store.vaultDir) })
      return
    }

    if (req.method === 'POST' && route === '/api/hub/reports') {
      const body = await readJsonBody(req)
      const report = await reportFor({
        range: body?.range ?? 'week',
        offset: intParam(body?.offset, 0),
        category: textParam(body?.category),
        project: textParam(body?.project),
        lang: body?.lang === 'en' ? 'en' : 'zh',
      })
      const saved = await saveReport(store.vaultDir, report)
      sendJson(res, 201, { ok: true, report, saved })
      return
    }

    sendJson(res, 404, { ok: false, error: `no route for ${req.method} ${route}` })
  }

  /** Listen once on one port; rejects with the raw error. */
  function listen(portNumber) {
    return new Promise((resolve, reject) => {
      const onError = (error) => {
        server.off('listening', onListening)
        reject(error)
      }
      const onListening = () => {
        server.off('error', onError)
        resolve(undefined)
      }
      server.once('error', onError)
      server.once('listening', onListening)
      server.listen(portNumber, '127.0.0.1')
    })
  }

  return {
    /** Start the server; resolves with the port actually bound. */
    async start() {
      if (activePort !== null) return activePort
      if (disabled) throw new Error('todo-sidebar API is disabled')
      server = http.createServer((req, res) => {
        handle(req, res).catch((error) => {
          const failure = failureOf(error)
          if (!res.headersSent) sendJson(res, failure.status, failure.body)
          else res.end()
        })
      })
      server.on('clientError', (_error, socket) => {
        socket.end('HTTP/1.1 400 Bad Request\r\n\r\n')
      })
      let lastError = null
      for (let offset = 0; offset < portSpan; offset++) {
        const candidate = port + offset
        try {
          await listen(candidate)
          activePort = candidate
          logger?.info?.(`[todo-sidebar] local API listening on http://127.0.0.1:${candidate}/api/hub`)
          return candidate
        } catch (error) {
          lastError = error
          if (error?.code !== 'EADDRINUSE') break
        }
      }
      disabled = true
      void this.close()
      throw lastError ?? new Error('no free port')
    },

    /** Stop the server; safe to call twice. */
    async close() {
      const current = server
      server = null
      activePort = null
      if (current === null) return
      await new Promise((resolve) => {
        current.close(() => resolve(undefined))
      })
    },

    /** The bound port, or null while stopped. */
    get port() {
      return activePort
    },
  }
}