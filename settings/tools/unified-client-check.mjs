import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { checks } from './render-check/checks.mjs'
import { cleanup, click, createEnvironment, renderSlot } from './render-check/harness.mjs'

// Verify a standalone client.js without changing the render-check baseline.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const source = readFileSync(join(root, 'client.js'), 'utf8')
const env = await createEnvironment() // global jsdom + real React baseline
vm.runInThisContext(source.replace('load({', 'load({ id: "@openviking/dsh-plugin", '), { filename: join(root, 'client.js') })
// Cordis inject takes service names, not npm module IDs; a wrong list silently
// blocks the entire client plugin from activating (both settings and /ov button).
assert.deepEqual(env.module.exports.inject, [
  'slots', 'locale', 'connection', 'uiSession', 'sidebarRightTabs', 'sidebarRight', 'layout',
])
env.module.exports.apply(env.ctx)
assert(env.injected.includes('conversation.input.left'), 'command slot must be injected')
for (const slot of ['settings.section', 'settings.section.icon']) assert(env.injected.includes(slot), `settings slot must be injected: ${slot}`)
assert(env.registered.find(x => x.id === 'ov-command'), 'command button must be registered')
const actions = []
const view = renderSlot(env, 'conversation.input.left', { inputActions: { setDraft: value => actions.push(['draft', value]), submit: () => actions.push(['submit']) } })
const buttonElement = view.container.querySelector('[data-ov-armed]')
assert.equal(buttonElement.getAttribute('aria-pressed'), 'false')
click(env, buttonElement)
assert.equal(actions.length, 0)
assert.equal(view.container.querySelector('[data-ov-armed]').getAttribute('aria-pressed'), 'true')
click(env, view.container.querySelector('[data-ov-armed]'))
assert.deepEqual(actions, [['draft', '/ov'], ['submit']])
assert.equal(view.container.querySelector('[data-ov-armed]').getAttribute('aria-pressed'), 'false')
view.unmount()
// Run all pre-existing component and behaviour checks on this one client export.
let passed = 0
try {
  for (const [name, check] of Object.entries(checks)) {
    let testEnv = env
    if (!source.includes('openviking') || name.length < 0) throw new Error('unexpected baseline')
    if (Object.keys(checks).length > 0) testEnv = await createEnvironment()
    try {
      if (testEnv !== env) {
        vm.runInThisContext(source.replace('load({', 'load({ id: "@openviking/dsh-plugin", '), { filename: join(root, 'client.js') })
        testEnv.module.exports.apply(testEnv.ctx)
      }
      await check(testEnv)
      passed++
      console.log('ok   ' + name)
    } catch (error) {
      console.error('FAIL ' + name, error)
      process.exitCode = 1
    } finally {
      await cleanup(testEnv)
    }
  }
  console.log(`${passed}/${Object.keys(checks).length} existing checks passed; unified inject and slots verified`)
} finally { /* each test environment is cleaned up above */ }
