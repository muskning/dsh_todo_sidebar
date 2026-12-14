/**
 * Screenshot tests/preview.html panel by panel for visual review.
 * Requires `node tests/serve.mjs` on 4173 and a local Playwright install
 * (borrowed from the harness pnpm store, override with DSH_PLAYWRIGHT_DIR).
 */
import { createRequire } from 'node:module'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pnpm = 'E:/gitees/localharness/deepseek-harness/node_modules/.pnpm'
const pwDir = process.env.DSH_PLAYWRIGHT_DIR ?? join(pnpm, 'playwright-core@1.61.1/node_modules/playwright-core')
const require = createRequire(import.meta.url)
const { chromium } = require(pwDir)

const url = process.env.DSH_PREVIEW_URL ?? 'http://127.0.0.1:4173/'
const outDir = join(here, 'shots')
mkdirSync(outDir, { recursive: true })

// The cached browser revision may not match this playwright-core build; pin the binary when present.
const cached = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright/chromium-1223/chrome-win64/chrome.exe')
const executablePath = process.env.DSH_CHROME_PATH ?? (existsSync(cached) ? cached : undefined)

const browser = await chromium.launch({ headless: true, executablePath })
const page = await browser.newPage({ viewport: { width: 420, height: 800 }, deviceScaleFactor: 2 })
await page.goto(url, { waitUntil: 'load' })
const panels = page.locator('.panel-wrap')
const count = await panels.count()
for (let index = 0; index < count; index++) {
  const file = join(outDir, `panel-${index + 1}.png`)
  await panels.nth(index).screenshot({ path: file })
  console.log(`shot ${file}`)
}
await browser.close()