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
const shotName = [scenario, mode].filter(value => value !== '').join('-')
const shot = join(here, 'shots', shotName === '' ? 'browser-repro.png' : `browser-repro-${shotName}.png`)
await page.screenshot({ path: shot })
const title = await page.title()
const rootLength = await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? -1)
const crash = await page.evaluate(() => document.getElementById('crash')?.textContent ?? '')
const logs = await page.evaluate(() => window.__LOGS__ ?? [])
console.log(`page title: ${title}`)
console.log(`root html length: ${rootLength}`)
console.log(`crash: ${crash === '' ? '(none)' : crash}`)
console.log('--- console ---')
for (const line of console_lines) console.log(line)
console.log('--- page logs ---')
for (const line of logs) console.log(line)
console.log(`--- screenshot: ${shot}`)
await browser.close()
server.close()