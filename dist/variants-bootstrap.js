/*! Variants Bootstrap v1.1.0 | MIT License | https://github.com/conete/Variants_Bootstrap
 *  Animated UI components with Bootstrap-style markup. Prefixes: .vb-*  data-vb-*  --vb-*
 *  Visual effects inspired by the Codrops demos (tympanus.net/codrops), re-implemented from scratch. */
(function () {
'use strict';
// ---- 00-core.js ----
/* ==========================================================================
   Variants Bootstrap -- core
   window.VB (alias window.VariantsBootstrap)
     VB.init(root?)              initialise every component under root (auto on load + on DOM insertions)
     VB.get(el, name)            the instance a component returned (e.g. VB.get(el, 'tabs').show(2))
     VB.icon(name)               an inline SVG string from the built-in icon set
   Auto-init can be switched off with <html data-vb-manual>.
   ========================================================================== */
const VB = window.VB = window.VariantsBootstrap = window.VB || {};
VB.version = '1.1.0';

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

// ---- 01-forms.js ----
/* ==========================================================================
   Forms: buttons, progress buttons, fields, checks, select, search, step form
   ========================================================================== */

/* ----- buttons ----- */
VB.register('btn', '.vb-btn', el => {
  let label = el.querySelector(':scope > .vb-btn-label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'vb-btn-label';
    /* a .vb-btn-part (an end cell: icon, price) stays outside the label, at the end it was written at */
    const isPart = n => n.nodeType === 1 && n.classList.contains('vb-btn-part');
    const nodes = Array.from(el.childNodes);
    const firstReal = nodes.find(n => n.nodeType === 1 || n.textContent.trim());
    const endPart = [...nodes].reverse().find(n => n.nodeType === 1 || n.textContent.trim());
    nodes.forEach(n => { if (!isPart(n)) label.appendChild(n); });
    el.insertBefore(label, isPart(endPart) && endPart !== firstReal ? endPart : null);
  }
  el.setAttribute('data-vb-text', label.textContent.replace(/\s+/g, ' ').trim());
  if (variantOf(el) === 'wave') splitChars(label);  // words kept: the label is a flex row, loose letters would each get its gap
  const setXY = e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--vb-x', `${e.clientX - r.left}px`);
    el.style.setProperty('--vb-y', `${e.clientY - r.top}px`);
  };
  el.addEventListener('pointerenter', setXY);
  el.addEventListener('pointerleave', setXY);
  if (el.hasAttribute('data-vb-ripple')) VB.init(el);
  return { el, label };
});

/* ----- progress buttons ----- */
VB.register('pbtn', '.vb-pbtn', el => {
  if (!el.querySelector(':scope > .vb-pbtn-content')) {
    const content = document.createElement('span');
    content.className = 'vb-pbtn-content';
    while (el.firstChild) content.appendChild(el.firstChild);
    el.appendChild(content);
    const prog = document.createElement('span');
    prog.className = 'vb-pbtn-progress';
    prog.innerHTML = '<span class="vb-pbtn-inner"></span>';
    el.appendChild(prog);
  }
  let timer = null;
  const api = {
    el,
    start() {
      clearTimeout(timer);
      el.classList.remove('vb-is-success', 'vb-is-error');
      el.style.setProperty('--vb-p', 0);
      if (variantOf(el) === 'circle') {
        el.style.setProperty('--vb-h', `${el.offsetHeight}px`);
        el.style.width = `${el.offsetWidth}px`;
        reflow(el);
      }
      el.classList.add('vb-is-loading');
      el.setAttribute('aria-busy', 'true');
      emit(el, 'progress-start');
      return api;
    },
    set(p) { el.style.setProperty('--vb-p', Math.max(0, Math.min(1, +p || 0))); return api; },
    done(ok = true) {
      api.set(1);
      setTimeout(() => {
        el.classList.remove('vb-is-loading');
        el.removeAttribute('aria-busy');
        el.classList.add(ok ? 'vb-is-success' : 'vb-is-error');
        emit(el, 'progress-done', { ok });
        timer = setTimeout(api.reset, 1600);
      }, 300);
      return api;
    },
    reset() {
      el.classList.remove('vb-is-loading', 'vb-is-success', 'vb-is-error');
      el.style.setProperty('--vb-p', 0);
      el.style.width = '';
      return api;
    }
  };
  if (el.hasAttribute('data-vb-demo')) {
    el.addEventListener('click', e => {
      e.preventDefault();
      if (el.classList.contains('vb-is-loading')) return;
      api.start();
      let p = 0;
      const tick = setInterval(() => {
        p += Math.random() * 0.12 + 0.04;
        if (p >= 1) { clearInterval(tick); api.done(el.getAttribute('data-vb-demo') !== 'error'); } else api.set(p);
      }, 180);
    });
  }
  return api;
});
VB.progressButton = el => VB.get(el, 'pbtn');

/* ----- floating-label fields ----- */
VB.register('field', '.vb-field', el => {
  const input = el.querySelector('.vb-field-input') || el.querySelector('input, textarea, select');
  const label = el.querySelector('.vb-field-label') || el.querySelector('label');
  if (!input) return { el };
  input.classList.add('vb-field-input');
  if (label) {
    label.classList.add('vb-field-label');
    if (!input.id) input.id = uid('abf');
    label.htmlFor = input.id;
    if (!label.querySelector('.vb-field-text')) {
      const t = document.createElement('span');
      t.className = 'vb-field-text';
      while (label.firstChild) t.appendChild(label.firstChild);
      label.appendChild(t);
    }
  }
  if ((input.getAttribute('placeholder') || '').trim()) el.classList.add('vb-has-placeholder');
  const sync = () => el.classList.toggle('vb-is-filled', input.value !== '');
  ['input', 'change', 'blur'].forEach(ev => input.addEventListener(ev, sync));
  sync();
  const extra = fieldExtras(el, input);  // 06-forms-more.js: types, counter, reveal, clear, validation
  return {
    el, input, sync, validate: extra.validate,
    setState(state, help) {
      el.classList.toggle('vb-is-valid', state === 'valid');
      el.classList.toggle('vb-is-invalid', state === 'invalid');
      let h = el.querySelector('.vb-field-help');
      if (help != null) {
        if (!h) { h = document.createElement('span'); h.className = 'vb-field-help'; el.appendChild(h); }
        h.textContent = help;
      }
    }
  };
});

/* ----- checkboxes / radios / switches ----- */
const CHECK_PATHS = {
  check: ['M20 52 L42 73 L82 27'],
  cross: ['M24 24 L76 76', 'M76 24 L24 76'],
  circle: ['M48 6 C22 7 6 26 7 50 C8 77 28 94 52 93 C77 92 94 73 93 49 C92 24 72 7 40 12'],
  scribble: ['M12 16 L86 12 L12 32 L88 30 L12 50 L88 48 L12 68 L88 66 L14 86 L86 86'],
  swirl: ['M50 50 C50 44 58 44 58 50 C58 58 44 60 42 50 C40 38 62 34 66 50 C70 66 44 74 34 56 C26 40 40 24 58 26 C80 28 90 50 80 68 C70 88 40 92 22 74 C6 58 10 30 30 16'],
  diagonal: ['M18 84 L84 16'],
  heart: ['M50 86 C20 64 8 46 14 30 C20 14 42 12 50 30 C58 12 80 14 86 30 C92 46 80 64 50 86 Z'],
  bounce: ['M20 52 L42 73 L82 27']
};
const SVGNS = 'http://www.w3.org/2000/svg';
function svgWith(paths, { viewBox = '0 0 100 100', ghost = false, stretch = false } = {}) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (stretch) svg.setAttribute('preserveAspectRatio', 'none');
  if (ghost) {
    const g = document.createElementNS(SVGNS, 'path');
    g.setAttribute('d', paths[0]); g.setAttribute('class', 'vb-check-ghost');
    svg.appendChild(g);
  }
  for (const d of paths) {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('pathLength', '1');
    svg.appendChild(p);
  }
  return svg;
}
VB.register('check', '.vb-check', el => {
  const input = el.querySelector('input[type="checkbox"], input[type="radio"]');
  if (!input) return { el };
  input.classList.add('vb-check-input');
  let box = el.querySelector('.vb-check-box');
  if (!box) {
    box = document.createElement('span');
    box.className = 'vb-check-box';
    input.after(box);
  }
  let label = el.querySelector('.vb-check-label');
  if (!label) {
    const loose = Array.from(el.childNodes).filter(n => n !== input && n !== box && (n.nodeType === 1 || n.textContent.trim()));
    if (loose.length) { label = document.createElement('span'); label.className = 'vb-check-label'; loose.forEach(n => label.appendChild(n)); el.appendChild(label); }
  }
  const v = variantOf(el) || (input.type === 'radio' ? 'dot' : 'check');
  if (v === 'switch-text') { box.setAttribute('data-vb-on', el.getAttribute('data-vb-on') || 'ON'); box.setAttribute('data-vb-off', el.getAttribute('data-vb-off') || 'OFF'); }
  if (!box.querySelector('svg') && CHECK_PATHS[v]) box.appendChild(svgWith(CHECK_PATHS[v], { ghost: v === 'heart' }));
  if (v === 'strike' && !box.querySelector('svg')) box.appendChild(svgWith(CHECK_PATHS.check));  // the line through the label is CSS
  return { el, input };
});

/* ----- select ----- */
const openSelects = new Set();
VB.register('select', 'select.vb-select', select => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-sel';
  select.classList.forEach(c => { if (c !== 'vb-select') wrap.classList.add(c); });
  for (const a of ['data-vb-variant', 'data-vb-search', 'style', 'title']) if (select.hasAttribute(a)) wrap.setAttribute(a, select.getAttribute(a));
  wrap.tabIndex = select.disabled ? -1 : 0;
  wrap.setAttribute('role', 'combobox');
  wrap.setAttribute('aria-expanded', 'false');
  wrap.setAttribute('aria-haspopup', 'listbox');
  const lab = select.id && document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
  if (lab) { if (!lab.id) lab.id = uid('abl'); wrap.setAttribute('aria-labelledby', lab.id); lab.addEventListener('click', e => { e.preventDefault(); wrap.focus(); }); }
  else if (select.getAttribute('aria-label')) wrap.setAttribute('aria-label', select.getAttribute('aria-label'));
  select.before(wrap);
  wrap.appendChild(select);
  select.tabIndex = -1;
  const toggle = document.createElement('div');
  toggle.className = 'vb-sel-toggle';
  toggle.innerHTML = '<span class="vb-sel-value"></span>';
  const valueEl = toggle.firstChild;
  const panel = document.createElement('div');
  panel.className = 'vb-sel-panel';
  const list = document.createElement('ul');
  list.className = 'vb-sel-list';
  list.setAttribute('role', 'listbox');
  list.id = uid('abls');
  wrap.setAttribute('aria-controls', list.id);
  let search = null;
  if (wrap.hasAttribute('data-vb-search')) {
    search = document.createElement('input');
    search.className = 'vb-sel-search';
    search.type = 'text';
    search.placeholder = wrap.getAttribute('data-vb-search') || 'Filter...';
    if (search.placeholder === '' || search.placeholder === 'true') search.placeholder = 'Filter...';
    search.setAttribute('aria-label', 'Filter options');
    panel.appendChild(search);
  }
  panel.appendChild(list);
  wrap.append(toggle, panel);
  let items = [];
  let focusIdx = -1;
  const variant = variantOf(wrap);

  function build() {
    list.textContent = '';
    items = [];
    let i = 0;
    const add = opt => {
      if (opt.value === '' && (opt.disabled || opt.hidden)) return;
      const li = document.createElement('li');
      li.className = 'vb-sel-opt';
      li.setAttribute('role', 'option');
      li.id = uid('abo');
      li.style.setProperty('--vb-i', i++);
      const color = opt.getAttribute('data-vb-color');
      if (color) {
        li.style.setProperty('--vb-tile', color);
        const sw = document.createElement('span'); sw.className = 'vb-sel-swatch'; li.appendChild(sw);
      }
      li.appendChild(document.createTextNode(opt.textContent));
      if (opt.disabled) li.classList.add('vb-is-disabled');
      li._opt = opt;
      li.addEventListener('click', () => choose(li));
      list.appendChild(li);
      items.push(li);
    };
    for (const node of select.children) {
      if (node.tagName === 'OPTGROUP') {
        const g = document.createElement('li'); g.className = 'vb-sel-group'; g.textContent = node.label; g.setAttribute('role', 'presentation');
        list.appendChild(g);
        Array.from(node.children).forEach(add);
      } else if (node.tagName === 'OPTION') add(node);
    }
    wrap.style.setProperty('--vb-n', items.length);
    if (variant === 'circular') items.forEach((li, k) => li.style.setProperty('--vb-angle', `${(360 / items.length) * k}deg`));
    if (variant === 'boxes') wrap.style.setProperty('--vb-cols', Math.min(4, Math.ceil(Math.sqrt(items.length))));
    render();
  }
  function render() {
    const opt = select.options[select.selectedIndex];
    const placeholder = opt && opt.value === '' && (opt.disabled || opt.hidden);
    valueEl.textContent = opt ? opt.textContent : '';
    valueEl.classList.toggle('vb-is-placeholder', !!placeholder);
    items.forEach(li => { const on = li._opt === opt && !placeholder; li.classList.toggle('vb-is-selected', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function choose(li) {
    if (li.classList.contains('vb-is-disabled')) return;
    select.selectedIndex = li._opt.index;
    render();
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    wrap.focus();
  }
  function visible() { return items.filter(li => !li.classList.contains('vb-is-hidden') && !li.classList.contains('vb-is-disabled')); }
  function setFocus(idx) {
    const vis = visible();
    if (!vis.length) return;
    focusIdx = (idx + vis.length) % vis.length;
    items.forEach(li => li.classList.remove('vb-is-focus'));
    const li = vis[focusIdx];
    li.classList.add('vb-is-focus');
    wrap.setAttribute('aria-activedescendant', li.id);
    li.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    if (select.disabled || wrap.classList.contains('vb-is-open')) return;
    openSelects.forEach(s => s !== api && s.close());
    wrap.classList.add('vb-is-open');
    wrap.setAttribute('aria-expanded', 'true');
    openSelects.add(api);
    const sel = visible().findIndex(li => li.classList.contains('vb-is-selected'));
    setFocus(Math.max(0, sel));
    if (search) setTimeout(() => search.focus(), 50);
    emit(wrap, 'show');
  }
  function close() {
    if (!wrap.classList.contains('vb-is-open')) return;
    wrap.classList.remove('vb-is-open');
    wrap.setAttribute('aria-expanded', 'false');
    wrap.removeAttribute('aria-activedescendant');
    openSelects.delete(api);
    if (search) { search.value = ''; items.forEach(li => li.classList.remove('vb-is-hidden')); }
    emit(wrap, 'hide');
  }
  toggle.addEventListener('click', () => (wrap.classList.contains('vb-is-open') ? close() : open()));
  panel.addEventListener('click', e => { if (e.target === panel && variant === 'overlay') close(); });
  if (search) {
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      items.forEach(li => li.classList.toggle('vb-is-hidden', !!q && !li.textContent.toLowerCase().includes(q)));
      setFocus(0);
    });
    search.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) { keys(e); } });
  }
  function keys(e) {
    const isOpen = wrap.classList.contains('vb-is-open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      if (!isOpen) { open(); return; }
      setFocus(focusIdx + d);
    } else if (e.key === 'Enter' || (e.key === ' ' && e.target === wrap)) {
      e.preventDefault();
      if (!isOpen) open(); else { const li = visible()[focusIdx]; if (li) choose(li); }
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault(); e.stopPropagation(); close(); wrap.focus();
    } else if (e.key === 'Tab') close();
    else if (e.key.length === 1 && e.target === wrap) {
      const k = e.key.toLowerCase();
      const vis = visible();
      const idx = vis.findIndex((li, n) => n > focusIdx && li.textContent.trim().toLowerCase().startsWith(k));
      const any = idx >= 0 ? idx : vis.findIndex(li => li.textContent.trim().toLowerCase().startsWith(k));
      if (any >= 0) { if (!isOpen) open(); setFocus(any); }
    }
  }
  wrap.addEventListener('keydown', e => { if (e.target === wrap) keys(e); });
  select.addEventListener('change', render);
  const api = { el: wrap, select, open, close, refresh: build, toggle: () => (wrap.classList.contains('vb-is-open') ? close() : open()) };
  build();
  return api;
});
outside.push((e, t) => openSelects.forEach(s => { if (!s.el.contains(t)) s.close(); }));
escapes.push(() => { if (!openSelects.size) return false; openSelects.forEach(s => s.close()); return true; });

