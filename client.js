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
    const DAY_MS = 86400000

    /** Four views: the dashboard, the time-ordered list, the calendar, the gantt. */
    const NAV = [
      ['overview', 'nav.overview'],
      ['todos', 'nav.todos'],
      ['calendar', 'nav.calendar'],
      ['gantt', 'nav.gantt'],
    ]

    /** Time buckets shared by the list grouping and the dashboard. */
    const BUCKETS = ['bucket.overdue', 'bucket.today', 'bucket.tomorrow', 'bucket.week', 'bucket.later', 'bucket.none']

    /** Runtime dictionaries; the baseline locales are zh and en. */
    const dicts = {
      zh: {
        'type.label': '个人中心',
        'guide.title': '个人中心',
        'guide.description': '完整的个人待办：数据概览、按时间排列的清单、日历与甘特图，一键交给 Agent 执行并自动回写',
        'panel.title': '待办',
        'badge': '{count} 未完成',
        'badge.title': '未完成 {active} · 进行中 {inProgress} · 已完成 {done} · 逾期 {overdue}',
        'nav.overview': '概览',
        'nav.todos': '待办',
        'nav.calendar': '日历',
        'nav.gantt': '甘特图',
        'stat.active': '未完成',
        'stat.inProgress': '进行中',
        'stat.done': '已完成',
        'stat.overdue': '逾期',
        'overview.today': '今天',
        'overview.todayHint': '{due} 项到期 · {late} 项逾期',
        'overview.todayIdle': '今天没有到期事项',
        'overview.progress': '完成率',
        'overview.progressHint': '{done} / {total} 项',
        'overview.trend': '近 7 天完成',
        'overview.doing': '进行中',
        'overview.doingEmpty': '没有进行中的待办',
        'overview.upcoming': '即将到期',
        'overview.upcomingEmpty': '没有设定截止时间的待办',
        'overview.projects': '项目',
        'overview.projectsEmpty': '还没有项目标签',
        'overview.empty': '还没有待办。在对话里说「提醒我…」就会创建',
        'list.search': '搜索标题 / 项目 / 备注',
        'list.status.active': '未完成',
        'list.status.all': '全部',
        'list.status.done': '已完成',
        'group.time': '按时间',
        'group.project': '按项目',
        'group.priority': '按优先级',
        'group.status': '按状态',
        'group.none': '不分组',
        'group.noProject': '未分组',
        'bucket.overdue': '已逾期',
        'bucket.today': '今天',
        'bucket.tomorrow': '明天',
        'bucket.week': '本周内',
        'bucket.later': '以后',
        'bucket.none': '无截止',
        'group.pending': '待办',
        'group.done': '已完成',
        'group.canceled': '已取消',
        'todos.empty': '这里没有待办',
        'calendar.prev': '上一月',
        'calendar.next': '下一月',
        'calendar.prevWeek': '上一周',
        'calendar.nextWeek': '下一周',
        'calendar.today': '今天',
        'calendar.month': '月',
        'calendar.week': '周',
        'calendar.empty': '这一天没有待办',
        'month.label': '{year} 年 {month} 月',
        'day.label': '{month} 月 {day} 日',
        'week.range': '{start} – {end}',
        'week.0': '一',
        'week.1': '二',
        'week.2': '三',
        'week.3': '四',
        'week.4': '五',
        'week.5': '六',
        'week.6': '日',
        'due.late': '逾期 {days} 天',
        'due.today': '今天 {time}',
        'due.tomorrow': '明天 {time}',
        'due.day': '{date} {time}',
        'priority.high': '高',
        'priority.normal': '中',
        'priority.low': '低',
        'status.in_progress': '进行中',
        'status.canceled': '已取消',
        'gantt.empty': '没有带日期的待办',
        'gantt.today': '今天',
        'gantt.weeks4': '4 周',
        'gantt.weeks8': '8 周',
        'gantt.legendLate': '逾期',
        'gantt.open': '在清单中查看这条待办',
        'action.exec': '执行',
        'action.execDone': '已填入',
        'action.execTitle': '把待办详情填入当前会话，交给 Agent 执行',
        'action.detail': '展开详情',
        'action.collapse': '收起详情',
        'action.refresh': '刷新',
        'action.start': '开始',
        'action.pause': '暂停',
        'action.cancel': '取消',
        'action.restore': '恢复',
        'action.reopen': '重开',
        'action.delete': '删除',
        'action.retry': '重试',
        'state.loading': '正在连接本地待办服务…',
        'state.offline.title': '本地待办服务未连接',
        'state.offline.body': '确认 dsh 宿主已加载本插件，然后点重试。',
        'footer.label': '存储文件',
        'prompt.title': '【执行待办】{title}',
        'prompt.id': 'ID：{id}',
        'prompt.project': '项目：{project}',
        'prompt.priority': '优先级：{priority}',
        'prompt.due': '截止：{due}',
        'prompt.notes': '备注：{notes}',
        'prompt.instruction': '这是一个已存在的个人待办，请继续推进它。开始处理时先调用 hub_todo_update 把状态置为 in_progress；完成后置为 done；若暂时无法完成，请说明原因并保持 in_progress。',
        'notice.deleted': '已删除',
        'notice.sent': '已填入当前会话输入框',
        'notice.sentStarted': '已填入输入框，待办已标记为进行中',
        'notice.sendFailed': '当前会话输入框暂不可用',
        'notice.failed': '操作失败：{error}',
        'confirm.delete': '删除这条待办？',
      },
      en: {
        'type.label': 'Personal hub',
        'guide.title': 'Personal hub',
        'guide.description': 'A complete personal todo app: dashboard, a time-ordered list, calendar and gantt, with one-click hand-off to the agent',
        'panel.title': 'Todos',
        'badge': '{count} open',
        'badge.title': 'Open {active} · In progress {inProgress} · Done {done} · Overdue {overdue}',
        'nav.overview': 'Overview',
        'nav.todos': 'Todos',
        'nav.calendar': 'Calendar',
        'nav.gantt': 'Gantt',
        'stat.active': 'Open',
        'stat.inProgress': 'In progress',
        'stat.done': 'Done',
        'stat.overdue': 'Overdue',
        'overview.today': 'Today',
        'overview.todayHint': '{due} due · {late} overdue',
        'overview.todayIdle': 'Nothing due today',
        'overview.progress': 'Completion',
        'overview.progressHint': '{done} of {total}',
        'overview.trend': 'Completed in the last 7 days',
        'overview.doing': 'In progress',
        'overview.doingEmpty': 'Nothing in progress',
        'overview.upcoming': 'Coming up',
        'overview.upcomingEmpty': 'No open todos with a due date',
        'overview.projects': 'Projects',
        'overview.projectsEmpty': 'No project labels yet',
        'overview.empty': 'No todos yet. Say "remind me…" in the chat to create one',
        'list.search': 'Search title / project / notes',
        'list.status.active': 'Open',
        'list.status.all': 'All',
        'list.status.done': 'Done',
        'group.time': 'By time',
        'group.project': 'By project',
        'group.priority': 'By priority',
        'group.status': 'By status',
        'group.none': 'No grouping',
        'group.noProject': 'No project',
        'bucket.overdue': 'Overdue',
        'bucket.today': 'Today',
        'bucket.tomorrow': 'Tomorrow',
        'bucket.week': 'This week',
        'bucket.later': 'Later',
        'bucket.none': 'No due',
        'group.pending': 'Todo',
        'group.done': 'Done',
        'group.canceled': 'Canceled',
        'todos.empty': 'Nothing here',
        'calendar.prev': 'Previous month',
        'calendar.next': 'Next month',
        'calendar.prevWeek': 'Previous week',
        'calendar.nextWeek': 'Next week',
        'calendar.today': 'Today',
        'calendar.month': 'Month',
        'calendar.week': 'Week',
        'calendar.empty': 'Nothing on this day',
        'month.label': '{year}-{month}',
        'day.label': '{month}/{day}',
        'week.range': '{start} – {end}',
        'week.0': 'Mon',
        'week.1': 'Tue',
        'week.2': 'Wed',
        'week.3': 'Thu',
        'week.4': 'Fri',
        'week.5': 'Sat',
        'week.6': 'Sun',
        'due.late': '{days}d overdue',
        'due.today': 'Today {time}',
        'due.tomorrow': 'Tomorrow {time}',
        'due.day': '{date} {time}',
        'priority.high': 'High',
        'priority.normal': 'Mid',
        'priority.low': 'Low',
        'status.in_progress': 'In progress',
        'status.canceled': 'Canceled',
        'gantt.empty': 'No dated todos',
        'gantt.today': 'Today',
        'gantt.weeks4': '4w',
        'gantt.weeks8': '8w',
        'gantt.legendLate': 'Overdue',
        'gantt.open': 'Open this todo in the list',
        'action.exec': 'Run',
        'action.execDone': 'Sent',
        'action.execTitle': 'Fill the todo into the current conversation for the agent',
        'action.detail': 'Show details',
        'action.collapse': 'Hide details',
        'action.refresh': 'Refresh',
        'action.start': 'Start',
        'action.pause': 'Pause',
        'action.cancel': 'Cancel',
        'action.restore': 'Restore',
        'action.reopen': 'Reopen',
        'action.delete': 'Delete',
        'action.retry': 'Retry',
        'state.loading': 'Connecting to the local todo service…',
        'state.offline.title': 'Local todo service is not connected',
        'state.offline.body': 'Make sure the dsh host loaded this plugin, then retry.',
        'footer.label': 'Storage file',
        'prompt.title': '[Execute todo] {title}',
        'prompt.id': 'ID: {id}',
        'prompt.project': 'Project: {project}',
        'prompt.priority': 'Priority: {priority}',
        'prompt.due': 'Due: {due}',
        'prompt.notes': 'Notes: {notes}',
        'prompt.instruction': 'This is an existing personal todo — continue working on it. Call hub_todo_update to set it to in_progress before you start, and to done when finished. If you cannot finish it now, explain why and keep it in_progress.',
        'notice.deleted': 'Deleted',
        'notice.sent': 'Filled into the current conversation input',
        'notice.sentStarted': 'Filled into the input; the todo is now in progress',
        'notice.sendFailed': 'The current conversation input is unavailable',
        'notice.failed': 'Action failed: {error}',
        'confirm.delete': 'Delete this todo?',
      },
    }

    /** One self-contained stylesheet: cards, segmented nav, dots, gantt, all on theme tokens. */
    const CSS = `
.tsw-root { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 100%; min-width: 0; height: 100%; min-height: 0; padding: 14px 12px 10px; overflow: hidden; box-sizing: border-box; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.tsw-header { display: flex; flex: none; align-items: baseline; justify-content: space-between; gap: 8px; }
.tsw-title { font-size: 15px; font-weight: 600; letter-spacing: 0.01em; }
.tsw-badge { font-size: 11px; font-weight: 400; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.tsw-nav { display: flex; flex: none; gap: 2px; padding: 2px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 9px; }
.tsw-nav-btn { flex: 1 1 0; min-width: 0; padding: 5px 4px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; white-space: nowrap; cursor: pointer; background: transparent; border: 0; border-radius: 7px; }
.tsw-nav-btn:hover { color: var(--dsw-alias-label-primary); }
.tsw-nav-btn[data-active="true"] { color: var(--dsw-alias-label-primary); font-weight: 500; background: var(--dsw-alias-state-business-tertiary); }
.tsw-body { display: flex; flex: 1 1 auto; flex-direction: column; gap: 12px; min-width: 0; min-height: 0; padding-right: 2px; overflow-y: auto; overscroll-behavior: contain; }
.tsw-hero { display: flex; flex: none; flex-direction: column; gap: 12px; padding: 14px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 14px; }
.tsw-hero-row { display: flex; gap: 12px; align-items: center; }
.tsw-hero-count { font-size: 30px; font-weight: 600; line-height: 1; letter-spacing: -0.02em; }
.tsw-hero-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.tsw-hero-title { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.tsw-hero-sub { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.tsw-progress-wrap { display: flex; align-items: center; gap: 8px; }
.tsw-progress { flex: 1 1 auto; height: 6px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent); }
.tsw-progress > span { display: block; height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); transition: width 240ms ease; }
.tsw-progress-value { font-size: 11px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.tsw-stats { display: grid; flex: none; grid-template-columns: repeat(4, minmax(0, 1fr)); overflow: hidden; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 12px; }
.tsw-stat { display: flex; flex-direction: column; gap: 1px; align-items: center; padding: 9px 4px; color: inherit; font: inherit; cursor: pointer; background: transparent; border: 0; border-left: 0.5px solid var(--dsw-alias-border-l3); }
.tsw-stat:first-child { border-left: 0; }
.tsw-stat:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-stat-value { font-size: 18px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
.tsw-stat-label { font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.tsw-stat[data-kind="in_progress"] .tsw-stat-value { color: var(--dsw-alias-state-business-primary); }
.tsw-stat[data-kind="done"] .tsw-stat-value { color: var(--dsw-alias-state-success-primary); }
.tsw-stat[data-kind="overdue"] .tsw-stat-value { color: var(--dsw-alias-state-error-primary); }
.tsw-section { display: flex; flex: none; flex-direction: column; gap: 2px; }
.tsw-section-head { display: flex; align-items: center; gap: 8px; padding: 0 2px 2px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.tsw-section-head::after { content: ''; flex: 1 1 auto; height: 0.5px; background: var(--dsw-alias-border-l3); }
.tsw-section-count { font-variant-numeric: tabular-nums; }
.tsw-note { padding: 6px 2px; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.tsw-row { display: flex; width: 100%; align-items: center; gap: 8px; padding: 6px 8px; color: inherit; font: inherit; text-align: left; cursor: pointer; background: transparent; border: 0; border-radius: 8px; }
.tsw-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-row-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tsw-row-meta { flex: none; font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.tsw-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px; }
.tsw-chip { padding: 3px 9px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 999px; }
.tsw-chip:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-trend { display: flex; align-items: flex-end; gap: 5px; height: 46px; padding: 2px; }
.tsw-trend-col { display: flex; flex: 1 1 0; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 100%; }
.tsw-trend-bar { width: 44%; min-height: 2px; border-radius: 4px 4px 1px 1px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent); }
.tsw-trend-col[data-today="true"] .tsw-trend-bar { background: var(--dsw-alias-state-business-primary); }
.tsw-trend-label { font-size: 9.5px; color: var(--dsw-alias-label-tertiary); }
.tsw-toolbar { display: flex; flex: none; gap: 6px; align-items: center; }
.tsw-seg { display: flex; flex: 1 1 auto; gap: 2px; padding: 2px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; }
.tsw-seg-btn { flex: 1 1 0; padding: 4px 2px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; background: transparent; border: 0; border-radius: 6px; }
.tsw-seg-btn[data-active="true"] { color: var(--dsw-alias-label-primary); font-weight: 500; background: var(--dsw-alias-state-business-tertiary); }
.tsw-icon-btn { flex: none; width: 28px; height: 28px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 14px; cursor: pointer; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; }
.tsw-icon-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-search { flex: 1 1 auto; min-width: 0; padding: 5px 9px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; outline: none; }
.tsw-search:focus { border-color: var(--dsw-alias-state-business-primary); }
.tsw-search::placeholder { color: var(--dsw-alias-label-dimmed); }
.tsw-select { flex: none; max-width: 96px; padding: 5px 4px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; }
.tsw-group { display: flex; flex: none; flex-direction: column; gap: 4px; }
.tsw-group-head { position: sticky; top: -1px; z-index: 2; display: flex; align-items: center; gap: 8px; width: 100%; padding: 5px 2px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; font-weight: 500; text-align: left; cursor: pointer; background: transparent; backdrop-filter: blur(9px); border: 0; border-radius: 6px; }
.tsw-group-head::after { content: ''; flex: 1 1 auto; height: 0.5px; background: var(--dsw-alias-border-l3); }
.tsw-group[data-kind="bucket.overdue"] .tsw-group-head { color: var(--dsw-alias-state-error-primary); }
.tsw-group-chevron { font-size: 9px; color: var(--dsw-alias-label-tertiary); transition: transform 120ms ease; }
.tsw-group[data-collapsed="true"] .tsw-group-chevron { transform: rotate(-90deg); }
.tsw-count { font-weight: 400; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.tsw-card { position: relative; display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 11px; transition: border-color 140ms ease, background 140ms ease; }
.tsw-card:hover { border-color: var(--dsw-alias-border-l4); }
.tsw-card::after { content: '›'; position: absolute; right: 9px; bottom: 4px; font-size: 11px; line-height: 1; color: var(--dsw-alias-label-tertiary); opacity: 0; transform: rotate(90deg); transition: opacity 120ms ease, transform 120ms ease; pointer-events: none; }
.tsw-card:hover::after { opacity: 0.9; }
.tsw-card[data-open="true"]::after { opacity: 0.9; transform: rotate(-90deg); }
.tsw-card[data-open="true"] { border-color: var(--dsw-alias-border-l4); }
.tsw-card[data-prio="high"] { box-shadow: inset 2px 0 0 var(--dsw-alias-state-error-primary); }
.tsw-card[data-status="in_progress"] { box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary); }
.tsw-card[data-prio="high"][data-status="in_progress"] { box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary); }
.tsw-card[data-status="canceled"] { opacity: 0.6; }
.tsw-card-main { display: flex; align-items: flex-start; gap: 9px; padding: 9px 10px; cursor: pointer; border-radius: 11px; }
.tsw-check { display: flex; flex: none; align-items: center; justify-content: center; width: 17px; height: 17px; margin: 1px 0 0; padding: 0; color: transparent; cursor: pointer; background: transparent; border: 1.5px solid var(--dsw-alias-border-l4); border-radius: 50%; transition: border-color 140ms ease, background 140ms ease; }
.tsw-check:hover { border-color: var(--dsw-alias-state-business-primary); }
.tsw-check[data-progress="true"] { border-color: var(--dsw-alias-state-business-primary); }
.tsw-check[data-progress="true"]::after { content: ''; width: 7px; height: 7px; background: var(--dsw-alias-state-business-primary); border-radius: 50%; }
.tsw-check[data-done="true"] { color: var(--dsw-alias-bg-layer-1); background: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
.tsw-check:disabled { cursor: default; opacity: 0.5; }
.tsw-card-text { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
.tsw-card-title { font-size: 13px; word-break: break-word; }
.tsw-card[data-status="done"] .tsw-card-title { color: var(--dsw-alias-label-tertiary); text-decoration: line-through; }
.tsw-card-meta { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.tsw-sep { opacity: 0.5; }
.tsw-late { color: var(--dsw-alias-state-error-primary); }
.tsw-low { color: var(--dsw-alias-state-success-primary); }
.tsw-meta-progress { color: var(--dsw-alias-state-business-primary); }
.tsw-run { flex: none; padding: 2px 8px; margin-top: 1px; color: var(--dsw-alias-state-business-primary); font: inherit; font-size: 11px; white-space: nowrap; cursor: pointer; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); border: 0.5px solid transparent; border-radius: 999px; opacity: 0.9; }
.tsw-run:not(:disabled):hover { border-color: var(--dsw-alias-state-business-primary); opacity: 1; }
.tsw-run:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; background: transparent; }
.tsw-card-detail { display: flex; flex-direction: column; gap: 8px; padding: 0 10px 10px 36px; }
.tsw-detail-notes { font-size: 12px; color: var(--dsw-alias-label-secondary); word-break: break-word; white-space: pre-wrap; }
.tsw-detail-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.tsw-ghost { padding: 3px 9px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; white-space: nowrap; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 7px; }
.tsw-ghost:not(:disabled):hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-ghost:disabled { cursor: default; opacity: 0.45; }
.tsw-danger:not(:disabled):hover { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.tsw-empty { padding: 26px 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: center; border: 0.5px dashed var(--dsw-alias-border-l3); border-radius: 12px; }
.tsw-empty-title { display: block; margin-bottom: 4px; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; }
.tsw-notice { flex: none; padding: 6px 10px; font-size: 12px; border-radius: 8px; }
.tsw-notice[data-kind="ok"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-notice[data-kind="error"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tsw-footer { flex: none; padding-top: 8px; overflow: hidden; flex: none; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); text-overflow: ellipsis; white-space: nowrap; border-top: 0.5px solid var(--dsw-alias-border-l3); }
.tsw-cal { display: flex; flex: none; flex-direction: column; gap: 10px; }
.tsw-cal-head { display: flex; align-items: center; gap: 4px; }
.tsw-cal-title { flex: 1 1 auto; min-width: 0; padding-left: 2px; overflow: hidden; font-size: 13px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tsw-cal-week, .tsw-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
.tsw-cal-week { padding: 0 1px; font-size: 10px; color: var(--dsw-alias-label-tertiary); text-align: center; }
.tsw-cal-cell { display: flex; flex-direction: column; gap: 2px; align-items: stretch; min-height: 56px; padding: 3px 3px 4px; overflow: hidden; color: var(--dsw-alias-label-secondary); font: inherit; text-align: left; cursor: pointer; background: transparent; border: 0.5px solid transparent; border-radius: 8px; }
.tsw-cal-cell:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-cal-cell[data-outside="true"] { opacity: 0.4; }
.tsw-cal-cell[data-today="true"] { border-color: var(--dsw-alias-border-l4); }
.tsw-cal-cell[data-selected="true"] { background: var(--dsw-alias-state-business-tertiary); border-color: var(--dsw-alias-state-business-primary); }
.tsw-cal-day { align-self: flex-start; min-width: 15px; padding: 0 3px; font-size: 10.5px; font-weight: 500; line-height: 1.6; color: var(--dsw-alias-label-primary); border-radius: 999px; font-variant-numeric: tabular-nums; }
.tsw-cal-cell[data-today="true"] .tsw-cal-day { color: var(--dsw-alias-bg-layer-1); background: var(--dsw-alias-state-business-primary); }
.tsw-cal-events { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.tsw-cal-event { overflow: hidden; padding: 0 3px; font-size: 9px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; border-radius: 3px; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent); }
.tsw-cal-event[data-kind="late"], .tsw-cal-event[data-kind="high"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); }
.tsw-cal-event[data-kind="progress"] { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); }
.tsw-cal-event[data-kind="done"] { color: var(--dsw-alias-label-tertiary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); text-decoration: line-through; }
.tsw-cal-event[data-kind="low"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-cal-more { padding-left: 3px; font-size: 9px; line-height: 1.4; color: var(--dsw-alias-label-tertiary); }
.tsw-week-strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
.tsw-week-day { display: flex; flex-direction: column; align-items: center; gap: 0; padding: 4px 2px 3px; color: inherit; font: inherit; cursor: pointer; background: transparent; border: 0.5px solid transparent; border-radius: 8px; }
.tsw-week-day:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-week-day[data-selected="true"] { background: var(--dsw-alias-state-business-tertiary); border-color: var(--dsw-alias-state-business-primary); }
.tsw-week-name { font-size: 10px; line-height: 1.4; color: var(--dsw-alias-label-secondary); }
.tsw-week-num { min-width: 20px; padding: 0 2px; font-size: 12px; font-weight: 500; line-height: 1.5; color: var(--dsw-alias-label-primary); text-align: center; border-radius: 999px; font-variant-numeric: tabular-nums; }
.tsw-week-day[data-today="true"] .tsw-week-num { color: var(--dsw-alias-bg-layer-1); background: var(--dsw-alias-state-business-primary); }
.tsw-week-dots { display: flex; gap: 2px; height: 5px; align-items: center; }
.tsw-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.tsw-dot[data-kind="late"], .tsw-dot[data-kind="high"] { background: var(--dsw-alias-state-error-primary); }
.tsw-dot[data-kind="low"] { background: var(--dsw-alias-state-success-primary); }
.tsw-dot[data-kind="done"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, transparent); }
.tsw-dot[data-kind="progress"] { background: var(--dsw-alias-state-business-primary); }
.tsw-gantt-scroll { flex: none; width: 100%; max-width: 100%; overflow-x: auto; overscroll-behavior: contain; padding-bottom: 2px; }
.tsw-gantt { display: flex; --tsw-week: 25%; flex-direction: column; gap: 3px; min-width: 440px; }
.tsw-gantt-head { display: flex; align-items: flex-end; gap: 6px; padding-bottom: 2px; }
.tsw-gantt-label { flex: none; position: sticky; left: 0; z-index: 1; width: 96px; padding: 3px 6px; overflow: hidden; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; background: var(--dsw-alias-bg-layer-1); border-radius: 5px; }
.tsw-gantt-axis { position: relative; flex: 1 1 auto; height: 16px; }
.tsw-gantt-tick { position: absolute; top: 0; font-size: 9.5px; color: var(--dsw-alias-label-tertiary); transform: translateX(-50%); font-variant-numeric: tabular-nums; }
.tsw-gantt-tick:first-child { transform: none; }
.tsw-gantt-row { display: flex; align-items: center; gap: 6px; }
.tsw-gantt-row[data-clickable="true"] { cursor: pointer; }
.tsw-gantt-row[data-clickable="true"]:hover .tsw-gantt-label { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.tsw-gantt-track { position: relative; flex: 1 1 auto; height: 18px; background-color: color-mix(in srgb, var(--dsw-alias-label-secondary) 6%, transparent); background-image: repeating-linear-gradient(to right, var(--dsw-alias-border-l3) 0 0.5px, transparent 0.5px var(--tsw-week)); border-radius: 5px; }
.tsw-gantt-bar { position: absolute; top: 4px; height: 10px; min-width: 5px; border-radius: 5px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 40%, transparent); }
.tsw-gantt-bar[data-status="in_progress"] { background: var(--dsw-alias-state-business-primary); }
.tsw-gantt-bar[data-status="done"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 75%, transparent); }
.tsw-gantt-late { position: absolute; top: 4px; height: 10px; border-radius: 5px; background: var(--dsw-alias-state-error-primary); }
.tsw-gantt-today { position: absolute; top: 0; bottom: 0; width: 1px; pointer-events: none; background: var(--dsw-alias-state-business-primary); opacity: 0.65; }
.tsw-gantt-legend { display: flex; flex-wrap: wrap; gap: 10px; padding: 8px 2px 0; font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.tsw-legend-item { display: inline-flex; gap: 4px; align-items: center; }
.tsw-legend-swatch { width: 8px; height: 8px; border-radius: 3px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 40%, transparent); }
.tsw-legend-swatch[data-kind="in_progress"] { background: var(--dsw-alias-state-business-primary); }
.tsw-legend-swatch[data-kind="done"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 75%, transparent); }
.tsw-legend-swatch[data-kind="late"] { background: var(--dsw-alias-state-error-primary); }
.tsw-legend-swatch[data-kind="today"] { width: 1px; height: 9px; border-radius: 0; background: var(--dsw-alias-state-business-primary); }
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

    const pad2 = value => String(value).padStart(2, '0')
    const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const startOfMonth = date => new Date(date.getFullYear(), date.getMonth(), 1)
    const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
    const dayKey = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    const parseDayKey = key => {
      const [year, month, day] = key.split('-').map(Number)
      return new Date(year, month - 1, day)
    }
    const sameDay = (a, b) => dayKey(a) === dayKey(b)
    const timeOf = iso => {
      const date = new Date(iso)
      return Number.isNaN(date.getTime()) ? '' : `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    }

    /** Local `YYYY-MM-DD HH:mm` for a stored ISO timestamp. */
    function formatDue(iso) {
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return String(iso)
      return `${dayKey(date)} ${timeOf(iso)}`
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

    /** The tab body: one list, four lenses on it (dashboard, list, calendar, gantt). */
    function TodoBody(props) {
      const { t, sessionId, appendToDraft } = props
      const [phase, setPhase] = React.useState('connecting')
      const [items, setItems] = React.useState([])
      const [info, setInfo] = React.useState(null)
      const [busyIds, setBusyIds] = React.useState(() => new Set())
      const [notice, setNotice] = React.useState(null)
      const [sentId, setSentId] = React.useState(null)
      const [reloadKey, setReloadKey] = React.useState(0)
      const [view, setView] = React.useState('overview')
      const [statusFilter, setStatusFilter] = React.useState('active')
      const [groupBy, setGroupBy] = React.useState('time')
      const [query, setQuery] = React.useState('')
      const [calCursor, setCalCursor] = React.useState(() => startOfMonth(new Date()))
      const [selectedDayKey, setSelectedDayKey] = React.useState(null)
      const [calMode, setCalMode] = React.useState('month')
      const [ganttWeeks, setGanttWeeks] = React.useState(4)
      const [expandedId, setExpandedId] = React.useState(null)
      const [collapsedGroups, setCollapsedGroups] = React.useState(() => new Set())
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
            const data = await request('/todos?status=all')
            if (cancelled) return
            setItems(Array.isArray(data?.items) ? data.items : [])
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
      }, [reloadKey, showNotice, t])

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

      /** Move one item to a status; the list reloads so the counts stay truthful. */
      const setStatus = (item, status, message) => {
        setBusy(item.id, true)
        void mutate(
          () => request(`/todos/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          }).finally(() => setBusy(item.id, false)),
          message,
        )
      }

      const toggleTodo = (item) => {
        setStatus(item, item.status === 'done' ? 'pending' : 'done')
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

      /** Build the structured prompt: the agent must recognize an existing todo, not a new one. */
      const execTodo = (item) => {
        if (item.status === 'done' || item.status === 'canceled') return
        const lines = [
          t('prompt.title', { title: item.title }),
          t('prompt.id', { id: item.id }),
        ]
        if (typeof item.project === 'string' && item.project !== '') lines.push(t('prompt.project', { project: item.project }))
        lines.push(t('prompt.priority', { priority: t(`priority.${item.priority}`) }))
        if (typeof item.dueAt === 'string' && item.dueAt !== '') lines.push(t('prompt.due', { due: formatDue(item.dueAt) }))
        if (typeof item.notes === 'string' && item.notes !== '') lines.push(t('prompt.notes', { notes: item.notes }))
        lines.push('', t('prompt.instruction'))
        const ok = typeof appendToDraft === 'function' ? appendToDraft(sessionId, lines.join('\n')) : false
        if (!ok) {
          showNotice('error', t('notice.sendFailed'))
          return
        }
        // Clicking 执行 starts the task: advance it so the sidebar, the prompt, and the agent agree.
        if (item.status === 'pending') {
          setBusy(item.id, true)
          void mutate(() => request(`/todos/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'in_progress' }),
          }).finally(() => setBusy(item.id, false)))
        }
        setSentId(item.id)
        if (sentTimer.current !== null) clearTimeout(sentTimer.current)
        sentTimer.current = setTimeout(() => {
          sentTimer.current = null
          setSentId((current) => (current === item.id ? null : current))
        }, 1600)
        showNotice('ok', item.status === 'pending' ? t('notice.sentStarted') : t('notice.sent'))
      }

      /* ---------- derived data: every view reads one fetched list ---------- */

      const now = Date.now()
      const todayStart = startOfDay(new Date(now)).getTime()
      const rankOf = (item) => item.status === 'in_progress' ? 0 : item.status === 'pending' ? 1 : item.status === 'done' ? 2 : 3
      const dueOf = (item) => item.dueAt === null || item.dueAt === undefined ? Number.MAX_SAFE_INTEGER : Date.parse(item.dueAt)
      const byPlan = (a, b) => rankOf(a) - rankOf(b) || dueOf(a) - dueOf(b) || String(a.createdAt).localeCompare(String(b.createdAt))

      const pendingItems = items.filter(item => item.status === 'pending')
      const inProgressItems = items.filter(item => item.status === 'in_progress')
      const activeItems = pendingItems.concat(inProgressItems)
      const doneItems = items.filter(item => item.status === 'done')
      const overdueItems = activeItems.filter(item => item.dueAt !== null && item.dueAt !== undefined && !Number.isNaN(Date.parse(item.dueAt)) && Date.parse(item.dueAt) < now)
      const rateBase = activeItems.length + doneItems.length
      const rate = rateBase === 0 ? 0 : Math.round(doneItems.length / rateBase * 100)
      const todayOpen = activeItems.filter(item => item.dueAt !== null && item.dueAt !== undefined && !Number.isNaN(Date.parse(item.dueAt)) && sameDay(new Date(item.dueAt), new Date(now)))
      const todayDone = doneItems.filter(item => item.completedAt && sameDay(new Date(item.completedAt), new Date(now))).length

      /** Time bucket id for one item, shared by the list grouping and the gantt. */
      const bucketOf = (item) => {
        const due = dueOf(item)
        if (due === Number.MAX_SAFE_INTEGER || Number.isNaN(due)) return 'bucket.none'
        if (due < now) return 'bucket.overdue'
        if (due < todayStart + DAY_MS) return 'bucket.today'
        if (due < todayStart + 2 * DAY_MS) return 'bucket.tomorrow'
        if (due < todayStart + 7 * DAY_MS) return 'bucket.week'
        return 'bucket.later'
      }

      /** A compact due label: overdue days, 今天/明天 with time, else date with time. */
      const dueText = (iso) => {
        const date = new Date(iso)
        if (Number.isNaN(date.getTime())) return ''
        const diff = Math.round((startOfDay(date).getTime() - todayStart) / DAY_MS)
        const time = timeOf(iso)
        if (diff < 0) return t('due.late', { days: -diff })
        if (diff === 0) return t('due.today', { time })
        if (diff === 1) return t('due.tomorrow', { time })
        return t('due.day', { date: `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`, time })
      }

      const trend = []
      for (let offset = 6; offset >= 0; offset--) {
        const day = addDays(new Date(todayStart), -offset)
        trend.push({
          key: dayKey(day),
          week: t(`week.${(day.getDay() + 6) % 7}`),
          count: doneItems.filter(item => item.completedAt && sameDay(new Date(item.completedAt), day)).length,
        })
      }
      const trendMax = Math.max(1, ...trend.map(column => column.count))

      const upcoming = activeItems
        .filter(item => item.dueAt !== null && item.dueAt !== undefined)
        .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
        .slice(0, 5)

      const projectMap = new Map()
      for (const item of items) {
        if (item.status === 'canceled' || item.project === null || item.project === undefined) continue
        const entry = projectMap.get(item.project) ?? { name: item.project, active: 0, total: 0 }
        if (item.status !== 'done') entry.active += 1
        entry.total += 1
        projectMap.set(item.project, entry)
      }
      const projectGroups = [...projectMap.values()]
        .sort((a, b) => b.active - a.active || b.total - a.total)
        .slice(0, 8)

      /* ------------------------- todos: one time-ordered list ------------------------- */

      const statusOk = (item) => statusFilter === 'active'
        ? item.status === 'pending' || item.status === 'in_progress'
        : statusFilter === 'done' ? item.status === 'done' : true
      const needle = query.trim().toLowerCase()
      const matchesQuery = (item) => needle === '' || [item.title, item.project ?? '', item.notes ?? '']
        .some(text => String(text).toLowerCase().includes(needle))
      const listItems = items.filter(item => statusOk(item) && matchesQuery(item))

      /** Buckets in time order; within a bucket the most urgent first. */
      const timeGroups = BUCKETS
        .map((key) => {
          const bucket = listItems.filter(item => bucketOf(item) === key)
          const ordered = key === 'bucket.overdue'
            ? bucket.slice().sort((a, b) => dueOf(a) - dueOf(b) || byPlan(a, b))
            : bucket.slice().sort((a, b) => dueOf(a) - dueOf(b) || rankOf(a) - rankOf(b))
          return { key, label: t(key), items: ordered }
        })
        .filter(group => group.items.length > 0)

      const statusGroups = ['pending', 'in_progress', 'done', 'canceled']
        .map((key) => ({
          key,
          label: t(`group.${key}`),
          items: listItems.filter(item => item.status === key).sort(byPlan),
        }))
        .filter(group => group.items.length > 0)

      const priorityGroups = ['high', 'normal', 'low']
        .map((key) => ({
          key,
          label: t(`priority.${key}`),
          items: listItems.filter(item => item.priority === key).sort(byPlan),
        }))
        .filter(group => group.items.length > 0)

      const projectKeys = [...new Set(listItems.map(item => item.project ?? '__none'))]
        .sort((a, b) => a === '__none' ? 1 : b === '__none' ? -1 : a.localeCompare(b))
      const projectGroupsInList = projectKeys.map((key) => ({
        key,
        label: key === '__none' ? t('group.noProject') : key,
        items: listItems.filter(item => (item.project ?? '__none') === key).sort(byPlan),
      }))

      // Ungrouped still reads as one section, so the list never loses its card spacing.
      const flatGroups = [{ key: 'all', label: null, items: listItems.slice().sort(byPlan) }]

      const groups = groupBy === 'none' ? flatGroups
        : groupBy === 'project' ? projectGroupsInList
          : groupBy === 'priority' ? priorityGroups
            : groupBy === 'status' ? statusGroups
              : timeGroups

      /** Collapse keys fold the grouping mode in so each lens remembers its own closed sections. */
      const groupKeyOf = (key) => `${groupBy}:${key}`
      const toggleGroup = (key) => {
        setCollapsedGroups((current) => {
          const next = new Set(current)
          const id = groupKeyOf(key)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }

      /* -------------------------------- calendar -------------------------------- */

      const monthStart = new Date(calCursor.getFullYear(), calCursor.getMonth(), 1)
      const gridStart = addDays(monthStart, -((monthStart.getDay() + 6) % 7))
      const itemsOnDay = (day) => items
        .filter(item => item.status !== 'canceled' && item.dueAt !== null && item.dueAt !== undefined
          && item.dueAt !== '' && sameDay(new Date(item.dueAt), day))
        .sort(byPlan)
      const itemKind = (item) => item.status === 'done' ? 'done'
        : item.status === 'in_progress' ? 'progress'
          : item.dueAt && Date.parse(item.dueAt) < now ? 'late'
            : item.priority
      const calCells = []
      for (let index = 0; index < 42; index++) {
        const day = addDays(gridStart, index)
        calCells.push({
          key: dayKey(day),
          day,
          inMonth: day.getMonth() === monthStart.getMonth(),
          today: sameDay(day, new Date(now)),
          items: itemsOnDay(day),
        })
      }

      // The week strip runs Monday to Sunday; its detail section always has a selected day.
      const weekStart = addDays(startOfDay(calCursor), -((calCursor.getDay() + 6) % 7))
      const weekDays = []
      for (let index = 0; index < 7; index++) {
        const day = addDays(weekStart, index)
        weekDays.push({ key: dayKey(day), day, today: sameDay(day, new Date(now)), items: itemsOnDay(day) })
      }
      const weekKeys = weekDays.map(day => day.key)
      const weekSelectedKey = selectedDayKey !== null && weekKeys.includes(selectedDayKey)
        ? selectedDayKey
        : weekDays.some(day => day.today) ? dayKey(new Date(now)) : weekKeys[0]
      const detailKey = calMode === 'week' ? weekSelectedKey : selectedDayKey
      const selectedItems = detailKey === null ? [] : itemsOnDay(parseDayKey(detailKey))

      /* ---------------------------------- gantt ---------------------------------- */

      // Four weeks: one week of history reads as context, three weeks ahead as plan.
      const ganttStart = addDays(new Date(todayStart), -7).getTime()
      const ganttDays = ganttWeeks * 7
      const ganttSpan = ganttDays * DAY_MS
      const ganttEnd = ganttStart + ganttSpan
      const ganttPct = (time) => Math.min(100, Math.max(0, (time - ganttStart) / ganttSpan * 100))
      const ganttRows = []
      for (const item of items) {
        if (item.status === 'canceled') continue
        const created = item.createdAt === null || item.createdAt === undefined ? NaN : Date.parse(item.createdAt)
        const due = item.dueAt === null || item.dueAt === undefined || item.dueAt === '' ? NaN : Date.parse(item.dueAt)
        const completed = item.completedAt === null || item.completedAt === undefined ? NaN : Date.parse(item.completedAt)
        const anchor = Number.isNaN(created) ? todayStart : created
        let start = anchor
        let end = Number.isNaN(due) ? (item.status === 'done' && !Number.isNaN(completed) ? completed : Math.max(anchor, Math.min(now, ganttEnd))) : due
        if (end < start) {
          const swap = start
          start = end
          end = swap
        }
        // An undated item has no span of its own: draw a one-day stub at its creation (or today).
        if (Number.isNaN(due)) end = start + DAY_MS
        if (end < ganttStart || start > ganttEnd) continue
        const late = item.status !== 'done' && !Number.isNaN(due) && due < now
        ganttRows.push({
          item,
          start: Math.max(start, ganttStart),
          end: Math.min(end, ganttEnd),
          lateStart: late ? Math.max(due, ganttStart) : null,
          lateEnd: late ? Math.min(now, ganttEnd) : null,
        })
      }
      ganttRows.sort((a, b) => a.start - b.start || a.end - b.end)
      const ganttTicks = []
      for (let offset = 0; offset <= ganttDays; offset += 7) {
        const tickDate = new Date(ganttStart + offset * DAY_MS)
        ganttTicks.push({
          key: offset,
          label: `${tickDate.getMonth() + 1}/${tickDate.getDate()}`,
          left: ganttPct(tickDate.getTime()),
        })
      }
      const todayPct = ganttPct(now)

      /* -------------------------------- rendering -------------------------------- */

      const goTodos = (options = {}) => {
        setView('todos')
        if (options.status !== undefined) setStatusFilter(options.status)
        if (options.query !== undefined) setQuery(options.query)
        if (options.group !== undefined) setGroupBy(options.group)
        setExpandedId(null)
      }

      /** Meta segments joined by a middot; the separators keep the line readable when it wraps. */
      const metaLine = (nodes) => {
        const out = []
        nodes.forEach((node, index) => {
          if (index > 0) out.push(h('span', { key: `sep-${index}`, className: 'tsw-sep' }, '·'))
          out.push(node)
        })
        return h('div', { className: 'tsw-card-meta' }, ...out)
      }

      const renderCard = (item) => {
        const done = item.status === 'done'
        const canceled = item.status === 'canceled'
        const inProgress = item.status === 'in_progress'
        const busy = busyIds.has(item.id)
        const open = expandedId === item.id
        const late = !done && !canceled && item.dueAt !== null && item.dueAt !== undefined
          && !Number.isNaN(Date.parse(item.dueAt)) && Date.parse(item.dueAt) < now

        const meta = []
        if (item.dueAt !== null && item.dueAt !== undefined && item.dueAt !== '') {
          meta.push(h('span', { key: 'due', className: late ? 'tsw-late' : undefined }, dueText(item.dueAt)))
        }
        if (typeof item.project === 'string' && item.project !== '') {
          meta.push(h('span', { key: 'project' }, item.project))
        }
        if (inProgress) meta.push(h('span', { key: 'state', className: 'tsw-meta-progress' }, t('status.in_progress')))
        else if (canceled) meta.push(h('span', { key: 'state' }, t('status.canceled')))
        if (item.priority === 'high') meta.push(h('span', { key: 'prio', className: 'tsw-late' }, t('priority.high')))
        else if (item.priority === 'low') meta.push(h('span', { key: 'prio', className: 'tsw-low' }, t('priority.low')))

        const toggle = () => setExpandedId(open ? null : item.id)
        const secondary = []
        if (!done && !canceled) {
          secondary.push(h('button', {
            key: 'start', type: 'button', className: 'tsw-ghost', disabled: busy,
            onClick: () => setStatus(item, inProgress ? 'pending' : 'in_progress'),
          }, inProgress ? t('action.pause') : t('action.start')))
        }
        if (done) secondary.push(h('button', { key: 'reopen', type: 'button', className: 'tsw-ghost', disabled: busy, onClick: () => setStatus(item, 'pending') }, t('action.reopen')))
        if (canceled) secondary.push(h('button', { key: 'restore', type: 'button', className: 'tsw-ghost', disabled: busy, onClick: () => setStatus(item, 'pending') }, t('action.restore')))
        if (!done && !canceled) secondary.push(h('button', { key: 'cancel', type: 'button', className: 'tsw-ghost', disabled: busy, onClick: () => setStatus(item, 'canceled') }, t('action.cancel')))
        secondary.push(h('button', { key: 'delete', type: 'button', className: 'tsw-ghost tsw-danger', disabled: busy, onClick: () => removeTodo(item) }, t('action.delete')))

        return h('div', {
          key: item.id,
          className: 'tsw-card',
          'data-status': item.status,
          'data-prio': item.priority,
          'data-open': String(open),
          'data-id': item.id,
        },
          h('div', {
            className: 'tsw-card-main',
            role: 'button',
            tabIndex: 0,
            'aria-expanded': String(open),
            title: open ? t('action.collapse') : t('action.detail'),
            onClick: toggle,
            onKeyDown: (event) => {
              if (event.key === 'Enter') toggle()
            },
          },
            h('button', {
              type: 'button',
              className: 'tsw-check',
              'data-done': String(done),
              'data-progress': String(inProgress),
              disabled: busy || canceled,
              'aria-label': item.title,
              onClick: (event) => {
                event.stopPropagation()
                toggleTodo(item)
              },
            }, done ? h('svg', {
              key: 'check',
              width: 10,
              height: 10,
              viewBox: '0 0 12 12',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 2,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
              'aria-hidden': true,
            }, h('path', { d: 'M2.5 6.4 4.8 8.7 9.5 3.6' })) : null),
            h('div', { className: 'tsw-card-text' },
              h('div', { className: 'tsw-card-title' }, item.title),
              meta.length > 0 ? metaLine(meta) : null,
            ),
            h('button', {
              type: 'button',
              className: 'tsw-run',
              disabled: done || canceled || busy,
              onClick: (event) => {
                event.stopPropagation()
                execTodo(item)
              },
            }, sentId === item.id ? t('action.execDone') : t('action.exec')),
          ),
          open ? h('div', { className: 'tsw-card-detail' },
            typeof item.notes === 'string' && item.notes !== '' ? h('div', { className: 'tsw-detail-notes' }, item.notes) : null,
            h('div', { className: 'tsw-detail-actions' }, ...secondary),
          ) : null,
        )
      }

      const emptyBox = (title, body) => h('div', { className: 'tsw-empty' },
        h('span', { className: 'tsw-empty-title' }, title),
        body === undefined ? null : body)

      const sectionHead = (title, count) => h('div', { className: 'tsw-section-head' },
        h('span', null, title),
        count === undefined ? null : h('span', { className: 'tsw-section-count' }, String(count)))

      const renderOverview = () => items.length === 0
        ? h('div', { className: 'tsw-body' }, emptyBox(t('overview.empty')))
        : h('div', { className: 'tsw-body' },
        h('div', { className: 'tsw-hero' },
          h('div', { className: 'tsw-hero-row' },
            h('span', { className: 'tsw-hero-count' }, String(todayOpen.length)),
            h('div', { className: 'tsw-hero-copy' },
              h('span', { className: 'tsw-hero-title' }, t('overview.today')),
              h('span', { className: 'tsw-hero-sub' }, todayOpen.length === 0
                ? t('overview.todayIdle')
                : t('overview.todayHint', { due: todayOpen.length, late: overdueItems.length })),
            ),
          ),
          h('div', { className: 'tsw-progress-wrap' },
            h('div', { className: 'tsw-progress', title: t('overview.progressHint', { done: doneItems.length, total: rateBase }) }, h('span', { style: { width: `${rate}%` } })),
            h('span', { className: 'tsw-progress-value' }, `${rate}%`),
          ),
        ),
        h('div', { className: 'tsw-stats' },
          h('button', { type: 'button', className: 'tsw-stat', 'data-kind': 'active', onClick: () => goTodos({ status: 'active' }) },
            h('span', { className: 'tsw-stat-value' }, String(activeItems.length)),
            h('span', { className: 'tsw-stat-label' }, t('stat.active'))),
          h('button', { type: 'button', className: 'tsw-stat', 'data-kind': 'in_progress', onClick: () => goTodos({ status: 'active', group: 'status' }) },
            h('span', { className: 'tsw-stat-value' }, String(inProgressItems.length)),
            h('span', { className: 'tsw-stat-label' }, t('stat.inProgress'))),
          h('button', { type: 'button', className: 'tsw-stat', 'data-kind': 'done', onClick: () => goTodos({ status: 'done' }) },
            h('span', { className: 'tsw-stat-value' }, String(doneItems.length)),
            h('span', { className: 'tsw-stat-label' }, t('stat.done'))),
          h('button', { type: 'button', className: 'tsw-stat', 'data-kind': 'overdue', onClick: () => setView('gantt') },
            h('span', { className: 'tsw-stat-value' }, String(overdueItems.length)),
            h('span', { className: 'tsw-stat-label' }, t('stat.overdue'))),
        ),
        h('div', { className: 'tsw-section' },
          sectionHead(t('overview.doing'), inProgressItems.length),
          inProgressItems.length === 0
            ? h('div', { className: 'tsw-note' }, t('overview.doingEmpty'))
            : inProgressItems.slice(0, 3).map(item => h('div', {
              key: item.id,
              className: 'tsw-row',
              role: 'button',
              tabIndex: 0,
              onClick: () => goTodos({ status: 'active', query: item.title }),
            },
              h('span', { className: 'tsw-row-title' }, item.title),
              h('button', {
                type: 'button',
                className: 'tsw-run',
                disabled: busyIds.has(item.id),
                onClick: (event) => {
                  event.stopPropagation()
                  execTodo(item)
                },
              }, sentId === item.id ? t('action.execDone') : t('action.exec')),
            )),
        ),
        h('div', { className: 'tsw-section' },
          sectionHead(t('overview.trend'), todayDone > 0 ? `+${todayDone}` : undefined),
          h('div', { className: 'tsw-trend' }, ...trend.map(column => h('div', {
            key: column.key,
            className: 'tsw-trend-col',
            'data-today': String(column.key === dayKey(new Date(now))),
          },
            h('div', {
              className: 'tsw-trend-bar',
              style: { height: `${column.count === 0 ? 2 : Math.max(5, Math.round(column.count / trendMax * 28))}px` },
              title: `${column.key} · ${column.count}`,
            }),
            h('span', { className: 'tsw-trend-label' }, column.week),
          ))),
        ),
        h('div', { className: 'tsw-section' },
          sectionHead(t('overview.upcoming'), upcoming.length),
          upcoming.length === 0
            ? h('div', { className: 'tsw-note' }, t('overview.upcomingEmpty'))
            : upcoming.map(item => h('div', {
              key: item.id,
              className: 'tsw-row',
              role: 'button',
              tabIndex: 0,
              onClick: () => goTodos({ status: 'active', query: item.title }),
            },
              h('span', { className: 'tsw-row-title' }, item.title),
              h('span', {
                className: `tsw-row-meta${Date.parse(item.dueAt) < now ? ' tsw-late' : ''}`,
              }, dueText(item.dueAt)),
            )),
        ),
        h('div', { className: 'tsw-section' },
          sectionHead(t('overview.projects'), projectGroups.length),
          projectGroups.length === 0
            ? h('div', { className: 'tsw-note' }, t('overview.projectsEmpty'))
            : h('div', { className: 'tsw-chips' }, ...projectGroups.map(group => h('button', {
              key: group.name,
              type: 'button',
              className: 'tsw-chip',
              onClick: () => goTodos({ status: 'active', query: group.name }),
            }, `${group.name} ${group.active}/${group.total}`))),
        ),
      )

      const renderTodos = () => h('div', { className: 'tsw-body' },
        h('div', { className: 'tsw-toolbar' },
          h('div', { className: 'tsw-seg' },
            ['active', 'all', 'done'].map(value => h('button', {
              key: value,
              type: 'button',
              className: 'tsw-seg-btn',
              'data-active': String(statusFilter === value),
              onClick: () => setStatusFilter(value),
            }, t(`list.status.${value}`)))),
          h('button', { type: 'button', className: 'tsw-icon-btn', title: t('action.refresh'), onClick: refresh }, '↻'),
        ),
        h('div', { className: 'tsw-toolbar' },
          h('input', {
            className: 'tsw-search',
            type: 'text',
            value: query,
            placeholder: t('list.search'),
            onChange: (event) => setQuery(event.target.value),
          }),
          h('select', {
            className: 'tsw-select',
            value: groupBy,
            'aria-label': t('group.time'),
            onChange: (event) => setGroupBy(event.target.value),
          },
            h('option', { value: 'time' }, t('group.time')),
            h('option', { value: 'project' }, t('group.project')),
            h('option', { value: 'priority' }, t('group.priority')),
            h('option', { value: 'status' }, t('group.status')),
            h('option', { value: 'none' }, t('group.none')),
          ),
        ),
        listItems.length === 0
          ? emptyBox(t('todos.empty'))
          : groups.map((group) => {
            const collapsed = collapsedGroups.has(groupKeyOf(group.key))
            return h('div', {
              key: group.key,
              className: 'tsw-group',
              'data-kind': group.key,
              'data-collapsed': String(collapsed),
            },
              group.label === null ? null : h('button', {
                type: 'button',
                className: 'tsw-group-head',
                'aria-expanded': String(!collapsed),
                onClick: () => toggleGroup(group.key),
              },
                h('span', { className: 'tsw-group-chevron' }, '▾'),
                h('span', null, group.label),
                h('span', { className: 'tsw-count' }, String(group.items.length))),
              collapsed ? null : group.items.map(renderCard))
          }),
      )

      const renderCalendar = () => {
        const weekEnd = addDays(weekStart, 6)
        const monthLabel = t('month.label', { year: monthStart.getFullYear(), month: monthStart.getMonth() + 1 })
        const weekLabel = t('week.range', {
          start: `${weekStart.getMonth() + 1}/${weekStart.getDate()}`,
          end: `${weekEnd.getMonth() + 1}/${weekEnd.getDate()}`,
        })
        const shift = (delta) => {
          if (calMode === 'week') {
            // Paging weeks keeps the selected weekday, like a calendar app would.
            const nextWeek = addDays(weekStart, delta * 7)
            const anchor = detailKey === null ? new Date(now) : parseDayKey(detailKey)
            const offset = Math.min(6, Math.max(0,
              Math.round((startOfDay(anchor) - startOfDay(weekStart)) / DAY_MS)))
            setSelectedDayKey(dayKey(addDays(nextWeek, offset)))
            setCalCursor(nextWeek)
            return
          }
          setCalCursor(new Date(calCursor.getFullYear(), calCursor.getMonth() + delta, 1))
          // The detail section only describes days visible in the grid.
          setSelectedDayKey(null)
        }
        const changeMode = (mode) => {
          if (mode === calMode) return
          const anchor = selectedDayKey === null ? new Date() : parseDayKey(selectedDayKey)
          setCalMode(mode)
          setCalCursor(mode === 'week' ? startOfDay(anchor) : startOfMonth(anchor))
        }
        const goToday = () => {
          const today = new Date()
          setCalCursor(calMode === 'week' ? startOfDay(today) : startOfMonth(today))
          setSelectedDayKey(dayKey(today))
        }
        const detailLabel = detailKey === null ? '' : (() => {
          const day = parseDayKey(detailKey)
          return t('day.label', { month: day.getMonth() + 1, day: day.getDate() })
        })()
        return h('div', { className: 'tsw-body' },
          h('div', { className: 'tsw-cal' },
            h('div', { className: 'tsw-cal-head' },
              h('button', {
                type: 'button',
                className: 'tsw-icon-btn',
                title: t(calMode === 'week' ? 'calendar.prevWeek' : 'calendar.prev'),
                onClick: () => shift(-1),
              }, '‹'),
              h('span', { className: 'tsw-cal-title' }, calMode === 'week' ? weekLabel : monthLabel),
              h('div', { className: 'tsw-seg', style: { flex: '0 0 auto', width: 88 } },
                [['month', 'calendar.month'], ['week', 'calendar.week']].map(([mode, key]) => h('button', {
                  key: mode,
                  type: 'button',
                  className: 'tsw-seg-btn',
                  'data-active': String(calMode === mode),
                  onClick: () => changeMode(mode),
                }, t(key)))),
              h('button', { type: 'button', className: 'tsw-ghost', onClick: goToday }, t('calendar.today')),
              h('button', {
                type: 'button',
                className: 'tsw-icon-btn',
                title: t(calMode === 'week' ? 'calendar.nextWeek' : 'calendar.next'),
                onClick: () => shift(1),
              }, '›'),
            ),
            calMode === 'week'
              ? h('div', { className: 'tsw-week-strip' }, ...weekDays.map(day => h('button', {
                key: day.key,
                type: 'button',
                className: 'tsw-week-day',
                'data-today': String(day.today),
                'data-selected': String(day.key === detailKey),
                title: `${day.key} · ${day.items.length}`,
                onClick: () => setSelectedDayKey(day.key),
              },
                h('span', { className: 'tsw-week-name' }, t(`week.${(day.day.getDay() + 6) % 7}`)),
                h('span', { className: 'tsw-week-num' }, String(day.day.getDate())),
                h('span', { className: 'tsw-week-dots' }, ...day.items.slice(0, 3)
                  .map(item => h('span', { key: item.id, className: 'tsw-dot', 'data-kind': itemKind(item) }))),
              )))
              : [
                h('div', { key: 'week-head', className: 'tsw-cal-week' }, ...['0', '1', '2', '3', '4', '5', '6']
                  .map(index => h('span', { key: index }, t(`week.${index}`)))),
                h('div', { key: 'grid', className: 'tsw-cal-grid' }, ...calCells.map((cell) => {
                  const selected = cell.key === selectedDayKey
                  return h('button', {
                    key: cell.key,
                    type: 'button',
                    className: 'tsw-cal-cell',
                    'data-outside': String(!cell.inMonth),
                    'data-today': String(cell.today),
                    'data-selected': String(selected),
                    title: `${cell.key} · ${cell.items.length}`,
                    onClick: () => {
                      // A leading/trailing cell belongs to another month: follow it so the grid always matches the selection.
                      if (!cell.inMonth) setCalCursor(startOfMonth(cell.day))
                      setSelectedDayKey(selected ? null : cell.key)
                    },
                  },
                    h('span', { className: 'tsw-cal-day' }, String(cell.day.getDate())),
                    cell.items.length === 0 ? null : h('span', { className: 'tsw-cal-events' },
                      ...cell.items.slice(0, 2).map(item => h('span', {
                        key: item.id,
                        className: 'tsw-cal-event',
                        'data-kind': itemKind(item),
                        title: item.title,
                      }, item.title))),
                    cell.items.length > 2
                      ? h('span', { className: 'tsw-cal-more' }, `+${cell.items.length - 2}`)
                      : null,
                  )
                })),
              ],
          ),
          detailKey === null ? null : h('div', { className: 'tsw-group' },
            h('div', { className: 'tsw-group-head' },
              h('span', null, detailLabel),
              h('span', { className: 'tsw-count' }, String(selectedItems.length))),
            selectedItems.length === 0
              ? emptyBox(t('calendar.empty'))
              : selectedItems.map(renderCard)),
        )
      }

      const renderGantt = () => h('div', { className: 'tsw-body' },
        h('div', { className: 'tsw-toolbar' },
          h('div', { className: 'tsw-seg', style: { flex: '0 0 auto', width: 116 } },
            [[4, 'gantt.weeks4'], [8, 'gantt.weeks8']].map(([weeks, key]) => h('button', {
              key,
              type: 'button',
              className: 'tsw-seg-btn',
              'data-active': String(ganttWeeks === weeks),
              onClick: () => setGanttWeeks(weeks),
            }, t(key)))),
        ),
        ganttRows.length === 0
          ? emptyBox(t('gantt.empty'))
          : h('div', { className: 'tsw-gantt-scroll' },
            h('div', {
              className: 'tsw-gantt',
              style: { '--tsw-week': `${100 / ganttWeeks}%`, minWidth: ganttWeeks === 4 ? 440 : 760 },
            },
              h('div', { className: 'tsw-gantt-head' },
                h('span', { className: 'tsw-gantt-label' }),
                h('div', { className: 'tsw-gantt-axis' }, ...ganttTicks.map(tick => h('span', {
                  key: tick.key,
                  className: 'tsw-gantt-tick',
                  style: { left: `${tick.left}%` },
                }, tick.label))),
              ),
              ...ganttRows.map((row) => {
                const left = ganttPct(row.start)
                const right = ganttPct(row.end)
                const openItem = () => goTodos({ status: row.item.status === 'done' ? 'done' : 'active', query: row.item.title })
                const range = `${formatDue(new Date(row.start).toISOString())} → ${formatDue(new Date(row.end).toISOString())}`
                return h('div', {
                  className: 'tsw-gantt-row',
                  key: row.item.id,
                  'data-clickable': 'true',
                  role: 'button',
                  tabIndex: 0,
                  title: `${row.item.title}\n${range}\n${t('gantt.open')}`,
                  onClick: openItem,
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') openItem()
                  },
                },
                  h('span', { className: 'tsw-gantt-label' }, row.item.title),
                  h('div', { className: 'tsw-gantt-track' },
                    h('div', {
                      className: 'tsw-gantt-bar',
                      'data-status': row.item.status,
                      style: { left: `${left}%`, width: `${Math.max(1.5, right - left)}%` },
                    }),
                    row.lateStart === null ? null : h('div', {
                      className: 'tsw-gantt-late',
                      style: {
                        left: `${ganttPct(row.lateStart)}%`,
                        width: `${Math.max(1.5, ganttPct(row.lateEnd) - ganttPct(row.lateStart))}%`,
                      },
                    }),
                    h('div', { className: 'tsw-gantt-today', style: { left: `${todayPct}%` } }),
                  ),
                )
              }),
              h('div', { className: 'tsw-gantt-legend' },
                h('span', { className: 'tsw-legend-item' }, h('span', { className: 'tsw-legend-swatch', 'data-kind': 'default' }), t('group.pending')),
                h('span', { className: 'tsw-legend-item' }, h('span', { className: 'tsw-legend-swatch', 'data-kind': 'in_progress' }), t('status.in_progress')),
                h('span', { className: 'tsw-legend-item' }, h('span', { className: 'tsw-legend-swatch', 'data-kind': 'done' }), t('stat.done')),
                h('span', { className: 'tsw-legend-item' }, h('span', { className: 'tsw-legend-swatch', 'data-kind': 'late' }), t('gantt.legendLate')),
                h('span', { className: 'tsw-legend-item' }, h('span', { className: 'tsw-legend-swatch', 'data-kind': 'today' }), t('gantt.today')),
              ),
            ),
          ),
      )

      const currentView = phase === 'connecting'
        ? h('div', { className: 'tsw-body' }, emptyBox(t('state.loading')))
        : phase === 'offline'
          ? h('div', { className: 'tsw-body' }, h('div', { className: 'tsw-empty' },
            h('span', { className: 'tsw-empty-title' }, t('state.offline.title')),
            h('span', { style: { display: 'block', marginBottom: 10 } }, t('state.offline.body')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: retry }, t('action.retry'))))
          : view === 'overview' ? renderOverview()
            : view === 'todos' ? renderTodos()
              : view === 'calendar' ? renderCalendar()
                : renderGantt()

      return h('div', { className: 'tsw-root' },
        h('style', null, CSS),
        h('div', { className: 'tsw-header' },
          h('span', { className: 'tsw-title' }, t('panel.title')),
          h('span', {
            className: 'tsw-badge',
            title: t('badge.title', {
              active: activeItems.length,
              inProgress: inProgressItems.length,
              done: doneItems.length,
              overdue: overdueItems.length,
            }),
          }, t('badge', { count: activeItems.length })),
        ),
        h('div', { className: 'tsw-nav' }, ...NAV.map(([key, labelKey]) => h('button', {
          key,
          type: 'button',
          className: 'tsw-nav-btn',
          'data-active': String(view === key),
          onClick: () => setView(key),
        }, t(labelKey)))),
        notice !== null ? h('div', { className: 'tsw-notice', 'data-kind': notice.kind }, notice.text) : null,
        currentView,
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