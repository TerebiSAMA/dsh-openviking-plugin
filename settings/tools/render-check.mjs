/**
 * render-check 入口：按顺序跑 checks.mjs 里的断言，任何失败 exit 1。
 *
 * 用法：
 *   node render-check.mjs                 # 全部
 *   node render-check.mjs p4 legacy       # 名字包含任一关键字
 */

import process from 'node:process'
import { checks } from './render-check/checks.mjs'
import { cleanup, createEnvironment } from './render-check/harness.mjs'

const filters = process.argv.slice(2)
const entries = Object.entries(checks).filter(
  ([name]) => filters.length === 0 || filters.some((filter) => name.includes(filter)),
)

if (entries.length === 0) {
  console.error(`没有匹配的 check：${filters.join(', ')}`)
  process.exitCode = 1
} else {
  let failed = 0
  let passed = 0
  for (const [name, run] of entries) {
    const env = await createEnvironment()
    try {
      await run(env)
      passed += 1
      console.log(`ok   ${name}`)
    } catch (error) {
      failed += 1
      console.error(`FAIL ${name}`)
      console.error(error?.stack ?? String(error))
    } finally {
      try {
        await cleanup(env)
      } catch (error) {
        failed += 1
        console.error(`FAIL cleanup ${name}`)
        console.error(error?.stack ?? String(error))
      }
    }
  }
  console.log(`\n${passed} passed, ${failed} failed, ${entries.length} total`)
  if (failed > 0) process.exitCode = 1
}