/* ----- search ----- */
const openSearches = new Set();
VB.register('search', '.vb-search', el => {
  const input = el.querySelector('.vb-search-input');
  const btn = el.querySelector('.vb-search-btn');
  if (!input || !btn) return { el };
  const variant = variantOf(el);
  const open = () => {
    if (variant === 'morph') {
      const r = btn.getBoundingClientRect();
      el.style.setProperty('--vb-x', `${r.left + r.width / 2}px`);
      el.style.setProperty('--vb-y', `${r.top + r.height / 2}px`);
    }
    el.classList.add('vb-is-open');
    openSearches.add(api);
    setTimeout(() => input.focus(), variant === 'morph' ? 120 : 30);
    if (variant === 'morph') { btn.dataset.vbIcon = btn.innerHTML; btn.innerHTML = '<span class="vb-i">' + VB.icon('x') + '</span>'; }
  };
  const close = () => {
    el.classList.remove('vb-is-open');
    openSearches.delete(api);
    if (variant === 'morph' && btn.dataset.vbIcon) { btn.innerHTML = btn.dataset.vbIcon; delete btn.dataset.vbIcon; }
    if (document.activeElement === input) input.blur();
  };
  btn.addEventListener('click', e => {
    if (variant === 'pill') return;
    if (!el.classList.contains('vb-is-open')) { e.preventDefault(); open(); return; }
    if (!input.value.trim()) { e.preventDefault(); close(); }
  });
  el.addEventListener('submit', e => {
    const ev = emit(el, 'search', { query: input.value });
    if (!el.getAttribute('action') || !ev) e.preventDefault();
    if (variant === 'morph') close();
  });
  input.addEventListener('focus', () => { if (variant !== 'morph' && variant !== 'pill') { el.classList.add('vb-is-open'); openSearches.add(api); } });
  const api = { el, open, close, input };
  return api;
});
outside.push((e, t) => openSearches.forEach(s => { if (!s.el.contains(t) && !s.input.value.trim()) s.close(); }));
escapes.push(() => { if (!openSearches.size) return false; openSearches.forEach(s => s.close()); return true; });

/* ----- step form ----- */
VB.register('stepform', '.vb-stepform', form => {
  const steps = $$('.vb-step', form);
  if (!steps.length) return { el: form };
  let cur = 0;
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'vb-stepform-next';
  next.setAttribute('aria-label', 'Next question');
  next.innerHTML = `<span class="vb-i">${VB.icon('arrow-right')}</span>`;
  const nav = document.createElement('div');
  nav.className = 'vb-stepform-nav';
  nav.innerHTML = '<span class="vb-stepform-count"></span><span class="vb-stepform-progress"><i></i></span>';
  const err = document.createElement('div');
  err.className = 'vb-stepform-error';
  err.setAttribute('aria-live', 'polite');
  let msg = $('.vb-stepform-message', form);
  if (!msg) { msg = document.createElement('div'); msg.className = 'vb-stepform-message'; msg.textContent = form.getAttribute('data-vb-message') || 'Thank you, all done!'; form.appendChild(msg); }
  const list = steps[0].parentElement;
  list.after(err, nav);
  form.appendChild(next);
  form.noValidate = true;
  const field = i => steps[i].querySelector('input, textarea, select');
  function place() {
    const f = field(cur);
    if (!f) return;
    const fr = form.getBoundingClientRect(), r = f.getBoundingClientRect();
    next.style.top = `${r.top - fr.top + r.height / 2 - next.offsetHeight / 2}px`;
    next.classList.toggle('vb-is-visible', !!f.value);
  }
  function show(i) {
    steps.forEach((s, k) => { s.classList.toggle('vb-is-current', k === i); s.classList.toggle('vb-is-past', k < i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    nav.firstChild.textContent = `${i + 1} / ${steps.length}`;
    nav.querySelector('.vb-stepform-progress').style.setProperty('--vb-p', i / steps.length);
    err.textContent = '';
    cur = i;
    setTimeout(() => { place(); const f = field(i); if (f && form.contains(document.activeElement)) f.focus(); }, 60);
  }
  function advance() {
    const f = field(cur);
    if (f && !f.checkValidity()) { err.textContent = f.validationMessage; f.focus(); return; }
    if (cur < steps.length - 1) { show(cur + 1); const nf = field(cur); if (nf) setTimeout(() => nf.focus(), 80); return; }
    nav.querySelector('.vb-stepform-progress').style.setProperty('--vb-p', 1);
    form.classList.add('vb-is-complete');
    emit(form, 'complete', { data: Object.fromEntries(new FormData(form)) });
  }
  next.addEventListener('click', advance);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); advance(); } });
  form.addEventListener('input', place);
  form.addEventListener('submit', e => { e.preventDefault(); advance(); });
  show(0);
  return { el: form, next: advance, go: show, reset() { form.reset(); form.classList.remove('vb-is-complete'); show(0); } };
});

// ---- 02-navigation.js ----
/* ==========================================================================
   Navigation: dropdown, tabs, nav menus, links, multi-level menu, burger
   ========================================================================== */

/* ----- dropdown ----- */
const openDropdowns = new Set();
VB.register('dropdown', '.vb-dropdown', el => {
  const toggle = el.querySelector(':scope > .vb-dropdown-toggle');
  const menu = el.querySelector(':scope > .vb-dropdown-menu');
  if (!toggle || !menu) return { el };
  if (!toggle.querySelector('.vb-caret') && el.getAttribute('data-vb-caret') !== 'false') {
    const c = document.createElement('span'); c.className = 'vb-caret'; c.setAttribute('aria-hidden', 'true');
    (toggle.querySelector(':scope > .vb-btn-label') || toggle).appendChild(c);
  }
  if (!menu.id) menu.id = uid('abdd');
  toggle.setAttribute('aria-haspopup', 'true');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', menu.id);
  const items = () => $$('.vb-dropdown-item:not(:disabled):not(.vb-is-disabled)', menu);
  $$('.vb-dropdown-item, .vb-dropdown-divider, .vb-dropdown-header', menu).forEach((it, i) => it.style.setProperty('--vb-i', i));
  const open = () => {
    if (el.classList.contains('vb-is-open')) return;
    openDropdowns.forEach(d => { if (!d.el.contains(el)) d.close(); });
    el.classList.add('vb-is-open');
    toggle.setAttribute('aria-expanded', 'true');
    openDropdowns.add(api);
    keepOnScreen();
    emit(el, 'show');
  };
  /* slide the menu sideways (the translate property: the variants animate transform) so it stays on screen.
     Measured from the layout box (offsetLeft / offsetWidth), not the animated one. */
  const keepOnScreen = () => {
    menu.style.translate = '';
    const W = document.documentElement.clientWidth, pad = 8;
    const left = el.getBoundingClientRect().left + menu.offsetLeft, right = left + menu.offsetWidth;
    let dx = 0;
    if (right > W - pad) dx = W - pad - right;
    if (left + dx < pad) dx = pad - left;
    if (dx) menu.style.translate = `${Math.round(dx)}px 0`;
  };
  const close = () => {
    if (!el.classList.contains('vb-is-open')) return;
    el.classList.remove('vb-is-open');
    toggle.setAttribute('aria-expanded', 'false');
    openDropdowns.delete(api);
    emit(el, 'hide');
  };
  toggle.addEventListener('click', e => { e.preventDefault(); el.classList.contains('vb-is-open') ? close() : open(); });
  toggle.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); const it = items(); if (it.length) (e.key === 'ArrowDown' ? it[0] : it[it.length - 1]).focus(); }
  });
  menu.addEventListener('keydown', e => {
    const it = items(); const i = it.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); it[(i + 1) % it.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); toggle.focus(); }
  });
  menu.addEventListener('click', e => {
    const it = e.target.closest('.vb-dropdown-item');
    if (!it) return;
    if (it.getAttribute('href') === '#') e.preventDefault();
    emit(el, 'select', { item: it, value: it.getAttribute('data-value') || it.textContent.trim() });
    if (!el.hasAttribute('data-vb-keep-open')) close();
  });
  const api = { el, open, close, toggle: () => (el.classList.contains('vb-is-open') ? close() : open()) };
  return api;
});
outside.push((e, t) => openDropdowns.forEach(d => { if (!d.el.contains(t)) d.close(); }));
escapes.push(() => { if (!openDropdowns.size) return false; openDropdowns.forEach(d => d.close()); return true; });

/* ----- shared: a moving "ink" element positioned over a target ----- */
function placeInk(ink, host, target) {
  if (!target) { ink.style.opacity = '0'; return; }
  const h = host.getBoundingClientRect(), r = target.getBoundingClientRect();
  const to = `translate(${r.left - h.left + host.scrollLeft - host.clientLeft}px, ${r.top - h.top + host.scrollTop - host.clientTop}px)`;
  // .vb-is-moving while it travels to another item (styles such as glide-box fold their sides meanwhile)
  if (ink._abTo && ink._abTo !== to && ink.style.transition !== 'none') {
    ink.classList.add('vb-is-moving');
    clearTimeout(ink._abMove);
    ink._abMove = setTimeout(() => ink.classList.remove('vb-is-moving'), 450);
  }
  ink._abTo = to;
  ink.style.width = `${r.width}px`;
  ink.style.height = `${r.height}px`;
  ink.style.transform = to;
  ink.style.opacity = '1';
}
/* bare text inside a tab / nav link becomes a <span>, so styles can move the words apart from the item */
const wrapText = item => Array.from(item.childNodes).forEach(n => {
  if (n.nodeType === 3 && n.textContent.trim()) { const s = document.createElement('span'); s.textContent = n.textContent.trim(); n.replaceWith(s); }
});

