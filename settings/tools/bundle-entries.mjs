// Copy the current entries into one bundle, preserving their controls and data flow.
import { readFileSync } from 'node:fs';
const load = file => readFileSync(new URL(file, import.meta.url), 'utf8');

// The original two host apply functions remain separate closures. Their serial
// diagnostics share one local sink, rather than holding a module-global context.
export function hostState(settings, command) {
  let live = 0;
  return `const __hostLog = line => { try { void appendFile(join(homedir(), '.dsh', 'openviking-settings-diag.jsonl'), line, 'utf8').catch(() => {}); } catch {} };
export function apply(ctx) {
  let hostServices = null;
  let compactionState = { state: 'idle', at: '', error: '', condensed: 0, tokens: 0 };
  let compactionAbort = null;
  let syncState = { phase: 'idle', at: '', taskId: '', error: '', cause: '', condensed: 0, tokens: 0, memories: 0, durationSeconds: null, totalTokens: 0, waiting: false };
  function logEvent(event) { __hostLog(JSON.stringify({ at: new Date().toISOString(), ...event }) + '\\n'); }
${settings}
  function collectTasks(baseUrl, apiKey) {
    return __collectTasks(baseUrl, apiKey);
  }
  const cleanupSettings = __settings.apply(ctx);
  try {
    const cleanupCommand = __command.apply(ctx);
    ctx.effect(() => () => { if (typeof cleanupCommand === 'function') cleanupCommand(); else cleanupCommand?.dispose?.(); }, 'openviking: /ov');
  } catch (error) {
    if (typeof cleanupSettings === 'function') cleanupSettings(); else cleanupSettings?.dispose?.();
    throw error;
  }
  ctx.effect(() => () => { if (typeof cleanupSettings === 'function') cleanupSettings(); else cleanupSettings?.dispose?.(); }, 'openviking: settings');
}
`;
}

// Both original host halves are embedded by the bundler; no extra plugin package
// is resolved when this entry is loaded.
export function extractHosts() {
  const clean = text => text.replaceAll('\r\n', '\n');
  const settings = clean(load('../index.js'));
  const command = clean(load('../../command/index.js'));
  const cut = (text, pattern) => text.replace(new RegExp(pattern, 'm'), '');
  let s = settings.slice(0, settings.indexOf('export function apply('));
  s = s.split('\n').filter(l => !/export const (?:name|inject)/.test(l) && !/^let (?:hostServices|compactionState|compactionAbort|syncState) =/.test(l) && !/^const DIAG_FILE =/.test(l)).join('\n');
  // DIAG_FILE is still captured from the original code: keep it local when the
  // logger is defined. Other helpers are also closures of apply.
  s = s.replace(/^async function collectTasks\(/m, 'async function __collectTasks(');
  s = s.replace(/^const DIAG_FILE = .*$/m, "const DIAG_FILE = join(homedir(), '.dsh', 'openviking-settings-diag.jsonl')")
  const chosen = s.slice(s.indexOf('/**\n * 往诊断日志') );
  const prefix = s.slice(s.indexOf('import '), s.indexOf('/** 宿主插件名'))
  const between = s.slice(s.indexOf('/** 失败任务的根因分类。 */'), s.indexOf('/**\n * 挂载状态与修复路由。'))
  const handlers = s.slice(s.indexOf('export function apply('), s.length).replace('export function apply(ctx)', 'function applyOriginal(ctx)')
  let cmd = command.slice(command.indexOf('/**\n * `/ov`'))
    .replace(/^export const (?:name|inject)/gm, 'const')
    .replace('export function apply(ctx)', 'function applyOriginal(ctx)')
    .replace('ctx.commands.register(', 'ctx.commands.register(');
  // Existing behavior guarded by the same host services, without additional keys.
  const safe = `const __exports = { maps: new Map() };`;
  return { prefix, between, chosen, handlers, cmd };
}

// Keep the exact two-click handler, inline fallback styles, and the same mark.
export function commandSource() {
  const original = load('../../command/client.js').replace(/\r\n/g, '\n');
  const row = original.match(/    function OvMark\(\) \{[\s\S]*?\n    \}\n\n    function OvButton\(props\) \{[\s\S]*?\n    \}\n/);
  const css = original.match(/    const CSS = \[[\s\S]*?\n    \]\.join\(''\);/);
  if (!row || !css) throw new Error('Original button code changed');
  return `${row[0]}\nconst h = React.createElement\n${css[0]}\nfunction applyCommand(ctx) {\n  const inject = ctx.slots.inject('conversation.input.left', () => {\n    if (!document.getElementById('dsh-ov-command-style') && document.head) {\n      const tag = document.createElement('style'); tag.id = 'dsh-ov-command-style'; tag.textContent = CSS; document.head.appendChild(tag);\n    }\n    return ctx.slots.register({ name: 'conversation.input.left', id: 'ov-command', order: 0 }, OvButton);\n  });\n  ctx.effect(() => inject, 'openviking: composer button');\n}\n`;
}
