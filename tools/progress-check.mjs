import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'

const require = createRequire(import.meta.url)
const out = join(process.cwd(), 'tools', 'node_modules', '.cache', 'ov-progress.cjs')
mkdirSync(dirname(out), { recursive: true })
await build({ entryPoints: ['src/progress.tsx'], bundle: true, format: 'cjs', platform: 'node', target: 'node22', outfile: out, external: ['react', 'react/jsx-runtime'], logLevel: 'silent' })
const { OvMeter, OvStageTrail, OvStatusDot } = require(out)
const t = (key) => key

const meter = renderToStaticMarkup(React.createElement(OvMeter, { pending: 12480, threshold: 40000, tone: 'idle' }))
assert.match(meter, /data-ov-meter="ratio"/)
assert.match(meter, /role="progressbar"/)
assert.match(meter, /aria-valuenow="31"/)
assert.match(meter, /aria-valuemax="100"/)
assert.match(meter, /width:31%/)

const unknown = renderToStaticMarkup(React.createElement(OvMeter, { pending: 100, threshold: 0 }))
assert.match(unknown, /data-ov-meter="unknown"/)
assert.doesNotMatch(unknown, /role="progressbar"/)

const trail = renderToStaticMarkup(React.createElement(OvStageTrail, { stage: 'embedding', running: true, t }))
assert.match(trail, /data-ov-stage-trail="openviking"/)
assert.match(trail, /role="status"/)
assert.match(trail, /data-step="extract" data-state="done"/)
assert.match(trail, /data-step="embed" data-state="active"/)
assert.match(trail, /data-step="write" data-state="waiting"/)
assert.doesNotMatch(trail, /aria-valuenow/)

const idle = renderToStaticMarkup(React.createElement(OvStageTrail, { running: false, t }))
assert.match(idle, /data-step="extract" data-state="waiting"/)

const dot = renderToStaticMarkup(React.createElement(OvStatusDot, { tone: 'error' }))
assert.match(dot, /data-ov-status-dot="error"/)
assert.match(dot, /aria-hidden="true"/)

console.log('progress-check: ok')