/* ----- tabs ----- */
VB.register('tabs', '.vb-tabs', el => {
  const nav = el.querySelector(':scope > .vb-tab-nav');
  if (!nav) return { el };
  const tabs = $$(':scope > .vb-tab', nav);
  const content = el.querySelector(':scope > .vb-tab-content');
  const panes = content ? $$(':scope > .vb-tab-pane', content) : [];
  nav.setAttribute('role', 'tablist');
  if (el.hasAttribute('data-vb-vertical')) nav.setAttribute('aria-orientation', 'vertical');
  const ink = document.createElement('span');
  ink.className = 'vb-tab-ink';
  nav.appendChild(ink);
  const paneFor = (tab, i) => { const t = tab.getAttribute('data-vb-target'); return t ? document.querySelector(t) : panes[i]; };
  tabs.forEach((tab, i) => {
    wrapText(tab);
    const pane = paneFor(tab, i);
    if (!tab.id) tab.id = uid('abt');
    tab.setAttribute('role', 'tab');
    if (tab.tagName === 'BUTTON' && !tab.type) tab.type = 'button';
    if (pane) { if (!pane.id) pane.id = uid('abp'); tab.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', tab.id); }
    tab.addEventListener('click', e => { e.preventDefault(); show(i); });
    tab.addEventListener('keydown', e => {
      const fwd = ['ArrowRight', 'ArrowDown'], back = ['ArrowLeft', 'ArrowUp'];
      if (fwd.includes(e.key) || back.includes(e.key)) { e.preventDefault(); const n = (i + (fwd.includes(e.key) ? 1 : -1) + tabs.length) % tabs.length; tabs[n].focus(); show(n); }
    });
  });
  let current = Math.max(0, tabs.findIndex(t => t.classList.contains('vb-is-active')));
  /* steppers: buttons with data-vb-tab-go="next" | "prev" | <index> inside the tabs move between panes */
  el.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-vb-tab-go]');
    if (!b || b.closest('.vb-tabs') !== el || b.closest('[data-vb-inert]')) return;
    const go = b.getAttribute('data-vb-tab-go');
    const n = go === 'next' ? current + 1 : go === 'prev' ? current - 1 : parseInt(go, 10);
    if (n >= 0 && n < tabs.length) { e.preventDefault(); show(n); tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  });
  function show(i, silent) {
    el.style.setProperty('--vb-dir', i >= current ? 1 : -1);
    tabs.forEach((t, k) => { const on = k === i; t.classList.toggle('vb-is-active', on); t.classList.toggle('vb-is-hot', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    tabs.forEach((t, k) => { const p = paneFor(t, k); if (p) p.classList.toggle('vb-is-active', k === i); });
    current = i;
    placeInk(ink, nav, tabs[i]);
    if (!silent) emit(el, 'tab', { index: i, tab: tabs[i] });
  }
  ink.style.transition = 'none';
  show(current, true);
  requestAnimationFrame(() => { placeInk(ink, nav, tabs[current]); ink.style.transition = ''; });
  if (window.ResizeObserver) new ResizeObserver(() => placeInk(ink, nav, tabs[current])).observe(nav);
  return { el, show, get index() { return current; } };
});

/* ----- nav menus ----- */
VB.register('nav', '.vb-nav', el => {
  const links = $$('.vb-nav-link', el);
  const ink = document.createElement('span');
  ink.className = 'vb-nav-ink';
  el.appendChild(ink);
  const active = () => links.find(l => l.classList.contains('vb-is-active'));
  const hot = l => { links.forEach(x => x.classList.toggle('vb-is-hot', x === l)); placeInk(ink, el, l); };
  links.forEach(l => {
    wrapText(l);
    l.addEventListener('pointerenter', () => hot(l));
    l.addEventListener('focus', () => hot(l));
    l.addEventListener('click', e => {
      if (l.getAttribute('href') === '#') e.preventDefault();
      if (el.hasAttribute('data-vb-static')) return;
      links.forEach(x => { x.classList.toggle('vb-is-active', x === l); if (x === l) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      emit(el, 'select', { link: l });
    });
  });
  el.addEventListener('pointerleave', () => hot(active()));
  ink.style.transition = 'none';
  hot(active());
  requestAnimationFrame(() => { hot(active()); ink.style.transition = ''; });
  if (window.ResizeObserver) new ResizeObserver(() => hot(active())).observe(el);
  return { el };
});

/* ----- inline links ----- */
/* a hand-drawn loop for a w x h px box (the SVG gets the same viewBox, so nothing is stretched) */
const linkLoop = (w, h) => {
  const X = x => (x * w / 100).toFixed(1), Y = y => (y * h / 40).toFixed(1);
  return `M${X(50)} ${Y(4)} C${X(22)} ${Y(3)} ${X(3)} ${Y(11)} ${X(4)} ${Y(21)} C${X(5)} ${Y(32)} ${X(28)} ${Y(37)} ${X(52)} ${Y(36)} `
    + `C${X(77)} ${Y(35)} ${X(97)} ${Y(28)} ${X(96)} ${Y(18)} C${X(95)} ${Y(8)} ${X(72)} ${Y(2)} ${X(38)} ${Y(6)}`;
};
VB.register('link', '.vb-link', el => {
  let t = el.querySelector(':scope > .vb-link-text');
  if (!t) {
    t = document.createElement('span');
    t.className = 'vb-link-text';
    while (el.firstChild) t.appendChild(el.firstChild);
    el.appendChild(t);
  }
  const txt = t.textContent.trim();
  el.setAttribute('data-vb-text', txt);
  t.setAttribute('data-vb-text', txt);
  if (variantOf(el) === 'circle' && !el.querySelector('.vb-link-svg')) {
    const svg = svgWith(['M0 0'], { viewBox: '0 0 100 40' });
    svg.classList.add('vb-link-svg');
    el.appendChild(svg);
    const fit = () => {
      const w = Math.max(1, Math.round(el.offsetWidth * 1.24)), h = Math.max(1, Math.round(el.offsetHeight * 1.7));
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.firstChild.setAttribute('d', linkLoop(w, h));
    };
    fit();
    el.addEventListener('pointerenter', fit);
    el.addEventListener('focus', fit);
  }
  return { el };
});

/* ----- multi-level menu ----- */
VB.register('mlmenu', '.vb-mlmenu', el => {
  const rootList = el.querySelector(':scope > ul');
  if (!rootList) return { el };
  const variant = variantOf(el);
  if (variant === 'accordion') {
    $$('li', rootList).forEach(li => {
      const sub = li.querySelector(':scope > ul');
      const a = li.querySelector(':scope > a, :scope > button');
      if (!sub || !a) return;
      a.setAttribute('aria-expanded', 'false');
      a.addEventListener('click', e => { e.preventDefault(); const o = li.classList.toggle('vb-is-open'); a.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      const inner = document.createElement('div');
      while (sub.firstChild) inner.appendChild(sub.firstChild);
      const holder = document.createElement('li'); holder.className = 'vb-ml-holder';
      const ul2 = document.createElement('ul'); ul2.className = 'vb-ml-inner'; ul2.append(...inner.childNodes);
      holder.appendChild(ul2); sub.appendChild(holder);
    });
    return { el };
  }
  const head = document.createElement('div');
  head.className = 'vb-mlmenu-head';
  head.innerHTML = `<button type="button" class="vb-mlmenu-back" aria-label="Back"><span class="vb-i">${VB.icon('arrow-left')}</span></button><span class="vb-mlmenu-title"></span>`;
  const back = head.firstChild, title = head.lastChild;
  const view = document.createElement('div');
  view.className = 'vb-mlmenu-view';
  const levels = [];
  const flatten = (ul, parent, name) => {
    const lvl = { ul, parent, name, id: levels.length };
    levels.push(lvl);
    ul.classList.add('vb-mlmenu-level');
    ul.setAttribute('role', 'menu');
    Array.from(ul.children).forEach((li, i) => {
      li.style.setProperty('--vb-i', i);
      const link = li.querySelector(':scope > a, :scope > button');
      const sub = li.querySelector(':scope > ul');
      if (link) link.setAttribute('role', 'menuitem');
      if (link && link.tagName === 'BUTTON') link.classList.add('vb-mlmenu-link');
      if (sub) {
        const child = flatten(sub, lvl, link ? link.textContent.trim() : '');
        if (link) { link.setAttribute('data-vb-sub', child.id); link.setAttribute('aria-haspopup', 'true'); }
      }
    });
    return lvl;
  };
  flatten(rootList, null, el.getAttribute('data-vb-title') || 'Menu');
  levels.forEach(l => view.appendChild(l.ul));
  el.append(head, view);
  let current = levels[0];
  function go(lvl) {
    const path = new Set();
    for (let p = lvl.parent; p; p = p.parent) path.add(p);
    levels.forEach(l => {
      l.ul.classList.toggle('vb-is-current', l === lvl);
      l.ul.classList.toggle('vb-is-past', path.has(l));
      l.ul.setAttribute('aria-hidden', l === lvl ? 'false' : 'true');
    });
    title.textContent = lvl.name;
    back.classList.toggle('vb-is-visible', !!lvl.parent);
    back.tabIndex = lvl.parent ? 0 : -1;
    current = lvl;
    emit(el, 'level', { level: lvl.id, name: lvl.name });
  }
  view.addEventListener('click', e => {
    const a = e.target.closest('[data-vb-sub]');
    if (a) { e.preventDefault(); go(levels[+a.getAttribute('data-vb-sub')]); return; }
    const leaf = e.target.closest('a, button');
    if (leaf) { if (leaf.getAttribute('href') === '#') e.preventDefault(); emit(el, 'select', { item: leaf }); }
  });
  back.addEventListener('click', () => current.parent && go(current.parent));
  go(levels[0]);
  return { el, go: id => go(levels[id]), back: () => current.parent && go(current.parent) };
});

/* ----- burger ----- */
VB.register('burger', '.vb-burger', el => {
  if (!el.querySelector('.vb-burger-inner')) el.innerHTML = '<span class="vb-burger-inner"></span>';
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Menu');
  el.setAttribute('aria-expanded', el.classList.contains('vb-is-active') ? 'true' : 'false');
  const set = on => { el.classList.toggle('vb-is-active', on); el.setAttribute('aria-expanded', on ? 'true' : 'false'); };
  el.addEventListener('click', () => { if (!el.hasAttribute('data-vb-toggle')) { set(!el.classList.contains('vb-is-active')); emit(el, 'toggle', { active: el.classList.contains('vb-is-active') }); } });
  return { el, set };
});
/* keep burgers that open a modal/off-canvas in sync with it */
function syncBurgers(target, on) {
  if (!target || !target.id) return;
  const r = target.getRootNode();
  $$(`.vb-burger[data-vb-target="#${CSS.escape(target.id)}"]`, r.querySelectorAll ? r : document).forEach(b => { b.classList.toggle('vb-is-active', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
}

// ---- 03-overlays.js ----
/* ==========================================================================
   Overlays: modal, off-canvas, tooltip, notifications, alerts
   ========================================================================== */
const layers = [];   // open modals / off-canvases, topmost last
// an inline style (not a class): the page may live in a shadow root whose stylesheet can't reach <html>
const lockScroll = () => { const h = document.documentElement; if (!h.classList.contains('vb-scroll-lock')) { h.dataset.vbOverflow = h.style.overflow; h.classList.add('vb-scroll-lock'); h.style.overflow = 'hidden'; } };
const unlockScroll = () => { if (layers.length) return; const h = document.documentElement; if (h.classList.contains('vb-scroll-lock')) { h.classList.remove('vb-scroll-lock'); h.style.overflow = h.dataset.vbOverflow || ''; delete h.dataset.vbOverflow; } };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function trapFocus(container, e) {
  if (e.key !== 'Tab') return;
  const f = $$(FOCUSABLE, container).filter(x => x.offsetParent !== null || x === document.activeElement);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ----- modal ----- */
VB.register('modal', '.vb-modal', el => {
  const dialog = el.querySelector('.vb-modal-dialog');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.tabIndex = -1;
  const title = el.querySelector('.vb-modal-title');
  if (title) { if (!title.id) title.id = uid('abmt'); el.setAttribute('aria-labelledby', title.id); }
  let lastFocus = null, hideTimer = null;
  const api = {
    el,
    get isOpen() { return el.classList.contains('vb-is-open'); },
    open(trigger) {
      if (api.isOpen) return api;
      if (!emit(el, 'show', { trigger })) return api;
      clearTimeout(hideTimer);
      lastFocus = trigger || document.activeElement;
      const pv = variantOf(el), pusher = $('.vb-pusher');
      if (MODAL_PAGE_VARIANTS.includes(pv) && pusher && !pusher.contains(el)) {
        document.documentElement.style.setProperty('--vb-oc-oy', `${window.scrollY + window.innerHeight / 2 - (pusher.getBoundingClientRect().top + window.scrollY)}px`);
        document.documentElement.classList.add(`vb-md-${pv}`);
      }
      el.classList.add('vb-is-visible');
      reflow(el);
      el.classList.add('vb-is-open');
      layers.push(api);
      lockScroll();
      syncBurgers(el, true);
      setTimeout(() => { const f = $(FOCUSABLE, dialog || el); (f || el).focus({ preventScroll: true }); emit(el, 'shown'); }, 350);
      return api;
    },
    close() {
      if (!api.isOpen) return api;
      if (!emit(el, 'hide')) return api;
      el.classList.remove('vb-is-open');
      layers.splice(layers.indexOf(api), 1);
      syncBurgers(el, false);
      MODAL_PAGE_VARIANTS.forEach(v => document.documentElement.classList.remove(`vb-md-${v}`));
      hideTimer = setTimeout(() => {
        el.classList.remove('vb-is-visible');
        unlockScroll();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        emit(el, 'hidden');
      }, 480);
      return api;
    },
    toggle(trigger) { return api.isOpen ? api.close() : api.open(trigger); }
  };
  el.addEventListener('mousedown', e => { el._downOnBackdrop = e.target === el; });
  el.addEventListener('click', e => {
    if (e.target === el && el._downOnBackdrop && el.getAttribute('data-vb-backdrop') !== 'static') api.close();
    else if (e.target === el && el.getAttribute('data-vb-backdrop') === 'static' && dialog) dialog.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 250 });
  });
  el.addEventListener('keydown', e => trapFocus(el, e));
  api.isLayer = true;
  return api;
});
VB.modal = t => VB.get(t, 'modal');
toggles.modal = (trigger, target) => target && VB.modal(target).toggle(trigger);
dismissers.modal = trigger => { const m = trigger.closest('.vb-modal'); if (m) VB.modal(m).close(); };

/* ----- off-canvas ----- */
const PAGE_VARIANTS = ['push', 'reveal', 'scale-down', 'rotate-pusher', 'open-door', 'perspective', 'slide-along', 'reverse-slide', 'rotate-out',
  'delayed-rotate', 'perspective-down', 'perspective-top', 'perspective-lay', 'perspective-left'];
const MODAL_PAGE_VARIANTS = ['push-back', 'make-room', 'slip-top'];   // these move the page (.vb-pusher) too
VB.register('offcanvas', '.vb-offcanvas', el => {
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.tabIndex = -1;
  let backdrop = null, lastFocus = null, hideTimer = null, pusherClick = null;
  const htmlEl = document.documentElement;
  const api = {
    el,
    get isOpen() { return el.classList.contains('vb-is-open'); },
    open(trigger) {
      if (api.isOpen) return api;
      if (!emit(el, 'show', { trigger })) return api;
      clearTimeout(hideTimer);
      lastFocus = trigger || document.activeElement;
      const variant = variantOf(el);
      const pusher = $('.vb-pusher');
      const pageFx = PAGE_VARIANTS.includes(variant) && pusher;
      if (pusher && pusher.contains(el)) document.body.appendChild(el);
      $$(':scope .vb-offcanvas-body > *, :scope .vb-oc-menu > li', el).forEach((c, i) => c.style.setProperty('--vb-i', i));
      if (backdrop) backdrop.remove();
      backdrop = document.createElement('div');
      backdrop.className = 'vb-offcanvas-backdrop';
      backdrop.addEventListener('click', () => api.close());
      el.after(backdrop);   // next to the panel: same root, same stylesheet
      if (pageFx) {
        const end = el.getAttribute('data-vb-placement') === 'end';
        htmlEl.style.setProperty('--vb-oc-w', `${el.offsetWidth}px`);
        htmlEl.style.setProperty('--vb-oc-dir', end ? -1 : 1);
        htmlEl.style.setProperty('--vb-oc-oy', `${window.scrollY + window.innerHeight / 2 - (pusher.getBoundingClientRect().top + window.scrollY)}px`);
        htmlEl.classList.add('vb-oc-active', `vb-oc-${variant}`);
        if (variant === 'reveal') {
          pusherClick = e => { e.preventDefault(); e.stopPropagation(); api.close(); };
          pusher.addEventListener('click', pusherClick, true);
        }
      }
      reflow(el);
      el.classList.add('vb-is-open');
      backdrop.classList.add('vb-is-open');
      layers.push(api);
      lockScroll();
      syncBurgers(el, true);
      setTimeout(() => { const f = $(FOCUSABLE, el); (f || el).focus({ preventScroll: true }); emit(el, 'shown'); }, 400);
      return api;
    },
    close() {
      if (!api.isOpen) return api;
      if (!emit(el, 'hide')) return api;
      el.classList.remove('vb-is-open');
      if (backdrop) backdrop.classList.remove('vb-is-open');
      layers.splice(layers.indexOf(api), 1);
      syncBurgers(el, false);
      Array.from(htmlEl.classList).filter(c => c.startsWith('vb-oc-')).forEach(c => htmlEl.classList.remove(c));
      const pusher = $('.vb-pusher');
      if (pusher && pusherClick) { pusher.removeEventListener('click', pusherClick, true); pusherClick = null; }
      const bd = backdrop; backdrop = null;
      hideTimer = setTimeout(() => {
        if (bd) bd.remove();
        unlockScroll();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        emit(el, 'hidden');
      }, 550);
      return api;
    },
    toggle(trigger) { return api.isOpen ? api.close() : api.open(trigger); }
  };
  el.addEventListener('keydown', e => trapFocus(el, e));
  return api;
});
VB.offcanvas = t => VB.get(t, 'offcanvas');
toggles.offcanvas = (trigger, target) => target && VB.offcanvas(target).toggle(trigger);
dismissers.offcanvas = trigger => { const o = trigger.closest('.vb-offcanvas'); if (o) VB.offcanvas(o).close(); };
escapes.push(() => {
  const top = layers[layers.length - 1];
  if (!top) return false;
  if (top.el.getAttribute('data-vb-backdrop') === 'static') return true;
  top.close();
  return true;
});

/* ----- tooltip (one floating element, driven by data-vb-tooltip on any element) ----- */
let tipEl = null, tipFor = null, tipHide = null, tipShow = null;
const tips = new WeakMap();   // root -> its tooltip element
function tooltipShow(target) {
  clearTimeout(tipHide); clearTimeout(tipShow);
  const html = target.getAttribute('data-vb-tooltip-html');
  const text = target.getAttribute('data-vb-tooltip');
  if (!html && !text) return;
  if (tipEl && tipFor && tipFor !== target) tooltipHide();
  const layer = layerRoot(target);
  tipEl = tips.get(layer);
  if (!tipEl || !tipEl.isConnected) {
    tipEl = document.createElement('div');
    tipEl.className = 'vb-tooltip';
    tipEl.id = uid('abtt');
    tipEl.setAttribute('role', 'tooltip');
    layer.appendChild(tipEl);
    tips.set(layer, tipEl);
  }
  tipFor = target;
  const color = target.getAttribute('data-vb-tooltip-color') || 'dark';
  tipEl.className = 'vb-tooltip' + (color !== 'dark' ? ` vb-${color} vb-is-colored` : '');
  tipEl.setAttribute('data-vb-variant', target.getAttribute('data-vb-tooltip-variant') || 'classic');
  if (html) {
    const tpl = findIn(target, html);
    tipEl.innerHTML = '';
    if (tpl) tipEl.appendChild(tpl.content ? tpl.content.cloneNode(true) : document.createTextNode(tpl.textContent));
  } else tipEl.textContent = text;
  let place = target.getAttribute('data-vb-tooltip-placement') || 'top';
  tipEl.setAttribute('data-vb-placement', place);
  tipEl.style.transition = 'none';
  tipEl.classList.remove('vb-is-open');
  const r = target.getBoundingClientRect();
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight, gap = 10, vw = window.innerWidth, vh = window.innerHeight;
  if (place === 'top' && r.top - h - gap < 4) place = 'bottom';
  else if (place === 'bottom' && r.bottom + h + gap > vh - 4) place = 'top';
  else if (place === 'left' && r.left - w - gap < 4) place = 'right';
  else if (place === 'right' && r.right + w + gap > vw - 4) place = 'left';
  tipEl.setAttribute('data-vb-placement', place);
  let x, y;
  if (place === 'top' || place === 'bottom') { x = r.left + r.width / 2 - w / 2; y = place === 'top' ? r.top - h - gap : r.bottom + gap; }
  else { y = r.top + r.height / 2 - h / 2; x = place === 'left' ? r.left - w - gap : r.right + gap; }
  const cx = Math.max(6, Math.min(vw - w - 6, x));
  tipEl.style.setProperty('--vb-ax', `${r.left + r.width / 2 - cx}px`);
  tipEl.style.left = `${cx}px`;
  tipEl.style.top = `${Math.max(6, Math.min(vh - h - 6, y))}px`;
  reflow(tipEl);
  tipEl.style.transition = '';
  target.setAttribute('aria-describedby', tipEl.id);
  tipShow = setTimeout(() => tipEl.classList.add('vb-is-open'), 20);
}
function tooltipHide() {
  clearTimeout(tipShow);
  if (!tipEl) return;
  tipEl.classList.remove('vb-is-open');
  if (tipFor) tipFor.removeAttribute('aria-describedby');
  tipFor = null;
}
const TIP_SEL = '[data-vb-tooltip], [data-vb-tooltip-html]';
const tipTarget = e => { const t = realTarget(e); return t && t.closest ? t.closest(TIP_SEL) : null; };
// pointerover fires on every element the pointer enters, so "entered something that isn't the current
// target" is the hide signal -- this works across shadow roots, where pointerout's relatedTarget is retargeted
document.addEventListener('pointerover', e => { const t = tipTarget(e); if (t && t !== tipFor) tooltipShow(t); else if (!t && tipFor) { clearTimeout(tipHide); tipHide = setTimeout(tooltipHide, 60); } else if (t) clearTimeout(tipHide); });
document.addEventListener('pointerout', e => { if (!e.relatedTarget && tipFor) tipHide = setTimeout(tooltipHide, 60); });
// after a scroll hid it, the pointer may still be over a target without a new pointerover: re-show on the next move
document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || tipFor) return; const t = tipTarget(e); if (t) tooltipShow(t); }, { passive: true });
document.addEventListener('focusin', e => { const t = tipTarget(e); if (t) tooltipShow(t); });
document.addEventListener('focusout', e => { const t = tipTarget(e); if (t && t === tipFor) tooltipHide(); });
window.addEventListener('scroll', () => tipFor && tooltipHide(), { passive: true, capture: true });
VB.tooltip = { show: t => tooltipShow(resolve(t)), hide: tooltipHide };

/* ----- notifications ----- */
const NOTIFY_LAYOUT = { 'bar-slide': 'bar-top', 'bar-explode': 'bar-top', flip: 'attached', 'bouncy-flip': 'attached' };
const NOTIFY_ICON = { success: 'check', danger: 'x', warning: 'alert', info: 'info', primary: 'bell', secondary: 'bell', dark: 'bell', light: 'bell', accent: 'star', teal: 'info' };
VB.notify = (opts = {}) => {
  if (typeof opts === 'string') opts = { message: opts };
  const variant = opts.variant || 'scale';
  const type = opts.type || 'primary';
  const position = NOTIFY_LAYOUT[variant] || opts.position || 'top-right';
  // opts.root: an element whose root (document or shadow root) gets the notification -- default <body>
  const layer = opts.root ? layerRoot(opts.root) : document.body;
  let stack = Array.from(layer.children).find(c => c.classList.contains('vb-notify-stack') && c.getAttribute('data-vb-position') === position);  // (:scope matches nothing on a shadow root)
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'vb-notify-stack';
    stack.setAttribute('data-vb-position', position);
    stack.setAttribute('aria-live', 'polite');
    layer.appendChild(stack);
  }
  const n = document.createElement('div');
  n.className = `vb-notify vb-${type}`;
  n.setAttribute('data-vb-variant', variant);
  n.setAttribute('role', type === 'danger' ? 'alert' : 'status');
  n.style.setProperty('--vb-dir', /left/.test(position) ? -1 : /center/.test(position) ? 0 : 1);
  const timeout = opts.timeout == null ? 5000 : +opts.timeout;
  if (timeout > 0) n.style.setProperty('--vb-timeout', `${timeout}ms`);
  const icon = opts.icon === false ? '' : `<div class="vb-notify-icon"><span class="vb-i">${VB.icon(typeof opts.icon === 'string' ? opts.icon : (NOTIFY_ICON[type] || 'bell'))}</span></div>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const body = opts.html ? (opts.message || '') : esc(opts.message);
  n.innerHTML = `${icon}<div class="vb-notify-body">${opts.title ? `<strong class="vb-notify-title">${esc(opts.title)}</strong>` : ''}<div class="vb-notify-msg">${body}</div></div>`
    + (opts.closable === false ? '' : '<button type="button" class="vb-close" aria-label="Close"></button>')
    + (timeout > 0 ? `<div class="vb-notify-timer"${opts.progress === false ? ' style="opacity:0"' : ''}></div>` : '');
  stack.appendChild(n);
  reflow(n);
  n.classList.add('vb-is-in');
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    n.style.maxHeight = `${n.offsetHeight}px`;
    reflow(n);
    n.classList.add('vb-is-out');
    n.style.maxHeight = '0px'; n.style.paddingTop = '0px'; n.style.paddingBottom = '0px'; n.style.marginTop = '-.7rem';
    setTimeout(() => { n.remove(); if (!stack.children.length) stack.remove(); emit(document, 'notify-hidden'); }, 380);
  };
  const x = n.querySelector('.vb-close');
  if (x) x.addEventListener('click', close);
  const timer = n.querySelector('.vb-notify-timer');
  if (timer) timer.addEventListener('animationend', close);
  if (opts.onClick) { n.style.cursor = 'pointer'; n.addEventListener('click', e => { if (!e.target.closest('.vb-close')) opts.onClick(e, close); }); }
  return { el: n, close };
};
toggles.notify = trigger => {
  let opts = {};
  try { opts = JSON.parse(trigger.getAttribute('data-vb-notify') || '{}'); } catch (_) { opts = { message: trigger.getAttribute('data-vb-notify') }; }
  VB.notify({ ...opts, root: trigger });
};

/* ----- alerts ----- */
dismissers.alert = trigger => {
  const a = trigger.closest('.vb-alert');
  if (!a || !emit(a, 'close')) return;
  a.style.maxHeight = `${a.offsetHeight}px`;
  reflow(a);
  a.classList.add('vb-is-out');
  setTimeout(() => { a.remove(); emit(document, 'alert-closed'); }, 380);
};
dismissers.notify = trigger => { const n = trigger.closest('.vb-notify'); if (n) n.remove(); };

// ---- 04-content.js ----
/* ==========================================================================
   Content: spinners, progress, loading bar, grid reveal, cards, tables,
            accordion, page transitions, animated text
   ========================================================================== */

/* ----- spinners: add the child elements each variant needs ----- */
const SPINNER_PARTS = { dots: 3, pulse: 2, bars: 5, orbit: 8, squares: 2, wave: 5, clock: 2, ripple: 2, flip: 1, grid: 9 };
VB.register('spinner', '.vb-spinner', el => {
  const n = SPINNER_PARTS[variantOf(el)] || 0;
  if (n && !el.children.length) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.setProperty('--vb-i', i);
      if (variantOf(el) === 'grid') p.style.setProperty('--vb-d', (i % 3) + Math.floor(i / 3));
      el.appendChild(p);
    }
  }
  if (!el.hasAttribute('role')) el.setAttribute('role', 'status');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Loading');
  return { el };
});

/* ----- progress ----- */
VB.register('progress', '.vb-progress', el => {
  let bar = el.querySelector('.vb-progress-bar');
  if (!bar) { bar = document.createElement('div'); bar.className = 'vb-progress-bar'; el.appendChild(bar); }
  const v = variantOf(el);
  const dial = v === 'circle' || v === 'gauge';
  const read = () => parseFloat(el.style.getPropertyValue('--vb-value') || el.getAttribute('data-vb-value') || '0') || 0;
  const label = el.hasAttribute('data-vb-label') || dial || /^\s*\d+(\.\d+)?%\s*$/.test(bar.textContent);
  el.setAttribute('role', 'progressbar');
  el.setAttribute('aria-valuemin', '0');
  el.setAttribute('aria-valuemax', '100');
  const api = {
    el,
    set(value) {
      const val = Math.max(0, Math.min(100, +value || 0));
      el.style.setProperty('--vb-value', val);
      el.setAttribute('aria-valuenow', String(Math.round(val)));
      if (label) bar.textContent = `${Math.round(val)}%`;
      return api;
    },
    get value() { return read(); }
  };
  const target = read();
  if (el.hasAttribute('data-vb-animate') || dial) { el.style.setProperty('--vb-value', 0); nextFrame(() => api.set(target)); } else api.set(target);
  return api;
});
VB.progress = t => VB.get(t, 'progress');

/* ----- page-top loading bar ----- */
VB.loadingBar = (() => {
  let bar = null, p = 0, trickle = null;
  const set = v => { p = Math.max(p, Math.min(1, v)); if (bar) { bar.style.setProperty('--vb-p', p); bar.setAttribute('data-vb-pct', `${Math.round(p * 100)}%`); } };
  return {
    start({ variant = '', color = '', label = 'Loading', root = null } = {}) {
      if (!bar) { bar = document.createElement('div'); bar.innerHTML = '<i></i>'; (root ? layerRoot(root) : document.body).appendChild(bar); }
      bar.setAttribute('data-vb-label', label);
      bar.className = `vb-topbar${color ? ` vb-${color}` : ''}`;
      bar.setAttribute('data-vb-variant', variant);
      p = 0; set(0.08);
      clearInterval(trickle);
      trickle = setInterval(() => set(p + (0.9 - p) * 0.08), 250);
      return this;
    },
    set(v) { set(v); return this; },
    done() {
      clearInterval(trickle);
      set(1);
      const b = bar; bar = null;
      if (b) { setTimeout(() => b.classList.add('vb-is-done'), 300); setTimeout(() => b.remove(), 800); }
      return this;
    }
  };
})();

/* ----- shared IntersectionObserver: adds .vb-is-in / runs a callback once visible ----- */
const seen = new WeakMap();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { const fn = seen.get(en.target); io.unobserve(en.target); if (fn) fn(); } });
}, { threshold: 0.15 }) : null;
const whenVisible = (el, fn) => { if (!io) { fn(); return; } seen.set(el, fn); io.observe(el); };

/* ----- grid rows ----- */
VB.register('row', '.vb-row[data-vb-variant="reveal"], .vb-row[data-vb-variant="masonry"]', el => {
  if (variantOf(el) === 'masonry') {
    const m = (el.className.match(/vb-cols-(\d)/) || [])[1];
    if (m) el.style.setProperty('--vb-cols', m);
    return { el };
  }
  Array.from(el.children).forEach((c, i) => c.style.setProperty('--vb-i', i));
  whenVisible(el, () => el.classList.add('vb-is-visible'));
  return { el };
});

/* ----- cards ----- */
VB.register('card', '.vb-card[data-vb-variant="tilt"], .vb-card[data-vb-variant="flip"]', el => {
  if (variantOf(el) === 'flip') {
    el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
    el.addEventListener('click', e => { if (!e.target.closest('a, button, input')) el.classList.toggle('vb-is-flipped'); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.classList.toggle('vb-is-flipped'); } });
    return { el };
  }
  const max = parseFloat(el.getAttribute('data-vb-tilt') || '10');
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--vb-rx', `${(x - 0.5) * max * 2}deg`);
    el.style.setProperty('--vb-ry', `${(0.5 - y) * max * 2}deg`);
    el.style.setProperty('--vb-gx-pos', `${x * 100}%`);
    el.style.setProperty('--vb-gy-pos', `${y * 100}%`);
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--vb-rx', '0deg'); el.style.setProperty('--vb-ry', '0deg'); });
  return { el };
});

/* ----- tables: mobile ready. Every cell gets its column's header as data-label; when the table does not fit its box
   (it overflows, or its columns would get narrower than --vb-table-col, 5em) it becomes cards (data-vb-responsive="stack",
   the default) or scrolls sideways ("scroll", and any sticky table); "none" leaves it alone. ----- */
VB.register('table', 'table.vb-table', el => {
  const mode = () => { const m = el.getAttribute('data-vb-responsive'); return m === 'none' ? 'none' : (m === 'scroll' || el.hasAttribute('data-vb-sticky')) ? 'scroll' : 'stack'; };
  const label = () => {
    const heads = $$(':scope > thead > tr:last-child > th', el).map(th => th.textContent.trim());
    $$(':scope > :is(tbody, tfoot) > tr', el).forEach(tr => Array.from(tr.children).forEach((td, i) => { if (!td.hasAttribute('data-label') && heads[i]) td.setAttribute('data-label', heads[i]); }));
  };
  label();
  let need = 0, busy = false;
  const colMin = () => { const v = parseFloat(getComputedStyle(el).getPropertyValue('--vb-table-col')) || 5; return v * (parseFloat(getComputedStyle(el).fontSize) || 16); };
  const fit = () => {
    if (busy || !el.isConnected) return;
    const box = el.parentElement; if (!box) return;
    const m = mode(), cls = m === 'scroll' ? 'vb-is-scrolling' : 'vb-is-stacked';
    el.classList.remove(m === 'scroll' ? 'vb-is-stacked' : 'vb-is-scrolling');
    if (m === 'none') { el.classList.remove('vb-is-stacked', 'vb-is-scrolling'); return; }
    const avail = box.clientWidth - (parseFloat(getComputedStyle(box).paddingLeft) || 0) - (parseFloat(getComputedStyle(box).paddingRight) || 0);
    if (!avail) return;
    busy = true;
    if (el.classList.contains(cls)) {
      if (avail >= need) { el.classList.remove(cls); if (el.offsetWidth > avail + 1) el.classList.add(cls); }
    } else {
      const cols = Math.max(1, ...$$(':scope > :is(thead, tbody) > tr', el).map(tr => tr.children.length));
      need = Math.max(el.offsetWidth, cols * colMin());
      if (el.offsetWidth > avail + 1 || (m === 'stack' && avail < cols * colMin())) el.classList.add(cls);
    }
    busy = false;
  };
  if (window.ResizeObserver && el.parentElement) { const ro = new ResizeObserver(() => requestAnimationFrame(fit)); ro.observe(el.parentElement); }
  new MutationObserver(() => { label(); need = 0; requestAnimationFrame(fit); }).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-vb-responsive', 'data-vb-variant'] });
  requestAnimationFrame(fit);
  return { el, fit };
});

/* ----- accordion ----- */
VB.register('accordion', '.vb-accordion', el => {
  const items = $$(':scope > .vb-accordion-item', el);
  items.forEach(item => {
    const head = item.querySelector(':scope > .vb-accordion-header');
    const body = item.querySelector(':scope > .vb-accordion-body');
    if (!head || !body) return;
    if (body.children.length !== 1 || body.childNodes.length !== 1) {
      const inner = document.createElement('div');
      while (body.firstChild) inner.appendChild(body.firstChild);
      body.appendChild(inner);
    }
    if (!body.id) body.id = uid('abacc');
    if (head.tagName === 'BUTTON' && !head.type) head.type = 'button';
    head.setAttribute('aria-controls', body.id);
    head.setAttribute('aria-expanded', item.classList.contains('vb-is-open') ? 'true' : 'false');
    body.setAttribute('role', 'region');
    head.addEventListener('click', () => api.toggle(items.indexOf(item)));
  });
  const api = {
    el,
    toggle(i, force) {
      const item = items[i];
      if (!item) return;
      const on = force == null ? !item.classList.contains('vb-is-open') : !!force;
      if (on && !el.hasAttribute('data-vb-multiple')) items.forEach(o => { if (o !== item) { o.classList.remove('vb-is-open'); const h = o.querySelector('.vb-accordion-header'); if (h) h.setAttribute('aria-expanded', 'false'); } });
      item.classList.toggle('vb-is-open', on);
      const h = item.querySelector('.vb-accordion-header');
      if (h) h.setAttribute('aria-expanded', on ? 'true' : 'false');
      emit(el, on ? 'show' : 'hide', { index: i, item });
    }
  };
  return api;
});

/* ----- page transitions ----- */
VB.register('pages', '.vb-pages', el => {
  const pages = $$(':scope > .vb-page', el);
  let cur = Math.max(0, pages.findIndex(p => p.classList.contains('vb-is-current')));
  pages.forEach((p, i) => p.classList.toggle('vb-is-current', i === cur));
  let busy = false, dots = null;
  if (el.hasAttribute('data-vb-dots')) {
    dots = document.createElement('div');
    dots.className = 'vb-pages-dots';
    pages.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Page ${i + 1}`); b.addEventListener('click', () => api.go(i)); dots.appendChild(b); });
    el.after(dots);
  }
  const paint = () => { if (dots) Array.from(dots.children).forEach((b, i) => b.classList.toggle('vb-is-active', i === cur)); };
  paint();
  const api = {
    el,
    get index() { return cur; },
    go(to) {
      if (busy || pages.length < 2) return api;
      let n = to === 'next' ? cur + 1 : to === 'prev' ? cur - 1 : +to;
      const dir = to === 'prev' || (typeof to === 'number' && n < cur) ? -1 : 1;
      n = (n + pages.length) % pages.length;
      if (n === cur) return api;
      busy = true;
      const out = pages[cur], inn = pages[n];
      el.style.setProperty('--vb-d', dir);
      out.classList.add('vb-is-out');
      inn.classList.add('vb-is-in');
      let left = 2;
      const finish = () => {
        if (--left > 0) return;
        clearTimeout(guard);
        out.classList.remove('vb-is-out', 'vb-is-current');
        inn.classList.remove('vb-is-in');
        inn.classList.add('vb-is-current');
        out.removeEventListener('animationend', onOut); inn.removeEventListener('animationend', onIn);
        busy = false;
        emit(el, 'page', { index: n });
      };
      const onOut = e => { if (e.target === out) finish(); };
      const onIn = e => { if (e.target === inn) finish(); };
      out.addEventListener('animationend', onOut);
      inn.addEventListener('animationend', onIn);
      const guard = setTimeout(() => { left = 1; finish(); }, 1600);
      cur = n;
      paint();
      return api;
    }
  };
  const auto = parseInt(el.getAttribute('data-vb-autoplay') || '0', 10);
  if (auto > 0) { let t = setInterval(() => (el.isConnected ? api.go('next') : clearInterval(t)), Math.max(1500, auto)); }
  return api;
});
VB.pages = t => VB.get(t, 'pages');
toggles.page = (trigger, target) => {
  const t = target || trigger.closest('.vb-pages');
  if (t) VB.pages(t).go(trigger.getAttribute('data-vb-go') || 'next');
};

