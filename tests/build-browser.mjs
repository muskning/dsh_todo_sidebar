/** Bundle tests/browser/entry.js with esbuild for the real-browser repro. */
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const esbuild = process.env.DSH_ESBUILD_PATH ?? 'E:/gitees/localharness/deepseek-harness/node_modules/.pnpm/@esbuild+win32-x64@0.21.5/node_modules/@esbuild/win32-x64/esbuild.exe'

execFileSync(esbuild, [
  join(here, 'browser/entry.js'),
  '--bundle',
  `--outfile=${join(here, 'browser/bundle.js')}`,
  '--format=iife',
  '--platform=browser',
  '--log-level=warning',
], { stdio: 'inherit' })
console.log('wrote tests/browser/bundle.js')