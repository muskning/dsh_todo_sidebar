/**
 * Build tests/preview.html: the real panel component rendered with sample data
 * under the dsh dark theme tokens, one column per view. Serve it with
 * `node tests/serve.mjs` and open http://127.0.0.1:4173/ to review the design.
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { hasReact, loadReact, loadPanel, SAMPLE_DENSE } from './harness.mjs'

if (!hasReact()) {
  console.log('SKIP React is not installed locally')
  process.exit(0)
}

const { React, renderToStaticMarkup } = loadReact()

const PANELS = [
  ['首页（概览）', { view: 'home' }],
  ['待办（列表）', { view: 'tasks' }],
  ['待办（时间轴·高密度）', { view: 'tasks', extra: { items: SAMPLE_DENSE } }],
  ['待办（折叠一组）', { view: 'tasks', collapsedGroup: 'time:bucket.overdue' }],
  ['待办（按项目）', { view: 'tasks', groupBy: 'project' }],
  ['待办（按分类）', { view: 'tasks', groupBy: 'category' }],
  ['待办（展开详情）', { view: 'tasks', expandedId: 't-1' }],
  ['待办 · 日历（月）', { view: 'tasks', extra: { taskMode: 'calendar' } }],
  ['待办 · 日历（周）', { view: 'tasks', calMode: 'week', extra: { taskMode: 'calendar' } }],
  ['待办 · 甘特图', { view: 'tasks', extra: { taskMode: 'gantt' } }],
  ['我的（回忆·自动提炼）', { view: 'memory' }],
  ['我的（回忆·整理中）', { view: 'memory', extra: { memoryStatus: { available: true, running: true, pending: 2, lastRunAt: null, lastError: null, lastResult: null, route: { provider: 'deepseek', model: 'deepseek-chat' } } } }],
  ['我的（展开回忆）', { view: 'memory', extra: { knowledgeOpenId: 'kb-2' } }],
  ['知识库（文档列表）', { view: 'knowledge', extra: { knowledgeTags: ['插件', 'API', '发布'] } }],
  ['知识库（阅读文档）', { view: 'knowledge', extra: { knowledgeOpenId: 'kb-4', knowledgeTags: ['插件', 'API', '发布'] } }],
  ['知识库（新建文档）', { view: 'knowledge', extra: { knowledgeForm: 'new', knowledgeDraft: { title: '', tags: '', body: '' }, knowledgeTags: ['插件', 'API', '发布'] } }],
  ['我的（关于我）', { view: 'memory', extra: { knowledgeMode: 'persona' } }],
  ['我的（关于我·整理中）', { view: 'memory', extra: { knowledgeMode: 'persona', personaAuto: 'running' } }],
  ['待办 · 报告（周）', { view: 'tasks', extra: { taskMode: 'reports' } }],
  ['待办 · 报告（月）', { view: 'tasks', extra: { taskMode: 'reports', reportRange: 'month' } }],
]

const markup = PANELS.map(([caption, options]) => {
  const { component } = loadPanel(React, options.view, options.groupBy ?? 'time', options.expandedId, options.calMode, options.collapsedGroup, options.extra ?? {})
  const body = renderToStaticMarkup(React.createElement(component, { sessionId: 'preview', t: undefined }))
  return `<figure class="panel-wrap"><figcaption>${caption}</figcaption><div class="panel">${body}</div></figure>`
}).join('\n')

const page = `<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<title>待办面板预览</title>
<style>
  :root {
    --dsw-alias-label-primary: #e8e8e8;
    --dsw-alias-label-secondary: #a6a6a8;
    --dsw-alias-label-tertiary: #7b7b7f;
    --dsw-alias-label-dimmed: #5a5a5e;
    --dsw-alias-bg-layer-1: #242427;
    --dsw-alias-border-l3: #38383c;
    --dsw-alias-border-l4: #4c4c51;
    --dsw-alias-state-business-primary: #6e9bff;
    --dsw-alias-state-business-tertiary: rgba(110, 155, 255, 0.14);
    --dsw-alias-state-success-primary: #46cf94;
    --dsw-alias-state-error-primary: #ff7070;
    --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.05);
    --dsw-radius-sm: 8px;
    --dsw-radius-md: 12px;
  }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; background: #141416; color: #e8e8e8; font-family: "Segoe UI", "Microsoft YaHei", system-ui, sans-serif; }
  .panel-wrap { display: flex; flex-direction: column; gap: 8px; margin: 0; }
  figcaption { font-size: 12px; color: #7b7b7f; }
  .panel { display: flex; width: 380px; height: 760px; overflow: hidden; background: #1b1b1e; border: 0.5px solid #2c2c30; border-radius: 16px; }
  .panel > div { flex: 1 1 auto; height: 100%; min-height: 0; }
</style>
</head>
<body>
${markup}
</body>
</html>
`

writeFileSync(fileURLToPath(new URL('./preview.html', import.meta.url)), page)
console.log('wrote tests/preview.html')