/* ----- animated text ----- */
const SPLIT_TEXT = ['rise', 'drop', 'flip', 'zoom', 'blur', 'wave', 'typewriter', 'scramble'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?';
VB.register('text', '.vb-text', el => {
  const v = variantOf(el);
  el.setAttribute('data-vb-text', el.textContent.replace(/\s+/g, ' ').trim());
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('data-vb-text'));
  const count = SPLIT_TEXT.includes(v) ? splitChars(el) : 0;
  if (count) $$('.vb-word', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  const chars = () => $$('.vb-ch', el);
  let timers = [];
  const clear = () => { timers.forEach(t => clearInterval(t) || clearTimeout(t)); timers = []; };
  const play = () => {
    clear();
    el.classList.add('vb-is-in');
    if (v === 'typewriter') {
      const cs = chars(); cs.forEach(c => c.classList.remove('vb-is-typed'));
      let i = 0;
      timers.push(setInterval(() => { if (i < cs.length) cs[i++].classList.add('vb-is-typed'); else clear(); }, 60));
    } else if (v === 'scramble') {
      chars().forEach((c, i) => {
        const real = c.textContent;
        if (!real.trim()) return;
        c.classList.add('vb-is-scrambling');
        let n = 0;
        const iv = setInterval(() => {
          if (++n > 6 + i * 1.2) { clearInterval(iv); c.textContent = real; c.classList.remove('vb-is-scrambling'); }
          else c.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }, 45);
        timers.push(iv);
      });
    }
  };
  const reset = () => { clear(); el.classList.remove('vb-is-in'); if (v === 'typewriter') chars().forEach(c => c.classList.remove('vb-is-typed')); };
  const trigger = el.getAttribute('data-vb-trigger') || 'view';
  if (trigger === 'hover') { el.addEventListener('pointerenter', play); el.addEventListener('pointerleave', reset); }
  else if (trigger === 'load') nextFrame(play);
  else if (trigger === 'loop') {
    // its own timer: play()/reset() clear `timers`, which must not cancel the next cycle
    let loopT = null;
    const cycle = () => { clearTimeout(loopT); if (!el.isConnected) return; reset(); nextFrame(play); loopT = setTimeout(cycle, Math.max(3200, count * 70 + 2200)); };
    whenVisible(el, cycle);
  } else whenVisible(el, play);
  return { el, play, reset };
});

/* ----- tables, round 2: column / cross hover and rotated headers ----- */
VB.register('table-more', 'table.vb-table:is([data-vb-hover="column"], [data-vb-hover="cross"], [data-vb-head="rotated"])', el => {
  if (el.getAttribute('data-vb-head') === 'rotated') {
    $$(':scope > thead > tr > th', el).forEach((th, i) => {
      if (i && !th.querySelector(':scope > .vb-th-rot')) { const s = document.createElement('span'); s.className = 'vb-th-rot'; while (th.firstChild) s.appendChild(th.firstChild); th.appendChild(s); }
    });
  }
  const clear = () => $$('.vb-is-col', el).forEach(c => c.classList.remove('vb-is-col'));
  el.addEventListener('pointerover', e => {
    if (!/^(column|cross)$/.test(el.getAttribute('data-vb-hover') || '')) return;
    const cell = realTarget(e).closest('td, th');
    if (!cell || !el.contains(cell) || cell.closest('table') !== el) return;
    clear();
    const i = cell.cellIndex;
    $$(':scope > :is(thead, tbody, tfoot) > tr', el).forEach(tr => { const c = tr.cells[i]; if (c) c.classList.add('vb-is-col'); });
  });
  el.addEventListener('pointerleave', clear);
  return { el };
});

// ---- 05-more.js ----
/* ==========================================================================
   Round 2: extra behaviour for the round-2 variants, and the new components
   (data table, pagination, navbar, chips). Registered after round 1, so on the
   same element these run second.
   ========================================================================== */

/* ----- buttons: icon, letters, click effects, SVG distortions ----- */
const LETTER_BTNS = ['letters-drop', 'letters-flip'];
let distortSeq = 0;
function distortFilter(el, kind) {
  // one <svg><filter> per button, in the button's own root (filters are looked up there)
  const id = `vb-distort-${++distortSeq}`;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const noise = kind === 'static';
  svg.innerHTML = `<filter id="${id}" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="${noise ? 'fractalNoise' : 'turbulence'}" baseFrequency="0 0" numOctaves="${noise ? 2 : 1}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${noise ? 14 : 22}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  el.appendChild(svg);
  const turb = svg.querySelector('feTurbulence');
  let raf = 0, t0 = 0;
  const run = now => {
    const k = Math.min(1, (now - t0) / 600);
    const f = noise ? (k < 1 ? 0.6 * (1 - k) : 0) : (k < 1 ? 0.04 * Math.sin(k * Math.PI) : 0);
    turb.setAttribute('baseFrequency', noise ? `${f} ${f}` : `${f} ${f * 1.6}`);
    if (k < 1) raf = requestAnimationFrame(run); else { el.style.filter = ''; }
  };
  el.addEventListener('pointerenter', () => { cancelAnimationFrame(raf); el.style.filter = `url(#${id})`; t0 = performance.now(); raf = requestAnimationFrame(run); });
}
VB.register('btn2', '.vb-btn', el => {
  const v = variantOf(el);
  const label = el.querySelector(':scope > .vb-btn-label');
  const iconName = el.getAttribute('data-vb-icon');
  if (iconName && VB.icons[iconName] && !el.querySelector(':scope > .vb-btn-icon')) {
    const ic = document.createElement('span');
    ic.className = 'vb-btn-icon';
    ic.setAttribute('aria-hidden', 'true');
    ic.innerHTML = VB.icon(iconName);
    el.appendChild(ic);
  }
  if (LETTER_BTNS.includes(v) && label && !label.querySelector('.vb-ch')) splitChars(label);
  if (/^click-/.test(v)) el.addEventListener('click', () => { el.classList.remove('vb-is-clicked'); reflow(el); el.classList.add('vb-is-clicked'); setTimeout(() => el.classList.remove('vb-is-clicked'), 900); });
  if (v === 'liquid' || v === 'static') distortFilter(el, v);
  return { el };
});

/* ----- fields: icon, a copy of the label text for the label-swapping variants ----- */
const FIELD_ICON_DEFAULT = { 'icon-panel': 'user', 'icon-divider': 'mail', 'icon-push': 'edit', 'circle-flood': 'search' };
VB.register('field2', '.vb-field', el => {
  const v = variantOf(el);
  const label = el.querySelector('.vb-field-label');
  const text = el.querySelector('.vb-field-text');
  if (label && text) label.setAttribute('data-vb-text', text.textContent.trim());
  const name = el.getAttribute('data-vb-icon') || FIELD_ICON_DEFAULT[v];
  if (name && VB.icons[name] && !el.querySelector('.vb-field-icon')) {
    const ic = document.createElement('span');
    ic.className = 'vb-field-icon';
    ic.setAttribute('aria-hidden', 'true');
    ic.innerHTML = VB.icon(name);
    el.appendChild(ic);
  }
  return { el };
});

/* ----- links: letters for letters-turn ----- */
VB.register('link2', '.vb-link[data-vb-variant="letters-turn"]', el => {
  const t = el.querySelector('.vb-link-text');
  if (t && !t.querySelector('.vb-ch')) splitChars(t);
  return { el };
});

/* ----- animated text: stroke-draw becomes SVG text whose outline is drawn ----- */
VB.register('text2', '.vb-text[data-vb-variant="stroke-draw"]', el => {
  if (el.querySelector('.vb-text-svg')) return { el };
  const txt = el.getAttribute('data-vb-text') || el.textContent.trim();
  const cs = getComputedStyle(el);
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'vb-text-svg');
  svg.setAttribute('aria-hidden', 'true');
  const t = document.createElementNS(SVGNS, 'text');
  t.textContent = txt;
  t.setAttribute('x', '0'); t.setAttribute('y', '0');
  t.setAttribute('dominant-baseline', 'hanging');
  t.style.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  t.style.letterSpacing = cs.letterSpacing;
  svg.appendChild(t);
  el.textContent = '';
  el.appendChild(svg);
  const fit = () => {
    try {
      const b = t.getBBox();
      if (!b.width) return;
      svg.setAttribute('viewBox', `${b.x - 2} ${b.y - 2} ${b.width + 4} ${b.height + 4}`);
      svg.setAttribute('width', b.width + 4);
      svg.setAttribute('height', b.height + 4);
      el.style.setProperty('--vb-len', Math.ceil((b.width + b.height) * 3));
    } catch (_) { /* not rendered yet */ }
  };
  fit();
  requestAnimationFrame(fit);
  return { el };
});

/* ----- dropdowns: scatter positions, inline height ----- */
VB.register('dropdown2', '.vb-dropdown', el => {
  const v = variantOf(el);
  const items = $$('.vb-dropdown-item', el);
  if (v === 'scatter') items.forEach(it => {
    const r = () => (Math.random() * 2 - 1);
    it.style.setProperty('--vb-sx', `${r() * 30}px`); it.style.setProperty('--vb-sr', `${r() * 25}deg`);
    it.style.setProperty('--vb-sx2', `${r() * 6}px`); it.style.setProperty('--vb-sr2', `${r() * 4}deg`);
  });
  if (v === 'inline') el.style.setProperty('--vb-n', $$(':scope > .vb-dropdown-menu > li', el).length || 1);
  return { el };
});

/* ----- pagination ----- */
function pageList(total, cur) {
  const set = [1, total, cur - 1, cur, cur + 1].filter((p, i, a) => p >= 1 && p <= total && a.indexOf(p) === i).sort((a, b) => a - b);
  const out = [];
  set.forEach((p, i) => { if (i && p - set[i - 1] > 1) out.push(0); out.push(p); });
  return out;
}
VB.register('pagination', '.vb-pagination', el => {
  const ink = document.createElement('span');
  ink.className = 'vb-pagination-ink';
  let total = parseInt(el.getAttribute('data-vb-pages') || '0', 10);
  let cur = parseInt(el.getAttribute('data-vb-current') || '1', 10);
  const moveInk = () => {
    const a = el.querySelector('.vb-page-link.vb-is-active');
    if (!a) return;
    ink.style.width = `${a.offsetWidth}px`; ink.style.height = `${a.offsetHeight}px`;
    ink.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  };
  const draw = () => {
    const b = (label, p, cls = '', aria = '') => `<button type="button" class="vb-page-link ${cls}" data-vb-p="${p}" ${aria}>${label}</button>`;
    el.innerHTML = b('&lsaquo;', cur - 1, `vb-page-nav${cur <= 1 ? ' vb-is-disabled' : ''}`, 'aria-label="Previous page"')
      + pageList(total, cur).map(p => (p ? b(String(p), p, p === cur ? 'vb-is-active' : '', p === cur ? 'aria-current="page"' : '') : '<span class="vb-page-link vb-page-gap">&hellip;</span>')).join('')
      + b('&rsaquo;', cur + 1, `vb-page-nav${cur >= total ? ' vb-is-disabled' : ''}`, 'aria-label="Next page"');
    el.appendChild(ink);
    requestAnimationFrame(moveInk);
  };
  const go = p => {
    p = Math.max(1, Math.min(total || p, p));
    if (p === cur && total) return;
    cur = p;
    if (total) draw();
    else { el.querySelectorAll('.vb-page-link').forEach(a => a.classList.toggle('vb-is-active', +a.getAttribute('data-vb-p') === p || a.textContent.trim() === String(p))); moveInk(); }
    emit(el, 'page', { page: cur });
  };
  el.setAttribute('role', 'navigation');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Pages');
  if (total) draw(); else { el.appendChild(ink); requestAnimationFrame(moveInk); }
  el.addEventListener('click', e => {
    const a = e.target.closest('.vb-page-link');
    if (!a || a.classList.contains('vb-page-gap') || a.classList.contains('vb-is-disabled')) return;
    if (a.getAttribute('href') === '#' || a.tagName === 'BUTTON') e.preventDefault();
    const p = parseInt(a.getAttribute('data-vb-p') || a.textContent, 10);
    if (Number.isFinite(p)) go(p);
  });
  return {
    el, go, get page() { return cur; },
    /* redraw for a new page count / current page, without firing vb:page (the data table drives it this way) */
    update(n, c = cur) { total = Math.max(1, n | 0); cur = Math.max(1, Math.min(total, c | 0)); el.setAttribute('data-vb-pages', total); draw(); }
  };
});

/* ----- data table ----- */
const cellText = td => (td ? (td.getAttribute('data-vb-value') ?? td.textContent).trim() : '');
const asNumber = s => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return /\d/.test(s) && Number.isFinite(n) ? n : null; };
VB.register('datatable', 'table.vb-table[data-vb-datatable]', table => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-dt';
  table.classList.forEach(c => { if (/^vb-(primary|secondary|success|danger|warning|info|light|dark|accent|teal|xs|sm|lg|xl)$/.test(c)) wrap.classList.add(c); });
  const bar = document.createElement('div');
  bar.className = 'vb-dt-bar';
  const box = document.createElement('div');
  box.className = 'vb-dt-wrap';
  const foot = document.createElement('div');
  foot.className = 'vb-dt-foot';
  table.before(wrap);
  box.appendChild(table);
  wrap.append(bar, box, foot);
  const searchable = table.getAttribute('data-vb-search') !== 'false';
  const sizes = [5, 10, 25, 50];
  let size = parseInt(table.getAttribute('data-vb-page-size') || '10', 10) || 10;
  let page = 1, q = '', sortCol = -1, sortDir = 1;
  const tbody = table.tBodies[0] || table.appendChild(document.createElement('tbody'));
  let rows = Array.from(tbody.rows);
  const heads = Array.from(table.tHead ? table.tHead.rows[0].cells : []);
  const selectable = table.hasAttribute('data-vb-select');
  let search = null;
  if (searchable) {
    const s = document.createElement('label');
    s.className = 'vb-dt-search';
    s.innerHTML = `<span class="vb-i">${VB.icon('search')}</span><input type="search" placeholder="${table.getAttribute('data-vb-search-placeholder') || 'Search...'}" aria-label="Search the table">`;
    search = s.querySelector('input');
    search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); page = 1; render(); });
    bar.appendChild(s);
  }
  const grow = document.createElement('span'); grow.className = 'vb-dt-grow';
  const sizeSel = document.createElement('select');
  sizeSel.className = 'vb-dt-size';
  sizeSel.setAttribute('aria-label', 'Rows per page');
  sizes.concat(sizes.includes(size) ? [] : [size]).sort((a, b) => a - b).forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = `${n} / page`; if (n === size) o.selected = true; sizeSel.appendChild(o); });
  sizeSel.addEventListener('change', () => { size = +sizeSel.value; page = 1; render(); });
  bar.append(grow, sizeSel);
  const info = document.createElement('span'); info.className = 'vb-dt-info';
  const pager = document.createElement('nav');
  pager.className = 'vb-pagination';
  pager.setAttribute('data-vb-variant', table.getAttribute('data-vb-pager') || 'pills');
  pager.setAttribute('data-vb-pages', '1');
  foot.append(info, pager);
  if (selectable && table.tHead) {
    const th = document.createElement('th'); th.className = 'vb-dt-tick';
    th.innerHTML = '<label class="vb-check vb-sm"><input class="vb-check-input" type="checkbox" aria-label="Select all"></label>';
    table.tHead.rows[0].prepend(th);
    th.querySelector('input').addEventListener('change', e => { visible().forEach(r => setSel(r, e.target.checked)); emitSel(); });
  }
  const setSel = (r, on) => { r.classList.toggle('vb-is-selected', on); const cb = r.querySelector('.vb-dt-tick input'); if (cb) cb.checked = on; };
  const emitSel = () => emit(table, 'select', { rows: rows.filter(r => r.classList.contains('vb-is-selected')) });
  const prepRow = r => {
    if (selectable && !r.querySelector('.vb-dt-tick')) {
      const td = document.createElement('td'); td.className = 'vb-dt-tick';
      td.innerHTML = '<label class="vb-check vb-sm"><input class="vb-check-input" type="checkbox" aria-label="Select row"></label>';
      r.prepend(td);
      td.querySelector('input').addEventListener('change', e => { setSel(r, e.target.checked); emitSel(); });
    }
  };
  rows.forEach(prepRow);
  heads.forEach((th, i) => {
    if (th.hasAttribute('data-vb-nosort')) return;
    th.setAttribute('data-vb-sort', '');
    th.tabIndex = 0;
    const sort = () => { sortDir = sortCol === i ? -sortDir : 1; sortCol = i; render(); };
    th.addEventListener('click', sort);
    th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sort(); } });
  });
  const offset = selectable ? 1 : 0;
  const visible = () => {
    let list = rows.filter(r => !q || r.textContent.toLowerCase().includes(q));
    if (sortCol >= 0) {
      list = list.slice().sort((a, b) => {
        const x = cellText(a.cells[sortCol + offset]), y = cellText(b.cells[sortCol + offset]);
        const nx = asNumber(x), ny = asNumber(y);
        return (nx !== null && ny !== null ? nx - ny : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' })) * sortDir;
      });
    }
    return list;
  };
  const cols = () => (table.tHead ? table.tHead.rows[0].cells.length : (rows[0] ? rows[0].cells.length : 1));
  function render() {
    const list = visible();
    const pages = Math.max(1, Math.ceil(list.length / size));
    page = Math.min(page, pages);
    const shown = list.slice((page - 1) * size, page * size);
    tbody.textContent = '';
    if (!shown.length) {
      const tr = document.createElement('tr'); tr.className = 'vb-dt-empty';
      const td = document.createElement('td'); td.colSpan = cols(); td.textContent = table.getAttribute('data-vb-empty') || 'No matching rows';
      tr.appendChild(td); tbody.appendChild(tr);
    }
    shown.forEach((r, i) => { r.classList.remove('vb-dt-row-in'); reflow(r); r.style.setProperty('--vb-i', i); r.classList.add('vb-dt-row-in'); tbody.appendChild(r); });
    heads.forEach((th, i) => { if (th.hasAttribute('data-vb-sort')) th.setAttribute('aria-sort', i === sortCol ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'); });
    const from = list.length ? (page - 1) * size + 1 : 0;
    info.textContent = `${from}-${Math.min(page * size, list.length)} of ${list.length}${q ? ` (filtered from ${rows.length})` : ''}`;
    VB.get(pager, 'pagination').update(pages, page);
    emit(table, 'render', { page, pages, total: list.length });
  }
  pager.addEventListener('vb:page', e => { e.stopPropagation(); page = e.detail.page; render(); });
  const api = {
    el: table,
    refresh() { rows = Array.from(tbody.rows).filter(r => !r.classList.contains('vb-dt-empty')).concat(rows.filter(r => !r.isConnected)); render(); },
    /* rows: arrays of cell values (or {html}); columns: header labels (optional) */
    setRows(data, columns) {
      if (columns && table.tHead) { /* headers are fixed after init: only the cell data is replaced */ }
      rows = data.map(cells => { const tr = document.createElement('tr'); cells.forEach(c => { const td = document.createElement('td'); if (c && typeof c === 'object' && 'html' in c) td.innerHTML = c.html; else td.textContent = c ?? ''; tr.appendChild(td); }); prepRow(tr); return tr; });
      page = 1; render();
    },
    go(p) { page = p; render(); },
    get selected() { return rows.filter(r => r.classList.contains('vb-is-selected')); }
  };
  render();
  return api;
});
VB.datatable = (t, opts) => { const el = resolve(t); if (!el) return null; el.setAttribute('data-vb-datatable', ''); const api = VB.get(el, 'datatable'); if (opts && opts.rows) api.setRows(opts.rows); return api; };

/* ----- navbar: the burger folds the menu on small screens ----- */
VB.register('navbar', '.vb-navbar', el => {
  const t = el.querySelector('.vb-navbar-toggle');
  if (t) t.addEventListener('click', () => { const o = el.classList.toggle('vb-is-open'); t.classList.toggle('vb-is-active', o); t.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  return { el };
});

/* ----- chips ----- */
VB.register('chip', '.vb-chip', el => {
  const x = el.querySelector('.vb-chip-close');
  if (x) x.addEventListener('click', e => {
    e.stopPropagation();
    if (!emit(el, 'remove')) return;
    el.classList.add('vb-is-out');
    setTimeout(() => el.remove(), 260);
  });
  return { el };
});

// ---- 06-forms-more.js ----
/* ==========================================================================
   Forms, part 2: number stepper, field options (types, counter, reveal, clear, caret, validation)
   ========================================================================== */

/* ----- number stepper ----- */
VB.register('number', '.vb-number', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  input.classList.add('vb-number-input');
  if (input.type !== 'number') input.type = 'number';
  const btn = dir => {
    let b = el.querySelector(`.vb-number-btn[data-vb-step="${dir}"]`);
    if (!b) {
      b = document.createElement('button');
      b.className = 'vb-number-btn';
      b.setAttribute('data-vb-step', dir);
      if (dir === 'down') input.before(b); else input.after(b);
    }
    b.type = 'button';
    if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', dir === 'down' ? 'Decrease' : 'Increase');
    b.tabIndex = -1;  // the arrow keys on the input do the same; keep the tab order short
    return b;
  };
  const down = btn('down'), up = btn('up');
  const num = v => (v === '' || v == null || isNaN(+v) ? null : +v);
  const sync = () => {
    const v = num(input.value), min = num(input.min), max = num(input.max), off = input.disabled || input.readOnly;
    down.disabled = off || (min !== null && v !== null && v <= min);
    up.disabled = off || (max !== null && v !== null && v >= max);
  };
  let rollT;
  const roll = cls => {
    el.classList.remove('vb-is-up', 'vb-is-down'); reflow(el); el.classList.add(cls);
    clearTimeout(rollT); rollT = setTimeout(() => el.classList.remove(cls), 320);
  };
  const step = dir => {
    if (input.disabled || input.readOnly) return false;
    const before = input.value;
    try { if (dir > 0) input.stepUp(); else input.stepDown(); }
    catch (_) { const s = num(input.step) || 1; input.value = String((num(input.value) || 0) + dir * s); }
    if (input.value === before) return false;
    roll(dir > 0 ? 'vb-is-up' : 'vb-is-down');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    sync();
    return true;
  };
  /* press and hold: one step, a pause, then faster and faster */
  let holdT;
  const stop = () => { clearTimeout(holdT); holdT = null; };
  const hold = (dir, delay) => { if (!step(dir)) { stop(); return; } holdT = setTimeout(() => hold(dir, Math.max(40, delay * .8)), delay); };
  /* the press ends on the window: a button that hits its limit is disabled and gets no pointerup */
  let pressed = false, startValue = '';
  const release = () => {
    if (!pressed) return;
    pressed = false; stop();
    window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release);
    if (input.value !== startValue) input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  [[down, -1], [up, 1]].forEach(([b, dir]) => {
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault(); input.focus({ preventScroll: true });
      release(); pressed = true; startValue = input.value;
      window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
      hold(dir, 380);
    });
    b.addEventListener('pointerleave', release);
    b.addEventListener('click', e => { if (e.detail === 0) { step(dir); input.dispatchEvent(new Event('change', { bubbles: true })); } });  // keyboard "click"
  });
  let last = input.value;
  input.addEventListener('input', () => { const a = num(last), b = num(input.value); if (a !== null && b !== null && a !== b && !el.classList.contains('vb-is-up') && !el.classList.contains('vb-is-down')) roll(b > a ? 'vb-is-up' : 'vb-is-down'); last = input.value; sync(); });
  input.addEventListener('change', () => { el.classList.toggle('vb-is-invalid', !input.checkValidity()); sync(); });
  sync();
  return { el, input, stepUp: () => step(1), stepDown: () => step(-1), sync };
});

/* ----- field options (called by the field component in 01-forms.js) ----- */
const RAISED_TYPES = /^(date|time|datetime-local|month|week|color|file|range)$/;
function fieldExtras(el, input) {
  const isSelect = input.tagName === 'SELECT';
  if (isSelect || RAISED_TYPES.test(input.type)) el.classList.add('vb-has-placeholder');
  /* buttons / caret over the right end of the input */
  const acts = [];
  const addAct = (name, iconName, label, onClick) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vb-field-action'; b.setAttribute('data-vb-act', name);
    b.setAttribute('aria-label', label); b.innerHTML = `<i class="vb-i" data-vb-i="${iconName}"></i>`;
    b.querySelector('.vb-i').innerHTML = VB.icon(iconName);
    b.addEventListener('click', onClick);
    acts.push(b); return b;
  };
  if (el.hasAttribute('data-vb-clear') && !isSelect) {
    addAct('clear', 'x', 'Clear', () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); input.focus(); });
  }
  if (el.hasAttribute('data-vb-reveal') && input.type === 'password') {
    const b = addAct('reveal', 'eye', 'Show password', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
      b.style.color = show ? 'var(--vb-c)' : '';
    });
    b.setAttribute('aria-pressed', 'false');
  }
  if (isSelect) { const c = document.createElement('span'); c.className = 'vb-field-caret'; c.setAttribute('aria-hidden', 'true'); acts.push(c); }
  if (acts.length) {
    const box = document.createElement('span');
    box.className = 'vb-field-actions';
    acts.forEach(a => box.appendChild(a));
    el.appendChild(box);
    el.classList.add('vb-has-actions');
    el.style.setProperty('--vb-acts', acts.length);
    const place = () => { box.style.top = `${input.offsetTop}px`; box.style.height = `${input.offsetHeight}px`; };
    place();
    if (window.ResizeObserver) new ResizeObserver(place).observe(input);
  }
  /* help + counter in one footer line */
  const foot = () => {
    let f = el.querySelector(':scope > .vb-field-foot');
    if (!f) {
      f = document.createElement('span'); f.className = 'vb-field-foot';
      const h = el.querySelector(':scope > .vb-field-help');
      if (h) h.before(f), f.appendChild(h); else el.appendChild(f);
    }
    return f;
  };
  if (el.hasAttribute('data-vb-counter')) {
    const max = +input.getAttribute('maxlength') || +el.getAttribute('data-vb-counter') || 0;
    const c = document.createElement('span');
    c.className = 'vb-field-counter';
    c.setAttribute('aria-live', 'polite');
    foot().appendChild(c);
    const count = () => { const n = input.value.length; c.textContent = max ? `${n} / ${max}` : String(n); c.classList.toggle('vb-is-full', !!max && n >= max); };
    input.addEventListener('input', count);
    count();
  }
  /* validation: native constraints -> .vb-is-valid / .vb-is-invalid + message */
  const form = input.form;
  if (el.hasAttribute('data-vb-validate') || (form && form.hasAttribute('data-vb-validate'))) {
    let touched = false;
    const help = () => {
      let h = el.querySelector('.vb-field-help');
      if (!h) { h = document.createElement('span'); h.className = 'vb-field-help'; (el.querySelector(':scope > .vb-field-foot') || el).prepend(h); }
      return h;
    };
    const plainHelp = (el.querySelector('.vb-field-help') || {}).textContent || '';
    const check = () => {
      if (!touched) return true;
      const ok = input.checkValidity();
      el.classList.toggle('vb-is-valid', ok && input.value !== '');
      el.classList.toggle('vb-is-invalid', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      const msg = ok ? (input.value !== '' && el.getAttribute('data-vb-valid')) || plainHelp : (el.getAttribute('data-vb-invalid') || input.validationMessage);
      if (msg || el.querySelector('.vb-field-help')) help().textContent = msg;
      return ok;
    };
    input.addEventListener('blur', () => { touched = true; check(); });
    input.addEventListener('input', check);
    input.addEventListener('change', () => { touched = true; check(); });
    if (form && !form._abValidate) {
      form._abValidate = true;
      form.noValidate = true;
      form.addEventListener('submit', e => {
        let first = null;
        $$('.vb-field', form).forEach(f => { const m = VB.get(f, 'field'); if (m && m.validate && !m.validate() && !first) first = m.input; });
        $$('.vb-number input', form).forEach(i => { if (!i.checkValidity()) { i.closest('.vb-number').classList.add('vb-is-invalid'); if (!first) first = i; } });
        if (first) { e.preventDefault(); e.stopImmediatePropagation(); first.focus(); emit(form, 'invalid', { field: first }); }
      });
    }
    return { validate: () => { touched = true; return check(); } };
  }
  return { validate: () => input.checkValidity() };
}

