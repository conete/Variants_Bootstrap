/* ==========================================================================
   Variants Bootstrap -- core
   window.VB (alias window.VariantsBootstrap)
     VB.init(root?)              initialise every component under root (auto on load + on DOM insertions)
     VB.get(el, name)            the instance a component returned (e.g. VB.get(el, 'tabs').show(2))
     VB.icon(name)               an inline SVG string from the built-in icon set
   Auto-init can be switched off with <html data-vb-manual>.
   ========================================================================== */
const VB = window.VB = window.VariantsBootstrap = window.VB || {};
VB.version = '__VERSION__';

/* the shared motion variables (src/css/00-motion.css) never inherit: a value set on a parent must not leak into a
   child running the same keyframes. The stylesheet's @property rules do this for the page; a stylesheet inside a
   shadow root cannot register properties, so the script registers them for the whole document once. */
if (window.CSS && CSS.registerProperty) {
  ['in', 'out', 'in-o', 'out-o', 'from', 'to', 'pass-a', 'pass-b', 'pan'].forEach(n => {
    try { CSS.registerProperty({ name: '--vb-' + n, syntax: '*', inherits: false }); } catch (_) { /* already registered (the stylesheet's @property) */ }
  });
}

const registry = [];
const store = new WeakMap();
let uidSeq = 0;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = (p = 'vb') => `${p}-${Date.now().toString(36)}${(++uidSeq).toString(36)}`;
const variantOf = el => (el.getAttribute('data-vb-variant') || '').trim();
const emit = (el, name, detail = {}) => el.dispatchEvent(new CustomEvent('vb:' + name, { bubbles: true, cancelable: true, detail }));
const resolve = t => (typeof t === 'string' ? document.querySelector(t) : t);
/* the element an event really happened on, even inside a shadow root (document listeners see the host) */
const realTarget = e => { const p = e.composedPath ? e.composedPath() : []; return (p[0] && p[0].nodeType === 1 ? p[0] : e.target); };
/* where a component's floating parts go: its own shadow root when it lives in one (the stylesheet is there), else <body> */
const layerRoot = el => { const r = el && el.getRootNode ? el.getRootNode() : document; return r instanceof ShadowRoot ? r : document.body; };
const findIn = (from, sel) => { try { const r = from && from.getRootNode ? from.getRootNode() : document; return (r.querySelector ? r.querySelector(sel) : null) || document.querySelector(sel); } catch (_) { return null; } };
const reflow = el => void el.offsetWidth;
const nextFrame = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
const COLORS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark', 'accent', 'teal'];

/** Register a component: every element matching selector gets init(el) called once. */
VB.register = (name, selector, init) => { registry.push({ name, selector, init }); };

function initOne(el, comp) {
  let m = store.get(el);
  if (!m) { m = {}; store.set(el, m); }
  if (m[comp.name]) return m[comp.name];
  m[comp.name] = { pending: true };
  try { m[comp.name] = comp.init(el) || { el }; }
  catch (err) { delete m[comp.name]; console.error(`[VariantsBootstrap] ${comp.name}`, err); }
  return m[comp.name];
}

/* data-vb-defaults='{"btn":"slide","field":"line-slide"}' on any container: the variant every matching
   component inside it gets when it doesn't set its own (Page Design uses it for a whole page) */
const DEFAULT_TARGETS = {
  btn: '.vb-btn', pbtn: '.vb-pbtn', field: '.vb-field', check: '.vb-check:not(.vb-is-switch):not(:has(input[type="radio"]))', radio: '.vb-check:not(.vb-is-switch):has(input[type="radio"])', switch: '.vb-check.vb-is-switch', radios: '.vb-radios',
  select: 'select.vb-select', table: 'table.vb-table', tabs: '.vb-tabs', nav: '.vb-nav', link: '.vb-link', card: '.vb-card', dropdown: '.vb-dropdown',
  modal: '.vb-modal', alert: '.vb-alert', badge: '.vb-badge', progress: '.vb-progress', spinner: '.vb-spinner', accordion: '.vb-accordion',
  pagination: '.vb-pagination', list: '.vb-list', navbar: '.vb-navbar', breadcrumb: '.vb-breadcrumb', stat: '.vb-stat', chip: '.vb-chip'
};
function applyDefaults(scope) {
  const boxes = [];
  const host = scope.nodeType === 1 ? scope : null;
  if (host && host.closest('[data-vb-defaults]')) boxes.push(host.closest('[data-vb-defaults]'));
  scope.querySelectorAll('[data-vb-defaults]').forEach(b => boxes.push(b));
  for (const box of boxes) {
    let map = {};
    try { map = JSON.parse(box.getAttribute('data-vb-defaults') || '{}'); } catch (_) { continue; }
    for (const [k, v] of Object.entries(map)) {
      if (!v || !DEFAULT_TARGETS[k] || !/^[a-z0-9-]+$/.test(String(v))) continue;
      const sel = `${DEFAULT_TARGETS[k]}:not([data-vb-variant])`;
      const scopeEls = host && host.matches(sel) ? [host] : [];
      [...scopeEls, ...scope.querySelectorAll(sel)].forEach(el => { if (box.contains(el)) el.setAttribute('data-vb-variant', v); });
    }
  }
}

