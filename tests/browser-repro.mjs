/**
 * Real-browser reproduction: serve tests/browser, mount the panel with the real
 * React runtime against the running host API, then dump console and page errors.
 * Build the bundle first: `node tests/build-browser.mjs`.
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pnpm = 'E:/gitees/localharness/deepseek-harness/node_modules/.pnpm'
const pwDir = process.env.DSH_PLAYWRIGHT_DIR ?? join(pnpm, 'playwright-core@1.61.1/node_modules/playwright-core')
const require = createRequire(import.meta.url)
const { chromium } = require(pwDir)
const cached = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright/chromium-1223/chrome-win64/chrome.exe')
const executablePath = process.env.DSH_CHROME_PATH ?? (existsSync(cached) ? cached : undefined)

const root = join(here, 'browser')
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' }
const server = createServer(async (request, response) => {
  const pathname = (request.url ?? '/').split('?')[0]
  const path = pathname === '/' ? '/index.html' : pathname
  try {
    const body = await readFile(join(root, path.replace(/^\//, '')))
    const type = types[path.slice(path.lastIndexOf('.'))] ?? 'application/octet-stream'
    response.writeHead(200, { 'Content-Type': type })
    response.end(body)
  } catch (error) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end(String(error))
  }
})
await new Promise((resolve) => server.listen(4174, '127.0.0.1', resolve))

mkdirSync(join(here, 'shots'), { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath })
const page = await browser.newPage({ viewport: { width: 820, height: 800 }, deviceScaleFactor: 1 })
const console_lines = []
page.on('console', (message) => console_lines.push(`[${message.type()}] ${message.text()}`))
page.on('pageerror', (error) => console_lines.push(`[pageerror] ${error.message}`))
page.on('response', (response) => {
  if (response.status() >= 400) console_lines.push(`[http ${response.status()}] ${response.url()}`)
})
const scenario = process.argv[2] ?? ''
const mode = process.argv[3] ?? ''
const query = new URLSearchParams()
if (scenario !== '') query.set('tab', scenario)
if (mode !== '') query.set('mode', mode)
if (typeof process.env.DSH_HUB_API === 'string' && process.env.DSH_HUB_API !== '') query.set('api', process.env.DSH_HUB_API)
const suffix = query.toString()
const url = `http://127.0.0.1:4174/${suffix === '' ? '' : `?${suffix}`}`
await page.goto(url, { waitUntil: 'load' })
await page.waitForTimeout(scenario === '' ? 3500 : 6500)
/* `read` opens the first knowledge document; `write` opens the new-document form. */
if (scenario === 'knowledge' && mode === 'read') {
  await page.click('.tsw-doc-card')
  await page.waitForTimeout(800)
}
if (scenario === 'knowledge' && mode === 'write') {
  await page.click('text=新建文档')
  await page.waitForTimeout(800)
}
/* `import` feeds a Markdown file into the hidden picker and expects the form to fill. */
if (scenario === 'knowledge' && mode === 'import') {
  await page.setInputFiles('input[type=file]', {
    name: '导入测试.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# 导入的文档\n\n- 第一条\n- 第二条'),
  })
  await page.waitForTimeout(800)
}
/* `bulk` picks two files at once and expects both to land on the shelf. */
if (scenario === 'knowledge' && mode === 'bulk') {
  await page.setInputFiles('input[type=file]', [
    { name: '批量一.md', mimeType: 'text/markdown', buffer: Buffer.from('# 批量一\n\n第一篇') },
    { name: '批量二.txt', mimeType: 'text/plain', buffer: Buffer.from('第二篇') },
  ])
  await page.waitForTimeout(1200)
}
/* `export` opens the first document and downloads it as Markdown. */
if (scenario === 'knowledge' && mode === 'export') {
  await page.click('.tsw-doc-card')
  await page.waitForTimeout(500)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('text=导出 .md'),
  ])
  const target = join(here, 'shots', 'exported.md')
  await download.saveAs(target)
  console.log(`download: ${download.suggestedFilename()} -> ${target}`)
}
/* `copy` opens the first document and checks the clipboard roundtrip. */
if (scenario === 'knowledge' && mode === 'copy') {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4174' })
  await page.click('.tsw-doc-card')
  await page.waitForTimeout(500)
  await page.click('text=复制')
  await page.waitForTimeout(500)
  console.log(`clipboard: ${(await page.evaluate(() => navigator.clipboard.readText())).slice(0, 40)}`)
}
/* `chat` drives the home input: one add turn, one update turn, then opens the todo list. */
if (scenario === 'home' && mode === 'chat') {
  const input = page.locator('.tsw-chat-input')
  await input.fill('提醒我明天下午三点交周报')
  await input.press('Enter')
  await page.waitForTimeout(2200)
  await input.fill('把第一条改成高优先级')
  await input.press('Enter')
  await page.waitForTimeout(2200)
  const chatLog = await page.locator('.tsw-chat-msg').allTextContents()
  console.log(`chat log: ${JSON.stringify(chatLog)}`)
  await page.screenshot({ path: join(here, 'shots', 'browser-repro-chat-home.png') })
  await page.click('.tsw-tabs button:has-text("待办")')
  await page.waitForTimeout(900)
}
/* `exec` checks the status pill: cards show their state (no checkbox), hover swaps in 开始 / 完成, clicks advance in place; no composer injection. */
if (scenario === 'tasks' && mode === 'exec') {
  const run = page.locator('.tsw-card[data-status="pending"] .tsw-run').first()
  const before = await page.evaluate(() => ({
    calls: window.__DRAFT_CALLS__.length,
    checks: document.querySelectorAll('.tsw-check').length,
    inProgress: document.querySelectorAll('.tsw-card[data-status="in_progress"]').length,
    labels: [...document.querySelectorAll('.tsw-card')]
      .map(card => {
        const pill = card.querySelector('.tsw-run')
        return `${card.getAttribute('data-status')}:${pill?.querySelector('.tsw-run-state')?.textContent ?? '-'}/${pill?.querySelector('.tsw-run-action')?.textContent ?? '-'}`
      }),
  }))
  await run.click()
  await page.waitForTimeout(1400)
  const after = await page.evaluate(() => ({
    calls: window.__DRAFT_CALLS__.length,
    checks: document.querySelectorAll('.tsw-check').length,
    inProgress: document.querySelectorAll('.tsw-card[data-status="in_progress"]').length,
    notice: document.querySelector('.tsw-notice')?.textContent ?? '',
    timeline: document.querySelectorAll('.tsw-tl-item').length,
    when: [...document.querySelectorAll('.tsw-tl-when')].slice(0, 3).map(node => node.textContent),
    chat: document.querySelectorAll('.tsw-chat-input').length,
    labels: [...document.querySelectorAll('.tsw-card')]
      .map(card => {
        const pill = card.querySelector('.tsw-run')
        return `${card.getAttribute('data-status')}:${pill?.querySelector('.tsw-run-state')?.textContent ?? '-'}/${pill?.querySelector('.tsw-run-action')?.textContent ?? '-'}`
      }),
    heat: [...document.querySelectorAll('.tsw-tl-heat-col')]
      .map(node => ({
        title: node.getAttribute('title'),
        level: node.getAttribute('data-level'),
        count: node.querySelector('.tsw-tl-heat-count')?.textContent ?? '',
      }))
      .filter(col => col.count !== ''),
    density: [...document.querySelectorAll('.tsw-tl-dot')]
      .map(node => `${node.getAttribute('data-density')}:${node.textContent}`),
  }))
  const inProgressPill = page.locator('.tsw-card[data-status="in_progress"] .tsw-run').first()
  const resting = await inProgressPill.evaluate(node => ({
    state: getComputedStyle(node.querySelector('.tsw-run-state')).display,
    action: getComputedStyle(node.querySelector('.tsw-run-action')).display,
  }))
  await inProgressPill.hover()
  const hovered = await inProgressPill.evaluate(node => ({
    state: getComputedStyle(node.querySelector('.tsw-run-state')).display,
    action: getComputedStyle(node.querySelector('.tsw-run-action')).display,
    actionText: node.querySelector('.tsw-run-action').textContent,
  }))
  await page.screenshot({ path: join(here, 'shots', 'browser-repro-tasks-hover.png') })
  await inProgressPill.click()
  await page.waitForTimeout(1400)
  const finished = await page.evaluate(() => ({
    calls: window.__DRAFT_CALLS__.length,
    checks: document.querySelectorAll('.tsw-check').length,
    inProgress: document.querySelectorAll('.tsw-card[data-status="in_progress"]').length,
    notice: document.querySelector('.tsw-notice')?.textContent ?? '',
    labels: [...document.querySelectorAll('.tsw-card')]
      .map(card => {
        const pill = card.querySelector('.tsw-run')
        return `${card.getAttribute('data-status')}:${pill?.querySelector('.tsw-run-state')?.textContent ?? '-'}/${pill?.querySelector('.tsw-run-action')?.textContent ?? '-'}`
      }),
  }))
  console.log(`exec before: ${JSON.stringify(before)} after: ${JSON.stringify(after)} hover: ${JSON.stringify({ resting, hovered })} finished: ${JSON.stringify(finished)}`)
}
/* `chat` drives the todo-tab input: one add turn creates a todo and bumps its slot density. */
if (scenario === 'tasks' && mode === 'chat') {
  const input = page.locator('.tsw-chat-input')
  await input.fill('提醒我明天上午十点评审插件')
  await input.press('Enter')
  await page.waitForTimeout(2200)
  const chatLog = await page.locator('.tsw-chat-msg').allTextContents()
  console.log(`chat log: ${JSON.stringify(chatLog)}`)
  const after = await page.evaluate(() => ({
    chat: document.querySelectorAll('.tsw-chat-input').length,
    heat: [...document.querySelectorAll('.tsw-tl-heat-col')]
      .map(node => ({
        title: node.getAttribute('title'),
        level: node.getAttribute('data-level'),
        count: node.querySelector('.tsw-tl-heat-count')?.textContent ?? '',
      }))
      .filter(col => col.count !== ''),
    density: [...document.querySelectorAll('.tsw-tl-dot')]
      .map(node => `${node.getAttribute('data-density')}:${node.textContent}`),
  }))
  console.log(`tasks chat after: ${JSON.stringify(after)}`)
  await page.screenshot({ path: join(here, 'shots', 'browser-repro-tasks-chat.png') })
}
/* `import` feeds a Markdown checklist and a CSV into the todo toolbar picker; the host extracts and creates todos. */
if (scenario === 'tasks' && mode === 'import') {
  await page.setInputFiles('input[type=file]', [
    {
      name: '导入清单.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from([
        '# 导入清单',
        '- [ ] [高] 整理插件发布说明 #工作 @个人中心 截止 2026-12-30 15:00',
        '  - 附上更新日志',
        '- [ ] 明天下午3点 评审导入功能 #工作',
        '- [x] 已经完成的事',
        '- [ ] 整理插件发布说明',
      ].join('\n')),
    },
    {
      name: '买菜.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('title,priority,category,notes\n买咖啡豆,low,生活,周末去\n'),
    },
  ])
  await page.waitForTimeout(2200)
  const notice = await page.evaluate(() => {
    const node = document.querySelector('.tsw-notice')
    return { kind: node?.getAttribute('data-kind') ?? '', text: node?.textContent ?? '' }
  })
  await page.click('.tsw-card:has-text("整理插件发布说明") .tsw-card-main')
  await page.waitForTimeout(500)
  const imported = await page.evaluate(() => ({
    timeline: document.querySelectorAll('.tsw-tl-item').length,
    titles: [...document.querySelectorAll('.tsw-card-title')].map(node => node.textContent),
    metas: [...document.querySelectorAll('.tsw-card-meta')].map(node => node.textContent),
    notes: [...document.querySelectorAll('.tsw-detail-notes')].map(node => node.textContent),
  }))
  console.log(`tasks import: notice=${JSON.stringify(notice)} ${JSON.stringify(imported)}`)
}
/* `adjust` expands a card and types one local instruction (延后2天) and one model-fallback instruction (改到周末). */
if (scenario === 'tasks' && mode === 'adjust') {
  const readCard = () => page.evaluate(() => {
    const card = document.querySelector('.tsw-card[data-open="true"]')
    const feedback = card?.querySelector('.tsw-adjust-feedback')
    const field = card?.querySelector('.tsw-adjust-input')
    const notice = document.querySelector('.tsw-notice')
    return {
      open: card !== null,
      title: card?.querySelector('.tsw-card-title')?.textContent ?? '',
      meta: card?.querySelector('.tsw-card-meta')?.textContent ?? '',
      placeholder: field?.getAttribute('placeholder') ?? '',
      draft: field?.value ?? '',
      saveLabel: card?.querySelector('.tsw-adjust-send')?.textContent ?? '',
      feedback: feedback?.textContent ?? '',
      feedbackOk: feedback?.getAttribute('data-ok') ?? '',
      noticeKind: notice?.getAttribute('data-kind') ?? '',
      notice: notice?.textContent ?? '',
      draftsInjected: window.__DRAFT_CALLS__.length,
    }
  })
  await page.click('.tsw-card:has-text("把记忆页改成跨对话提炼") .tsw-card-main')
  await page.waitForTimeout(400)
  const before = await readCard()
  const input = page.locator('.tsw-adjust-input')
  await input.fill('延后2天')
  await input.press('Enter')
  await page.waitForTimeout(1800)
  const local = await readCard()
  await input.fill('改到周末')
  await input.press('Enter')
  await page.waitForTimeout(1800)
  const model = await readCard()
  console.log(`tasks adjust: before=${JSON.stringify(before)} local=${JSON.stringify(local)} model=${JSON.stringify(model)}`)
}
const shotName = [scenario, mode].filter(value => value !== '').join('-')
const shot = join(here, 'shots', shotName === '' ? 'browser-repro.png' : `browser-repro-${shotName}.png`)
await page.screenshot({ path: shot })
const title = await page.title()
const rootLength = await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? -1)
const crash = await page.evaluate(() => document.getElementById('crash')?.textContent ?? '')
const logs = await page.evaluate(() => window.__LOGS__ ?? [])
const draftCalls = await page.evaluate(() => window.__DRAFT_CALLS__ ?? [])
console.log(`page title: ${title}`)
console.log(`root html length: ${rootLength}`)
console.log(`crash: ${crash === '' ? '(none)' : crash}`)
console.log(`composer draft calls: ${draftCalls.length}`)
console.log('--- console ---')
for (const line of console_lines) console.log(line)
console.log('--- page logs ---')
for (const line of logs) console.log(line)
console.log(`--- screenshot: ${shot}`)
await browser.close()
server.close()