// ---- 07-more-components.js ----
/* ==========================================================================
   More components: range, rating, popover, collapse, chips input, drop zone, floating action
   button, autocomplete, lightbox, scrollspy, motion
   ========================================================================== */

/* ----- range ----- */
VB.register('range', '.vb-range', el => {
  const input = el.querySelector('input[type="range"]');
  if (!input) return { el };
  let out = el.querySelector('.vb-range-value');
  if (!out) { out = document.createElement('output'); out.className = 'vb-range-value'; out.innerHTML = '<span></span>'; el.appendChild(out); }
  const txt = out.firstElementChild || out;
  const ticks = el.getAttribute('data-vb-ticks');
  if (ticks) el.style.setProperty('--vb-ticks', ticks);
  else if (input.step && input.step !== 'any') { const n = ((+input.max || 100) - (+input.min || 0)) / +input.step; if (n > 0 && n <= 40) el.style.setProperty('--vb-ticks', n); }
  let moveT;
  const sync = moving => {
    const min = +input.min || 0, max = input.max === '' ? 100 : +input.max;
    el.style.setProperty('--vb-p', max > min ? (input.value - min) / (max - min) : 0);
    txt.textContent = input.value;
    if (moving) { el.classList.add('vb-is-moving'); clearTimeout(moveT); moveT = setTimeout(() => el.classList.remove('vb-is-moving'), 900); }
  };
  input.addEventListener('input', () => sync(true));
  sync(false);
  return { el, input, sync };
});