VB.init = (root = document) => {
  root = resolve(root);
  if (!root) return;
  try { applyDefaults(root); } catch (_) { /* :has() unsupported -> defaults just don't apply */ }
  for (const comp of registry) {
    if (root.nodeType === 1 && root.matches(comp.selector)) initOne(root, comp);
    root.querySelectorAll(comp.selector).forEach(el => initOne(el, comp));
  }
};
VB.get = (el, name) => {
  el = resolve(el);
  if (!el) return null;
  const comp = registry.find(c => c.name === name);
  if (comp && el.matches(comp.selector)) return initOne(el, comp);
  return (store.get(el) || {})[name] || null;
};
/** Forget an element's instances so the next VB.init() builds it again (after changing its variant). */
VB.reset = el => { el = resolve(el); if (el) store.delete(el); };

/* split the text nodes of el into <span class="vb-ch" style="--vb-i:n"> (words kept together) */
function splitChars(el, { words = true } = {}) {
  let i = 0;
  const walk = node => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        const parts = child.textContent.split(/(\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); i++; continue; }
          const word = document.createElement('span');
          if (words) word.className = 'vb-word';
          for (const ch of part) {
            const s = document.createElement('span');
            s.className = 'vb-ch';
            s.textContent = ch;
            s.style.setProperty('--vb-i', i++);
            word.appendChild(s);
          }
          if (words) frag.appendChild(word); else frag.append(...word.childNodes);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && !child.classList.contains('vb-ch') && !child.classList.contains('vb-i')) {
        walk(child);
      }
    }
  };
  walk(el);
  return i;
}

