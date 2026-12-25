// Minimal functional harness for @local/dsh-ov-command/client.js (no browser).
// Verifies: style tag injection, rest/armed inline styles, click state machine,
// and the /ov submit path.
const fs = require('fs');
const path = require('path');

const SRC = process.env.OV_CLIENT_JS;
const code = fs.readFileSync(SRC, 'utf8');

let hooks = [];
let cursor = 0;
let rerender = null;

const React = {
  createElement(type, props) {
    const children = Array.prototype.slice.call(arguments, 2);
    return { type, props: Object.assign({}, props, { children }) };
  },
  useState(init) {
    const i = cursor++;
    if (!(i in hooks)) hooks[i] = init;
    const set = (v) => {
      hooks[i] = typeof v === 'function' ? v(hooks[i]) : v;
      if (rerender) rerender();
    };
    return [hooks[i], set];
  },
};

// --- document stub -----------------------------------------------------------
const styleTags = [];
const document = {
  head: {
    appendChild(el) {
      styleTags.push(el);
      return el;
    },
  },
  documentElement: { appendChild() {} },
  getElementById(id) {
    return styleTags.filter((t) => t.id === id)[0] || null;
  },
  createElement(tag) {
    return { tag, id: '', textContent: '' };
  },
};

let loaded = null;
const window = { __ModuleLoader__: { load: (m) => (loaded = m) } };

// --- run the client bundle ---------------------------------------------------
const factoryRequire = (name) => {
  if (name === 'react') return React;
  throw new Error('unexpected require: ' + name);
};
new Function('window', 'document', 'console', code)(window, document, console);
if (!loaded) throw new Error('bundle did not register');
const mod = loaded.factory(factoryRequire);

const results = [];
const check = (name, cond, detail) => {
  results.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });
};

check('module id', loaded.id === '@local/dsh-ov-command', loaded.id);
check('inject slots', Array.isArray(mod.inject) && mod.inject[0] === 'slots', mod.inject);

// --- apply() -----------------------------------------------------------------
let registered = null;
const ctx = {
  slots: {
    inject: (slot, fn) => {
      registered = fn();
      return registered;
    },
    register: (def, comp) => ({ def, comp }),
  },
};
mod.apply(ctx);
check('style tag inserted', styleTags.length === 1, styleTags.length);
check(
  'style tag has armed rule',
  styleTags[0] && styleTags[0].textContent.indexOf('.ov-cmd-button.is-armed') >= 0,
);
check('slot name', registered && registered.def.name === 'conversation.input.left');
check('occupant id', registered && registered.def.id === 'ov-command');
const Comp = registered.comp;

// --- render helper -----------------------------------------------------------
let current = null;
function render(props) {
  cursor = 0;
  current = Comp(props);
  rerender = () => {
    cursor = 0;
    current = Comp(props);
  };
  return current;
}

const calls = [];
const inputActions = {
  setDraft: (t) => calls.push(['setDraft', t]),
  submit: () => calls.push(['submit']),
};

render({ inputActions });
check('rest data-ov-armed', current.props['data-ov-armed'] === '0', current.props['data-ov-armed']);
check(
  'rest color token',
  String(current.props.style.color).indexOf('--dsw-alias-label-primary') >= 0,
  current.props.style.color,
);
check('rest is not red', String(current.props.style.color).indexOf('error-primary') < 0);
check('rest class', current.props.className === 'ov-cmd-button', current.props.className);

// 1st click
current.props.onClick();
check('after 1st click armed', current.props['data-ov-armed'] === '1', current.props['data-ov-armed']);
check(
  'armed color is error token',
  String(current.props.style.color).indexOf('--dsw-alias-state-error-primary') >= 0,
  current.props.style.color,
);
check('armed class', current.props.className === 'ov-cmd-button is-armed', current.props.className);
check('no submit yet', calls.length === 0, JSON.stringify(calls));

// 2nd click
current.props.onClick();
check('submit called once', calls.length === 2, JSON.stringify(calls));
check('draft is /ov', calls[0] && calls[0][1] === '/ov', JSON.stringify(calls[0]));
check('submit after setDraft', calls[1] && calls[1][0] === 'submit');
check('disarmed after exec', current.props['data-ov-armed'] === '0', current.props['data-ov-armed']);

// 2nd click with no inputActions: must not throw, must not submit
hooks = [];
const errs = [];
const realErr = console.error;
console.error = (...a) => errs.push(a.join(' '));
render({});
current.props.onClick();
current.props.onClick();
console.error = realErr;
check('missing inputActions -> no throw', true);
check('missing inputActions -> logged', errs.length === 1, errs[0]);
check('missing inputActions -> disarmed', current.props['data-ov-armed'] === '0');

// idempotent style tag on second apply
mod.apply(ctx);
check('style tag idempotent', styleTags.length === 1, styleTags.length);

let bad = 0;
for (const r of results) {
  if (!r.ok) bad++;
  console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? '  [' + r.detail + ']' : ''));
}
console.log(bad === 0 ? 'ALL PASS (' + results.length + ')' : bad + ' FAILED of ' + results.length);
process.exit(bad === 0 ? 0 : 1);