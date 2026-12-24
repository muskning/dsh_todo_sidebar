/**
 * Mount the real panel in a real browser against the running local host API,
 * so hooks, effects, fetch, and DOM rendering all behave like the dsh runtime.
 */
import './shim.js'
import React from 'react'
import { createRoot } from 'react-dom/client'
import '../../client.js'

const logs = []
window.__LOGS__ = logs
const push = (kind, text) => {
  logs.push(`[${kind}] ${text}`)
  const out = document.getElementById('logs')
  if (out !== null) out.textContent = logs.join('\n')
}
const originalError = console.error
console.error = (...args) => {
  push('console.error', args.map(String).join(' '))
  originalError.apply(console, args)
}
window.addEventListener('error', (event) => push('pageerror', `${event.message} @ ${event.filename}:${event.lineno}`))
window.addEventListener('unhandledrejection', (event) => push('unhandledrejection', String(event.reason)))

const definition = window.__PANEL_DEF__
if (definition === undefined) throw new Error('client.js did not register a module')

const dictionaries = {}
let Seat = null
// Every call the panel makes into the composer draft, so tests can prove nothing is injected.
const draftCalls = []
window.__DRAFT_CALLS__ = draftCalls
const ctx = {
  effect(fn) {
    return fn()
  },
  slots: {
    inject(_name, factory) {
      return factory()
    },
    register(_config, value) {
      Seat = value
      return () => {}
    },
  },
  sessions: {
    binding: (sessionId) => ({
      sessionId,
      ctx: {
        get: (name) => (name === 'conversation'
          ? {
            input: {
              requestDraftInitialization: (_binding, options) => {
                draftCalls.push(options)
                return true
              },
            },
          }
          : undefined),
      },
    }),
  },
  locale: {
    register(namespace, dicts) {
      dictionaries[namespace] = dicts
      return () => {}
    },
    bind(namespace) {
      const bundle = dictionaries[namespace] ?? {}
      const dict = bundle.zh ?? {}
      return (key, params) => {
        const text = dict[key] ?? key
        if (params === undefined) return text
        return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
      }
    },
  },
  sidebarRightTabs: { register: () => () => {} },
}
definition.factory((name) => {
  if (name === 'react') return React
  throw new Error(`unexpected require: ${name}`)
}).apply(ctx)
if (Seat === null) throw new Error('client.js did not register the tab body')

class Boundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    push('render-crash', `${error && error.stack ? error.stack : String(error)}\n${info.componentStack ?? ''}`)
  }

  render() {
    if (this.state.error !== null) {
      return React.createElement('pre', { id: 'crash', style: { color: '#ff7070', whiteSpace: 'pre-wrap' } }, String(this.state.error.stack ?? this.state.error))
    }
    return this.props.children
  }
}

window.__DSH_HUB_API__ = (() => {
  const api = new URLSearchParams(location.search).get('api')
  return api !== null && api !== '' ? api : 'http://127.0.0.1:37891/api/hub'
})()
createRoot(document.getElementById('root')).render(
  React.createElement(Boundary, null, React.createElement(Seat, { sessionId: 'browser-repro', t: undefined })),
)
push('boot', 'mounted')

// Optional `?tab=memory|knowledge|tasks` drives the same click the user performs.
const desiredTab = new URLSearchParams(location.search).get('tab')
if (desiredTab !== null && desiredTab !== '') {
  const label = { memory: '我的', knowledge: '知识库', tasks: '待办', home: '首页' }[desiredTab] ?? desiredTab
  setTimeout(() => {
    const button = [...document.querySelectorAll('.tsw-tabs button')]
      .find(candidate => (candidate.textContent ?? '').includes(label))
    if (button === undefined) {
      push('click', `tab button "${label}" not found`)
      return
    }
    push('click', `tab ${desiredTab}`)
    button.click()
  }, 800)
}

// Optional `?mode=recall|persona` clicks one memory segment afterwards.
const desiredMode = new URLSearchParams(location.search).get('mode')
if (desiredMode !== null && desiredMode !== '') {
  const label = { recall: '回忆', persona: '关于我' }[desiredMode] ?? desiredMode
  setTimeout(() => {
    const button = [...document.querySelectorAll('.tsw-seg-btn')]
      .find(candidate => (candidate.textContent ?? '').includes(label))
    if (button === undefined) {
      push('click', `segment "${label}" not found`)
      return
    }
    push('click', `segment ${desiredMode}`)
    button.click()
  }, 1600)
}