window.__ModuleLoader__.load({
  id: '@local/sidepanel',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace, tab implementation id, and the tab kind this package owns. */
    const NS = 'sidepanel'
    const ID = '@local/sidepanel'
    const KIND = 'sidepanel'

    /** The host API's self-reported identity, and where its port scan begins. */
    const API_APP_ID = 'dsh-todo-sidebar'
    const FIRST_PORT = 37891
    const PROBE_PORTS = 10
    const REFRESH_MS = 4000

    /** Runtime dictionaries; the baseline locales are zh and en. */
    const dicts = {
      zh: {
        'type.label': '个人待办',
        'guide.title': '个人待办',
        'guide.description': '在右侧栏管理个人待办：勾选完成、随手新增、一键填入对话',
        'panel.title': '个人待办',
        'badge': '{count} 待办',
        'add.placeholder': '输入待办，回车快速添加…',
        'add.button': '添加',
        'priority.high': '高',
        'priority.normal': '中',
        'priority.low': '低',
        'filter.active': '未完成',
        'filter.all': '全部',
        'filter.done': '已完成',
        'action.refresh': '刷新',
        'action.exec': '执行',
        'action.execDone': '已填入',
        'action.execTitle': '把这条待办填入当前会话输入框',
        'action.delete': '删除',
        'action.retry': '重试',
        'state.loading': '正在连接本地待办服务…',
        'state.offline.title': '本地待办服务未连接',
        'state.offline.body': '确认 dsh 宿主已加载本插件，然后点重试。',
        'state.empty.active': '没有未完成的待办',
        'state.empty.done': '还没有已完成的待办',
        'state.empty.all': '清单还是空的，先加一条吧',
        'status.canceled': '已取消',
        'footer.label': '存储文件',
        'prompt.prefix': '请帮我推进这条待办：',
        'prompt.notes': '备注：',
        'notice.added': '已添加',
        'notice.deleted': '已删除',
        'notice.sent': '已填入当前会话输入框',
        'notice.sendFailed': '当前会话输入框暂不可用',
        'notice.failed': '操作失败：{error}',
        'confirm.delete': '删除这条待办？',
      },
      en: {
        'type.label': 'Personal todos',
        'guide.title': 'Personal todos',
        'guide.description': 'Manage personal todos from the right sidebar: tick, add, and send to the conversation',
        'panel.title': 'Personal todos',
        'badge': '{count} todos',
        'add.placeholder': 'Add a todo, press Enter to save…',
        'add.button': 'Add',
        'priority.high': 'High',
        'priority.normal': 'Mid',
        'priority.low': 'Low',
        'filter.active': 'Active',
        'filter.all': 'All',
        'filter.done': 'Done',
        'action.refresh': 'Refresh',
        'action.exec': 'Send',
        'action.execDone': 'Sent',
        'action.execTitle': 'Fill this todo into the current conversation input',
        'action.delete': 'Delete',
        'action.retry': 'Retry',
        'state.loading': 'Connecting to the local todo service…',
        'state.offline.title': 'Local todo service is not connected',
        'state.offline.body': 'Make sure the dsh host loaded this plugin, then retry.',
        'state.empty.active': 'Nothing active',
        'state.empty.done': 'Nothing done yet',
        'state.empty.all': 'The list is empty — add the first todo',
        'status.canceled': 'Canceled',
        'footer.label': 'Storage file',
        'prompt.prefix': 'Please help me push this todo forward: ',
        'prompt.notes': 'Notes: ',
        'notice.added': 'Added',
        'notice.deleted': 'Deleted',
        'notice.sent': 'Filled into the current conversation input',
        'notice.sendFailed': 'The current conversation input is unavailable',
        'notice.failed': 'Action failed: {error}',
        'confirm.delete': 'Delete this todo?',
      },
    }

    /** Class-prefixed stylesheet so the panel stays self-contained without a bundler. */
    const CSS = `
.tsw-root { display: flex; flex-direction: column; gap: 10px; height: 100%; min-height: 0; padding: 12px; box-sizing: border-box; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; }
.tsw-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex: none; }
.tsw-title { font-size: 14px; font-weight: 600; }
.tsw-badge { padding: 2px 8px; border-radius: 999px; font-size: 11px; color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); white-space: nowrap; }
.tsw-add { display: flex; gap: 6px; flex: none; }
.tsw-input, .tsw-select { min-width: 0; padding: 6px 8px; color: var(--dsw-alias-label-primary); font: inherit; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-sm, 6px); outline: none; }
.tsw-input { flex: 1 1 auto; }
.tsw-input::placeholder { color: var(--dsw-alias-label-dimmed); }
.tsw-input:focus, .tsw-select:focus { border-color: var(--dsw-alias-state-business-primary); }
.tsw-primary { flex: none; padding: 6px 12px; color: var(--dsw-alias-label-primary-foreground, #fff); font: inherit; font-weight: 500; cursor: pointer; background: var(--dsw-alias-state-business-primary); border: none; border-radius: var(--dsw-radius-sm, 6px); }
.tsw-primary:hover { opacity: 0.92; }
.tsw-filters { display: flex; flex: none; gap: 4px; align-items: center; }
.tsw-filter { padding: 3px 10px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 999px; }
.tsw-filter:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-filter[data-active="true"] { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-state-business-tertiary); border-color: var(--dsw-alias-state-business-primary); }
.tsw-spacer { margin-left: auto; }
.tsw-list { display: flex; flex: 1 1 auto; flex-direction: column; gap: 8px; min-height: 0; padding-right: 2px; overflow-y: auto; overscroll-behavior: contain; }
.tsw-item { display: flex; gap: 8px; align-items: flex-start; padding: 8px 10px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md, 10px); }
.tsw-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-check { flex: none; width: 15px; height: 15px; margin: 2px 0 0; accent-color: var(--dsw-alias-state-business-primary); cursor: pointer; }
.tsw-check:disabled { cursor: default; }
.tsw-item-body { display: flex; flex: 1 1 auto; flex-direction: column; gap: 3px; min-width: 0; }
.tsw-item-title { word-break: break-word; }
.tsw-item[data-done="true"] .tsw-item-title { color: var(--dsw-alias-label-tertiary); text-decoration: line-through; }
.tsw-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.tsw-chip { padding: 0 6px; border-radius: 4px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent); }
.tsw-prio-high { font-weight: 600; color: var(--dsw-alias-state-error-primary); }
.tsw-prio-low { color: var(--dsw-alias-state-success-primary); }
.tsw-notes { font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; }
.tsw-actions { display: flex; flex: none; flex-direction: column; gap: 4px; }
.tsw-ghost { padding: 2px 8px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; white-space: nowrap; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-sm, 6px); }
.tsw-ghost:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-danger { padding: 2px 7px; }
.tsw-danger:hover { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.tsw-empty { padding: 26px 12px; color: var(--dsw-alias-label-secondary); text-align: center; border: 1px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md, 10px); }
.tsw-empty-title { display: block; margin-bottom: 6px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.tsw-notice { flex: none; padding: 6px 8px; font-size: 12px; border-radius: 6px; }
.tsw-notice[data-kind="ok"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-notice[data-kind="error"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tsw-footer { flex: none; padding-top: 8px; font-size: 11px; color: var(--dsw-alias-label-tertiary); word-break: break-all; border-top: 0.5px solid var(--dsw-alias-border-l3); }
`

    /** The guide entry glyph shared by the right-sidebar entry box. */
    function ChecklistIcon(props) {
      const { width = '1em', height = '1em', ...rest } = props ?? {}
      return h('svg', {
        ...rest,
        width,
        height,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { key: 'a', d: 'M2 3.2h2.4l1 1.1 1.9-2.2' }),
        h('path', { key: 'b', d: 'M2 8.2h2.4l1 1.1 1.9-2.2' }),
        h('path', { key: 'c', d: 'M2 13.2h2.4l1 1.1 1.9-2.2' }),
        h('path', { key: 'd', d: 'M10.2 3.6h3.8' }),
        h('path', { key: 'e', d: 'M10.2 8.6h3.8' }),
        h('path', { key: 'f', d: 'M10.2 13.6h3.8' }),
      )
    }

    /** Local `YYYY-MM-DD HH:mm` for a stored ISO timestamp. */
    function formatDue(iso) {
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return String(iso)
      const pad = value => String(value).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    /**
     * Discovery cache shared by every mounted panel: the host binds the first
     * free port in its scan window, so the client probes the same window.
     */
    const hub = { base: undefined, probing: null }

    /** Probe one candidate port; rejects unless the dsh todo service answers. */
    async function probePort(port) {
      const base = `http://127.0.0.1:${port}/api/hub`
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 900)
      try {
        const response = await fetch(`${base}/ping`, { signal: controller.signal })
        if (!response.ok) throw new Error('bad status')
        const data = await response.json()
        if (data === null || data.app !== API_APP_ID) throw new Error('not the todo service')
        return base
      } finally {
        clearTimeout(timer)
      }
    }

    /** Resolve the API base once; `force` drops a cached failure. */
    function resolveBase(force = false) {
      if (typeof window !== 'undefined' && typeof window.__DSH_HUB_API__ === 'string' && window.__DSH_HUB_API__ !== '') {
        return Promise.resolve(window.__DSH_HUB_API__)
      }
      if (!force && hub.base !== undefined) return Promise.resolve(hub.base)
      if (hub.probing !== null) return hub.probing
      hub.base = undefined
      const candidates = []
      for (let offset = 0; offset < PROBE_PORTS; offset++) candidates.push(probePort(FIRST_PORT + offset))
      hub.probing = Promise.any(candidates)
        .then((base) => {
          hub.base = base
          return base
        })
        .catch(() => {
          hub.base = null
          return null
        })
        .finally(() => {
          hub.probing = null
        })
      return hub.probing
    }

    /** One JSON call against the host API; `offline` marks an unreachable service. */
    async function request(path, options = {}) {
      const base = await resolveBase()
      if (base === null) {
        const error = new Error('local todo service is not reachable')
        error.code = 'offline'
        throw error
      }
      const init = { ...options }
      if (init.body !== undefined) {
        init.headers = { 'Content-Type': 'application/json', ...(init.headers ?? {}) }
      }
      const response = await fetch(`${base}${path}`, init)
      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }
      if (!response.ok) {
        const error = new Error(data?.error ?? `HTTP ${response.status}`)
        error.status = response.status
        error.data = data
        throw error
      }
      return data
    }

    /** The tab body: personal todos over the host API, themed with host tokens. */
    function TodoBody(props) {
      const { t, sessionId, appendToDraft } = props
      const [phase, setPhase] = React.useState('connecting')
      const [items, setItems] = React.useState([])
      const [counts, setCounts] = React.useState({ active: 0, total: 0 })
      const [info, setInfo] = React.useState(null)
      const [filter, setFilter] = React.useState('active')
      const [draftTitle, setDraftTitle] = React.useState('')
      const [priority, setPriority] = React.useState('normal')
      const [busyIds, setBusyIds] = React.useState(() => new Set())
      const [notice, setNotice] = React.useState(null)
      const [sentId, setSentId] = React.useState(null)
      const [reloadKey, setReloadKey] = React.useState(0)
      const infoRef = React.useRef(null)
      const noticeTimer = React.useRef(null)
      const sentTimer = React.useRef(null)

      const showNotice = React.useCallback((kind, text) => {
        setNotice({ kind, text })
        if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
        noticeTimer.current = setTimeout(() => {
          noticeTimer.current = null
          setNotice(null)
        }, 3200)
      }, [])

      React.useEffect(() => () => {
        if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
        if (sentTimer.current !== null) clearTimeout(sentTimer.current)
      }, [])

      /** Mark/unmark one item while its request is in flight. */
      const setBusy = React.useCallback((id, busy) => {
        setBusyIds((current) => {
          const next = new Set(current)
          if (busy) next.add(id)
          else next.delete(id)
          return next
        })
      }, [])

      React.useEffect(() => {
        let cancelled = false
        const failure = (error) => {
          if (cancelled) return
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        }
        const load = async (quiet) => {
          if (!quiet) setPhase((current) => (current === 'ready' ? current : 'connecting'))
          try {
            const data = await request(`/todos?status=${encodeURIComponent(filter)}`)
            if (cancelled) return
            setItems(Array.isArray(data?.items) ? data.items : [])
            setCounts(data?.counts ?? { active: 0, total: 0 })
            setPhase('ready')
            if (infoRef.current === null) {
              try {
                const infoData = await request('/info')
                if (!cancelled && infoData !== null) {
                  infoRef.current = infoData
                  setInfo(infoData)
                }
              } catch {
                // The footer keeps its fallback path; a failed info read is not a panel failure.
              }
            }
          } catch (error) {
            failure(error)
          }
        }
        void load(false)
        const timer = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void load(true)
        }, REFRESH_MS)
        const onFocus = () => {
          void load(true)
        }
        if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
        return () => {
          cancelled = true
          clearInterval(timer)
          if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
        }
      }, [filter, reloadKey, showNotice, t])

      const refresh = () => {
        setReloadKey((key) => key + 1)
      }

      const retry = () => {
        hub.base = undefined
        setPhase('connecting')
        refresh()
      }

      /** One mutating call: guard the offline case and reload the list afterwards. */
      const mutate = async (task, successText) => {
        try {
          await task()
          if (successText !== undefined) showNotice('ok', successText)
          refresh()
        } catch (error) {
          if (error?.code === 'offline') setPhase('offline')
          else showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        }
      }

      const addTodo = () => {
        const title = draftTitle.trim()
        if (title.length === 0) return
        setDraftTitle('')
        void mutate(
          () => request('/todos', { method: 'POST', body: JSON.stringify({ title, priority }) }),
          t('notice.added'),
        )
      }

      const toggleTodo = (item) => {
        const status = item.status === 'done' ? 'pending' : 'done'
        setBusy(item.id, true)
        void mutate(
          () => request(`/todos/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          }).finally(() => setBusy(item.id, false)),
        )
      }

      const removeTodo = (item) => {
        if (typeof window !== 'undefined' && !window.confirm(t('confirm.delete'))) return
        setBusy(item.id, true)
        void mutate(
          () => request(`/todos/${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            .finally(() => setBusy(item.id, false)),
          t('notice.deleted'),
        )
      }

      const execTodo = (item) => {
        const notes = item.notes === null || item.notes === undefined ? '' : `（${t('prompt.notes')}${item.notes}）`
        const text = `${t('prompt.prefix')}${item.title}${notes}`
        const ok = typeof appendToDraft === 'function' ? appendToDraft(sessionId, text) : false
        if (!ok) {
          showNotice('error', t('notice.sendFailed'))
          return
        }
        setSentId(item.id)
        if (sentTimer.current !== null) clearTimeout(sentTimer.current)
        sentTimer.current = setTimeout(() => {
          sentTimer.current = null
          setSentId((current) => (current === item.id ? null : current))
        }, 1600)
        showNotice('ok', t('notice.sent'))
      }

      const filterButton = (value, label) => h('button', {
        key: value,
        type: 'button',
        className: 'tsw-filter',
        'data-active': String(filter === value),
        onClick: () => setFilter(value),
      }, label)

      const renderItem = (item) => {
        const done = item.status === 'done'
        const canceled = item.status === 'canceled'
        const busy = busyIds.has(item.id)
        const meta = []
        if (item.priority === 'high') meta.push(h('span', { key: 'prio', className: 'tsw-prio-high' }, `! ${t('priority.high')}`))
        else if (item.priority === 'low') meta.push(h('span', { key: 'prio', className: 'tsw-prio-low' }, t('priority.low')))
        if (typeof item.project === 'string' && item.project !== '') meta.push(h('span', { key: 'project', className: 'tsw-chip' }, item.project))
        if (typeof item.dueAt === 'string' && item.dueAt !== '') meta.push(h('span', { key: 'due' }, formatDue(item.dueAt)))
        if (canceled) meta.push(h('span', { key: 'canceled' }, t('status.canceled')))
        return h('div', {
          key: item.id,
          className: 'tsw-item',
          'data-done': String(done || canceled),
          'data-id': item.id,
        },
          h('input', {
            className: 'tsw-check',
            type: 'checkbox',
            checked: done,
            disabled: busy || canceled,
            'aria-label': item.title,
            onChange: () => toggleTodo(item),
          }),
          h('div', { className: 'tsw-item-body' },
            h('div', { className: 'tsw-item-title' }, item.title),
            meta.length > 0 ? h('div', { className: 'tsw-meta' }, ...meta) : null,
            typeof item.notes === 'string' && item.notes !== '' ? h('div', { className: 'tsw-notes' }, item.notes) : null,
          ),
          h('div', { className: 'tsw-actions' },
            h('button', {
              type: 'button',
              className: 'tsw-ghost',
              title: t('action.execTitle'),
              onClick: () => execTodo(item),
            }, sentId === item.id ? t('action.execDone') : t('action.exec')),
            h('button', {
              type: 'button',
              className: 'tsw-ghost tsw-danger',
              title: t('action.delete'),
              'aria-label': t('action.delete'),
              onClick: () => removeTodo(item),
            }, '×'),
          ),
        )
      }

      const renderList = () => {
        if (phase === 'connecting') {
          return h('div', { className: 'tsw-empty' }, t('state.loading'))
        }
        if (phase === 'offline') {
          return h('div', { className: 'tsw-empty' },
            h('span', { className: 'tsw-empty-title' }, t('state.offline.title')),
            h('span', { style: { display: 'block', marginBottom: 10 } }, t('state.offline.body')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: retry }, t('action.retry')),
          )
        }
        if (items.length === 0) {
          const key = filter === 'done' ? 'state.empty.done' : filter === 'all' ? 'state.empty.all' : 'state.empty.active'
          return h('div', { className: 'tsw-empty' }, t(key))
        }
        return items.map(renderItem)
      }

      return h('div', { className: 'tsw-root' },
        h('style', null, CSS),
        h('div', { className: 'tsw-header' },
          h('span', { className: 'tsw-title' }, t('panel.title')),
          h('span', { className: 'tsw-badge' }, t('badge', { count: counts.active })),
        ),
        h('div', { className: 'tsw-add' },
          h('input', {
            className: 'tsw-input',
            type: 'text',
            value: draftTitle,
            placeholder: t('add.placeholder'),
            onChange: (event) => setDraftTitle(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') addTodo()
            },
          }),
          h('select', {
            className: 'tsw-select',
            value: priority,
            title: t('priority.normal'),
            onChange: (event) => setPriority(event.target.value),
          },
            h('option', { value: 'high' }, t('priority.high')),
            h('option', { value: 'normal' }, t('priority.normal')),
            h('option', { value: 'low' }, t('priority.low')),
          ),
          h('button', { type: 'button', className: 'tsw-primary', onClick: addTodo }, t('add.button')),
        ),
        h('div', { className: 'tsw-filters' },
          filterButton('active', t('filter.active')),
          filterButton('all', t('filter.all')),
          filterButton('done', t('filter.done')),
          h('button', {
            type: 'button',
            className: 'tsw-filter tsw-spacer',
            onClick: refresh,
          }, t('action.refresh')),
        ),
        notice !== null ? h('div', { className: 'tsw-notice', 'data-kind': notice.kind }, notice.text) : null,
        h('div', { className: 'tsw-list' }, renderList()),
        h('div', { className: 'tsw-footer' },
          `${t('footer.label')} · ${info?.markdownPath ?? '~/dsh-vault/TODO.md'}`,
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dicts), '@local/sidepanel: locale')
        const t = ctx.locale.bind(NS)

        /** Fill one todo's prompt into the current session's composer draft. */
        const appendToDraft = (sessionId, text) => {
          if (typeof sessionId !== 'string' || sessionId.length === 0) return false
          try {
            const binding = ctx.sessions.binding(sessionId)
            if (binding === undefined || binding === null) return false
            const result = binding.ctx.get('conversation')?.input?.requestDraftInitialization?.(
              binding,
              { prompt: text, whenDraftExists: 'append' },
            )
            return result === 'applied' || result === 'preserved'
          } catch {
            return false
          }
        }

        /** The locale seat always exists on this registration; the fallback keeps an older host usable. */
        function TodoBodySeat(props) {
          return h(TodoBody, { ...props, t: props.t ?? t })
        }

        /** Stage one: the static type definition; its guide entry is the right-sidebar entry box. */
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          title: () => t('type.label'),
          guide: [{
            id: 'todos',
            order: 90,
            title: () => t('guide.title'),
            description: () => t('guide.description'),
            icon: ChecklistIcon,
          }],
        }), '@local/sidepanel: tab type')

        /** Stage two: the keyed body registration supplying the tab's content. */
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
          { name: 'sidebar.right.pane.tab', key: ID, locale: NS, inject: () => ({ appendToDraft }) },
          TodoBodySeat,
        )), '@local/sidepanel: tab body')
      },
    }
  },
})