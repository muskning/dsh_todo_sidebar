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

    /**
     * Four bottom tabs, phone-app style: the overview home, the todo board
     * (list/calendar/gantt/reports), the knowledge base (entries, tags, search),
     * and me (distilled recall and about-me).
     */
    const TABS = [
      ['home', 'tab.home', HomeIcon],
      ['tasks', 'tab.tasks', TasksIcon],
      ['knowledge', 'tab.knowledge', KnowledgeIcon],
      ['memory', 'tab.memory', MeIcon],
    ]

    /** 19px inline glyphs for the bottom tabs, drawn on currentColor. */
    const svg = (...children) => h('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.7,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': 'true',
    }, ...children)

    function HomeIcon() {
      return svg(
        h('path', { d: 'M4 10.5 12 4l8 6.5' }),
        h('path', { d: 'M6 9.5V20h12V9.5' }),
        h('path', { d: 'M10 20v-5h4v5' }),
      )
    }

    function TasksIcon() {
      return svg(
        h('path', { d: 'm4 6.5 1.5 1.5L8 5.5' }),
        h('path', { d: 'm4 12.5 1.5 1.5L8 11.5' }),
        h('path', { d: 'm4 18.5 1.5 1.5L8 17.5' }),
        h('path', { d: 'M11 7h9' }),
        h('path', { d: 'M11 13h9' }),
        h('path', { d: 'M11 19h9' }),
      )
    }

    function MeIcon() {
      return svg(
        h('circle', { cx: 12, cy: 8.5, r: 3.6 }),
        h('path', { d: 'M5.5 20c.8-3.4 3.3-5.2 6.5-5.2s5.7 1.8 6.5 5.2' }),
      )
    }

    function KnowledgeIcon() {
      return svg(
        h('path', { d: 'M6 4h12v16H6z' }),
        h('path', { d: 'M9.5 4v16' }),
        h('path', { d: 'M12.5 8.5h3' }),
        h('path', { d: 'M12.5 12.5h3' }),
      )
    }

    /** Time buckets shared by the list grouping and the dashboard. */
    const BUCKETS = ['bucket.overdue', 'bucket.today', 'bucket.tomorrow', 'bucket.week', 'bucket.later', 'bucket.none']

    /** Runtime dictionaries; the baseline locales are zh and en. */
    const dicts = {
      zh: {
        'type.label': '个人中心',
        'guide.title': '个人中心',
        'guide.description': '个人档案中心：首页概览与对话式待办，待办（带时段密度的时间轴列表/日历/甘特/报告，同样支持对话式添改与导入文件提取，点开卡片可输入单条调整如延后2天），知识库（自己管理的文档知识），我的（提炼出的回忆/关于我）',
        'panel.title': '个人中心',
        'badge': '{count} 未完成',
        'badge.title': '未完成 {active} · 进行中 {inProgress} · 已完成 {done} · 逾期 {overdue}',
        'tab.home': '首页',
        'tab.tasks': '待办',
        'tab.memory': '我的',
        'tab.knowledge': '知识库',
        'tasks.list': '列表',
        'tasks.calendar': '日历',
        'tasks.gantt': '甘特图',
        'tasks.reports': '报告',
        'stat.active': '未完成',
        'stat.inProgress': '进行中',
        'stat.done': '已完成',
        'stat.overdue': '逾期',
        'overview.today': '今天',
        'overview.todayHint': '{due} 项到期 · {late} 项逾期',
        'overview.todayIdle': '今天没有到期待办',
        'overview.progress': '完成率',
        'overview.progressHint': '{done} / {total} 项',
        'overview.trend': '近 7 天完成',
        'overview.doing': '进行中',
        'overview.doingEmpty': '没有进行中的待办',
        'overview.upcoming': '即将到期',
        'overview.upcomingEmpty': '没有设定截止时间的待办',
        'overview.projects': '项目',
        'overview.projectsEmpty': '还没有项目标签',
        'overview.categories': '分类',
        'overview.categoriesEmpty': '还没有分类',
        'overview.empty': '还没有待办。在对话里说「提醒我…」就会创建',
        'home.done': '最近完成',
        'home.doneEmpty': '还没有完成的待办。勾掉一个，这里会留下最近的成果',
        'home.doneMeta': '完成于 {date}',
        'home.memory': '最近回忆',
        'home.memoryEmpty': '还没有提炼出的回忆。打开「我的」后会自动整理最近的对话',
        'home.viewAll': '查看全部回忆',
        'home.chatPlaceholder': '说一句话添加或修改待办，例如「明天下午三点交周报」',
        'home.chatHint': '对话式待办：直接说「提醒我…」「把评审改到周五」「标记为高优先级」',
        'home.chatSend': '发送',
        'home.chatBusy': '处理中…',
        'home.chatDone': '已处理',
        'home.chatUnavailable': '模型服务不可用，暂时无法对话式添加或修改待办',
        'home.chatPartial': '{count} 项操作未生效',
        'heat.label': '时段密度：柱越高、数字越大，该时段待办越多',
        'heat.hour': '{from}–{to} · {count} 项',
        'heat.day': '{date} · {count} 项',
        'heat.item': '同一时段共 {count} 项',
        'list.search': '搜索标题 / 项目 / 备注',
        'list.status.active': '未完成',
        'list.status.all': '全部',
        'list.status.done': '已完成',
        'group.time': '按时间',
        'group.project': '按项目',
        'group.category': '按分类',
        'group.priority': '按优先级',
        'group.status': '按状态',
        'group.none': '不分组',
        'group.noProject': '未分组',
        'group.noCategory': '未分类',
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
        'todo.import': '导入',
        'todo.importTitle': '从 Markdown / TXT / CSV / JSON 文件提取待办',
        'todo.importBusy': '导入中…',
        'todo.adjustPlaceholder': '输入调整，如：延后2天',
        'todo.adjustSend': '应用',
        'todo.adjustBusy': '处理中…',
        'todo.adjustDone': '已应用调整',
        'todo.adjustHint': '没太理解这条调整，可以试试「延后2天」「改到周五」「标为高优先级」',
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
        'status.pending': '未开始',
        'status.in_progress': '进行中',
        'status.done': '已完成',
        'status.canceled': '已取消',
        'gantt.empty': '没有带日期的待办',
        'gantt.today': '今天',
        'gantt.weeks4': '4 周',
        'gantt.weeks8': '8 周',
        'gantt.legendLate': '逾期',
        'gantt.open': '在清单中查看这条待办',
        'action.start': '开始',
        'action.startTitle': '开始这条待办并标记为进行中',
        'action.done': '完成',
        'action.doneTitle': '把这条待办标记为已完成',
        'action.detail': '展开详情',
        'action.collapse': '收起详情',
        'action.refresh': '刷新',
        'action.pause': '暂停',
        'action.cancel': '取消',
        'action.restore': '恢复',
        'action.restoreTitle': '恢复这条已取消的待办',
        'action.reopen': '重开',
        'action.reopenTitle': '重新打开这条已完成的待办',
        'action.delete': '删除',
        'action.retry': '重试',
        'state.loading': '正在连接本地待办服务…',
        'state.offline.title': '本地待办服务未连接',
        'state.offline.body': '确认 dsh 宿主已加载本插件，然后点重试。',
        'footer.label': '存储文件',
        'notice.deleted': '已删除',
        'notice.sent': '已填入当前会话输入框',
        'notice.started': '已标记为进行中',
        'notice.done': '已标记为已完成',
        'notice.sendFailed': '当前会话输入框暂不可用',
        'notice.failed': '操作失败：{error}',
        'notice.todoImported': '已从文件中提取并创建 {count} 条待办',
        'notice.todoImportedSkipped': '已创建 {count} 条待办，跳过 {skipped} 条',
        'notice.todoImportSkipped': '没有新增待办，跳过 {skipped} 条（重复或已完成）',
        'notice.todoImportEmpty': '没有从文件中提取到待办',
        'notice.todoImportPartial': '已创建 {count} 条待办，{failed} 个文件未能解析',
        'confirm.delete': '删除这条待办？',
        'knowledge.recall': '回忆',
        'knowledge.auto': '自动提炼',
        'knowledge.recallEmpty': '还没有提炼出的回忆。打开后会自动整理最近的对话',
        'memory.loading': '正在读取整理进度…',
        'memory.unavailable': '模型服务不可用，无法自动整理',
        'memory.pending': '待提炼 {count} 个对话',
        'memory.upToDate': '对话都已整理',
        'memory.running': '正在整理…',
        'memory.run': '立即整理',
        'memory.lastRun': '上次整理 {time}',
        'memory.created': '新增 {count} 条记忆',
        'memory.failed': '上次整理失败：{error}',
        'persona.running': '正在根据记忆自动整理…',
        'persona.generated': '整理于 {time}',
        'persona.rerun': '重新整理',
        'persona.autoFailed': '自动整理失败，稍后会自动重试',
        'knowledge.persona': '关于我',
        'knowledge.search': '搜索文档标题 / 正文 / 标签',
        'knowledge.searchRecall': '搜索回忆标题 / 正文 / 标签',
        'knowledge.add': '新建文档',
        'knowledge.import': '导入',
        'knowledge.back': '返回',
        'knowledge.copy': '复制',
        'knowledge.copied': '已复制',
        'knowledge.export': '导出 .md',
        'knowledge.chars': '{count} 字',
        'knowledge.empty': '知识库还是空的。新建或导入一篇 Markdown / TXT 文档，或让 Agent 把资料存进来',
        'knowledge.loading': '正在读取知识库…',
        'knowledge.allTags': '全部',
        'knowledge.formTitle': '标题',
        'knowledge.formTags': '标签，用逗号分隔',
        'knowledge.formBody': '正文（支持 Markdown）',
        'knowledge.save': '保存',
        'knowledge.cancel': '取消',
        'knowledge.edit': '编辑',
        'knowledge.delete': '删除',
        'knowledge.inject': '填入会话',
        'knowledge.updated': '更新于 {date}',
        'confirm.knowledgeDelete': '删除这条知识？',
        'notice.kbSaved': '已保存到知识库',
        'notice.kbImported': '已导入 {count} 篇文档',
        'notice.kbImportPartial': '导入 {imported} 篇，{failed} 篇失败',
        'notice.kbDeleted': '已删除知识',
        'persona.hint': '这段自我介绍保存在 vault 的 persona.md，Agent 会读取它来了解你。',
        'persona.placeholder': '我是谁、我在做什么、我的偏好和当前目标…',
        'persona.loading': '正在读取关于我…',
        'persona.save': '保存关于我',
        'persona.agent': '让 Agent 帮我整理',
        'notice.personaSaved': '已保存关于我',
        'report.week': '周报',
        'report.month': '月报',
        'report.year': '年报',
        'report.scopeAll': '全部分类 / 项目',
        'report.categories': '分类',
        'report.projects': '项目',
        'report.done': '完成',
        'report.created': '新增',
        'report.dueOpen': '到期未完成',
        'report.overdue': '逾期',
        'report.loading': '正在生成总结…',
        'report.empty': '这个时间范围没有可总结的待办',
        'report.save': '保存 Markdown',
        'report.inject': '交给 Agent',
        'report.savedList': '已保存的报告',
        'report.noSaved': '还没有保存过报告',
        'report.view': '查看',
        'report.close': '关闭',
        'report.progress': '进展',
        'report.watch': '关注',
        'report.digests': '会话摘记',
        'report.openItem': '查看这条待办',
        'notice.reportSaved': '报告已保存',
        'action.prev': '上一期',
        'action.next': '下一期',
        'action.back': '返回',
        'prompt.kbEntryTitle': '【知识】{title}',
        'prompt.kbEntryInstruction': '这是个人知识库中的资料，请参考它继续当前任务。',
        'prompt.reportTitle': '【周期总结】{label}',
        'prompt.reportInstruction': '以下是个人中心根据待办自动生成的周期总结。请整理成面向用户的总结：先给结论与关键进展，再列未完成与风险，最后给建议。不要修改统计数字。',
        'prompt.personaTitle': '【整理关于我】',
        'prompt.personaInstruction': '请先调用 hub_persona_read 读取我当前的自我介绍，再结合 hub_kb_list 与 hub_session_search 回顾我的记忆和历史对话，最后用 hub_persona_update 更新 persona：写明我是谁、关注什么、做事偏好与当前目标，用第一人称分条。',
      },
      en: {
        'type.label': 'Personal hub',
        'guide.title': 'Personal hub',
        'guide.description': 'A personal archive: a home dashboard with a conversational todo input, todos (the same conversational input plus a density timeline list, calendar, gantt, reports, file import, and per-todo adjustments typed in an expanded card), a knowledge base of documents you manage, and me (distilled recall and about me)',
        'panel.title': 'Personal hub',
        'badge': '{count} open',
        'badge.title': 'Open {active} · In progress {inProgress} · Done {done} · Overdue {overdue}',
        'tab.home': 'Home',
        'tab.tasks': 'Todos',
        'tab.memory': 'Me',
        'tab.knowledge': 'Knowledge',
        'tasks.list': 'List',
        'tasks.calendar': 'Calendar',
        'tasks.gantt': 'Gantt',
        'tasks.reports': 'Reports',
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
        'overview.categories': 'Categories',
        'overview.categoriesEmpty': 'No categories yet',
        'overview.empty': 'No todos yet. Say "remind me…" in the chat to create one',
        'home.done': 'Recently done',
        'home.doneEmpty': 'No completed items yet. Check one off and recent wins will show up here',
        'home.doneMeta': 'Done {date}',
        'home.memory': 'Recent memories',
        'home.memoryEmpty': 'No distilled memories yet. Opening Me auto-organizes recent conversations',
        'home.viewAll': 'View all memories',
        'home.chatPlaceholder': 'Say what to add or change, e.g. "submit the report tomorrow 3pm"',
        'home.chatHint': 'Conversational todos: try "remind me to…", "move the review to Friday", "set the review to high priority"',
        'home.chatSend': 'Send',
        'home.chatBusy': 'Working…',
        'home.chatDone': 'Done',
        'home.chatUnavailable': 'The model service is unavailable; conversational todo edits are off',
        'home.chatPartial': '{count} action(s) did not apply',
        'heat.label': 'Slot density: taller bars and bigger numbers mean more todos in that slot',
        'heat.hour': '{from}–{to} · {count} item(s)',
        'heat.day': '{date} · {count} item(s)',
        'heat.item': '{count} items in this slot',
        'list.search': 'Search title / project / notes',
        'list.status.active': 'Open',
        'list.status.all': 'All',
        'list.status.done': 'Done',
        'group.time': 'By time',
        'group.project': 'By project',
        'group.category': 'By category',
        'group.priority': 'By priority',
        'group.status': 'By status',
        'group.none': 'No grouping',
        'group.noProject': 'No project',
        'group.noCategory': 'No category',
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
        'todo.import': 'Import',
        'todo.importTitle': 'Extract todos from Markdown / TXT / CSV / JSON files',
        'todo.importBusy': 'Importing…',
        'todo.adjustPlaceholder': 'Adjust, e.g. postpone 2 days',
        'todo.adjustSend': 'Apply',
        'todo.adjustBusy': 'Working…',
        'todo.adjustDone': 'Adjustment applied',
        'todo.adjustHint': 'Did not understand that adjustment; try "postpone 2 days", "move to Friday", or "high priority"',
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
        'status.pending': 'Not started',
        'status.in_progress': 'In progress',
        'status.done': 'Done',
        'status.canceled': 'Canceled',
        'gantt.empty': 'No dated todos',
        'gantt.today': 'Today',
        'gantt.weeks4': '4w',
        'gantt.weeks8': '8w',
        'gantt.legendLate': 'Overdue',
        'gantt.open': 'Open this todo in the list',
        'action.start': 'Start',
        'action.startTitle': 'Start this todo and mark it in progress',
        'action.done': 'Done',
        'action.doneTitle': 'Mark this todo as done',
        'action.detail': 'Show details',
        'action.collapse': 'Hide details',
        'action.refresh': 'Refresh',
        'action.pause': 'Pause',
        'action.cancel': 'Cancel',
        'action.restore': 'Restore',
        'action.restoreTitle': 'Restore this canceled todo',
        'action.reopen': 'Reopen',
        'action.reopenTitle': 'Reopen this completed todo',
        'action.delete': 'Delete',
        'action.retry': 'Retry',
        'state.loading': 'Connecting to the local todo service…',
        'state.offline.title': 'Local todo service is not connected',
        'state.offline.body': 'Make sure the dsh host loaded this plugin, then retry.',
        'footer.label': 'Storage file',
        'notice.deleted': 'Deleted',
        'notice.sent': 'Filled into the current conversation input',
        'notice.started': 'Marked as in progress',
        'notice.done': 'Marked as done',
        'notice.sendFailed': 'The current conversation input is unavailable',
        'notice.failed': 'Action failed: {error}',
        'notice.todoImported': 'Created {count} todo(s) from the files',
        'notice.todoImportedSkipped': 'Created {count} todo(s), skipped {skipped}',
        'notice.todoImportSkipped': 'No new todos; skipped {skipped} (duplicate or already done)',
        'notice.todoImportEmpty': 'No todos were extracted from the files',
        'notice.todoImportPartial': 'Created {count} todo(s); {failed} file(s) could not be parsed',
        'confirm.delete': 'Delete this todo?',
        'knowledge.recall': 'Recall',
        'knowledge.auto': 'Auto',
        'knowledge.recallEmpty': 'No distilled memories yet. Opening this tab auto-organizes recent conversations',
        'memory.loading': 'Reading distillation progress…',
        'memory.unavailable': 'The model service is unavailable; auto-distill is off',
        'memory.pending': '{count} conversation(s) pending',
        'memory.upToDate': 'All conversations distilled',
        'memory.running': 'Distilling…',
        'memory.run': 'Distill now',
        'memory.lastRun': 'Last pass {time}',
        'memory.created': '{count} new memories',
        'memory.failed': 'Last pass failed: {error}',
        'persona.running': 'Auto-organizing from memory…',
        'persona.generated': 'Organized {time}',
        'persona.rerun': 'Reorganize',
        'persona.autoFailed': 'Auto-organize failed; it will retry later',
        'knowledge.persona': 'About me',
        'knowledge.search': 'Search document title / body / tags',
        'knowledge.searchRecall': 'Search recall title / body / tags',
        'knowledge.add': 'New document',
        'knowledge.import': 'Import',
        'knowledge.back': 'Back',
        'knowledge.copy': 'Copy',
        'knowledge.copied': 'Copied',
        'knowledge.export': 'Export .md',
        'knowledge.chars': '{count} chars',
        'knowledge.empty': 'The knowledge base is empty. Write or import a Markdown/TXT document, or ask the agent to save references into it',
        'knowledge.loading': 'Loading the knowledge base…',
        'knowledge.allTags': 'All',
        'knowledge.formTitle': 'Title',
        'knowledge.formTags': 'Tags, comma separated',
        'knowledge.formBody': 'Body (Markdown is welcome)',
        'knowledge.save': 'Save',
        'knowledge.cancel': 'Cancel',
        'knowledge.edit': 'Edit',
        'knowledge.delete': 'Delete',
        'knowledge.inject': 'Fill into chat',
        'knowledge.updated': 'Updated {date}',
        'confirm.knowledgeDelete': 'Delete this knowledge entry?',
        'notice.kbSaved': 'Saved to the knowledge base',
        'notice.kbImported': 'Imported {count} documents',
        'notice.kbImportPartial': 'Imported {imported}, {failed} failed',
        'notice.kbDeleted': 'Knowledge deleted',
        'persona.hint': 'This self-introduction lives in persona.md inside the vault; the agent reads it to understand you.',
        'persona.placeholder': 'Who I am, what I work on, my preferences and current goals…',
        'persona.loading': 'Loading about me…',
        'persona.save': 'Save about me',
        'persona.agent': 'Ask the agent to organize it',
        'notice.personaSaved': 'About me saved',
        'report.week': 'Week',
        'report.month': 'Month',
        'report.year': 'Year',
        'report.scopeAll': 'All categories / projects',
        'report.categories': 'Categories',
        'report.projects': 'Projects',
        'report.done': 'Done',
        'report.created': 'Created',
        'report.dueOpen': 'Due, open',
        'report.overdue': 'Overdue',
        'report.loading': 'Building the report…',
        'report.empty': 'No todos to summarize in this period',
        'report.save': 'Save Markdown',
        'report.inject': 'Hand to the agent',
        'report.savedList': 'Saved reports',
        'report.noSaved': 'No reports saved yet',
        'report.view': 'View',
        'report.close': 'Close',
        'report.progress': 'Progress',
        'report.watch': 'Watchlist',
        'report.digests': 'Conversation digests',
        'report.openItem': 'Open this todo',
        'notice.reportSaved': 'Report saved',
        'action.prev': 'Previous',
        'action.next': 'Next',
        'action.back': 'Back',
        'prompt.kbEntryTitle': '[Knowledge] {title}',
        'prompt.kbEntryInstruction': 'This is reference material from the personal knowledge base. Use it for the current task.',
        'prompt.reportTitle': '[Period report] {label}',
        'prompt.reportInstruction': 'The personal hub generated this deterministic period report from the todos. Turn it into a readable summary: conclusions and progress first, then open items and risks, then suggestions. Do not change the numbers.',
        'prompt.personaTitle': '[Organize about me]',
        'prompt.personaInstruction': 'First call hub_persona_read to read my current self-introduction, then review my memory and prior conversations with hub_kb_list and hub_session_search, and finally update the persona with hub_persona_update: who I am, what I care about, working preferences, and current goals, in the first person.',
      },
    }

    /** One self-contained stylesheet: cards, segmented nav, dots, gantt, all on theme tokens. */
    const CSS = `
.tsw-root { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 100%; min-width: 0; height: 100%; min-height: 0; padding: 14px 12px 0; overflow: hidden; box-sizing: border-box; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.tsw-header { display: flex; flex: none; align-items: baseline; justify-content: space-between; gap: 8px; }
.tsw-title { font-size: 15px; font-weight: 600; letter-spacing: 0.01em; }
.tsw-badge { font-size: 11px; font-weight: 400; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.tsw-tabs { display: flex; flex: none; gap: 4px; margin: 0 -12px; padding: 6px 10px calc(8px + env(safe-area-inset-bottom, 0px)); background: var(--dsw-alias-bg-layer-1); border-top: 0.5px solid var(--dsw-alias-border-l3); }
.tsw-tab { display: flex; flex: 1 1 0; flex-direction: column; align-items: center; gap: 2px; min-width: 0; padding: 4px 2px 3px; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 10.5px; cursor: pointer; background: transparent; border: 0; border-radius: 9px; }
.tsw-tab:hover { color: var(--dsw-alias-label-primary); }
.tsw-tab svg { width: 19px; height: 19px; }
.tsw-tab[data-active="true"] { color: var(--dsw-alias-state-business-primary); }
.tsw-tab[data-active="true"] span { font-weight: 600; }
.tsw-body { display: flex; flex: 1 1 auto; flex-direction: column; gap: 12px; min-width: 0; min-height: 0; padding-right: 2px; overflow-y: auto; overscroll-behavior: contain; }
.tsw-chat { display: flex; flex: none; flex-direction: column; gap: 6px; padding: 9px 10px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 12px; }
.tsw-chat-log { display: flex; flex-direction: column; gap: 4px; max-height: 140px; overflow-y: auto; }
.tsw-chat-msg { align-self: flex-start; max-width: 88%; padding: 5px 9px; font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); border-radius: 9px; }
.tsw-chat-msg[data-role="user"] { align-self: flex-end; background: var(--dsw-alias-state-business-tertiary); }
.tsw-chat-msg[data-error="true"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tsw-chat-hint { font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.tsw-chat-form { display: flex; gap: 6px; align-items: center; }
.tsw-chat-input { flex: 1 1 auto; min-width: 0; padding: 6px 9px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; outline: none; }
.tsw-chat-input:focus { border-color: var(--dsw-alias-state-business-primary); }
.tsw-chat-input::placeholder { color: var(--dsw-alias-label-dimmed); }
.tsw-chat-send { flex: none; padding: 5px 10px; color: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; background: var(--dsw-alias-state-business-primary); border: 0; border-radius: 8px; }
.tsw-chat-send:disabled { cursor: default; opacity: 0.45; }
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
.tsw-timeline { display: flex; flex: none; flex-direction: column; gap: 10px; }
.tsw-tl-group { gap: 5px; }
.tsw-tl-list { display: flex; flex: none; flex-direction: column; gap: 6px; }
.tsw-tl-heat { display: flex; flex-direction: column; margin: 1px 0 3px 58px; padding: 7px 9px 5px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 10px; }
.tsw-tl-heat-cols { display: flex; gap: 4px; align-items: flex-end; overflow-x: auto; }
.tsw-tl-heat-col { display: flex; flex: 1 0 18px; flex-direction: column; align-items: center; gap: 2px; min-width: 0; }
.tsw-tl-heat-count { height: 11px; font-size: 9.5px; font-weight: 500; line-height: 11px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.tsw-tl-heat-track { display: flex; align-items: flex-end; width: 100%; height: 24px; overflow: hidden; background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 12%, transparent); border-radius: 4px; }
.tsw-tl-heat-bar { display: block; width: 100%; min-height: 2px; background: var(--dsw-alias-state-business-primary); border-radius: 4px 4px 0 0; opacity: 0.35; transition: height 200ms ease; }
.tsw-tl-heat-col[data-level="0"] .tsw-tl-heat-bar { opacity: 0; }
.tsw-tl-heat-col[data-level="1"] .tsw-tl-heat-bar { opacity: 0.4; }
.tsw-tl-heat-col[data-level="2"] .tsw-tl-heat-bar { opacity: 0.7; }
.tsw-tl-heat-col[data-level="3"] .tsw-tl-heat-bar { opacity: 1; }
.tsw-tl-heat-col[data-now="true"] .tsw-tl-heat-track { box-shadow: inset 0 0 0 1px var(--dsw-alias-state-business-primary); }
.tsw-tl-heat-label { max-width: 100%; overflow: hidden; font-size: 9px; line-height: 11px; color: var(--dsw-alias-label-tertiary); text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tsw-tl-item { display: grid; grid-template-columns: 42px 16px minmax(0, 1fr); align-items: stretch; }
.tsw-tl-when { display: flex; flex-direction: column; align-items: flex-end; padding: 8px 1px 0 0; line-height: 1.25; font-variant-numeric: tabular-nums; }
.tsw-tl-date { font-size: 10px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.tsw-tl-clock { font-size: 10px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.tsw-tl-rail { position: relative; display: flex; justify-content: center; }
.tsw-tl-rail::before { content: ''; position: absolute; top: 0; bottom: -6px; left: 50%; width: 1.5px; transform: translateX(-50%); background: var(--dsw-alias-border-l3); }
.tsw-tl-item[data-density="2"] .tsw-tl-rail::before { width: 2.5px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, var(--dsw-alias-border-l3)); }
.tsw-tl-item[data-density="3"] .tsw-tl-rail::before { width: 4px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-border-l3)); }
.tsw-tl-item:first-child .tsw-tl-rail::before { top: 17px; }
.tsw-tl-item:last-child .tsw-tl-rail::before { bottom: auto; height: 17px; }
.tsw-tl-item:first-child:last-child .tsw-tl-rail::before { display: none; }
.tsw-tl-dot { position: relative; z-index: 1; flex: none; align-self: flex-start; display: inline-flex; align-items: center; justify-content: center; width: 8px; height: 8px; margin-top: 13px; color: var(--dsw-alias-bg-layer-1); font-size: 8px; font-weight: 600; line-height: 1; border-radius: 50%; background: var(--dsw-alias-label-tertiary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1); font-variant-numeric: tabular-nums; }
.tsw-tl-dot[data-density="2"] { width: 11px; height: 11px; margin-top: 11.5px; }
.tsw-tl-dot[data-density="3"] { width: 15px; height: 15px; margin-top: 9.5px; font-size: 8.5px; box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1), 0 0 0 4px color-mix(in srgb, var(--dsw-alias-state-business-primary) 36%, transparent); }
.tsw-tl-dot[data-prio="high"] { background: var(--dsw-alias-state-error-primary); }
.tsw-tl-dot[data-late="true"] { background: var(--dsw-alias-state-error-primary); }
.tsw-tl-dot[data-status="in_progress"] { background: var(--dsw-alias-state-business-primary); }
.tsw-tl-dot[data-status="done"] { background: var(--dsw-alias-state-success-primary); }
.tsw-tl-dot[data-status="canceled"] { opacity: 0.5; }
.tsw-tl-card { min-width: 0; }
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
.tsw-card-text { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
.tsw-card-title { font-size: 13px; word-break: break-word; }
.tsw-card[data-status="done"] .tsw-card-title { color: var(--dsw-alias-label-tertiary); text-decoration: line-through; }
.tsw-card-meta { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.tsw-sep { opacity: 0.5; }
.tsw-late { color: var(--dsw-alias-state-error-primary); }
.tsw-low { color: var(--dsw-alias-state-success-primary); }
.tsw-run { display: inline-flex; flex: none; align-items: center; justify-content: center; padding: 2px 8px; margin-top: 1px; font: inherit; font-size: 11px; line-height: 1.5; white-space: nowrap; cursor: pointer; border: 0.5px solid transparent; border-radius: 999px; opacity: 0.9; transition: color 140ms ease, background 140ms ease, border-color 140ms ease; }
.tsw-run-state, .tsw-run-action { display: inline-block; }
.tsw-run-action { display: none; }
.tsw-run:not(:disabled):hover .tsw-run-state, .tsw-run:not(:disabled):focus-visible .tsw-run-state { display: none; }
.tsw-run:not(:disabled):hover .tsw-run-action, .tsw-run:not(:disabled):focus-visible .tsw-run-action { display: inline-block; }
.tsw-run[data-status="pending"] { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 10%, transparent); }
.tsw-run[data-status="in_progress"] { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); }
.tsw-run[data-status="done"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-run[data-status="canceled"] { color: var(--dsw-alias-label-tertiary); background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 10%, transparent); }
.tsw-run:not(:disabled):hover, .tsw-run:not(:disabled):focus-visible { opacity: 1; }
.tsw-run[data-action="start"]:not(:disabled):hover, .tsw-run[data-action="start"]:not(:disabled):focus-visible { color: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.tsw-run[data-action="done"]:not(:disabled):hover, .tsw-run[data-action="done"]:not(:disabled):focus-visible { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-run[data-action="reopen"]:not(:disabled):hover, .tsw-run[data-action="reopen"]:not(:disabled):focus-visible, .tsw-run[data-action="restore"]:not(:disabled):hover, .tsw-run[data-action="restore"]:not(:disabled):focus-visible { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-interactive-bg-hover); }
.tsw-run:disabled { cursor: default; opacity: 0.5; }
.tsw-card-detail { display: flex; flex-direction: column; gap: 8px; padding: 0 10px 10px; }
.tsw-detail-notes { font-size: 12px; color: var(--dsw-alias-label-secondary); word-break: break-word; white-space: pre-wrap; }
.tsw-detail-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.tsw-adjust-form { display: flex; gap: 6px; align-items: center; }
.tsw-adjust-input { flex: 1 1 auto; min-width: 0; padding: 5px 8px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11.5px; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; outline: none; }
.tsw-adjust-input:focus { border-color: var(--dsw-alias-state-business-primary); }
.tsw-adjust-input::placeholder { color: var(--dsw-alias-label-dimmed); }
.tsw-adjust-send { flex: none; padding: 5px 10px; color: var(--dsw-alias-bg-layer-1); font: inherit; font-size: 11.5px; font-weight: 500; white-space: nowrap; cursor: pointer; background: var(--dsw-alias-state-business-primary); border: 0; border-radius: 8px; }
.tsw-adjust-send:disabled { cursor: default; opacity: 0.45; }
.tsw-adjust-feedback { padding: 5px 8px; font-size: 11.5px; line-height: 1.5; word-break: break-word; border-radius: 7px; }
.tsw-adjust-feedback[data-ok="true"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-adjust-feedback[data-ok="false"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tsw-ghost { padding: 3px 9px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; white-space: nowrap; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 7px; }
.tsw-ghost:not(:disabled):hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); }
.tsw-ghost:disabled { cursor: default; opacity: 0.45; }
.tsw-danger:not(:disabled):hover { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.tsw-empty { padding: 26px 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: center; border: 0.5px dashed var(--dsw-alias-border-l3); border-radius: 12px; }
.tsw-empty-title { display: block; margin-bottom: 4px; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; }
.tsw-notice { flex: none; padding: 6px 10px; font-size: 12px; border-radius: 8px; }
.tsw-notice[data-kind="ok"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.tsw-notice[data-kind="error"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tsw-footer { flex: none; padding-top: 8px; overflow: hidden; flex: none; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); text-overflow: ellipsis; white-space: nowrap; }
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
.tsw-kb-card { display: flex; flex: none; flex-direction: column; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 11px; transition: border-color 140ms ease; }
.tsw-kb-card:hover { border-color: var(--dsw-alias-border-l4); }
.tsw-kb-head { display: flex; flex-direction: column; gap: 2px; padding: 9px 10px; cursor: pointer; }
.tsw-kb-title { font-size: 13px; font-weight: 500; word-break: break-word; }
.tsw-kb-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.tsw-kb-tag { padding: 0 6px; line-height: 1.6; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); border-radius: 999px; }
.tsw-kb-snippet { display: -webkit-box; overflow: hidden; font-size: 11.5px; color: var(--dsw-alias-label-secondary); word-break: break-word; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.tsw-kb-body { max-height: 260px; padding: 0 10px 8px; overflow: auto; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; }
.tsw-kb-actions { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 10px 9px; }
.tsw-kb-tag[data-kind="auto"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.tsw-doc-card { cursor: pointer; }
.tsw-doc-head { display: flex; flex: none; align-items: center; justify-content: space-between; gap: 8px; }
.tsw-doc-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.tsw-doc-title { flex: none; font-size: 15px; font-weight: 600; word-break: break-word; }
.tsw-doc-meta { flex: none; }
.tsw-doc-body { display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; line-height: 1.7; color: var(--dsw-alias-label-primary); word-break: break-word; }
.tsw-doc-body a { color: var(--dsw-alias-state-business-primary); text-decoration: none; }
.tsw-doc-body a:hover { text-decoration: underline; }
.tsw-md-head { font-weight: 600; }
.tsw-md-head[data-level="1"] { font-size: 15px; }
.tsw-md-head[data-level="2"] { font-size: 14px; }
.tsw-md-head[data-level="3"], .tsw-md-head[data-level="4"] { font-size: 13px; }
.tsw-md-p { margin: 0; color: var(--dsw-alias-label-secondary); }
.tsw-md-list { display: flex; flex-direction: column; gap: 3px; margin: 0; padding-left: 18px; color: var(--dsw-alias-label-secondary); }
.tsw-md-quote { margin: 0; padding: 2px 0 2px 10px; color: var(--dsw-alias-label-secondary); border-left: 2px solid var(--dsw-alias-border-l3); }
.tsw-md-pre { margin: 0; padding: 8px 10px; overflow: auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 1.6; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent); border-radius: 8px; }
.tsw-md-code { padding: 0 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent); border-radius: 4px; }
.tsw-md-hr { width: 100%; margin: 2px 0; border: none; border-top: 0.5px solid var(--dsw-alias-border-l3); }
.tsw-md-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
.tsw-md-table th, .tsw-md-table td { padding: 4px 8px; text-align: left; vertical-align: top; border: 0.5px solid var(--dsw-alias-border-l3); color: var(--dsw-alias-label-secondary); word-break: break-word; }
.tsw-md-table th { font-weight: 600; color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 6%, transparent); }
.tsw-md-check { margin-right: 4px; color: var(--dsw-alias-label-tertiary); }
.tsw-import { display: inline-flex; align-items: center; }
.tsw-import[data-busy="true"] { pointer-events: none; opacity: 0.45; }
.tsw-memory-strip { display: flex; flex: none; gap: 8px; align-items: flex-start; justify-content: space-between; padding: 8px 10px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 11px; }
.tsw-memory-lines { display: flex; flex-direction: column; min-width: 0; }
.tsw-memory-strip .tsw-note { padding: 0; }
.tsw-tag { padding: 2px 8px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 10.5px; cursor: pointer; background: transparent; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 999px; }
.tsw-tag[data-active="true"] { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); border-color: var(--dsw-alias-state-business-primary); }
.tsw-form { display: flex; flex: none; flex-direction: column; gap: 7px; padding: 10px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 12px; }
.tsw-field { display: flex; flex-direction: column; gap: 3px; }
.tsw-field-label { font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.tsw-input, .tsw-textarea { box-sizing: border-box; width: 100%; padding: 5px 9px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; outline: none; }
.tsw-input:focus, .tsw-textarea:focus { border-color: var(--dsw-alias-state-business-primary); }
.tsw-textarea { min-height: 104px; resize: vertical; font-family: inherit; line-height: 1.55; }
.tsw-report-scope { max-width: 150px; }
.tsw-report-group { display: flex; flex: none; flex-direction: column; gap: 2px; }
.tsw-report-row { display: flex; gap: 6px; align-items: baseline; padding: 3px 6px; font-size: 12px; border-radius: 6px; }
.tsw-report-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tsw-report-title { flex: 1 1 auto; min-width: 0; word-break: break-word; }
.tsw-report-row[data-done="true"] .tsw-report-title { color: var(--dsw-alias-label-tertiary); text-decoration: line-through; }
.tsw-report-meta { flex: none; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.tsw-pre { max-height: 320px; padding: 10px; overflow: auto; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; word-break: break-word; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 10px; }
.tsw-inline-actions { display: flex; flex-wrap: wrap; gap: 4px; }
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

    /** Reports follow the browser locale; zh is the default when navigator is absent. */
    function reportLang() {
      if (typeof navigator === 'undefined' || typeof navigator.language !== 'string') return 'zh'
      return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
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
      // Kept (unused) so the useState order that tests/harness.mjs relies on stays stable.
      const [sentId, setSentId] = React.useState(null)
      const [reloadKey, setReloadKey] = React.useState(0)
      const [view, setView] = React.useState('home')
      const [statusFilter, setStatusFilter] = React.useState('active')
      const [groupBy, setGroupBy] = React.useState('time')
      const [query, setQuery] = React.useState('')
      const [calCursor, setCalCursor] = React.useState(() => startOfMonth(new Date()))
      const [selectedDayKey, setSelectedDayKey] = React.useState(null)
      const [calMode, setCalMode] = React.useState('month')
      const [ganttWeeks, setGanttWeeks] = React.useState(4)
      const [expandedId, setExpandedId] = React.useState(null)
      const [collapsedGroups, setCollapsedGroups] = React.useState(() => new Set())
      // Knowledge entries, the inline editor, and reports: mounted on demand, one state each.
      const [knowledgeMode, setKnowledgeMode] = React.useState('recall')
      const [knowledgeItems, setKnowledgeItems] = React.useState([])
      const [knowledgeTags, setKnowledgeTags] = React.useState([])
      const [knowledgeQuery, setKnowledgeQuery] = React.useState('')
      const [knowledgeTag, setKnowledgeTag] = React.useState(null)
      const [knowledgePhase, setKnowledgePhase] = React.useState('idle')
      const [knowledgeOpenId, setKnowledgeOpenId] = React.useState(null)
      const [knowledgeForm, setKnowledgeForm] = React.useState(null)
      const [knowledgeDraft, setKnowledgeDraft] = React.useState({ title: '', tags: '', body: '' })
      const [reportRange, setReportRange] = React.useState('week')
      const [reportOffset, setReportOffset] = React.useState(0)
      const [reportScope, setReportScope] = React.useState('')
      const [reportData, setReportData] = React.useState(null)
      const [reportPhase, setReportPhase] = React.useState('idle')
      const [savedReports, setSavedReports] = React.useState([])
      const [reportView, setReportView] = React.useState(null)
      const [taskMode, setTaskMode] = React.useState('list')
      // The about-me doc behind the memory tab's persona mode.
      const [personaContent, setPersonaContent] = React.useState('')
      const [personaDraft, setPersonaDraft] = React.useState('')
      const [personaPhase, setPersonaPhase] = React.useState('idle')
      // Cross-conversation distillation and the auto-organized persona (v1.8).
      const [memoryStatus, setMemoryStatus] = React.useState(null)
      const [memoryPhase, setMemoryPhase] = React.useState('idle')
      const [memoryTick, setMemoryTick] = React.useState(0)
      const [personaMeta, setPersonaMeta] = React.useState(null)
      const [personaAuto, setPersonaAuto] = React.useState('idle')
      // Conversational todo input on the home tab; appended last to keep the harness state slots stable.
      const [chatDraft, setChatDraft] = React.useState('')
      const [chatLog, setChatLog] = React.useState([])
      const [chatBusy, setChatBusy] = React.useState(false)
      // File import on the todos toolbar; appended last to keep the harness state slots stable.
      const [importBusy, setImportBusy] = React.useState(false)
      // Single-todo adjustment input inside the expanded card; appended last to keep the harness state slots stable.
      const [adjustDraft, setAdjustDraft] = React.useState('')
      const [adjustBusy, setAdjustBusy] = React.useState(false)
      const [adjustFeedback, setAdjustFeedback] = React.useState(null)
      const infoRef = React.useRef(null)
      const memoryAutoKicked = React.useRef(false)
      const personaAutoInFlight = React.useRef(false)
      const noticeTimer = React.useRef(null)
      const chatSeq = React.useRef(0)
      const adjustSeq = React.useRef(0)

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

      /** Knowledge entries load on the knowledge tab, the memory recall view, and the home peek. */
      React.useEffect(() => {
        const onHome = view === 'home'
        const onKnowledge = view === 'knowledge'
        if (!onHome && !onKnowledge && (view !== 'memory' || knowledgeMode !== 'recall')) return undefined
        let cancelled = false
        setKnowledgePhase((current) => (current === 'ready' ? current : 'loading'))
        const timer = setTimeout(() => {
          const params = new URLSearchParams()
          const trimmed = onHome ? '' : knowledgeQuery.trim()
          if (trimmed !== '') params.set('q', trimmed)
          if (!onHome && knowledgeTag !== null) params.set('tag', knowledgeTag)
          // The knowledge tab manages hand-written documents; recall reads distilled notes.
          params.set('status', view === 'knowledge' ? 'user' : 'auto')
          const suffix = params.toString()
          request(`/knowledge${suffix === '' ? '' : `?${suffix}`}`).then((data) => {
            if (cancelled) return
            setKnowledgeItems(Array.isArray(data?.items) ? data.items : [])
            setKnowledgeTags(Array.isArray(data?.tags)
              ? data.tags
                .map((entry) => (typeof entry === 'string' ? entry : entry?.tag))
                .filter((tag) => typeof tag === 'string' && tag !== '')
              : [])
            setKnowledgePhase('ready')
          }).catch((error) => {
            if (cancelled) return
            if (error?.code === 'offline') {
              setPhase('offline')
              return
            }
            setKnowledgePhase('error')
            showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
          })
        }, 200)
        return () => {
          cancelled = true
          clearTimeout(timer)
        }
      }, [view, knowledgeMode, knowledgeQuery, knowledgeTag, reloadKey, showNotice, t])

      /**
       * Cross-conversation distillation: poll the host status, auto-start one pass
       * per visit when conversations are pending, and reload the recall list when
       * a pass finishes. `memoryTick` restarts the loop after a manual trigger.
       */
      React.useEffect(() => {
        if (view !== 'memory') {
          memoryAutoKicked.current = false
          return undefined
        }
        let cancelled = false
        let timer = null
        let primed = false
        let seenResult = null
        const poll = () => {
          request('/memories/status').then((data) => {
            if (cancelled) return
            const status = data ?? {}
            setMemoryStatus(status)
            setMemoryPhase('ready')
            if (status.available !== false && status.running !== true && !primed) {
              primed = true
              if (Number(status.pending) > 0 && !memoryAutoKicked.current) {
                memoryAutoKicked.current = true
                startDistill()
                return
              }
            }
            const at = typeof status?.lastResult?.at === 'string' ? status.lastResult.at : null
            if (at !== null && at !== seenResult && status.running !== true) {
              seenResult = at
              refresh()
            }
            timer = setTimeout(poll, status.running === true ? 2500 : status.available === false ? 30000 : 15000)
          }).catch((error) => {
            if (cancelled) return
            if (error?.code === 'offline') {
              setPhase('offline')
              return
            }
            setMemoryPhase('error')
            timer = setTimeout(poll, 20000)
          })
        }
        void poll()
        return () => {
          cancelled = true
          if (timer !== null) clearTimeout(timer)
        }
      }, [view, memoryTick])

      /** The report preview and the saved-report list follow the period controls. */
      React.useEffect(() => {
        if (view !== 'tasks' || taskMode !== 'reports') return undefined
        let cancelled = false
        setReportPhase((current) => (current === 'ready' ? current : 'loading'))
        const params = reportParams()
        const search = new URLSearchParams({ range: params.range, offset: String(params.offset), lang: params.lang })
        if (params.category !== undefined) search.set('category', params.category)
        if (params.project !== undefined) search.set('project', params.project)
        Promise.all([
          request(`/reports/preview?${search.toString()}`),
          request('/reports'),
        ]).then(([preview, saved]) => {
          if (cancelled) return
          setReportData(preview?.report ?? null)
          setSavedReports(Array.isArray(saved?.items) ? saved.items : [])
          setReportPhase('ready')
        }).catch((error) => {
          if (cancelled) return
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          setReportPhase('error')
          showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        })
        return () => {
          cancelled = true
        }
      }, [view, taskMode, reportRange, reportOffset, reportScope, reloadKey, showNotice, t])

      /** The about-me doc loads on the memory tab only. */
      React.useEffect(() => {
        if (view !== 'memory' || knowledgeMode !== 'persona') return undefined
        let cancelled = false
        setPersonaPhase((current) => (current === 'ready' ? current : 'loading'))
        request('/persona').then((data) => {
          if (cancelled) return
          const content = typeof data?.content === 'string' ? data.content : ''
          setPersonaContent(content)
          setPersonaDraft(content)
          setPersonaPhase('ready')
          const meta = {
            generatedAt: typeof data?.generatedAt === 'string' ? data.generatedAt : null,
            stale: data?.stale === true,
            available: data?.available !== false,
          }
          setPersonaMeta(meta)
          if (meta.stale && meta.available) runPersonaRefresh()
        }).catch((error) => {
          if (cancelled) return
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          setPersonaPhase('error')
          showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        })
        return () => {
          cancelled = true
        }
      }, [view, knowledgeMode, reloadKey, showNotice, t])

      const refresh = () => {
        setReloadKey((key) => key + 1)
      }

      const retry = () => {
        hub.base = undefined
        setPhase('connecting')
        refresh()
      }

      /** One home-chat turn: the model proposes add/update actions, the host applies them and the list reloads. */
      const submitChat = () => {
        const message = chatDraft.trim()
        if (message === '' || chatBusy) return
        const history = chatLog.slice(-6).map(entry => ({ role: entry.role, text: entry.text }))
        const append = (entry) => setChatLog((current) => {
          const next = [...current, { id: ++chatSeq.current, ...entry }]
          return next.length > 8 ? next.slice(next.length - 8) : next
        })
        setChatDraft('')
        setChatBusy(true)
        append({ role: 'user', text: message })
        void request('/todos/chat', {
          method: 'POST',
          body: JSON.stringify({ message, history, lang: reportLang() }),
        }).then((data) => {
          const reply = typeof data?.reply === 'string' && data.reply.trim() !== ''
            ? data.reply.trim()
            : t('home.chatDone')
          append({ role: 'assistant', text: reply })
          if (Array.isArray(data?.failures) && data.failures.length > 0) {
            showNotice('error', t('home.chatPartial', { count: data.failures.length }))
          }
          refresh()
        }).catch((error) => {
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          const unavailable = error?.status === 503 || error?.data?.unavailable === true
          const text = unavailable ? t('home.chatUnavailable') : t('notice.failed', { error: error?.message ?? String(error) })
          append({ role: 'assistant', text, error: true })
          showNotice('error', text)
        }).finally(() => {
          setChatBusy(false)
        })
      }

      /** Import local Markdown / text / CSV / JSON files: the host extracts todo drafts and creates them. */
      const importTodoFiles = async (event) => {
        const input = event.target
        const files = Array.from(input.files ?? [])
        input.value = ''
        if (files.length === 0 || importBusy) return
        setImportBusy(true)
        try {
          const payload = []
          for (const file of files) payload.push({ name: file.name, content: await file.text() })
          const data = await request('/todos/import', {
            method: 'POST',
            body: JSON.stringify({ files: payload, lang: reportLang() }),
          })
          const created = typeof data?.created === 'number' ? data.created : 0
          const skipped = typeof data?.skipped === 'number' ? data.skipped : 0
          const errors = Array.isArray(data?.errors) ? data.errors : []
          if (errors.length > 0 && created === 0) showNotice('error', t('notice.failed', { error: errors[0]?.error ?? '' }))
          else if (errors.length > 0) showNotice('error', t('notice.todoImportPartial', { count: created, failed: errors.length }))
          else if (created === 0 && skipped > 0) showNotice('error', t('notice.todoImportSkipped', { skipped }))
          else if (created === 0) showNotice('error', t('notice.todoImportEmpty'))
          else if (skipped > 0) showNotice('ok', t('notice.todoImportedSkipped', { count: created, skipped }))
          else showNotice('ok', t('notice.todoImported', { count: created }))
          refresh()
        } catch (error) {
          if (error?.code === 'offline') setPhase('offline')
          else showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        } finally {
          setImportBusy(false)
        }
      }

      /** One adjustment instruction for the expanded card: the host parses it, patches that todo, and the list reloads. */
      const submitAdjust = (item) => {
        const message = adjustDraft.trim()
        if (message === '' || adjustBusy) return
        const seq = ++adjustSeq.current
        setAdjustFeedback(null)
        setAdjustBusy(true)
        void request(`/todos/${encodeURIComponent(item.id)}/adjust`, {
          method: 'POST',
          body: JSON.stringify({ message, lang: reportLang() }),
        }).then((data) => {
          refresh()
          if (seq !== adjustSeq.current) return
          const applied = data?.applied === true
          const reply = typeof data?.reply === 'string' && data.reply.trim() !== ''
            ? data.reply.trim()
            : applied ? t('todo.adjustDone') : t('todo.adjustHint')
          setAdjustFeedback({ id: item.id, ok: applied, text: reply })
          if (applied) {
            setAdjustDraft('')
            showNotice('ok', reply)
          } else {
            showNotice('error', reply)
          }
        }).catch((error) => {
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          if (seq !== adjustSeq.current) return
          const text = t('notice.failed', { error: error?.message ?? String(error) })
          setAdjustFeedback({ id: item.id, ok: false, text })
          showNotice('error', text)
        }).finally(() => {
          if (seq === adjustSeq.current) setAdjustBusy(false)
        })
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

      const removeTodo = (item) => {
        if (typeof window !== 'undefined' && !window.confirm(t('confirm.delete'))) return
        setBusy(item.id, true)
        void mutate(
          () => request(`/todos/${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            .finally(() => setBusy(item.id, false)),
          t('notice.deleted'),
        )
      }

      /** Status pill hover action 开始: advances a pending todo to in_progress in place; nothing is injected into the composer. */
      const startTodo = (item) => {
        if (item.status !== 'pending') return
        setBusy(item.id, true)
        void mutate(() => request(`/todos/${encodeURIComponent(item.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'in_progress' }),
        }).finally(() => setBusy(item.id, false)), t('notice.started'))
      }

      /** Status pill hover action 完成: marks an in-progress todo done in place; nothing is injected into the composer. */
      const finishTodo = (item) => {
        if (item.status !== 'in_progress') return
        setStatus(item, 'done', t('notice.done'))
      }

      /* ---------------- knowledge, conversations, reports actions ---------------- */

      /** Fill any panel-generated text into the current composer draft. */
      const fillDraft = (text) => {
        const ok = typeof appendToDraft === 'function' ? appendToDraft(sessionId, text) : false
        if (!ok) {
          showNotice('error', t('notice.sendFailed'))
          return false
        }
        showNotice('ok', t('notice.sent'))
        return true
      }

      /** Open the inline form for a new entry (`null`) or an existing one. */
      const openKnowledgeForm = (entry) => {
        setKnowledgeOpenId(null)
        if (entry === null || entry === undefined) {
          setKnowledgeForm('new')
          setKnowledgeDraft({ title: '', tags: '', body: '' })
          return
        }
        setKnowledgeForm(entry.id)
        setKnowledgeDraft({ title: entry.title, tags: entry.tags.join(', '), body: entry.body })
      }

      const saveKnowledge = () => {
        const title = knowledgeDraft.title.trim()
        const body = knowledgeDraft.body.trim()
        if (title === '' || body === '') {
          showNotice('error', t('notice.failed', { error: 'title and body are required' }))
          return
        }
        const editing = knowledgeForm !== null && knowledgeForm !== 'new'
        const payload = {
          title,
          body,
          tags: knowledgeDraft.tags.split(/[,，]/).map(text => text.trim()).filter(text => text !== ''),
        }
        void mutate(async () => {
          await request(editing ? `/knowledge/${encodeURIComponent(knowledgeForm)}` : '/knowledge', {
            method: editing ? 'PATCH' : 'POST',
            body: JSON.stringify(payload),
          })
          setKnowledgeForm(null)
        }, t('notice.kbSaved'))
      }

      const removeKnowledge = (entry) => {
        if (typeof window !== 'undefined' && !window.confirm(t('confirm.knowledgeDelete'))) return
        void mutate(
          () => request(`/knowledge/${encodeURIComponent(entry.id)}`, { method: 'DELETE' }),
          t('notice.kbDeleted'),
        )
      }

      const injectKnowledge = (entry) => {
        fillDraft([
          t('prompt.kbEntryTitle', { title: entry.title }),
          '',
          entry.body,
          '',
          t('prompt.kbEntryInstruction'),
        ].join('\n'))
      }

      /** Copy one document's Markdown body to the clipboard. */
      const copyKnowledge = (entry) => {
        void navigator.clipboard.writeText(entry.body).then(
          () => showNotice('ok', t('knowledge.copied')),
          (error) => showNotice('error', t('notice.failed', { error: error?.message ?? String(error) })),
        )
      }

      /** Download one document as a .md file; the body never leaves the browser. */
      const exportKnowledge = (entry) => {
        const safeName = entry.title.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document'
        const url = URL.createObjectURL(new Blob([entry.body], { type: 'text/markdown;charset=utf-8' }))
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = `${safeName}.md`
        anchor.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }

      /** Persist the about-me doc; agents read the same file through hub_persona_read. */
      const savePersona = () => {
        void mutate(async () => {
          await request('/persona', { method: 'PUT', body: JSON.stringify({ content: personaDraft }) })
          setPersonaContent(personaDraft)
          setPersonaMeta((current) => ({ generatedAt: new Date().toISOString(), stale: false, available: current?.available ?? true }))
        }, t('notice.personaSaved'))
      }

      /** Hand the persona refresh to the agent: it reads memory and rewrites the doc. */
      const askAgentPersona = () => {
        fillDraft([
          t('prompt.personaTitle'),
          '',
          t('prompt.personaInstruction'),
        ].join('\n'))
      }

      /** Run one background distillation pass, then restart the status poller. */
      const startDistill = () => {
        setMemoryStatus((current) => (current === null ? current : { ...current, running: true, lastError: null }))
        request('/memories/run', { method: 'POST', body: JSON.stringify({ limit: 2 }) }).then((data) => {
          if (data !== null && typeof data === 'object') setMemoryStatus((current) => ({ ...(current ?? {}), ...data }))
          setMemoryTick((tick) => tick + 1)
        }).catch((error) => {
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          setMemoryStatus((current) => (current === null ? current : { ...current, running: false }))
          showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        })
      }

      /** Auto-organize the persona once; shared by the panel mount and the rerun button. */
      const runPersonaRefresh = () => {
        if (personaAutoInFlight.current) return
        personaAutoInFlight.current = true
        setPersonaAuto('running')
        request('/persona/refresh', { method: 'POST' }).then((data) => {
          personaAutoInFlight.current = false
          const content = typeof data?.content === 'string' ? data.content : ''
          if (content !== '') {
            setPersonaContent(content)
            setPersonaDraft(content)
          }
          setPersonaMeta({
            generatedAt: typeof data?.generatedAt === 'string' ? data.generatedAt : null,
            stale: false,
            available: true,
          })
          setPersonaAuto('ready')
        }).catch((error) => {
          personaAutoInFlight.current = false
          if (error?.code === 'offline') {
            setPhase('offline')
            setPersonaAuto('idle')
            return
          }
          setPersonaAuto('error')
        })
      }

      /** Current report parameters, shared by the preview effect and the save action. */
      const reportParams = () => {
        const params = { range: reportRange, offset: reportOffset, lang: reportLang() }
        if (reportScope !== '') {
          const [kind, ...rest] = reportScope.split(':')
          params[kind] = rest.join(':')
        }
        return params
      }

      const saveCurrentReport = () => {
        const params = reportParams()
        void mutate(
          () => request('/reports', { method: 'POST', body: JSON.stringify(params) }),
          t('notice.reportSaved'),
        )
      }

      const injectReport = () => {
        if (reportData === null) return
        fillDraft([
          t('prompt.reportTitle', { label: reportData.label }),
          '',
          reportData.markdown,
          '',
          t('prompt.reportInstruction'),
        ].join('\n'))
      }

      /** Load one saved Markdown report into the inline viewer. */
      const openSavedReport = (name) => {
        setReportView({ name, content: null })
        request(`/reports/file?name=${encodeURIComponent(name)}`).then((data) => {
          setReportView((current) => (current !== null && current.name === name
            ? { name, content: data?.content ?? '' }
            : current))
        }).catch((error) => {
          setReportView(null)
          if (error?.code === 'offline') {
            setPhase('offline')
            return
          }
          showNotice('error', t('notice.failed', { error: error?.message ?? String(error) }))
        })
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

      /** Left-rail timestamp for the timeline: a day label and the HH:mm clock when one is set. */
      const whenOf = (item) => {
        const clock = item.dueAt === null || item.dueAt === undefined ? '' : timeOf(item.dueAt)
        if (clock === '') return { date: t('bucket.none'), clock: '' }
        const due = new Date(item.dueAt)
        if (Number.isNaN(due.getTime())) return { date: t('bucket.none'), clock: '' }
        if (sameDay(due, new Date(now))) return { date: t('bucket.today'), clock }
        if (sameDay(due, addDays(new Date(todayStart), 1))) return { date: t('bucket.tomorrow'), clock }
        return { date: `${pad2(due.getMonth() + 1)}/${pad2(due.getDate())}`, clock }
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

      const categoryMap = new Map()
      for (const item of items) {
        if (item.status === 'canceled' || typeof item.category !== 'string' || item.category === '') continue
        const entry = categoryMap.get(item.category) ?? { name: item.category, active: 0, total: 0 }
        if (item.status !== 'done') entry.active += 1
        entry.total += 1
        categoryMap.set(item.category, entry)
      }
      const categoryGroups = [...categoryMap.values()]
        .sort((a, b) => b.active - a.active || b.total - a.total)
        .slice(0, 8)

      /** Scope options for the report selector: every category and project in the store. */
      const categoryOptions = [...new Set(items.map(item => item.category))]
        .filter(value => typeof value === 'string' && value !== '')
        .sort((a, b) => a.localeCompare(b))
      const projectOptions = [...new Set(items.map(item => item.project))]
        .filter(value => typeof value === 'string' && value !== '')
        .sort((a, b) => a.localeCompare(b))

      /* ------------------------- todos: one time-ordered list ------------------------- */

      const statusOk = (item) => statusFilter === 'active'
        ? item.status === 'pending' || item.status === 'in_progress'
        : statusFilter === 'done' ? item.status === 'done' : true
      const needle = query.trim().toLowerCase()
      const matchesQuery = (item) => needle === '' || [item.title, item.category ?? '', item.project ?? '', item.notes ?? '']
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

      /**
       * Density behind the timeline. A slot is a 3-hour span for today/tomorrow and
       * a calendar day for the wider buckets, so the vertical rail, the dots and the
       * bar strip under each group header all read the same busy spans.
       */
      const slotOf = (bucketKey, item) => {
        if (bucketKey === 'bucket.none') return null
        const due = item.dueAt === null || item.dueAt === undefined || item.dueAt === '' ? NaN : Date.parse(item.dueAt)
        if (Number.isNaN(due)) return null
        const date = new Date(due)
        const day = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
        if (bucketKey === 'bucket.today' || bucketKey === 'bucket.tomorrow') return `${day}#${Math.floor(date.getHours() / 3)}`
        return day
      }
      const timelineDensity = new Map()
      const timelineHeat = new Map()
      const currentSlot = Math.floor(new Date(now).getHours() / 3)
      for (const group of timeGroups) {
        if (group.key === 'bucket.none') continue
        const hourly = group.key === 'bucket.today' || group.key === 'bucket.tomorrow'
        const slots = new Map()
        if (hourly) {
          for (let index = 0; index < 8; index++) {
            const from = `${pad2(index * 3)}:00`
            const to = `${pad2(index * 3 + 3)}:00`
            slots.set(`h${index}`, {
              key: `h${index}`, label: pad2(index * 3), count: 0, from, to,
              now: group.key === 'bucket.today' && index === currentSlot,
            })
          }
        } else if (group.key === 'bucket.week') {
          for (let offset = 2; offset <= 6; offset++) {
            const day = addDays(new Date(todayStart), offset)
            const key = `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`
            const label = `${day.getMonth() + 1}/${day.getDate()}`
            slots.set(key, { key, label, count: 0, date: label })
          }
        }
        const itemSlot = new Map()
        for (const item of group.items) {
          const raw = slotOf(group.key, item)
          if (raw === null) continue
          const key = hourly ? `h${Number(raw.split('#')[1])}` : raw
          let slot = slots.get(key)
          if (slot === undefined) {
            const [, month, day] = key.split('-').map(Number)
            const label = `${month}/${day}`
            slot = { key, label, count: 0, date: label }
            slots.set(key, slot)
          }
          slot.count += 1
          itemSlot.set(item.id, key)
        }
        const ordered = [...slots.values()].sort((a, b) => a.key.localeCompare(b.key))
        const max = Math.max(0, ...ordered.map(slot => slot.count))
        timelineHeat.set(group.key, ordered.map((slot) => {
          const level = slot.count === 0 ? 0 : slot.count === 1 ? 1 : slot.count === 2 ? 2 : 3
          const height = slot.count === 0 || max === 0 ? 0 : Math.max(24, Math.round(slot.count / max * 100))
          const title = slot.from === undefined
            ? t('heat.day', { date: slot.date, count: slot.count })
            : t('heat.hour', { from: slot.from, to: slot.to, count: slot.count })
          return { key: slot.key, label: slot.label, count: slot.count, level, height, now: slot.now, title }
        }))
        for (const item of group.items) {
          const key = itemSlot.get(item.id)
          const count = key === undefined ? 1 : slots.get(key).count
          timelineDensity.set(item.id, { count, level: count >= 3 ? 3 : count === 2 ? 2 : 1 })
        }
      }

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

      const categoryKeys = [...new Set(listItems.map(item => item.category ?? '__none'))]
        .sort((a, b) => a === '__none' ? 1 : b === '__none' ? -1 : a.localeCompare(b))
      const categoryGroupsInList = categoryKeys.map((key) => ({
        key,
        label: key === '__none' ? t('group.noCategory') : key,
        items: listItems.filter(item => (item.category ?? '__none') === key).sort(byPlan),
      }))

      // Ungrouped still reads as one section, so the list never loses its card spacing.
      const flatGroups = [{ key: 'all', label: null, items: listItems.slice().sort(byPlan) }]

      const groups = groupBy === 'none' ? flatGroups
        : groupBy === 'project' ? projectGroupsInList
          : groupBy === 'category' ? categoryGroupsInList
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
        setView('tasks')
        setTaskMode('list')
        if (options.status !== undefined) setStatusFilter(options.status)
        if (options.query !== undefined) setQuery(options.query)
        if (options.group !== undefined) setGroupBy(options.group)
        setExpandedId(null)
      }

      /** Jump into one memory mode (distilled recall or about me). */
      const goMemory = (mode) => {
        setView('memory')
        setKnowledgeMode(mode)
        setKnowledgeOpenId(null)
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

      /** What the status pill reads by default: the item's current state. */
      const statusTextOf = (item) => {
        if (item.status === 'pending') return t('status.pending')
        if (item.status === 'in_progress') return t('status.in_progress')
        if (item.status === 'done') return t('status.done')
        return t('status.canceled')
      }

      /** What hovering or focusing the status pill reveals: the one-click transition for that state. */
      const statusActionOf = (item) => {
        if (item.status === 'pending') return { kind: 'start', label: t('action.start'), title: t('action.startTitle'), run: () => startTodo(item) }
        if (item.status === 'in_progress') return { kind: 'done', label: t('action.done'), title: t('action.doneTitle'), run: () => finishTodo(item) }
        if (item.status === 'done') return { kind: 'reopen', label: t('action.reopen'), title: t('action.reopenTitle'), run: () => setStatus(item, 'pending') }
        return { kind: 'restore', label: t('action.restore'), title: t('action.restoreTitle'), run: () => setStatus(item, 'pending') }
      }

      /** Status pill: shows the current state; hover / keyboard focus swaps it for the action that changes state. */
      const renderStatusPill = (item, busy) => {
        const action = statusActionOf(item)
        return h('button', {
          type: 'button',
          className: 'tsw-run',
          'data-status': item.status,
          'data-action': action.kind,
          title: action.title,
          'aria-label': statusTextOf(item),
          disabled: busy,
          onClick: (event) => {
            event.stopPropagation()
            action.run()
          },
        },
          h('span', { className: 'tsw-run-state' }, statusTextOf(item)),
          h('span', { className: 'tsw-run-action', 'aria-hidden': true }, action.label))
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
        if (typeof item.category === 'string' && item.category !== '') {
          meta.push(h('span', { key: 'category', className: 'tsw-kb-tag' }, item.category))
        }
        if (item.priority === 'high') meta.push(h('span', { key: 'prio', className: 'tsw-late' }, t('priority.high')))
        else if (item.priority === 'low') meta.push(h('span', { key: 'prio', className: 'tsw-low' }, t('priority.low')))

        const toggle = () => {
          adjustSeq.current += 1
          setAdjustDraft('')
          setAdjustBusy(false)
          setAdjustFeedback(null)
          setExpandedId(open ? null : item.id)
        }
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
            h('div', { className: 'tsw-card-text' },
              h('div', { className: 'tsw-card-title' }, item.title),
              meta.length > 0 ? metaLine(meta) : null,
            ),
            renderStatusPill(item, busy),
          ),
          open ? h('div', { className: 'tsw-card-detail' },
            typeof item.notes === 'string' && item.notes !== '' ? h('div', { className: 'tsw-detail-notes' }, item.notes) : null,
            h('form', {
              className: 'tsw-adjust-form',
              onSubmit: (event) => {
                event.preventDefault()
                submitAdjust(item)
              },
            },
              h('input', {
                className: 'tsw-adjust-input',
                type: 'text',
                value: adjustDraft,
                placeholder: t('todo.adjustPlaceholder'),
                'aria-label': t('todo.adjustPlaceholder'),
                disabled: adjustBusy,
                onChange: (event) => setAdjustDraft(event.target.value),
              }),
              h('button', {
                type: 'submit',
                className: 'tsw-adjust-send',
                disabled: adjustBusy || adjustDraft.trim() === '',
              }, adjustBusy ? t('todo.adjustBusy') : t('todo.adjustSend'))),
            adjustFeedback !== null && adjustFeedback.id === item.id
              ? h('div', { className: 'tsw-adjust-feedback', 'data-ok': String(adjustFeedback.ok) }, adjustFeedback.text)
              : null,
            h('div', { className: 'tsw-detail-actions' }, ...secondary),
          ) : null,
        )
      }

      /** Density strip under one time-group header: one bar per slot, height and level follow the count. */
      const renderTimelineHeat = (groupKey) => {
        const slots = timelineHeat.get(groupKey)
        if (slots === undefined || slots.length === 0) return null
        return h('div', { className: 'tsw-tl-heat', 'aria-label': t('heat.label') },
          h('div', { className: 'tsw-tl-heat-cols' }, ...slots.map(slot => h('div', {
            key: slot.key,
            className: 'tsw-tl-heat-col',
            'data-level': String(slot.level),
            'data-now': String(slot.now === true),
            title: slot.title,
          },
            h('span', { className: 'tsw-tl-heat-count' }, slot.count === 0 ? '' : String(slot.count)),
            h('span', { className: 'tsw-tl-heat-track' },
              h('span', { className: 'tsw-tl-heat-bar', style: { height: `${slot.height}%` } })),
            h('span', { className: 'tsw-tl-heat-label' }, slot.label)))))
      }

      /** One row of the time-grouped list: timestamp on the left, a density dot on the rail, the card on the right. */
      const renderTimelineItem = (item) => {
        const when = whenOf(item)
        const density = timelineDensity.get(item.id) ?? { count: 1, level: 1 }
        const densityText = density.count > 1 ? (density.count > 9 ? '9+' : String(density.count)) : null
        const late = item.status !== 'done' && item.status !== 'canceled'
          && item.dueAt !== null && item.dueAt !== undefined && item.dueAt !== ''
          && !Number.isNaN(Date.parse(item.dueAt)) && Date.parse(item.dueAt) < now
        return h('div', {
          key: item.id,
          className: 'tsw-tl-item',
          'data-id': item.id,
          'data-status': item.status,
          'data-prio': item.priority,
          'data-density': String(density.level),
        },
          h('div', { className: 'tsw-tl-when' },
            h('span', { className: late ? 'tsw-tl-date tsw-late' : 'tsw-tl-date' }, when.date),
            when.clock === '' ? null : h('span', { className: 'tsw-tl-clock' }, when.clock)),
          h('div', { className: 'tsw-tl-rail', 'aria-hidden': true },
            h('span', {
              className: 'tsw-tl-dot',
              'data-status': item.status,
              'data-prio': item.priority,
              'data-late': String(late),
              'data-density': String(density.level),
              title: density.count > 1 ? t('heat.item', { count: density.count }) : undefined,
            }, densityText)),
          h('div', { className: 'tsw-tl-card' }, renderCard(item)),
        )
      }

      const renderGroupHead = (group, collapsed) => group.label === null ? null : h('button', {
        type: 'button',
        className: 'tsw-group-head',
        'aria-expanded': String(!collapsed),
        onClick: () => toggleGroup(group.key),
      },
        h('span', { className: 'tsw-group-chevron' }, '▾'),
        h('span', null, group.label),
        h('span', { className: 'tsw-count' }, String(group.items.length)))

      const emptyBox = (title, body) => h('div', { className: 'tsw-empty' },
        h('span', { className: 'tsw-empty-title' }, title),
        body === undefined ? null : body)

      const sectionHead = (title, count) => h('div', { className: 'tsw-section-head' },
        h('span', null, title),
        count === undefined ? null : h('span', { className: 'tsw-section-count' }, String(count)))

      const renderHomeTop = () => items.length === 0
        ? [emptyBox(t('overview.empty'))]
        : [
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
            h('button', { type: 'button', className: 'tsw-stat', 'data-kind': 'overdue', onClick: () => { setView('tasks'); setTaskMode('gantt') } },
              h('span', { className: 'tsw-stat-value' }, String(overdueItems.length)),
              h('span', { className: 'tsw-stat-label' }, t('stat.overdue'))),
          ),
        ]

      /** The lower half of the dashboard: progress, trend, deadlines, and labels. */
      const renderHomeTodoSections = () => items.length === 0 ? [] : [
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
              renderStatusPill(item, busyIds.has(item.id)),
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
        h('div', { className: 'tsw-section' },
          sectionHead(t('overview.categories'), categoryGroups.length),
          categoryGroups.length === 0
            ? h('div', { className: 'tsw-note' }, t('overview.categoriesEmpty'))
            : h('div', { className: 'tsw-chips' }, ...categoryGroups.map(group => h('button', {
              key: group.name,
              type: 'button',
              className: 'tsw-chip',
              onClick: () => goTodos({ status: 'active', query: group.name }),
            }, `${group.name} ${group.active}/${group.total}`))),
        ),
      ]

      /** The conversational todo input, shared by Home and Todos: one message becomes add/update actions. */
      const renderChatBox = () => h('div', { className: 'tsw-chat' },
        chatLog.length === 0
          ? h('div', { className: 'tsw-chat-hint' }, t('home.chatHint'))
          : h('div', { className: 'tsw-chat-log' }, ...chatLog.map(entry => h('div', {
            key: entry.id,
            className: 'tsw-chat-msg',
            'data-role': entry.role,
            'data-error': String(entry.error === true),
          }, entry.text))),
        h('form', {
          className: 'tsw-chat-form',
          onSubmit: (event) => {
            event.preventDefault()
            submitChat()
          },
        },
          h('input', {
            className: 'tsw-chat-input',
            type: 'text',
            value: chatDraft,
            placeholder: t('home.chatPlaceholder'),
            'aria-label': t('home.chatPlaceholder'),
            disabled: chatBusy,
            onChange: (event) => setChatDraft(event.target.value),
          }),
          h('button', {
            type: 'submit',
            className: 'tsw-chat-send',
            disabled: chatBusy || chatDraft.trim() === '',
          }, chatBusy ? t('home.chatBusy') : t('home.chatSend'))))

      /** Recent wins and the recent-memory peek head the home dashboard sections. */
      const renderHome = () => {
        const recentDone = [...doneItems]
          .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
          .slice(0, 3)
        const memoryPeek = knowledgeItems.filter(entry => entry.status === 'auto').slice(0, 3)
        return h('div', { className: 'tsw-body' },
          renderChatBox(),
          ...renderHomeTop(),
          h('div', { className: 'tsw-section' },
            sectionHead(t('home.done'), doneItems.length),
            recentDone.length === 0
              ? h('div', { className: 'tsw-note' }, t('home.doneEmpty'))
              : recentDone.map(item => h('div', {
                key: item.id,
                className: 'tsw-row',
                role: 'button',
                tabIndex: 0,
                onClick: () => goTodos({ status: 'done', query: item.title }),
              },
                h('span', { className: 'tsw-row-title' }, item.title),
                h('span', { className: 'tsw-row-meta' }, t('home.doneMeta', { date: (item.completedAt ?? item.updatedAt).slice(0, 10) })))),
          ),
          h('div', { className: 'tsw-section' },
            sectionHead(t('home.memory'), memoryPeek.length),
            memoryPeek.length === 0
              ? h('div', { className: 'tsw-note' }, t('home.memoryEmpty'))
              : memoryPeek.map(entry => h('button', {
                key: entry.id,
                type: 'button',
                className: 'tsw-row',
                onClick: () => {
                  setView('memory')
                  setKnowledgeMode('recall')
                  setKnowledgeOpenId(entry.id)
                },
              },
                h('span', { className: 'tsw-row-title' }, entry.title),
                h('span', { className: 'tsw-row-meta' }, entry.tags.slice(0, 2).join(' · ')))),
            h('div', { className: 'tsw-inline-actions' },
              h('button', { type: 'button', className: 'tsw-ghost', onClick: () => goMemory('recall') }, t('home.viewAll'))),
          ),
          ...renderHomeTodoSections(),
        )
      }

      const renderTodos = () => h(React.Fragment, null,
        h('div', { className: 'tsw-toolbar' },
          h('div', { className: 'tsw-seg' },
            ['active', 'all', 'done'].map(value => h('button', {
              key: value,
              type: 'button',
              className: 'tsw-seg-btn',
              'data-active': String(statusFilter === value),
              onClick: () => setStatusFilter(value),
            }, t(`list.status.${value}`)))),
          h('label', {
            className: 'tsw-ghost tsw-import',
            title: t('todo.importTitle'),
            'data-busy': String(importBusy),
          },
            importBusy ? t('todo.importBusy') : t('todo.import'),
            h('input', {
              type: 'file',
              accept: '.md,.markdown,.txt,.text,.csv,.tsv,.json,text/markdown,text/plain,text/csv,text/tab-separated-values,application/json',
              multiple: true,
              style: { display: 'none' },
              onChange: importTodoFiles,
            })),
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
            h('option', { value: 'category' }, t('group.category')),
            h('option', { value: 'priority' }, t('group.priority')),
            h('option', { value: 'status' }, t('group.status')),
            h('option', { value: 'none' }, t('group.none')),
          ),
        ),
        listItems.length === 0
          ? emptyBox(t('todos.empty'))
          : groupBy === 'time'
            ? h('div', { className: 'tsw-timeline' }, ...groups.map((group) => {
              const collapsed = collapsedGroups.has(groupKeyOf(group.key))
              return h('div', {
                key: group.key,
                className: 'tsw-group tsw-tl-group',
                'data-kind': group.key,
                'data-collapsed': String(collapsed),
              },
                renderGroupHead(group, collapsed),
                collapsed ? null : h(React.Fragment, null,
                  renderTimelineHeat(group.key),
                  h('div', { className: 'tsw-tl-list' }, ...group.items.map(renderTimelineItem))))
            }))
            : groups.map((group) => {
              const collapsed = collapsedGroups.has(groupKeyOf(group.key))
              return h('div', {
                key: group.key,
                className: 'tsw-group',
                'data-kind': group.key,
                'data-collapsed': String(collapsed),
              },
                renderGroupHead(group, collapsed),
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
        return h(React.Fragment, null,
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

      const renderGantt = () => h(React.Fragment, null,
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

      /* ---------------------- memory recall, about me, and the knowledge base ---------------------- */

      /** One knowledge entry card, shared by the recall list and the knowledge tab. */
      const knowledgeCard = (entry) => {
        const open = knowledgeOpenId === entry.id
        const updated = typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 10) : ''
        const auto = entry.status === 'auto'
        return h('div', { key: entry.id, className: 'tsw-kb-card', 'data-open': String(open), 'data-kind': auto ? 'auto' : 'manual' },
          h('div', {
            className: 'tsw-kb-head',
            role: 'button',
            tabIndex: 0,
            onClick: () => setKnowledgeOpenId(open ? null : entry.id),
            onKeyDown: (event) => {
              if (event.key === 'Enter') setKnowledgeOpenId(open ? null : entry.id)
            },
          },
            h('div', { className: 'tsw-kb-title' }, entry.title),
            h('div', { className: 'tsw-kb-meta' },
              auto ? h('span', { key: 'kind', className: 'tsw-kb-tag', 'data-kind': 'auto' }, t('knowledge.auto')) : null,
              ...entry.tags.slice(0, 4).map(tag => h('span', { key: `tag-${tag}`, className: 'tsw-kb-tag' }, tag)),
              updated === '' ? null : h('span', null, t('knowledge.updated', { date: updated })),
            ),
          ),
          open ? h('div', { className: 'tsw-kb-body' }, entry.body) : null,
          open ? h('div', { className: 'tsw-kb-actions' },
            h('button', { type: 'button', className: 'tsw-ghost', onClick: () => openKnowledgeForm(entry) }, t('knowledge.edit')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: () => injectKnowledge(entry) }, t('knowledge.inject')),
            h('button', { type: 'button', className: 'tsw-ghost tsw-danger', onClick: () => removeKnowledge(entry) }, t('knowledge.delete')),
          ) : null,
        )
      }

      const knowledgeFormView = knowledgeForm === null ? null : h('div', { className: 'tsw-form' },
        h('label', { className: 'tsw-field' },
          h('span', { className: 'tsw-field-label' }, t('knowledge.formTitle')),
          h('input', {
            className: 'tsw-input',
            type: 'text',
            value: knowledgeDraft.title,
            onChange: (event) => setKnowledgeDraft((current) => ({ ...current, title: event.target.value })),
          }),
        ),
        h('label', { className: 'tsw-field' },
          h('span', { className: 'tsw-field-label' }, t('knowledge.formTags')),
          h('input', {
            className: 'tsw-input',
            type: 'text',
            value: knowledgeDraft.tags,
            onChange: (event) => setKnowledgeDraft((current) => ({ ...current, tags: event.target.value })),
          }),
        ),
        h('label', { className: 'tsw-field' },
          h('span', { className: 'tsw-field-label' }, t('knowledge.formBody')),
          h('textarea', {
            className: 'tsw-textarea',
            value: knowledgeDraft.body,
            onChange: (event) => setKnowledgeDraft((current) => ({ ...current, body: event.target.value })),
          }),
        ),
        h('div', { className: 'tsw-inline-actions' },
          h('button', { type: 'button', className: 'tsw-ghost', onClick: saveKnowledge }, t('knowledge.save')),
          h('button', { type: 'button', className: 'tsw-ghost', onClick: () => setKnowledgeForm(null) }, t('knowledge.cancel')),
        ),
      )

      const tagChips = knowledgeTags
        .map((entry) => (typeof entry === 'string' ? entry : entry?.tag))
        .filter((tag) => typeof tag === 'string' && tag !== '')
      const tagRow = tagChips.length === 0 ? null : h('div', { className: 'tsw-chips' },
        h('button', {
          type: 'button',
          className: 'tsw-tag',
          'data-active': String(knowledgeTag === null),
          onClick: () => setKnowledgeTag(null),
        }, t('knowledge.allTags')),
        ...tagChips.map(tag => h('button', {
          key: tag,
          type: 'button',
          className: 'tsw-tag',
          'data-active': String(knowledgeTag === tag),
          onClick: () => setKnowledgeTag(knowledgeTag === tag ? null : tag),
        }, tag)),
      )

      const renderMemory = () => {

        /** Distillation status strip: backlog, last pass, and the rerun trigger. */
        const memoryAvailable = memoryStatus !== null && memoryStatus.available !== false
        const memoryRunning = memoryStatus?.running === true
        const memoryPending = Number.isFinite(memoryStatus?.pending) ? memoryStatus.pending : 0
        const memoryLines = []
        if (memoryPhase === 'error' || (memoryPhase === 'ready' && !memoryAvailable)) {
          memoryLines.push(t('memory.unavailable'))
        } else if (memoryPhase !== 'ready') {
          memoryLines.push(t('memory.loading'))
        } else {
          memoryLines.push(memoryRunning ? t('memory.running') : memoryPending > 0 ? t('memory.pending', { count: memoryPending }) : t('memory.upToDate'))
          if (typeof memoryStatus.lastRunAt === 'string' && memoryStatus.lastRunAt !== '') {
            memoryLines.push(t('memory.lastRun', { time: formatDue(memoryStatus.lastRunAt) }))
          }
          if (Number.isFinite(memoryStatus?.lastResult?.created) && memoryStatus.lastResult.created > 0) {
            memoryLines.push(t('memory.created', { count: memoryStatus.lastResult.created }))
          }
        }
        if (typeof memoryStatus?.lastError === 'string' && memoryStatus.lastError !== '') {
          memoryLines.push(t('memory.failed', { error: memoryStatus.lastError }))
        }
        const memoryStrip = h('div', { className: 'tsw-memory-strip' },
          h('div', { className: 'tsw-memory-lines' }, ...memoryLines.map((line, index) => h('div', { key: `memory-line-${index}`, className: 'tsw-note' }, line))),
          h('button', {
            type: 'button',
            className: 'tsw-ghost',
            disabled: memoryRunning || !memoryAvailable || memoryPhase !== 'ready',
            onClick: startDistill,
          }, memoryRunning ? t('memory.running') : t('memory.run')),
        )

        /* Recall lists distilled entries only; hand-written notes live in the knowledge tab. */
        const recallEntries = knowledgeItems.filter(entry => entry.status === 'auto')
        const recallBlock = knowledgePhase === 'ready'
          ? recallEntries.length === 0
            ? emptyBox(t('knowledge.recallEmpty'))
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } }, ...recallEntries.map(knowledgeCard))
          : emptyBox(t('knowledge.loading'))

        const personaBlock = h('div', { className: 'tsw-form' },
          h('div', { className: 'tsw-note' }, t('persona.hint')),
          personaAuto === 'running' ? h('div', { className: 'tsw-note' }, t('persona.running')) : null,
          personaAuto === 'error' ? h('div', { className: 'tsw-note' }, t('persona.autoFailed')) : null,
          personaPhase === 'ready'
            ? h('textarea', {
              className: 'tsw-textarea',
              style: { minHeight: 220 },
              value: personaDraft,
              placeholder: t('persona.placeholder'),
              onChange: (event) => setPersonaDraft(event.target.value),
            })
            : emptyBox(t('persona.loading')),
          h('div', { className: 'tsw-inline-actions' },
            h('button', {
              type: 'button',
              className: 'tsw-ghost',
              disabled: personaPhase !== 'ready' || personaDraft === personaContent,
              onClick: savePersona,
            }, t('persona.save')),
            h('button', {
              type: 'button',
              className: 'tsw-ghost',
              disabled: personaPhase !== 'ready' || personaAuto === 'running',
              onClick: runPersonaRefresh,
            }, t('persona.rerun')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: askAgentPersona }, t('persona.agent')),
          ),
          typeof personaMeta?.generatedAt === 'string' && personaMeta.generatedAt !== ''
            ? h('div', { className: 'tsw-note' }, t('persona.generated', { time: formatDue(personaMeta.generatedAt) }))
            : null,
        )

        const toolbar = knowledgeMode === 'recall'
          ? h('div', { className: 'tsw-toolbar' },
            h('input', {
              className: 'tsw-search',
              type: 'text',
              value: knowledgeQuery,
              placeholder: t('knowledge.searchRecall'),
              onChange: (event) => setKnowledgeQuery(event.target.value),
            }),
          )
          : null

        return h('div', { className: 'tsw-body' },
          h('div', { className: 'tsw-toolbar' },
            h('div', { className: 'tsw-seg' },
              [['recall', 'knowledge.recall'], ['persona', 'knowledge.persona']].map(([mode, key]) => h('button', {
                key: mode,
                type: 'button',
                className: 'tsw-seg-btn',
                'data-active': String(knowledgeMode === mode),
                onClick: () => {
                  setKnowledgeMode(mode)
                  setKnowledgeOpenId(null)
                },
              }, t(key)))),
            h('button', { type: 'button', className: 'tsw-icon-btn', title: t('action.refresh'), onClick: refresh }, '↻'),
          ),
          toolbar,
          knowledgeMode === 'recall' ? memoryStrip : null,
          knowledgeMode === 'recall' ? knowledgeFormView : null,
          knowledgeMode === 'recall' ? tagRow : null,
          knowledgeMode === 'recall' ? recallBlock : personaBlock,
        )
      }

      /* ------------------------- knowledge documents ------------------------- */

      /** Strip the common Markdown markers so a card can show a plain summary. */
      const stripMarkdown = (text) => String(text)
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s{0,3}>\s?/gm, '')
        .replace(/^\s{0,3}([-*+]|\d+[.)])\s+/gm, '')
        .replace(/^\[[ xX]\]\s+/gm, '')
        .replace(/^\s{0,3}\|?[\s:|-]+\|?\s*$/gm, ' ')
        .replace(/\|/g, ' ')
        .replace(/[*`]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()

      /** Inline spans: **bold**, *italic*, `code`, and http(s) links only. */
      const inlineNodes = (text, prefix) => {
        if (text === '') return []
        const nodes = []
        const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
        let last = 0
        let match
        while ((match = pattern.exec(text)) !== null) {
          if (match.index > last) nodes.push(text.slice(last, match.index))
          const key = `${prefix}-in-${nodes.length}`
          if (match[1] !== undefined) nodes.push(h('strong', { key }, match[1]))
          else if (match[2] !== undefined) nodes.push(h('em', { key }, match[2]))
          else if (match[3] !== undefined) nodes.push(h('code', { key, className: 'tsw-md-code' }, match[3]))
          else nodes.push(h('a', { key, href: match[5], target: '_blank', rel: 'noreferrer' }, match[4]))
          last = match.index + match[0].length
        }
        if (last < text.length) nodes.push(text.slice(last))
        return nodes
      }

      /** A tiny Markdown reader: headings, lists, quotes, fences, rules, paragraphs. */
      const markdownBlocks = (source) => {
        const lines = String(source).split(/\r?\n/)
        const blocks = []
        let index = 0
        while (index < lines.length) {
          const line = lines[index]
          if (/^\s*$/.test(line)) {
            index += 1
            continue
          }
          const key = `md-${index}`
          if (/^\s{0,3}```/.test(line)) {
            const code = []
            index += 1
            while (index < lines.length && !/^\s{0,3}```/.test(lines[index])) {
              code.push(lines[index])
              index += 1
            }
            index += 1
            blocks.push(h('pre', { key, className: 'tsw-md-pre' }, h('code', null, code.join('\n'))))
            continue
          }
          const heading = /^\s{0,3}(#{1,4})\s+(.*)$/.exec(line)
          if (heading !== null) {
            blocks.push(h('div', { key, className: 'tsw-md-head', 'data-level': String(heading[1].length) }, ...inlineNodes(heading[2], key)))
            index += 1
            continue
          }
          if (/^\s{0,3}(([-*_]\s*){3,})$/.test(line)) {
            blocks.push(h('hr', { key, className: 'tsw-md-hr' }))
            index += 1
            continue
          }
          if (/^\s{0,3}\|.*\|\s*$/.test(line) && index + 1 < lines.length && /^\s{0,3}\|[\s:|-]+\|\s*$/.test(lines[index + 1])) {
            const splitRow = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim())
            const header = splitRow(line)
            index += 2
            const rows = []
            while (index < lines.length && /^\s{0,3}\|.*\|\s*$/.test(lines[index])) {
              rows.push(splitRow(lines[index]))
              index += 1
            }
            blocks.push(h('table', { key, className: 'tsw-md-table' },
              h('thead', null, h('tr', null, ...header.map((cell, cellIndex) => h('th', { key: `${key}-th-${cellIndex}` }, ...inlineNodes(cell, `${key}-th-${cellIndex}`))))),
              rows.length === 0 ? null : h('tbody', null, ...rows.map((row, rowIndex) => h('tr', { key: `${key}-tr-${rowIndex}` },
                ...row.map((cell, cellIndex) => h('td', { key: `${key}-td-${rowIndex}-${cellIndex}` }, ...inlineNodes(cell, `${key}-td-${rowIndex}-${cellIndex}`))))))))
            continue
          }
          if (/^\s{0,3}>\s?/.test(line)) {
            const quote = []
            while (index < lines.length && /^\s{0,3}>\s?/.test(lines[index])) {
              quote.push(lines[index].replace(/^\s{0,3}>\s?/, ''))
              index += 1
            }
            blocks.push(h('blockquote', { key, className: 'tsw-md-quote' }, ...inlineNodes(quote.join(' '), key)))
            continue
          }
          if (/^\s{0,3}[-*+]\s+/.test(line) || /^\s{0,3}\d+[.)]\s+/.test(line)) {
            const ordered = /^\s{0,3}\d+[.)]\s+/.test(line)
            const items = []
            while (index < lines.length && (/^\s{0,3}[-*+]\s+/.test(lines[index]) || /^\s{0,3}\d+[.)]\s+/.test(lines[index]))) {
              items.push(lines[index].replace(/^\s{0,3}([-*+]|\d+[.)])\s+/, ''))
              index += 1
            }
            blocks.push(h(ordered ? 'ol' : 'ul', { key, className: 'tsw-md-list' },
              ...items.map((item, itemIndex) => {
                const task = /^\[([ xX])\]\s+(.*)$/.exec(item)
                const inlineKey = `${key}-li-${itemIndex}`
                return h('li', { key: inlineKey },
                  task === null
                    ? inlineNodes(item, inlineKey)
                    : [h('span', { key: `${inlineKey}-check`, className: 'tsw-md-check' }, task[1] === ' ' ? '☐' : '☑'), ...inlineNodes(task[2], inlineKey)],
                )
              })))
            continue
          }
          const paragraph = [line]
          index += 1
          while (index < lines.length && !/^\s*$/.test(lines[index])
            && !/^\s{0,3}(#{1,4}\s|>|```|\||[-*+]\s|\d+[.)]\s)/.test(lines[index])) {
            paragraph.push(lines[index])
            index += 1
          }
          blocks.push(h('p', { key, className: 'tsw-md-p' }, ...inlineNodes(paragraph.join(' '), key)))
        }
        return blocks
      }

      /** A document card: title, two-line body summary, and one meta line. */
      const docCard = (entry) => {
        const updated = typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 10) : ''
        const summary = stripMarkdown(entry.body)
        return h('div', {
          key: entry.id,
          className: 'tsw-kb-card tsw-doc-card',
          role: 'button',
          tabIndex: 0,
          onClick: () => setKnowledgeOpenId(entry.id),
          onKeyDown: (event) => {
            if (event.key === 'Enter') setKnowledgeOpenId(entry.id)
          },
        },
          h('div', { className: 'tsw-kb-head' },
            h('div', { className: 'tsw-kb-title' }, entry.title),
            summary === '' ? null : h('div', { className: 'tsw-kb-snippet' }, summary.length > 120 ? `${summary.slice(0, 120)}…` : summary),
            h('div', { className: 'tsw-kb-meta' },
              ...entry.tags.slice(0, 4).map(tag => h('span', { key: `tag-${tag}`, className: 'tsw-kb-tag' }, tag)),
              h('span', { key: 'chars' }, t('knowledge.chars', { count: entry.body.length })),
              updated === '' ? null : h('span', { key: 'updated' }, t('knowledge.updated', { date: updated })),
            ),
          ),
        )
      }

      /** The reader: one document in full, with its actions and a rendered body. */
      const renderDocReader = (entry) => {
        const updated = typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 10) : ''
        return h('div', { className: 'tsw-body' },
          h('div', { className: 'tsw-doc-head' },
            h('button', { type: 'button', className: 'tsw-ghost', onClick: () => setKnowledgeOpenId(null) }, `← ${t('knowledge.back')}`),
            h('div', { className: 'tsw-doc-actions' },
              h('button', { type: 'button', className: 'tsw-ghost', onClick: () => openKnowledgeForm(entry) }, t('knowledge.edit')),
              h('button', { type: 'button', className: 'tsw-ghost', onClick: () => injectKnowledge(entry) }, t('knowledge.inject')),
              h('button', { type: 'button', className: 'tsw-ghost', onClick: () => copyKnowledge(entry) }, t('knowledge.copy')),
              h('button', { type: 'button', className: 'tsw-ghost', onClick: () => exportKnowledge(entry) }, t('knowledge.export')),
              h('button', { type: 'button', className: 'tsw-ghost tsw-danger', onClick: () => removeKnowledge(entry) }, t('knowledge.delete')),
            ),
          ),
          h('div', { className: 'tsw-doc-title' }, entry.title),
          h('div', { className: 'tsw-kb-meta tsw-doc-meta' },
            ...entry.tags.map(tag => h('span', { key: `tag-${tag}`, className: 'tsw-kb-tag' }, tag)),
            h('span', { key: 'chars' }, t('knowledge.chars', { count: entry.body.length })),
            updated === '' ? null : h('span', { key: 'updated' }, t('knowledge.updated', { date: updated })),
          ),
          entry.body.trim() === ''
            ? emptyBox(t('knowledge.empty'))
            : h('div', { className: 'tsw-doc-body' }, ...markdownBlocks(entry.body)),
        )
      }

      /** Import local text/Markdown files: one fills the form, several land straight on the shelf. */
      const importDocument = (event) => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (files.length === 0) return
        if (files.length === 1) {
          const file = files[0]
          void file.text().then((text) => {
            openKnowledgeForm(null)
            setKnowledgeDraft({ title: file.name.replace(/\.[^.]+$/, ''), tags: '', body: text })
          }).catch((error) => showNotice('error', t('notice.failed', { error: error?.message ?? String(error) })))
          return
        }
        void (async () => {
          let imported = 0
          let failed = 0
          for (const file of files) {
            try {
              const text = await file.text()
              await request('/knowledge', {
                method: 'POST',
                body: JSON.stringify({ title: file.name.replace(/\.[^.]+$/, ''), tags: [], body: text }),
              })
              imported += 1
            } catch {
              failed += 1
            }
          }
          if (failed === 0) showNotice('ok', t('notice.kbImported', { count: imported }))
          else showNotice('error', t('notice.kbImportPartial', { imported, failed }))
          refresh()
        })()
      }

      /** The knowledge tab: your document shelf — list, search, tags, reader, import. */
      const renderKnowledge = () => {
        /* Distilled notes live under 我的 > 回忆; the knowledge base holds documents only. */
        const docs = knowledgeItems.filter(entry => entry.status !== 'auto')
        const reading = knowledgeOpenId === null ? null : docs.find(entry => entry.id === knowledgeOpenId)
        if (reading !== undefined && reading !== null) return renderDocReader(reading)
        const listBlock = knowledgePhase === 'ready'
          ? docs.length === 0
            ? emptyBox(t('knowledge.empty'))
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } }, ...docs.map(docCard))
          : emptyBox(t('knowledge.loading'))

        return h('div', { className: 'tsw-body' },
          h('div', { className: 'tsw-toolbar' },
            h('input', {
              className: 'tsw-search',
              type: 'text',
              value: knowledgeQuery,
              placeholder: t('knowledge.search'),
              onChange: (event) => setKnowledgeQuery(event.target.value),
            }),
            h('label', { className: 'tsw-ghost tsw-import' },
              t('knowledge.import'),
              h('input', {
                type: 'file',
                accept: '.md,.markdown,.txt,text/markdown,text/plain',
                multiple: true,
                style: { display: 'none' },
                onChange: importDocument,
              }),
            ),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: () => openKnowledgeForm(null) }, t('knowledge.add')),
          ),
          knowledgeFormView,
          tagRow,
          listBlock,
        )
      }

      /* ---------------------------------- reports ---------------------------------- */

      const renderReport = () => {
        const report = reportData
        const ready = reportPhase === 'ready' && report !== null
        const statCells = ready ? [
          ['done', report.stats.done, 'report.done'],
          ['created', report.stats.created, 'report.created'],
          ['dueOpen', report.stats.dueOpen, 'report.dueOpen'],
          ['overdue', report.stats.overdue, 'report.overdue'],
          ['active', report.stats.active, 'stat.active'],
        ] : []

        const viewer = reportView === null ? null : h('div', { className: 'tsw-section' },
          h('div', { className: 'tsw-inline-actions' },
            h('span', { className: 'tsw-section-count' }, reportView.name),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: () => setReportView(null) }, t('report.close')),
          ),
          reportView.content === null
            ? emptyBox(t('report.loading'))
            : h('pre', { className: 'tsw-pre' }, reportView.content),
        )

        const groupBlocks = ready
          ? report.groups.length === 0
            ? [h('div', { key: 'report-empty', className: 'tsw-note' }, t('report.empty'))]
            : report.groups.map(group => h('div', { key: group.key, className: 'tsw-report-group' },
              h('div', { className: 'tsw-group-head' },
                h('span', null, group.label),
                h('span', { className: 'tsw-count' }, `${t('report.done')} ${group.doneCount} / ${t('report.progress')} ${group.openCount}`)),
              ...group.done.map(item => h('div', { key: item.id, className: 'tsw-report-row', 'data-done': 'true' },
                h('span', { className: 'tsw-report-title' }, item.title),
                h('span', { className: 'tsw-report-meta' }, typeof item.completedAt === 'string' ? item.completedAt.slice(0, 10) : ''))),
              ...group.open.map(item => h('div', { key: item.id, className: 'tsw-report-row' },
                h('span', { className: 'tsw-report-title' }, item.title),
                h('span', { className: 'tsw-report-meta' }, typeof item.dueAt === 'string' ? item.dueAt.slice(0, 10) : ''))),
            ))
          : []

        const watchBlock = ready && report.highlights.length > 0 ? h('div', { className: 'tsw-section' },
          sectionHead(t('report.watch'), report.highlights.length),
          ...report.highlights.map(item => h('div', { key: item.id, className: 'tsw-report-row' },
            h('span', { className: 'tsw-report-title' }, item.title),
            h('span', { className: 'tsw-report-meta' }, typeof item.dueAt === 'string' ? item.dueAt.slice(0, 10) : ''))),
        ) : null

        const digestBlock = ready && report.digests.length > 0 ? h('div', { className: 'tsw-section' },
          sectionHead(t('report.digests'), report.digests.length),
          ...report.digests.map(entry => h('div', { key: entry.id, className: 'tsw-report-row' },
            h('span', { className: 'tsw-report-title' }, entry.title),
            h('span', { className: 'tsw-report-meta' }, typeof entry.createdAt === 'string' ? entry.createdAt.slice(0, 10) : ''))),
        ) : null

        const savedBlock = h('div', { className: 'tsw-section' },
          sectionHead(t('report.savedList'), savedReports.length),
          savedReports.length === 0
            ? h('div', { className: 'tsw-note' }, t('report.noSaved'))
            : savedReports.map(item => h('div', {
              key: item.name,
              className: 'tsw-row',
              role: 'button',
              tabIndex: 0,
              onClick: () => openSavedReport(item.name),
            },
              h('span', { className: 'tsw-row-title' }, item.name),
              h('span', { className: 'tsw-row-meta' }, typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 10) : ''))),
        )

        return h(React.Fragment, null,
          h('div', { className: 'tsw-toolbar' },
            h('div', { className: 'tsw-seg' },
              [['week', 'report.week'], ['month', 'report.month'], ['year', 'report.year']].map(([range, key]) => h('button', {
                key: range,
                type: 'button',
                className: 'tsw-seg-btn',
                'data-active': String(reportRange === range),
                onClick: () => {
                  setReportRange(range)
                  setReportOffset(0)
                },
              }, t(key)))),
          ),
          h('div', { className: 'tsw-toolbar' },
            h('button', {
              type: 'button',
              className: 'tsw-icon-btn',
              title: t('action.prev'),
              onClick: () => setReportOffset(reportOffset - 1),
            }, '‹'),
            h('span', { className: 'tsw-cal-title' }, ready ? report.label : '…'),
            h('button', {
              type: 'button',
              className: 'tsw-icon-btn',
              title: t('action.next'),
              disabled: reportOffset >= 0,
              onClick: () => setReportOffset(Math.min(0, reportOffset + 1)),
            }, '›'),
            h('select', {
              className: 'tsw-select tsw-report-scope',
              value: reportScope,
              'aria-label': t('report.scopeAll'),
              onChange: (event) => {
                setReportScope(event.target.value)
                setReportOffset(0)
              },
            },
              h('option', { value: '' }, t('report.scopeAll')),
              categoryOptions.length === 0 ? null : h('optgroup', { label: t('report.categories') },
                ...categoryOptions.map(name => h('option', { key: `cat-${name}`, value: `category:${name}` }, name))),
              projectOptions.length === 0 ? null : h('optgroup', { label: t('report.projects') },
                ...projectOptions.map(name => h('option', { key: `proj-${name}`, value: `project:${name}` }, name))),
            ),
          ),
          viewer,
          ready
            ? h('div', { className: 'tsw-stats', style: { gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' } },
              ...statCells.map(([kind, value, key]) => h('div', { key: kind, className: 'tsw-stat', 'data-kind': kind },
                h('span', { className: 'tsw-stat-value' }, String(value)),
                h('span', { className: 'tsw-stat-label' }, t(key)))))
            : emptyBox(t('report.loading')),
          ready ? h('div', { className: 'tsw-inline-actions' },
            h('button', { type: 'button', className: 'tsw-ghost', onClick: saveCurrentReport }, t('report.save')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: injectReport }, t('report.inject')),
          ) : null,
          ready ? h('div', { className: 'tsw-note' }, report.rangeLine) : null,
          ...groupBlocks,
          watchBlock,
          digestBlock,
          savedBlock,
        )
      }

      /** The things board: one sub-nav over list, calendar, gantt, and reports. */
      const renderTasks = () => h('div', { className: 'tsw-body' },
        h('div', { className: 'tsw-toolbar' },
          h('div', { className: 'tsw-seg' },
            [['list', 'tasks.list'], ['calendar', 'tasks.calendar'], ['gantt', 'tasks.gantt'], ['reports', 'tasks.reports']].map(([mode, key]) => h('button', {
              key: mode,
              type: 'button',
              className: 'tsw-seg-btn',
              'data-active': String(taskMode === mode),
              onClick: () => setTaskMode(mode),
            }, t(key)))),
        ),
        renderChatBox(),
        taskMode === 'calendar' ? renderCalendar()
          : taskMode === 'gantt' ? renderGantt()
            : taskMode === 'reports' ? renderReport()
              : renderTodos(),
      )

      const currentView = phase === 'connecting'
        ? h('div', { className: 'tsw-body' }, emptyBox(t('state.loading')))
        : phase === 'offline'
          ? h('div', { className: 'tsw-body' }, h('div', { className: 'tsw-empty' },
            h('span', { className: 'tsw-empty-title' }, t('state.offline.title')),
            h('span', { style: { display: 'block', marginBottom: 10 } }, t('state.offline.body')),
            h('button', { type: 'button', className: 'tsw-ghost', onClick: retry }, t('action.retry'))))
          : view === 'home' ? renderHome()
            : view === 'tasks' ? renderTasks()
              : view === 'knowledge' ? renderKnowledge()
                : renderMemory()

      return h('div', { className: 'tsw-root' },
        h('style', null, CSS),
        h('div', { className: 'tsw-header' },
          h('span', { className: 'tsw-title' }, t(`tab.${view}`)),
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
        notice !== null ? h('div', { className: 'tsw-notice', 'data-kind': notice.kind }, notice.text) : null,
        currentView,
        h('div', { className: 'tsw-footer' },
          `${t('footer.label')} · ${view === 'memory' || view === 'knowledge'
            ? (info?.knowledgePath ?? '~/dsh-vault/knowledge.json')
            : view === 'tasks' && taskMode === 'reports'
              ? (info?.reportsDir ?? '~/dsh-vault/reports')
              : (info?.markdownPath ?? '~/dsh-vault/TODO.md')}`,
        ),
        h('div', { className: 'tsw-tabs' }, ...TABS.map(([key, labelKey, Icon]) => h('button', {
          key,
          type: 'button',
          className: 'tsw-tab',
          'data-active': String(view === key),
          onClick: () => setView(key),
        },
          h(Icon),
          h('span', null, t(labelKey))))),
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