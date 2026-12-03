// Client half of @local/dsh-ov-command.
//
// Adds a small OpenViking mark button to the composer tool row, immediately to
// the right of the "+" (add) and permission controls, via the
// `conversation.input.left` list slot.
//
// Interaction (as requested by the user):
//   1st click -> the mark turns red ("armed")
//   2nd click -> submit `/ov` through the normal input pipeline, exactly as if
//                the user had typed `/ov` and pressed Enter.
//
// The host half (index.js) still registers the `ov` slash command; this client
// half only fills the draft and submits it, so the existing adjudication /
// command-claim path runs unchanged.
//
// IMPORTANT: this is a *static* client bundle, loaded through
// `window.__ModuleLoader__.load({ factory(require) })`. The `styles` builtin
// (`styles.insert(css)`) only exists for *dynamic* client halves evaluated by
// dsh-cordis-client-runner, so it must not be used here — see the note above
// `ensureStyleTag` and the project notes (2026-11-29 ov 按钮变红修复).

window.__ModuleLoader__.load({
  id: '@local/dsh-ov-command',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // OpenViking mark, lifted from @openviking/dsh-memory-plugin/icon.svg.
    // The original is `transform="scale(.24)"` on a 0..84 path; the scaled
    // bounds are x 4.92..18.24, y 3.95..20.16, hence the viewBox below.
    const MARK_PATH = 'M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z';
    const MARK_VIEWBOX = '4 3 15 18';
    const ARM_COLOR = 'var(--dsw-alias-state-error-primary, #e5484d)';
    const ARM_BG = 'rgba(229,72,77,.14)';
    const ARM_BG_HOVER = 'rgba(229,72,77,.22)';

    // Resting look mirrors the shipped `.add` button (InputBar.module.css).
    // Kept inline as well as in the stylesheet: the inline copy is what
    // guarantees the red "armed" state is visible even when the <style> tag
    // cannot be inserted (CSP, document not ready, future loader changes).
    const REST_STYLE = {
      display: 'grid',
      placeItems: 'center',
      flex: 'none',
      width: '32px',
      height: '32px',
      padding: '0',
      border: 'none',
      borderRadius: '999px',
      background: 'var(--dsw-specific-selector, rgba(127,127,127,.14))',
      color: 'var(--dsw-alias-label-primary, currentColor)',
      cursor: 'pointer',
      transition: 'background 120ms ease, color 120ms ease',
    };
    const ARMED_STYLE = Object.assign({}, REST_STYLE, {
      color: ARM_COLOR,
      background: ARM_BG,
    });

    function OvMark() {
      return h(
        'svg',
        {
          viewBox: MARK_VIEWBOX,
          width: 16,
          height: 16,
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', { d: MARK_PATH, transform: 'scale(.24)', fill: 'currentColor' }),
      );
    }

    function OvButton(props) {
      const inputActions = props && props.inputActions;
      const [armed, setArmed] = React.useState(false);

      const onClick = () => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        if (!inputActions || typeof inputActions.setDraft !== 'function') {
          // Should not happen: `inputActions` is a session-scope standard prop
          // provided by dsh-client-ui-conversation's apply.ts. Keep the failure
          // loud instead of silently doing nothing on the second click.
          if (typeof console !== 'undefined' && console.error) {
            console.error(
              '[dsh-ov-command] inputActions.setDraft is unavailable; cannot submit /ov',
            );
          }
          return;
        }
        // setDraft replaces the whole draft synchronously (Lexical update is
        // applied before it returns), so submit() below sees "/ov".
        inputActions.setDraft('/ov');
        if (typeof inputActions.submit === 'function') inputActions.submit();
      };

      return h(
        'button',
        {
          type: 'button',
          className: armed ? 'ov-cmd-button is-armed' : 'ov-cmd-button',
          style: armed ? ARMED_STYLE : REST_STYLE,
          'data-ov-armed': armed ? '1' : '0',
          'aria-pressed': armed ? 'true' : 'false',
          'aria-label': armed
            ? 'OpenViking：再点一次，上传当前会话并删除本会话'
            : 'OpenViking：上传当前会话',
          title: armed
            ? '再点一次：上传到 OpenViking 并删除本会话'
            : 'OpenViking：上传当前会话（点两次）',
          // Keep the editor focused so the user can keep typing.
          onMouseDown: (event) => event.preventDefault(),
          onClick,
        },
        h(OvMark),
      );
    }

    const CSS = [
      '.ov-cmd-button{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;',
      'border:none;border-radius:999px;',
      'background:var(--dsw-specific-selector, rgba(127,127,127,.14));',
      'color:var(--dsw-alias-label-primary, currentColor);',
      'cursor:pointer;transition:background 120ms ease,color 120ms ease;}',
      '.ov-cmd-button:hover{background:var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.24));}',
      '.ov-cmd-button.is-armed{color:' + ARM_COLOR + ';background:' + ARM_BG + ';}',
      '.ov-cmd-button.is-armed:hover{background:' + ARM_BG_HOVER + ';}',
    ].join('');

    const STYLE_TAG_ID = 'dsh-ov-command-style';

    // The `styles` builtin is only injected into dynamic client halves, so a
    // static bundle has to add its own <style> tag. Idempotent, and the inline
    // styles above remain the source of truth for the armed colour.
    function ensureStyleTag() {
      if (typeof document === 'undefined' || !document) return;
      if (document.getElementById(STYLE_TAG_ID)) return;
      const parent = document.head || document.documentElement;
      if (!parent) return;
      const tag = document.createElement('style');
      tag.id = STYLE_TAG_ID;
      tag.textContent = CSS;
      parent.appendChild(tag);
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ensureStyleTag();
        ctx.slots.inject('conversation.input.left', () =>
          ctx.slots.register(
            { name: 'conversation.input.left', id: 'ov-command', order: 0 },
            OvButton,
          ),
        );
      },
    };
  },
});