/* ----- rating ----- */
const RATE_ICON = { stars: 'star', hearts: 'heart' };
VB.register('rating', '.vb-rating', el => {
  const max = +el.getAttribute('data-vb-max') || 5;
  const ro = el.hasAttribute('data-vb-readonly');
  const icon = RATE_ICON[variantOf(el) || 'stars'];
  let value = +el.getAttribute('data-vb-value') || 0;
  let hidden = el.querySelector('input[type="hidden"]');
  if (!hidden && el.getAttribute('data-vb-name')) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = el.getAttribute('data-vb-name'); el.appendChild(hidden); }
  el.setAttribute('role', ro ? 'img' : 'radiogroup');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Rating');
  const items = [];
  for (let i = 1; i <= max; i++) {
    const b = document.createElement(ro ? 'span' : 'button');
    b.className = 'vb-rating-item';
    if (!ro) { b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${i} of ${max}`); }
    if (icon) b.innerHTML = VB.icon(icon);
    el.insertBefore(b, hidden || null);
    items.push(b);
  }
  const paint = (n, hot) => items.forEach((b, k) => { b.classList.toggle('vb-is-on', k < value); b.classList.toggle('vb-is-hot', hot && k < n && k >= value); });
  const set = (n, silent) => {
    value = Math.max(0, Math.min(max, n));
    el.setAttribute('data-vb-value', value);
    if (hidden) hidden.value = value;
    items.forEach((b, k) => { if (!ro) { b.setAttribute('aria-checked', k === value - 1 ? 'true' : 'false'); b.tabIndex = (value ? k === value - 1 : k === 0) ? 0 : -1; } });
    paint(0, false);
    if (!silent) { const b = items[value - 1]; if (b) { b.classList.remove('vb-is-pop'); reflow(b); b.classList.add('vb-is-pop'); } emit(el, 'rate', { value }); }
  };
  if (ro) el.setAttribute('aria-label', `${el.getAttribute('aria-label')}: ${value} of ${max}`);
  else items.forEach((b, k) => {
    b.addEventListener('pointerenter', () => paint(k + 1, true));
    b.addEventListener('click', () => set(value === k + 1 && el.hasAttribute('data-vb-clearable') ? 0 : k + 1));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); set(Math.max(1, (value || 0) + d)); items[value - 1].focus(); }
    });
  });
  el.addEventListener('pointerleave', () => paint(0, false));
  set(value, true);
  return { el, set: n => set(n), get value() { return value; } };
});

/* ----- popover ----- */
const openPops = new Set();
function popoverFor(trigger) {
  const m = store.get(trigger) || {};
  if (m.popover) return m.popover;
  const pop = document.createElement('div');
  pop.className = 'vb-popover';
  pop.id = uid('abpop');
  pop.setAttribute('role', 'dialog');
  ['data-vb-variant'].forEach(a => trigger.hasAttribute(a) && pop.setAttribute(a, trigger.getAttribute(a)));
  COLORS.forEach(c => trigger.classList.contains(`vb-${c}`) && pop.classList.add(`vb-${c}`));
  const title = trigger.getAttribute('data-vb-title');
  if (title) { const t = document.createElement('div'); t.className = 'vb-popover-title'; t.textContent = title; pop.appendChild(t); }
  const body = document.createElement('div');
  body.className = 'vb-popover-body';
  const sel = trigger.getAttribute('data-vb-target');
  const tpl = sel && findIn(trigger, sel);
  if (tpl) body.appendChild(tpl.content ? tpl.content.cloneNode(true) : tpl.cloneNode(true));
  else body.textContent = trigger.getAttribute('data-vb-content') || '';
  pop.appendChild(body);
  layerRoot(trigger).appendChild(pop);
  const api = {
    el: pop,
    open() {
      openPops.forEach(p => p !== api && p.close());
      let place = trigger.getAttribute('data-vb-placement') || 'top';
      pop.style.transition = 'none'; pop.classList.remove('vb-is-open');
      const r = trigger.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, g = 12, vw = innerWidth, vh = innerHeight;
      if (place === 'top' && r.top - h - g < 4) place = 'bottom'; else if (place === 'bottom' && r.bottom + h + g > vh - 4) place = 'top';
      else if (place === 'left' && r.left - w - g < 4) place = 'right'; else if (place === 'right' && r.right + w + g > vw - 4) place = 'left';
      let x, y;
      if (place === 'top' || place === 'bottom') { x = r.left + r.width / 2 - w / 2; y = place === 'top' ? r.top - h - g : r.bottom + g; }
      else { y = r.top + r.height / 2 - h / 2; x = place === 'left' ? r.left - w - g : r.right + g; }
      const cx = Math.max(6, Math.min(vw - w - 6, x)), cy = Math.max(6, Math.min(vh - h - 6, y));
      pop.setAttribute('data-vb-placement', place);
      pop.style.left = `${cx}px`; pop.style.top = `${cy}px`;
      pop.style.setProperty('--vb-ax', `${r.left + r.width / 2 - cx}px`);
      pop.style.setProperty('--vb-ay', `${r.top + r.height / 2 - cy}px`);
      pop.style.setProperty('--vb-po', { top: `${r.left + r.width / 2 - cx}px 100%`, bottom: `${r.left + r.width / 2 - cx}px 0`, left: '100% 50%', right: '0 50%' }[place]);
      reflow(pop); pop.style.transition = '';
      pop.classList.add('vb-is-open');
      trigger.setAttribute('aria-expanded', 'true');
      trigger.setAttribute('aria-controls', pop.id);
      openPops.add(api);
      emit(trigger, 'popover', { open: true });
    },
    close() { pop.classList.remove('vb-is-open'); trigger.setAttribute('aria-expanded', 'false'); openPops.delete(api); },
    toggle() { if (pop.classList.contains('vb-is-open')) api.close(); else api.open(); }
  };
  m.popover = api; store.set(trigger, m);
  return api;
}
toggles.popover = trigger => popoverFor(trigger).toggle();
VB.popover = t => popoverFor(resolve(t));
outside.push((e, t) => openPops.forEach(p => { if (!p.el.contains(t) && !(t.closest && t.closest('[data-vb-toggle="popover"]'))) p.close(); }));
escapes.push(() => { if (!openPops.size) return false; openPops.forEach(p => p.close()); return true; });
window.addEventListener('scroll', () => openPops.forEach(p => p.close()), { passive: true, capture: true });

/* ----- collapse ----- */
function collapseApi(el) {
  const m = store.get(el) || {};
  if (m.collapse) return m.collapse;
  const api = {
    el,
    get isOpen() { return el.classList.contains('vb-is-open'); },
    open() { if (api.isOpen) return; el.classList.add('vb-is-moving', 'vb-is-open'); el.style.height = '0px'; reflow(el); el.style.height = `${el.scrollHeight}px`; done(); },
    close() { if (!api.isOpen) return; el.style.height = `${el.scrollHeight}px`; el.classList.add('vb-is-moving'); reflow(el); el.classList.remove('vb-is-open'); el.style.height = '0px'; done(); },
    toggle() { if (api.isOpen) api.close(); else api.open(); }
  };
  let t;
  const done = () => {
    clearTimeout(t);
    t = setTimeout(() => { el.classList.remove('vb-is-moving'); el.style.height = ''; }, 380);
    $$(`[data-vb-toggle="collapse"]`, el.getRootNode()).forEach(b => { const s = b.getAttribute('data-vb-target') || b.getAttribute('href'); if (s && findIn(b, s) === el) b.setAttribute('aria-expanded', api.isOpen ? 'true' : 'false'); });
    emit(el, api.isOpen ? 'show' : 'hide');
  };
  m.collapse = api; store.set(el, m);
  return api;
}
toggles.collapse = (trigger, target) => target && collapseApi(target).toggle();
VB.collapse = t => collapseApi(resolve(t));

/* ----- chips input ----- */
VB.register('chips', '.vb-chips', el => {
  let input = el.querySelector('.vb-chips-input');
  if (!input) { input = document.createElement('input'); input.className = 'vb-chips-input'; el.appendChild(input); }
  const name = el.getAttribute('data-vb-name');
  let hidden = name ? el.querySelector(`input[type="hidden"][name="${CSS.escape(name)}"]`) : null;
  if (name && !hidden) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  const look = variantOf(el) || 'soft';
  const values = () => $$(':scope > .vb-chip', el).map(c => c.getAttribute('data-vb-value'));
  const save = () => { if (hidden) hidden.value = values().join(','); };
  const add = (text, silent) => {
    const v = text.trim();
    if (!v || values().includes(v)) return false;
    const c = document.createElement('span');
    c.className = 'vb-chip'; c.setAttribute('data-vb-variant', look); c.setAttribute('data-vb-value', v);
    c.innerHTML = `<span></span><button type="button" class="vb-chip-close" aria-label="Remove"></button>`;
    c.firstChild.textContent = v;
    c.lastChild.setAttribute('aria-label', `Remove ${v}`);
    c.addEventListener('vb:remove', () => setTimeout(() => { save(); emit(el, 'change', { values: values() }); }, 280));
    input.before(c);
    save();
    if (!silent) emit(el, 'change', { values: values() });
    return true;
  };
  (el.getAttribute('data-vb-value') || '').split(',').forEach(v => add(v, true));
  input.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ',') && input.value.trim()) { e.preventDefault(); add(input.value); input.value = ''; return; }
    if (e.key === 'Enter') { e.preventDefault(); return; }
    const last = el.querySelector(':scope > .vb-chip:last-of-type');
    if (e.key === 'Backspace' && !input.value && last) {
      if (last.classList.contains('vb-is-doomed')) { last.remove(); save(); emit(el, 'change', { values: values() }); }
      else last.classList.add('vb-is-doomed');
    } else if (last) last.classList.remove('vb-is-doomed');
  });
  input.addEventListener('blur', () => { if (input.value.trim()) { add(input.value); input.value = ''; } });
  el.addEventListener('click', e => { if (e.target === el) input.focus(); });
  return { el, add: v => add(v), get values() { return values(); } };
});

/* ----- drop zone ----- */
const fmtSize = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
VB.register('dropzone', '.vb-dropzone', el => {
  const input = el.querySelector('input[type="file"]');
  if (!input) return { el };
  if (!el.querySelector('.vb-dropzone-icon')) el.insertAdjacentHTML('afterbegin', `<span class="vb-dropzone-icon" aria-hidden="true">${VB.icon('upload')}</span>`);
  const icon = el.querySelector('.vb-dropzone-icon > svg');
  if (icon) { icon.style.width = '1em'; icon.style.height = '1em'; icon.setAttribute('fill', 'none'); icon.setAttribute('stroke', 'currentColor'); icon.setAttribute('stroke-width', '2'); }
  let list = el.nextElementSibling && el.nextElementSibling.classList.contains('vb-dropzone-list') ? el.nextElementSibling : null;
  if (!list) { list = document.createElement('ul'); list.className = 'vb-dropzone-list'; el.after(list); }
  const render = () => {
    list.innerHTML = '';
    Array.from(input.files || []).forEach((f, i) => {
      const li = document.createElement('li');
      li.className = 'vb-dropzone-file';
      li.innerHTML = `<i class="vb-i">${VB.icon('copy')}</i><span></span><small>${fmtSize(f.size)}</small><button type="button" class="vb-chip-close" aria-label="Remove"></button>`;
      li.querySelector('span').textContent = f.name;
      li.querySelector('button').addEventListener('click', () => {
        const dt = new DataTransfer();
        Array.from(input.files).forEach((g, k) => k !== i && dt.items.add(g));
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      list.appendChild(li);
    });
  };
  input.addEventListener('change', render);
  let depth = 0;
  el.addEventListener('dragenter', e => { e.preventDefault(); depth++; el.classList.add('vb-is-over'); });
  el.addEventListener('dragover', e => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
  el.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; el.classList.remove('vb-is-over'); } });
  el.addEventListener('drop', e => {
    e.preventDefault(); depth = 0; el.classList.remove('vb-is-over');
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    const dt = new DataTransfer();
    if (input.multiple) Array.from(input.files || []).forEach(f => dt.items.add(f));
    Array.from(e.dataTransfer.files).slice(0, input.multiple ? undefined : 1).forEach(f => dt.items.add(f));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  render();
  return { el, input };
});

/* ----- floating action button ----- */
VB.register('fab', '.vb-fab', el => {
  const btn = el.querySelector('.vb-fab-btn');
  if (!btn) return { el };
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  $$('.vb-fab-action', el).forEach((a, i) => a.style.setProperty('--vb-i', i));
  const set = on => {
    if (on && variantOf(el) === 'radial') {   // fan away from the nearest edges
      const r = btn.getBoundingClientRect(), room = r.height * 2.2;
      const toLeft = r.left + r.width / 2 >= document.documentElement.clientWidth / 2, up = r.top >= room;
      el.style.setProperty('--vb-fab-a0', up ? '-90deg' : '90deg');
      el.style.setProperty('--vb-fab-dir', (toLeft ? 1 : -1) * (up ? 1 : -1));
    }
    el.classList.toggle('vb-is-open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  };
  btn.addEventListener('click', () => set(!el.classList.contains('vb-is-open')));
  if (el.hasAttribute('data-vb-hover')) { el.addEventListener('pointerenter', () => set(true)); el.addEventListener('pointerleave', () => set(false)); }
  outside.push((e, t) => { if (!el.contains(t)) set(false); });
  escapes.push(() => { if (!el.classList.contains('vb-is-open')) return false; set(false); btn.focus(); return true; });
  return { el, open: () => set(true), close: () => set(false) };
});

/* ----- autocomplete (on a field) ----- */
VB.register('autocomplete', '.vb-field[data-vb-autocomplete]', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  let opts = (el.getAttribute('data-vb-autocomplete') || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!opts.length && input.list) opts = Array.from(input.list.options).map(o => o.value);
  input.removeAttribute('list');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  const panel = document.createElement('ul');
  panel.className = 'vb-ac-panel'; panel.id = uid('abac'); panel.setAttribute('role', 'listbox');
  input.setAttribute('aria-controls', panel.id);
  el.appendChild(panel);
  let shown = [], focus = -1;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const close = () => { el.classList.remove('vb-is-suggesting'); input.setAttribute('aria-expanded', 'false'); focus = -1; };
  const pick = v => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); close(); emit(el, 'select', { value: v }); };
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    shown = (q ? opts.filter(o => o.toLowerCase().includes(q)) : opts).slice(0, 50);
    panel.innerHTML = shown.length ? shown.map((o, i) => {
      const k = o.toLowerCase().indexOf(q);
      const label = q && k >= 0 ? `${esc(o.slice(0, k))}<mark>${esc(o.slice(k, k + q.length))}</mark>${esc(o.slice(k + q.length))}` : esc(o);
      return `<li class="vb-ac-item${i === focus ? ' vb-is-focus' : ''}" role="option" data-i="${i}">${label}</li>`;
    }).join('') : `<li class="vb-ac-empty">${esc(el.getAttribute('data-vb-empty') || 'No matches')}</li>`;
    el.classList.add('vb-is-suggesting'); input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('input', () => { focus = -1; draw(); });
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', e => {
    if (!el.classList.contains('vb-is-suggesting')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); focus = (focus + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length); draw(); const f = panel.children[focus]; if (f) f.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && focus >= 0 && shown[focus]) { e.preventDefault(); pick(shown[focus]); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
  panel.addEventListener('pointerdown', e => { const li = e.target.closest('.vb-ac-item'); if (li) { e.preventDefault(); pick(shown[+li.getAttribute('data-i')]); } });
  return { el, setOptions: o => { opts = o; } };
});

/* ----- lightbox ----- */
const LB_ICONS = { x: '<path d="M6 6l12 12M18 6L6 18"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>' };
VB.register('lightbox', '[data-vb-lightbox]', host => {
  const items = () => $$('img', host).map(img => ({ img, src: (img.closest('a[href]') || {}).href || img.currentSrc || img.src, cap: img.alt || '' }));
  host.addEventListener('click', e => {
    const img = e.target.closest && e.target.closest('img');
    if (!img || !host.contains(img) || host.closest('[data-vb-inert]')) return;
    e.preventDefault();
    const list = items();
    open(list, list.findIndex(x => x.img === img));
  });
  function open(list, i) {
    const anim = host.getAttribute('data-vb-lightbox') || 'zoom';
    const lb = document.createElement('div');
    lb.className = 'vb-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.tabIndex = -1;
    const btn = (cls, ico, label) => `<button type="button" class="vb-lb-btn ${cls}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${LB_ICONS[ico]}</svg></button>`;
    lb.innerHTML = `<img class="vb-lb-img" alt=""><div class="vb-lb-cap"></div><div class="vb-lb-count"></div>${btn('vb-lb-close', 'x', 'Close')}${list.length > 1 ? btn('vb-lb-prev', 'prev', 'Previous') + btn('vb-lb-next', 'next', 'Next') : ''}`;
    const big = lb.querySelector('.vb-lb-img'), cap = lb.querySelector('.vb-lb-cap'), count = lb.querySelector('.vb-lb-count');
    const show = (k, first) => {
      i = (k + list.length) % list.length;
      const it = list[i];
      big.src = it.src; big.alt = it.cap; cap.textContent = it.cap; count.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : '';
      lb.classList.remove('vb-is-zoomed');
      if (first && anim === 'zoom') {
        const r = it.img.getBoundingClientRect();
        big.style.transition = 'none'; big.style.opacity = '0';
        const go = () => {
          const b = big.getBoundingClientRect();
          if (b.width) big.style.transform = `translate(${r.left + r.width / 2 - (b.left + b.width / 2)}px, ${r.top + r.height / 2 - (b.top + b.height / 2)}px) scale(${r.width / b.width})`;
          big.style.opacity = '1'; reflow(big); big.style.transition = ''; big.style.transform = '';
        };
        if (big.complete && big.naturalWidth) requestAnimationFrame(go); else big.addEventListener('load', go, { once: true });
      }
    };
    const close = () => { lb.classList.remove('vb-is-open'); document.removeEventListener('keydown', key, true); setTimeout(() => lb.remove(), 300); if (list[i]) list[i].img.focus && list[i].img.focus({ preventScroll: true }); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); };
    lb.addEventListener('click', e => {
      if (e.target.closest('.vb-lb-close') || e.target === lb) close();
      else if (e.target.closest('.vb-lb-prev')) show(i - 1);
      else if (e.target.closest('.vb-lb-next')) show(i + 1);
      else if (e.target === big) lb.classList.toggle('vb-is-zoomed');
    });
    document.addEventListener('keydown', key, true);
    layerRoot(host).appendChild(lb);
    show(i, true);
    nextFrame(() => { lb.classList.add('vb-is-open'); lb.focus({ preventScroll: true }); });
  }
  return { el: host };
});

