// panel.js: what stands in front of the play field, and who hears the keyboard while it does.
// Phaser listens for keys on window. This listens on window too, in the capture phase, and while a panel is
// open it stops the key there, so a letter typed into a journey's name never moves the game behind it.
// Two things are let through: key-up, because a key held down as a panel opened must still be released in the
// game, and M when the panel has no use for it, because the music bar stays in reach on every page.

const open = [];
let listening = false;

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.filter((x) => x != null));
  return e;
}

const isA = (node, selector) => !!(node && node.matches && node.matches(selector));

function onKeyDown(ev) {
  const top = open[open.length - 1];
  if (!top || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'Tab') { ev.stopImmediatePropagation(); trapTab(ev, top.root); return; }
  const send = ev.key === 'Enter' || ev.key === ' ';
  const typing = isA(ev.target, 'input[type=text], textarea');
  // Enter on a focused button is the browser's own click, and letters in a field belong to the field.
  const theirs = (send && isA(ev.target, '.sh-panel button, .sh-panel a')) || (typing && ev.key !== 'Escape' && ev.key !== 'Enter');
  const used = !theirs && !!top.onKey && top.onKey(ev.key, ev) !== false;
  if (used) ev.preventDefault();
  if (used || theirs || ev.code !== 'KeyM') ev.stopImmediatePropagation();
}

function trapTab(ev, root) {
  ev.preventDefault();
  const all = [...root.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), textarea, a[href]')].filter((e) => e.offsetParent !== null);
  if (!all.length) return;
  const at = all.indexOf(document.activeElement);
  const next = at < 0 ? (ev.shiftKey ? all.length - 1 : 0) : (at + (ev.shiftKey ? -1 : 1) + all.length) % all.length;
  all[next].focus();
}

export const panelsOpen = () => open.length;

export function openPanel(host, { label, cls = '', onKey, onClose } = {}) {
  if (!listening) { window.addEventListener('keydown', onKeyDown, true); listening = true; }
  const back = document.activeElement;
  const root = el('section', { class: 'sh-panel ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' });
  const entry = { root, onKey };
  let closed = false;
  open.push(entry);
  host.append(root);
  root.focus({ preventScroll: true });
  return {
    root,
    get onTop() { return open[open.length - 1] === entry; },
    close(result) {
      if (closed) return;
      closed = true;
      open.splice(open.indexOf(entry), 1);
      root.remove();
      if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
      if (onClose) onClose(result);
    },
  };
}

/** Colours, fonts and edges are custom properties. A game's look is one object of them. */
export function applyTheme(node, theme = {}) {
  for (const [k, v] of Object.entries(theme)) node.style.setProperty('--sh-' + k, v);
}