/* ----- icons: a small built-in stroke set (24x24), used by .vb-i[data-vb-i] ----- */
VB.icons = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  heart: '<path d="M12 20s-7-4.4-9.2-9C1.4 7.9 3.4 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.4 0 5.4 3.4 4 6.5C19 15.6 12 20 12 20z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.9-3.4 3.4-5 6.5-5s5.6 1.6 6.5 5"/><path d="M15.5 4.8a3.5 3.5 0 010 6.4M18 15.4c1.8.7 3 2.2 3.5 4.6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  'arrow-right': '<path d="M4 12h16M14 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  'x-circle': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6l2.2-8H6.6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  camera: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  cloud: '<path d="M7 18.5a4.5 4.5 0 01-.6-9 6 6 0 0111.4 1.6A3.8 3.8 0 0117.5 18.5z"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15"/>',
  upload: '<path d="M12 20V9M7 13.5l5-5 5 5M4.5 4h15"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0113 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  phone: '<path d="M5 3.5h3.5l1.8 4.6-2.3 1.4a11 11 0 005.5 5.5l1.4-2.3 4.6 1.8V18a2.5 2.5 0 01-2.7 2.5A16.5 16.5 0 012.5 6.2 2.5 2.5 0 015 3.5z"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
  bookmark: '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".8"/><circle cx="4.8" cy="12" r=".8"/><circle cx="4.8" cy="17.5" r=".8"/>',
  filter: '<path d="M3.5 5h17l-6.5 8v6l-4 2v-8z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  zap: '<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z"/>',
  car: '<path d="M4 16.5V12l2-5h12l2 5v4.5z"/><path d="M4 12h16"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
  fuel: '<path d="M5 20.5V5a1.5 1.5 0 011.5-1.5h6A1.5 1.5 0 0114 5v15.5M3.5 20.5h12M5 10h9"/><path d="M14 8.5l3 0 2 2V17a1.5 1.5 0 003 0V9l-3-3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 005 5l-8.5 8.5a2.1 2.1 0 01-3-3z"/><path d="M14.5 6.5L17 4a4 4 0 00-2.5 2.5z"/>',
  code: '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1.5 1.5 0 00-1.5-1.5H5A1.5 1.5 0 003.5 5v9A1.5 1.5 0 005 15.5h3.5"/>',
  send: '<path d="M21 3L3 10.5l7 3 3 7z"/><path d="M10 13.5L21 3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  shop: '<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16v10.5H4zM4 9.5a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0 2.7 2.7 0 005.3 0"/><path d="M10 20v-5h4v5"/>',
  cup: '<path d="M4.5 8h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5z"/><path d="M16.5 10H18a2.5 2.5 0 010 5h-1.8M8 3.5v2M11 3v2.5M14 3.5v2"/>',
  truck: '<path d="M2.5 6h11v10.5h-11zM13.5 10h4l3.5 3.5v3h-7.5"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  lab: '<path d="M9.5 3.5h5M10 3.5v6L4.5 19a1.2 1.2 0 001 1.5h13a1.2 1.2 0 001-1.5L14 9.5v-6"/><path d="M7 15h10"/>'
};
VB.icon = (name, attrs = '') => {
  const body = VB.icons[name];
  return body ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${attrs}>${body}</svg>` : '';
};
VB.register('icon', '.vb-i[data-vb-i]', el => {
  if (!el.querySelector('svg')) el.innerHTML = VB.icon(el.getAttribute('data-vb-i'));
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-hidden', 'true');
});

/* ----- ripple: any element with data-vb-ripple ----- */
VB.register('ripple', '[data-vb-ripple]', el => {
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.overflow = 'hidden';
  el.addEventListener('pointerdown', e => {
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const ink = document.createElement('span');
    ink.className = 'vb-ripple-ink';
    ink.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    el.appendChild(ink);
    ink.addEventListener('animationend', () => ink.remove());
  });
});

/* ----- global behaviour: toggles, dismissers, outside clicks, Escape -----
   Each component file adds handlers to these lists instead of its own document listeners. */
const toggles = {};      // data-vb-toggle="<type>" -> fn(trigger, target, event)
const dismissers = {};   // data-vb-dismiss="<type>" -> fn(trigger, event)
const outside = [];      // fn(event) on every document click
const escapes = [];      // fn(event) -> true if it closed something (stops the chain)
VB._toggles = toggles; VB._dismissers = dismissers;

function onDocClick(e) {
  const t = realTarget(e);
  if (!t || !t.closest) return;
  const dis = t.closest('[data-vb-dismiss]');
  if (dis && dismissers[dis.getAttribute('data-vb-dismiss')]) { e.preventDefault(); dismissers[dis.getAttribute('data-vb-dismiss')](dis, e); }
  const tog = t.closest('[data-vb-toggle]');
  // data-vb-inert on a container (e.g. a page builder's canvas): its triggers don't open anything
  if (tog && toggles[tog.getAttribute('data-vb-toggle')] && !tog.closest('[data-vb-inert]')) {
    if (tog.tagName === 'A' || tog.type === 'submit') e.preventDefault();
    const sel = tog.getAttribute('data-vb-target') || tog.getAttribute('href');
    const target = sel && sel !== '#' ? findIn(tog, sel) : null;
    toggles[tog.getAttribute('data-vb-toggle')](tog, target, e);
  }
  for (const fn of outside) fn(e, t);
}
function onKey(e) {
  if (e.key !== 'Escape') return;
  for (let i = escapes.length - 1; i >= 0; i--) if (escapes[i](e)) break;
}

function boot() {
  if (VB._booted) return;
  VB._booted = true;
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
  if (document.documentElement.hasAttribute('data-vb-manual')) return;
  VB.observe(document);
}
/* initialise everything under `root` now and whatever is added to it later. Pass a shadow root to use the
   library inside a web component / Page Design kit page (document-level auto-init can't see into those). */
const observed = new WeakSet();
VB.observe = (root = document) => {
  root = resolve(root);
  if (!root || observed.has(root)) return root;
  observed.add(root);
  VB.init(root);
  let queued = new Set();
  const mo = new MutationObserver(list => {
    for (const m of list) m.addedNodes.forEach(n => { if (n.nodeType === 1) queued.add(n); });
    if (!queued.size) return;
    const nodes = queued; queued = new Set();
    queueMicrotask(() => nodes.forEach(n => n.isConnected && VB.init(n)));
  });
  mo.observe(root === document ? document.documentElement : root, { childList: true, subtree: true });
  return root;
};