/* ----- scrollspy: data-vb-spy on a nav; its links' #hashes are watched while the page scrolls ----- */
VB.register('scrollspy', '[data-vb-spy]', nav => {
  const links = $$('a[href^="#"]', nav).filter(a => a.getAttribute('href').length > 1);
  const pairs = links.map(a => [a, findIn(nav, a.getAttribute('href'))]).filter(p => p[1]);
  if (!pairs.length || !('IntersectionObserver' in window)) return { el: nav };
  const visible = new Map();
  const setActive = a => {
    if (!a || a.classList.contains('vb-is-active')) return;
    links.forEach(x => { x.classList.toggle('vb-is-active', x === a); if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    nav.dispatchEvent(new PointerEvent('pointerleave'));  // a nav's moving indicator returns to the (new) active link
    emit(nav, 'spy', { link: a });
  };
  const obs = new IntersectionObserver(entries => {
    entries.forEach(en => visible.set(en.target, en.isIntersecting ? en.intersectionRatio : 0));
    const best = pairs.filter(p => visible.get(p[1]) > 0).sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top)[0];
    if (best) setActive(best[0]);
  }, { rootMargin: nav.getAttribute('data-vb-spy-margin') || '-20% 0px -55% 0px', threshold: [0, .25, .5, 1] });
  pairs.forEach(p => obs.observe(p[1]));
  return { el: nav };
});

/* ----- motion ----- */
const MOTION_IN = /^(fade-in|zoom-in|slide-in|flip-in|rotate-in|speed-in|roll-in|back-in|drop-in)/;
VB.register('motion', '[data-vb-motion]', el => {
  const on = el.getAttribute('data-vb-motion-on') || 'scroll';
  const run = () => { el.classList.remove('vb-motion-wait', 'vb-motion-go'); reflow(el); el.classList.add('vb-motion-go'); };
  if (!el.hasAttribute('data-vb-motion-loop')) el.addEventListener('animationend', e => { if (e.target === el && (on === 'hover' || on === 'click')) el.classList.remove('vb-motion-go'); });
  if (MOTION_IN.test(el.getAttribute('data-vb-motion')) && (on === 'scroll' || on === 'load')) el.classList.add('vb-motion-wait');
  if (on === 'load') nextFrame(run);
  else if (on === 'hover') el.addEventListener('pointerenter', run);
  else if (on === 'click') el.addEventListener('click', run);
  else whenVisible(el, run);
  return { el, play: run };
});

// ---- 08-radios.js ----
/* ==========================================================================
   Radio groups (.vb-radios)
     VB.get(group, 'radios').select(2)   choose an option by index (fires the input's change + vb:change)
     .index / .value                     the current choice
     .refresh()                          re-read the options after changing them (or the inputs) in code
   Event: vb:change { index, value, input } on the group.
   The travelling variants share ONE dot that the script moves between the circles:
     glide / tunnel  CSS transition of the dot's transform (tunnel also clips it to the circles)
     hop / worm      Web Animations (jumps through every circle in between / stretches and catches up)
     segment         the dot is a pill sized to the chosen option
   ========================================================================== */
const RADIO_INK = ['glide', 'tunnel', 'hop', 'worm', 'segment'];
const RADIO_SVG = { check: 'M27 52 L44 68 L74 33', draw: 'M50 5 a45 45 0 1 1 0 90 a45 45 0 1 1 0 -90' };
const reducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/* position of el's border box inside host's padding box, from layout offsets (never from an animated, transformed box) */
function offsetIn(el, host) {
  let x = 0, y = 0;
  for (let n = el; n && n !== host; n = n.offsetParent) {
    x += n.offsetLeft; y += n.offsetTop;
    const p = n.offsetParent;
    if (p && p !== host) { x += p.clientLeft; y += p.clientTop; }
  }
  return { x, y };
}

VB.register('radios', '.vb-radios', el => {
  const v = variantOf(el) || 'dot';
  if (!el.hasAttribute('role')) el.setAttribute('role', 'radiogroup');
  let items = [];
  const build = () => {
    items = $$('.vb-radio', el).map(lab => {
      const input = lab.querySelector('input[type="radio"]');
      if (!input) return null;
      input.classList.add('vb-radio-input');
      let box = lab.querySelector('.vb-radio-box');
      if (!box) {
        box = document.createElement('span');
        box.className = 'vb-radio-box';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = '<span class="vb-radio-dot"></span>';
        input.after(box);
      }
      if (!lab.querySelector('.vb-radio-label')) {
        const loose = Array.from(lab.childNodes).filter(n => n !== input && n !== box && (n.nodeType === 1 || n.textContent.trim()));
        if (loose.length) { const s = document.createElement('span'); s.className = 'vb-radio-label'; loose.forEach(n => s.appendChild(n)); lab.appendChild(s); }
      }
      if (RADIO_SVG[v] && !box.querySelector('svg')) box.appendChild(svgWith([RADIO_SVG[v]]));
      return { lab, input, box, dot: box.querySelector('.vb-radio-dot') || box };
    }).filter(Boolean);
  };
  build();

  /* the shared dot */
  const mode = RADIO_INK.includes(v) ? v : null;
  let ink = null, dot = null;
  if (mode) {
    ink = document.createElement('span');
    ink.className = 'vb-radios-ink';
    ink.setAttribute('aria-hidden', 'true');
    dot = document.createElement('i');
    dot.className = 'vb-radios-dot';
    ink.appendChild(dot);
    el.appendChild(ink);
    el.classList.add('vb-has-ink');
  }
  /* centre + dot size of an option's circle (or the option's whole box for the segment pill) */
  const geo = it => {
    if (mode === 'segment') { const o = offsetIn(it.lab, el); return { x: o.x, y: o.y, w: it.lab.offsetWidth, h: it.lab.offsetHeight }; }
    const o = offsetIn(it.box, el);
    const d = it.dot.offsetWidth || it.box.clientWidth * .45;
    return { x: o.x + it.box.offsetWidth / 2, y: o.y + it.box.offsetHeight / 2, w: d, h: d, r: it.box.clientWidth / 2 };
  };
  const at = g => `translate(${g.x - g.w / 2}px, ${g.y - g.h / 2}px)`;
  const stop = () => { if (dot && dot.getAnimations) dot.getAnimations().forEach(a => a.cancel()); };
  function place(i, jump) {
    if (!ink) return;
    if (i < 0 || !items[i]) { ink.classList.remove('vb-is-placed'); return; }
    const g = geo(items[i]);
    if (jump) dot.style.transition = 'none';
    dot.style.width = `${g.w}px`;
    dot.style.height = `${g.h}px`;
    dot.style.transformOrigin = '';
    dot.style.transform = mode === 'segment' ? `translate(${g.x}px, ${g.y}px)` : at(g);
    if (jump) { reflow(dot); dot.style.transition = ''; }
    ink.classList.add('vb-is-placed');
  }
  /* tunnel: the ink layer only shows through the inside of the circles */
  function clip() {
    if (mode !== 'tunnel' || !items.length) return;
    const d = items.map(it => { const g = geo(it), r = g.r; return `M${g.x - r} ${g.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }).join('');
    ink.style.clipPath = `path('${d}')`;
  }
  let moveTimer = 0;
  function hop(from, to) {
    const step = to > from ? 1 : -1, pts = [];
    for (let i = from; i !== to + step; i += step) pts.push(geo(items[i]));
    const n = pts.length - 1, lift = Math.max(pts[0].w * 2.4, 16), frames = [];
    const T = (p, dy, sx, sy) => `translate(${p.x - p.w / 2}px, ${p.y - p.w / 2 - dy}px) scale(${sx}, ${sy})`;
    frames.push({ transform: T(pts[0], 0, 1, 1), offset: 0, easing: 'ease-out' });
    for (let k = 1; k <= n; k++) {
      const a = pts[k - 1], b = pts[k];
      frames.push({ transform: T({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.w }, lift, .85, 1.15), offset: (k - .5) / n, easing: 'ease-in' });
      frames.push({ transform: T(b, 0, 1.3, .7), offset: (k - .16) / n, easing: 'ease-out' });
      frames.push({ transform: T(b, 0, 1, 1), offset: k / n, easing: 'ease-out' });
    }
    return dot.animate(frames, { duration: Math.min(1400, n * 300) });
  }
  function worm(a, b) {
    const d = a.w, len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const T = (p, w) => ({ transform: `translate(${p.x - d / 2}px, ${p.y - d / 2}px) rotate(${ang}deg)`, width: `${w}px` });
    dot.style.transformOrigin = `${d / 2}px 50%`;
    const anim = dot.animate([{ ...T(a, d), offset: 0, easing: 'cubic-bezier(.6, 0, .4, 1)' }, { ...T(a, len + d), offset: .5, easing: 'cubic-bezier(.6, 0, .4, 1)' }, { ...T(b, d), offset: 1 }], { duration: 620 });
    anim.onfinish = () => { dot.style.transformOrigin = ''; };
    return anim;
  }
  function go(next, prev) {
    if (!ink) return;
    stop();
    if (next < 0 || prev < 0 || !ink.classList.contains('vb-is-placed') || reducedMotion()) { place(next, true); return; }
    const a = geo(items[prev]), b = geo(items[next]);
    if ((mode === 'hop' || mode === 'worm') && dot.animate) {
      place(next, true);                                    // the end state; the animation plays over it
      if (mode === 'hop') hop(prev, next); else worm(a, b);
      return;
    }
    ink.classList.add('vb-is-moving');
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => ink.classList.remove('vb-is-moving'), 420);
    place(next, false);
  }

  /* selection bookkeeping + the enter / leave classes */
  let cur = items.findIndex(it => it.input.checked);
  let flagTimer = 0;
  const mark = () => items.forEach((it, i) => it.lab.classList.toggle('vb-is-checked', i === cur));
  mark();
  function sync(fire) {
    const next = items.findIndex(it => it.input.checked);
    if (next === cur) { mark(); return; }
    const prev = cur;
    cur = next;
    mark();
    items.forEach(it => it.lab.classList.remove('vb-is-picked', 'vb-was-checked'));
    reflow(el);
    if (prev >= 0 && items[prev]) items[prev].lab.classList.add('vb-was-checked');
    if (next >= 0) items[next].lab.classList.add('vb-is-picked');
    clearTimeout(flagTimer);
    flagTimer = setTimeout(() => items.forEach(it => it.lab.classList.remove('vb-is-picked', 'vb-was-checked')), 1500);
    go(next, prev);
    if (fire) emit(el, 'change', { index: next, value: next >= 0 ? items[next].input.value : null, input: next >= 0 ? items[next].input : null });
  }
  el.addEventListener('change', e => { if (e.target && e.target.classList && e.target.classList.contains('vb-radio-input')) sync(true); });
  const form = el.closest('form');
  if (form) form.addEventListener('reset', () => setTimeout(() => sync(true)));
  const relayout = () => {
    if (mode === 'segment') el.classList.toggle('vb-is-wrapped', items.some(it => it.lab.offsetTop !== items[0].lab.offsetTop));
    clip(); stop(); place(cur, true);
  };
  requestAnimationFrame(relayout);
  if (window.ResizeObserver && ink) new ResizeObserver(relayout).observe(el);
  if (ink && document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  return {
    el,
    get index() { return cur; },
    get value() { return cur >= 0 ? items[cur].input.value : null; },
    select(i) {
      const it = items[i];
      if (!it || it.input.disabled) return;
      it.input.checked = true;
      it.input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    refresh() { build(); sync(false); mark(); relayout(); }
  };
});

// ---- 99-boot.js ----
/* ----- start: initialise everything once the DOM is ready ----- */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
