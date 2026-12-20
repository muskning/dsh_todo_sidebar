/**
 * Render smoke: mounts the panel with a stubbed host and renders every view to
 * static markup. It catches runtime errors in the view builders without a dsh
 * session; styling still needs the real app.
 *
 * React is borrowed from the local harness install (override with
 * DSH_REACT_DIR / DSH_REACT_DOM_DIR). Missing React means SKIP, not FAIL.
 */
import { hasReact, loadReact, loadPanel, VIEWS } from './harness.mjs'

if (!hasReact()) {
  console.log('SKIP React is not installed locally; set DSH_REACT_DIR and DSH_REACT_DOM_DIR')
  process.exit(0)
}

const { React, renderToStaticMarkup } = loadReact()

let failures = 0
const check = (ok, label) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failures++
}

for (const [view, groupBy, markers, calMode, extra] of VIEWS) {
  try {
    const { component, cleanups } = loadPanel(React, view, groupBy, undefined, calMode, undefined, extra ?? {})
    const markup = renderToStaticMarkup(React.createElement(component, {
      sessionId: 'test-session',
      t: undefined,
    }))
    const required = markers.filter(marker => !marker.startsWith('!'))
    const forbidden = markers.filter(marker => marker.startsWith('!')).map(marker => marker.slice(1))
    const missing = required.filter(marker => !markup.includes(marker))
    const leaked = forbidden.filter(marker => markup.includes(marker))
    if (process.env.DEBUG_RENDER && (missing.length > 0 || leaked.length > 0)) {
      const body = markup.indexOf('class="tsw-body"')
      console.log(markup.slice(body < 0 ? 0 : body, (body < 0 ? 0 : body) + 1500))
    }
    const label = calMode === undefined ? view : `${view} (${calMode})`
    const problems = [
      missing.length === 0 ? null : `missing: ${missing.join(', ')}`,
      leaked.length === 0 ? null : `should be absent: ${leaked.join(', ')}`,
    ].filter(Boolean)
    check(problems.length === 0, `${label} renders${problems.length === 0 ? '' : ` (${problems.join('; ')})`}`)
    check(markup.includes('tsw-root'), `${label} keeps the panel shell`)
    for (const cleanup of cleanups) cleanup()
  } catch (error) {
    check(false, `${view} renders — ${error?.stack ?? error}`)
  }
}

if (failures > 0) {
  console.log(`DONE ${failures} failed`)
  process.exit(1)
}
console.log('DONE all passed')