/*! Variants Bootstrap v1.2.0 | MIT License | https://github.com/conete/Variants_Bootstrap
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
VB.version = '1.2.0';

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
   Forms: buttons, progress buttons, fields, checks, select, search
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
  bounce: ['M20 52 L42 73 L82 27'],
  pen: ['M12 36 C20 50 28 64 38 80 C52 56 68 30 92 4']   // top left -> bottom centre -> top right, like a hand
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
/* pen: a pen draws the tick slowly, the way a hand does (blue ink on a white box); the pen follows the stroke */
function penCheck(box, input) {
  const svg = box.querySelector('svg'), path = svg && svg.querySelector('path');
  if (!path || svg.querySelector('.vb-check-pen')) return;
  const pen = document.createElementNS(SVGNS, 'g');
  pen.setAttribute('class', 'vb-check-pen');
  pen.innerHTML = '<path d="M0 0 L3 -11 L23 -31 L31 -23 L11 -3 Z"/><path d="M0 0 L3 -11 L11 -3 Z" class="vb-check-nib"/>';
  svg.appendChild(pen);
  const len = path.getTotalLength ? path.getTotalLength() : 0;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let raf = 0;
  input.addEventListener('change', () => {
    cancelAnimationFrame(raf);
    if (!input.checked || !len || reducedMotion()) { pen.style.opacity = '0'; return; }
    const t0 = performance.now(), dur = 900;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), pt = path.getPointAtLength(len * ease(k));
      pen.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      pen.style.opacity = k < .9 ? '1' : String((1 - k) * 10);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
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
  if (v === 'pen') penCheck(box, input);
  return { el, input };
});

/* ----- select ----- */
const openSelects = new Set();
VB.register('select', 'select.vb-select', select => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-sel';
  select.classList.forEach(c => { if (c !== 'vb-select') wrap.classList.add(c); });
  for (const a of ['data-vb-variant', 'data-vb-search', 'data-vb-anim', 'data-vb-mark', 'style', 'title']) if (select.hasAttribute(a)) wrap.setAttribute(a, select.getAttribute(a));
  const multi = select.multiple;
  if (multi) { wrap.classList.add('vb-is-multi'); wrap.setAttribute('aria-multiselectable', 'true'); }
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
  if (variantOf(wrap) === 'floating') {   /* the label: a <label for>, the aria-label or the placeholder option */
    const fl = document.createElement('span'); fl.className = 'vb-sel-label';
    const ph = select.options[0] && select.options[0].value === '' ? select.options[0].textContent : '';
    fl.textContent = (lab && lab.textContent.trim()) || ph || select.getAttribute('aria-label') || '';
    toggle.prepend(fl);
  }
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
      const ic = opt.getAttribute('data-vb-icon');
      if (ic) { const i = document.createElement('i'); i.className = 'vb-i vb-sel-icon'; i.innerHTML = VB.icon(ic) || ''; li.appendChild(i); }
      const desc = opt.getAttribute('data-vb-desc');
      if (desc) { const t = document.createElement('span'); t.className = 'vb-sel-text'; t.textContent = opt.textContent; const d = document.createElement('small'); d.textContent = desc; t.appendChild(d); li.appendChild(t); }
      else li.appendChild(document.createTextNode(opt.textContent));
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
    popSetup(panel, wrap.getAttribute('data-vb-anim'), items);
    render();
  }
  function render() {
    if (multi) {
      const picked = Array.from(select.options).filter(o => o.selected && o.value !== '');
      valueEl.textContent = '';
      valueEl.classList.toggle('vb-is-placeholder', !picked.length);
      wrap.classList.toggle('vb-has-value', !!picked.length);
      if (!picked.length) valueEl.textContent = select.getAttribute('data-vb-placeholder') || (select.options[0] && select.options[0].value === '' ? select.options[0].textContent : 'Choose...');
      picked.forEach(o => {
        const chip = document.createElement('span'); chip.className = 'vb-sel-chip'; chip.textContent = o.textContent;
        const x = document.createElement('button'); x.type = 'button'; x.className = 'vb-sel-chip-x'; x.setAttribute('aria-label', `${T('remove')} ${o.textContent}`);
        x.addEventListener('click', e => { e.stopPropagation(); o.selected = false; render(); changed(); });
        chip.appendChild(x); valueEl.appendChild(chip);
      });
      items.forEach(li => { const on = li._opt.selected; li.classList.toggle('vb-is-selected', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); });
      return;
    }
    const opt = select.options[select.selectedIndex];
    const placeholder = opt && opt.value === '' && (opt.disabled || opt.hidden);
    valueEl.textContent = opt ? opt.textContent : '';
    valueEl.classList.toggle('vb-is-placeholder', !!placeholder);
    wrap.classList.toggle('vb-has-value', !!opt && !placeholder);
    items.forEach(li => { const on = li._opt === opt && !placeholder; li.classList.toggle('vb-is-selected', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  const changed = () => { select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true })); };
  function choose(li) {
    if (li.classList.contains('vb-is-disabled')) return;
    if (multi) { li._opt.selected = !li._opt.selected; render(); changed(); li.classList.add('vb-is-picked'); setTimeout(() => li.classList.remove('vb-is-picked'), 400); return; }
    select.selectedIndex = li._opt.index;
    render();
    items.forEach(x => x.classList.toggle('vb-is-picked', x === li));
    changed();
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

// ---- 02-navigation.js ----
/* ==========================================================================
   Navigation: dropdown, tabs, nav menus, links, multi-level menu, burger
   ========================================================================== */

/* ----- pop engine (26-pop.css): one set of opening animations for dropdown menus, select lists, suggestion lists
   and menu-bar flyouts. popSetup marks the popup with data-vb-pop and numbers its items (--vb-i). ----- */
const POP_NAMES = 'fade scale flip curtain cascade stack fan elastic grow blur pointer lined scatter material swing drop wave spring unfold pop'.split(' ');
function popSetup(popup, name, items) {
  if (!popup) return;
  if (!name || !POP_NAMES.includes(name)) { popup.removeAttribute('data-vb-pop'); return; }
  popup.setAttribute('data-vb-pop', name);
  (items || []).forEach((it, i) => {
    it.style.setProperty('--vb-i', i);
    if (name === 'scatter' && !it.style.getPropertyValue('--vb-sx')) {
      const r = () => Math.random() * 2 - 1;
      it.style.setProperty('--vb-sx', `${(r() * 30).toFixed(1)}px`); it.style.setProperty('--vb-sr', `${(r() * 25).toFixed(1)}deg`);
      it.style.setProperty('--vb-sx2', `${(r() * 6).toFixed(1)}px`); it.style.setProperty('--vb-sr2', `${(r() * 4).toFixed(1)}deg`);
    }
  });
}
VB.pop = { names: POP_NAMES, setup: popSetup };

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
  const parts = $$('.vb-dropdown-item, .vb-dropdown-divider, .vb-dropdown-header', menu);
  parts.forEach((it, i) => it.style.setProperty('--vb-i', i));
  if (!menu.hasAttribute('data-vb-pop')) popSetup(menu, el.getAttribute('data-vb-anim') || variantOf(el), parts);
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
  if (el.getAttribute('data-vb-layout') === 'horizontal') return menuBar(el, rootList);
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

/* the horizontal layout: a menu bar whose sub-lists are flyouts (pop engine), hover or click; a burger below 768px */
function menuBar(el, rootList) {
  const anim = el.getAttribute('data-vb-anim') || 'cascade';
  const hoverable = () => window.matchMedia && matchMedia('(hover: hover) and (min-width: 768px)').matches;
  rootList.setAttribute('role', 'menubar');
  const subs = [];
  $$('li', rootList).forEach(li => {
    const link = li.querySelector(':scope > a, :scope > button'), sub = li.querySelector(':scope > ul');
    if (link) link.setAttribute('role', 'menuitem');
    if (!sub || !link) return;
    li.classList.add('vb-has-sub');
    sub.classList.add('vb-mlmenu-sub'); sub.setAttribute('role', 'menu');
    link.setAttribute('aria-haspopup', 'true'); link.setAttribute('aria-expanded', 'false');
    popSetup(sub, anim, $$(':scope > li > a, :scope > li > button', sub));
    subs.push(li);
  });
  const burger = document.createElement('button');
  burger.type = 'button'; burger.className = 'vb-burger vb-mlmenu-burger'; burger.setAttribute('data-vb-variant', 'spin'); burger.setAttribute('aria-label', el.getAttribute('data-vb-title') || 'Menu');
  el.insertBefore(burger, rootList);
  burger.addEventListener('click', () => { const on = el.classList.toggle('vb-is-expanded'); setTimeout(() => { burger.classList.toggle('vb-is-active', on); burger.setAttribute('aria-expanded', String(on)); }); });   // after the burger's own toggle
  const timers = new WeakMap();
  const set = (li, on) => {
    clearTimeout(timers.get(li));
    if (li.classList.contains('vb-is-open') === on) return;
    if (on) Array.from(li.parentElement.children).forEach(x => x !== li && set(x, false));
    else $$('.vb-is-open', li).forEach(x => set(x, false));
    li.classList.toggle('vb-is-open', on);
    const link = li.querySelector(':scope > a, :scope > button');
    if (link) link.setAttribute('aria-expanded', String(on));
    if (on && hoverable()) {   /* flyouts that would leave the screen open to the other side */
      const sub = li.querySelector(':scope > .vb-mlmenu-sub');
      sub.classList.remove('vb-is-flipped');
      const r = sub.getBoundingClientRect();
      if (r.left + sub.offsetWidth > document.documentElement.clientWidth - 6) sub.classList.add('vb-is-flipped');
    }
    emit(el, on ? 'show' : 'hide', { item: li });
  };
  subs.forEach(li => {
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && hoverable()) { clearTimeout(timers.get(li)); timers.set(li, setTimeout(() => set(li, true), 60)); } });
    li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hoverable()) { clearTimeout(timers.get(li)); timers.set(li, setTimeout(() => set(li, false), 220)); } });
    li.querySelector(':scope > a, :scope > button').addEventListener('click', e => { e.preventDefault(); set(li, !li.classList.contains('vb-is-open')); });
  });
  el.addEventListener('click', e => {
    const leaf = e.target.closest('a, button');
    if (!leaf || leaf === burger || leaf.parentElement.classList.contains('vb-has-sub')) return;
    if (leaf.getAttribute('href') === '#') e.preventDefault();
    $$('.vb-is-active', rootList).forEach(x => x.classList.remove('vb-is-active'));
    const top = leaf.closest('.vb-mlmenu > ul > li'); if (top) top.classList.add('vb-is-active');
    subs.forEach(li => set(li, false));
    emit(el, 'select', { item: leaf });
  });
  el.addEventListener('keydown', e => {
    const link = e.target.closest('[role="menuitem"]'); if (!link) return;
    const li = link.parentElement, list = li.parentElement, top = list === rootList;
    const sibs = Array.from(list.children).map(x => x.querySelector(':scope > a, :scope > button')).filter(Boolean);
    const k = sibs.indexOf(link), focusIn = x => { const f = x && x.querySelector(':scope > li > a, :scope > li > button'); if (f) f.focus(); };
    if ((top && e.key === 'ArrowRight') || (!top && e.key === 'ArrowDown')) { e.preventDefault(); sibs[(k + 1) % sibs.length].focus(); }
    else if ((top && e.key === 'ArrowLeft') || (!top && e.key === 'ArrowUp')) { e.preventDefault(); sibs[(k - 1 + sibs.length) % sibs.length].focus(); }
    else if (li.classList.contains('vb-has-sub') && ((top && e.key === 'ArrowDown') || (!top && e.key === 'ArrowRight'))) { e.preventDefault(); set(li, true); focusIn(li.querySelector(':scope > ul')); }
    else if (e.key === 'Escape' || (!top && e.key === 'ArrowLeft')) { const up = list.closest('li'); if (up) { e.preventDefault(); e.stopPropagation(); set(up, false); up.querySelector(':scope > a, :scope > button').focus(); } }
  });
  outside.push((e, t) => { if (!el.contains(t)) subs.forEach(li => set(li, false)); });
  return { el, open: i => subs[i] && set(subs[i], true), close: () => subs.forEach(li => set(li, false)) };
}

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
/* a specialised input brings its own icon to those looks (a calendar for a date picker, a lock for a password...) */
function fieldIconOf(el) {
  const i = el.querySelector('input, textarea, select'), t = i ? i.type : '', has = a => el.hasAttribute(a);
  const n = has('data-vb-picker') ? (el.getAttribute('data-vb-picker') === 'time' ? 'clock' : 'calendar') : has('data-vb-colorpicker') ? 'eyedropper'
    : has('data-vb-emoji') ? 'smile' : has('data-vb-scan') ? 'scan' : has('data-vb-strength') || t === 'password' ? 'lock'
    : has('data-vb-email') || t === 'email' ? 'mail' : el.closest('.vb-phone') || t === 'tel' ? 'phone' : has('data-vb-autocomplete') || t === 'search' ? 'search' : '';
  return VB.icons[n] ? n : '';
}
VB.register('field2', '.vb-field', el => {
  const v = variantOf(el);
  const label = el.querySelector('.vb-field-label');
  const text = el.querySelector('.vb-field-text');
  if (label && text) label.setAttribute('data-vb-text', text.textContent.trim());
  const name = el.getAttribute('data-vb-icon') || (FIELD_ICON_DEFAULT[v] && (fieldIconOf(el) || FIELD_ICON_DEFAULT[v]));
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

/* ----- dropdowns: inline height (the scatter positions are the pop engine's, 02-navigation.js) ----- */
VB.register('dropdown2', '.vb-dropdown', el => {
  if (variantOf(el) === 'inline') el.style.setProperty('--vb-n', $$(':scope > .vb-dropdown-menu > li', el).length || 1);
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
   More components: range, rating, popover, chips input, drop zone, floating action
   button, autocomplete, lightbox, motion
   ========================================================================== */

/* ----- range ----- */
function dualRange(el, a, b) {
  el.classList.add('vb-is-dual');
  const out = [a, b].map((inp, i) => { const o = document.createElement('output'); o.className = 'vb-range-value'; o.setAttribute('data-vb-thumb', i); o.innerHTML = '<span></span>'; el.appendChild(o); return o; });
  const min = () => +a.min || 0, max = () => (a.max === '' ? 100 : +a.max);
  let moveT;
  const sync = (who, moving) => {
    if (+a.value > +b.value) { if (who === b) b.value = a.value; else a.value = b.value; }
    const span = max() - min() || 1, p1 = (a.value - min()) / span, p2 = (b.value - min()) / span;
    el.style.setProperty('--vb-p1', p1); el.style.setProperty('--vb-p2', p2);
    out[0].firstElementChild.textContent = a.value; out[1].firstElementChild.textContent = b.value;
    a.style.zIndex = p1 > .5 && p1 === p2 ? 3 : 2;
    if (moving) { el.classList.add('vb-is-moving'); clearTimeout(moveT); moveT = setTimeout(() => el.classList.remove('vb-is-moving'), 900); emit(el, 'range', { from: +a.value, to: +b.value }); }
  };
  a.addEventListener('input', () => sync(a, true));
  b.addEventListener('input', () => sync(b, true));
  sync(null, false);
  return { el, inputs: [a, b], get value() { return [+a.value, +b.value]; }, set(from, to) { a.value = from; b.value = to; sync(null, true); } };
}
VB.register('range', '.vb-range', el => {
  const both = el.querySelectorAll('input[type="range"]');
  if (both.length === 2) return dualRange(el, both[0], both[1]);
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

/* ----- rating: data-vb-half (or data-vb-precision="0.1") for fractions; variants stars | hearts | circles | bars | faces | numbers ----- */
const RATE_ICON = { stars: 'star', hearts: 'heart' };
const RATE_FACES = ['😞', '🙁', '😐', '🙂', '😄'];
VB.register('rating', '.vb-rating', el => {
  const look = variantOf(el) || 'stars';
  const pick1 = look === 'faces' || look === 'numbers';             // one item is "the" choice, not a row filled up to it
  const lo = look === 'numbers' ? (+el.getAttribute('data-vb-min') || 0) : 1;
  const max = look === 'faces' ? 5 : (+el.getAttribute('data-vb-max') || (look === 'numbers' ? 10 : 5));
  const ro = el.hasAttribute('data-vb-readonly');
  const icon = RATE_ICON[look];
  const prec = pick1 ? 1 : el.hasAttribute('data-vb-half') ? 0.5 : Math.max(0.1, Math.min(1, +el.getAttribute('data-vb-precision') || 1));
  let value = +el.getAttribute('data-vb-value') || 0;
  let hidden = el.querySelector('input[type="hidden"]');
  if (!hidden && el.getAttribute('data-vb-name')) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = el.getAttribute('data-vb-name'); el.appendChild(hidden); }
  el.setAttribute('role', ro ? 'img' : 'slider');
  if (!ro) { el.tabIndex = 0; el.setAttribute('aria-valuemin', lo); el.setAttribute('aria-valuemax', max); }
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Rating');
  if (icon) el.classList.add('vb-has-fill');
  const items = [];
  for (let i = lo; i <= max; i++) {
    const b = document.createElement('span');
    b.className = 'vb-rating-item';
    b.setAttribute('aria-hidden', 'true');
    b.style.setProperty('--vb-t', max > lo ? (i - lo) / (max - lo) : 1);
    if (icon) b.innerHTML = `${VB.icon(icon)}<span class="vb-rating-fill">${VB.icon(icon)}</span>`;
    else if (look === 'faces') b.textContent = RATE_FACES[i - 1];
    else if (look === 'numbers') b.textContent = i;
    el.insertBefore(b, hidden || null);
    items.push(b);
  }
  const round = n => Math.round(n / prec) * prec;
  const paint = (n, hot) => items.forEach((b, k) => {
    const iv = k + lo;
    const f = pick1 ? (iv === (hot ? n : value) ? 1 : 0) : Math.max(0, Math.min(1, (hot ? n : value) - (iv - 1)));
    b.style.setProperty('--vb-f', f);
    b.classList.toggle('vb-is-on', !hot && f > 0);
    b.classList.toggle('vb-is-hot', !!hot && f > 0);
    b.classList.toggle('vb-is-part', f > 0 && f < 1);
  });
  const set = (n, silent) => {
    value = Math.max(pick1 ? lo : 0, Math.min(max, round(n)));
    el.setAttribute('data-vb-value', value);
    if (hidden) hidden.value = value;
    if (!ro) { el.setAttribute('aria-valuenow', value); el.setAttribute('aria-valuetext', `${value} of ${max}`); }
    paint(0, false);
    if (!silent) {
      const b = items[Math.max(0, Math.ceil(value) - lo - (pick1 ? 0 : 1))] || items[0];
      if (b) { b.classList.remove('vb-is-pop'); reflow(b); b.classList.add('vb-is-pop'); }
      emit(el, 'rate', { value });
    }
  };
  if (ro) el.setAttribute('aria-label', `${el.getAttribute('aria-label')}: ${value} of ${max}`);
  else {
    const at = e => {
      const b = e.target.closest('.vb-rating-item'); if (!b) return null;
      const k = items.indexOf(b), r = b.getBoundingClientRect();
      if (pick1) return k + lo;
      const frac = Math.max(0.0001, Math.min(1, (e.clientX - r.left) / r.width));
      return k + Math.ceil(frac / prec) * prec;
    };
    el.addEventListener('pointermove', e => { const n = at(e); if (n !== null) paint(n, true); });
    el.addEventListener('click', e => { const n = at(e); if (n === null) return; set(n === value && el.hasAttribute('data-vb-clearable') ? 0 : n); });
    el.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); set(value + d * prec); }
      else if (e.key === 'Home') { e.preventDefault(); set(pick1 ? lo : prec); }
      else if (e.key === 'End') { e.preventDefault(); set(max); }
    });
  }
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
  /* upload progress: data-vb-url posts each file as it is added (field name data-vb-field, else the input's name,
     else "file"); data-vb-demo fakes it (data-vb-demo="error" fails). data-vb-list="cards" shows tiles. */
  const url = el.getAttribute('data-vb-url'), demo = el.getAttribute('data-vb-demo');
  const uploads = new WeakMap(), rows = new Map();
  if (el.getAttribute('data-vb-list')) list.setAttribute('data-vb-list', el.getAttribute('data-vb-list'));
  const paintFile = f => {
    const li = rows.get(f), st = uploads.get(f);
    if (!li || !st) return;
    li.style.setProperty('--vb-up', st.p);
    li.setAttribute('data-vb-status', st.status);
    const pct = li.querySelector('.vb-dropzone-pct');
    if (pct) pct.textContent = st.status === 'done' ? '✓' : st.status === 'error' ? '!' : `${Math.round(st.p * 100)}%`;
  };
  const upload = f => {
    if (uploads.has(f) || (!url && demo === null)) return;
    const st = { p: 0, status: 'up' };
    uploads.set(f, st);
    const finish = (ok, extra = {}) => { st.status = ok ? 'done' : 'error'; st.p = 1; paintFile(f); emit(el, ok ? 'uploaded' : 'uploaderror', { file: f, ...extra }); };
    if (url) {
      const xhr = new XMLHttpRequest(); st.xhr = xhr;
      const fd = new FormData(); fd.append(el.getAttribute('data-vb-field') || input.name || 'file', f);
      xhr.upload.onprogress = e => { if (e.lengthComputable) { st.p = e.loaded / e.total; paintFile(f); } };
      xhr.onload = () => finish(xhr.status >= 200 && xhr.status < 300, { status: xhr.status, response: xhr.responseText });
      xhr.onerror = () => finish(false, { status: 0 });
      xhr.open('POST', url); xhr.send(fd);
    } else {
      st.t = setInterval(() => { st.p = Math.min(1, st.p + .06 + Math.random() * .14); paintFile(f); if (st.p >= 1) { clearInterval(st.t); finish(demo !== 'error'); } }, 160);
    }
  };
  const render = () => {
    list.innerHTML = '';
    rows.clear();
    const cards = list.getAttribute('data-vb-list') === 'cards';
    Array.from(input.files || []).forEach((f, i) => {
      const li = document.createElement('li');
      li.className = 'vb-dropzone-file';
      const img = cards && /^image\//.test(f.type) ? `<img class="vb-dropzone-thumb" alt="" src="${URL.createObjectURL(f)}">` : `<i class="vb-i">${VB.icon(/^image\//.test(f.type) ? 'camera' : /^audio\//.test(f.type) ? 'play' : 'copy')}</i>`;
      li.innerHTML = `${img}<span class="vb-dropzone-name"></span><small>${fmtSize(f.size)}</small>${url || demo !== null ? '<b class="vb-dropzone-pct"></b><span class="vb-dropzone-bar" aria-hidden="true"></span>' : ''}<button type="button" class="vb-chip-close" aria-label="Remove"></button>`;
      li.querySelector('.vb-dropzone-name').textContent = f.name;
      li.querySelector('button').addEventListener('click', () => {
        const st = uploads.get(f);
        if (st) { if (st.xhr && st.status === 'up') st.xhr.abort(); clearInterval(st.t); }
        const dt = new DataTransfer();
        Array.from(input.files).forEach((g, k) => k !== i && dt.items.add(g));
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      list.appendChild(li);
      rows.set(f, li);
      upload(f);
      paintFile(f);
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
    if (on && variantOf(el) === 'radial') {   // fan away from the corner (data-vb-corner: a quarter circle) or the nearest edges
      const corner = el.getAttribute('data-vb-corner') || '';
      const r = btn.getBoundingClientRect(), room = r.height * 2.2;
      const toLeft = corner ? corner.endsWith('right') : r.left + r.width / 2 >= document.documentElement.clientWidth / 2;
      const up = corner ? corner.startsWith('bottom') : r.top >= room;
      el.style.setProperty('--vb-fab-a0', up ? '-90deg' : '90deg');
      el.style.setProperty('--vb-fab-dir', (toLeft ? 1 : -1) * (up ? 1 : -1));
      const n = $$('.vb-fab-action', el).length;
      if (corner) { el.style.setProperty('--vb-fab-step', `${90 / Math.max(1, n - 1)}deg`); el.style.setProperty('--vb-fab-r', `${4.4 + n * .35}em`); }
    }
    el.classList.toggle('vb-is-open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  };
  btn.addEventListener('click', () => set(!el.classList.contains('vb-is-open')));
  if (el.hasAttribute('data-vb-hover')) { el.addEventListener('pointerenter', () => set(true)); el.addEventListener('pointerleave', () => set(false)); }
  outside.push((e, t) => { if (!el.contains(t)) set(false); });
  escapes.push(() => { if (!el.classList.contains('vb-is-open')) return false; set(false); btn.focus(); return true; });
  return { el, open: () => set(true), close: () => set(false) };
});

/* ----- suggestions: ONE engine for the autocomplete and the e-mail field. data-vb-suggest picks how they are offered:
   list  (default) a pop-up list -- data-vb-anim takes any pop animation (26-pop.css)
   ghost the rest of the best match written in grey inside the field (Tab or the right arrow accepts it)
   chips a row of choices under the field
   source(q) -> [{ value, label?, html? }]; ghost(q) -> the text to add after the typed value ----- */
const escT = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const markMatch = (text, q) => { const k = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1; return k < 0 ? escT(text) : `${escT(text.slice(0, k))}<mark>${escT(text.slice(k, k + q.length))}</mark>${escT(text.slice(k + q.length))}`; };
function suggester(el, input, { source, ghost: ghostOf, pick: onPick, empty, hideEmpty }) {
  const look = el.getAttribute('data-vb-suggest') || 'list';
  el.setAttribute('data-vb-suggest', look);
  input.setAttribute('autocomplete', input.type === 'email' ? 'email' : 'off');
  let shown = [], focus = -1, rest = '';
  const pick = v => { setInputValue(input, v); close(); hideGhost(); onPick && onPick(v); };
  /* list */
  const panel = look === 'list' ? document.createElement('ul') : null;
  if (panel) {
    panel.className = 'vb-ac-panel'; panel.id = uid('abac'); panel.setAttribute('role', 'listbox');
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', panel.id); input.setAttribute('aria-expanded', 'false');
    el.appendChild(panel);
    const anim = el.getAttribute('data-vb-anim');
    if (anim) popSetup(panel, anim, []);
    panel.addEventListener('pointerdown', e => { const li = e.target.closest('.vb-ac-item'); if (li) { e.preventDefault(); pick(shown[+li.getAttribute('data-i')].value); } });
  }
  /* chips */
  const chips = look === 'chips' ? document.createElement('div') : null;
  if (chips) {
    chips.className = 'vb-suggest-chips'; chips.hidden = true;
    el.appendChild(chips);
    chips.addEventListener('pointerdown', e => { const c = e.target.closest('.vb-suggest-chip'); if (c) { e.preventDefault(); pick(shown[+c.getAttribute('data-i')].value); input.focus(); } });
  }
  /* ghost */
  const gh = look === 'ghost' ? document.createElement('span') : null;
  if (gh) {
    gh.className = 'vb-ghost'; gh.setAttribute('aria-hidden', 'true'); gh.innerHTML = '<span></span><b></b>';
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.appendChild(gh);
  }
  const place = () => {
    const cs = getComputedStyle(input);
    Object.assign(gh.style, { left: `${input.offsetLeft + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)}px`, top: `${input.offsetTop}px`, height: `${input.offsetHeight}px`,
      paddingTop: `${parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth)}px`, paddingBottom: `${parseFloat(cs.paddingBottom)}px`, font: cs.font, letterSpacing: cs.letterSpacing });
  };
  function hideGhost() { if (gh) { rest = ''; gh.classList.remove('vb-is-on'); } }
  const caretAtEnd = () => { try { return input.selectionStart === null || input.selectionStart === input.value.length; } catch (_) { return true; } };   // type="email" has no selection API
  function close() { el.classList.remove('vb-is-suggesting'); if (panel) input.setAttribute('aria-expanded', 'false'); if (chips) chips.hidden = true; focus = -1; }
  function draw() {
    const q = input.value.trim();
    if (gh) {
      rest = document.activeElement === input && caretAtEnd() && ghostOf ? ghostOf(input.value) : '';
      gh.firstChild.textContent = rest ? input.value : ''; gh.lastChild.textContent = rest;
      gh.classList.toggle('vb-is-on', !!rest && input.scrollWidth <= input.clientWidth);
      if (rest) place();
      return;
    }
    shown = source(q).slice(0, 50);
    if (chips) {
      chips.innerHTML = shown.slice(0, 8).map((o, i) => `<button type="button" tabindex="-1" class="vb-suggest-chip" data-i="${i}" style="--vb-i:${i}">${o.html || markMatch(o.label || o.value, o.q ?? q)}</button>`).join('');
      chips.hidden = !shown.length;
      return;
    }
    panel.innerHTML = shown.length ? shown.map((o, i) => `<li class="vb-ac-item${i === focus ? ' vb-is-focus' : ''}" role="option" data-i="${i}" style="--vb-i:${i}">${o.html || markMatch(o.label || o.value, o.q ?? q)}</li>`).join('')
      : `<li class="vb-ac-empty">${escT(el.getAttribute('data-vb-empty') || empty || 'No matches')}</li>`;
    const was = el.classList.contains('vb-is-suggesting');
    el.classList.toggle('vb-is-suggesting', !!shown.length || (!!q && !hideEmpty));
    input.setAttribute('aria-expanded', String(el.classList.contains('vb-is-suggesting')));
    if (!was && el.classList.contains('vb-is-suggesting')) reflow(panel);
  }
  input.addEventListener('input', () => { focus = -1; draw(); });
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(() => { close(); hideGhost(); }, 120));
  input.addEventListener('keyup', e => { if (gh && ['ArrowLeft', 'Home', 'End'].includes(e.key)) draw(); });
  input.addEventListener('keydown', e => {
    if (gh) { if ((e.key === 'Tab' || e.key === 'ArrowRight') && rest && !e.shiftKey) { e.preventDefault(); pick(input.value + rest); } return; }
    if (!panel || !el.classList.contains('vb-is-suggesting')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); focus = (focus + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length); panel.querySelectorAll('.vb-ac-item').forEach((li, i) => li.classList.toggle('vb-is-focus', i === focus)); const f = panel.children[focus]; if (f) f.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && focus >= 0 && shown[focus]) { e.preventDefault(); pick(shown[focus].value); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
  return { look, draw, close, accept: () => { if (!rest) return false; pick(input.value + rest); return true; } };
}

/* ----- autocomplete (on a field): data-vb-autocomplete="a,b,c" or the input's list="datalist-id" ----- */
VB.register('autocomplete', '.vb-field[data-vb-autocomplete]', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  let opts = (el.getAttribute('data-vb-autocomplete') || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!opts.length && input.list) opts = Array.from(input.list.options).map(o => o.value);
  input.removeAttribute('list');
  const sug = suggester(el, input, {
    source: q => { const l = q.toLowerCase(); const hits = q ? opts.filter(o => o.toLowerCase().includes(l)) : opts; return hits.sort((a, b) => (b.toLowerCase().startsWith(l) ? 1 : 0) - (a.toLowerCase().startsWith(l) ? 1 : 0)).map(value => ({ value })); },
    ghost: v => { const l = v.toLowerCase(); const hit = v && opts.find(o => o.toLowerCase().startsWith(l) && o.length > v.length); return hit ? hit.slice(v.length) : ''; },
    pick: v => emit(el, 'select', { value: v })
  });
  return { el, setOptions: o => { opts = o; }, accept: sug.accept };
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

// ---- 09-pickers.js ----
/* ==========================================================================
   Pickers: floating panels, calendar (single / range / multiple), date / date-time / time / month / range
   pickers on any field (data-vb-picker), time picker (columns or clock dial), colour picker.
   Words the pickers show come from VB.i18n -- override any of them once for your language.
   ========================================================================== */
VB.i18n = Object.assign({
  today: 'Today', yesterday: 'Yesterday', now: 'Now', clear: 'Clear', done: 'Done', cancel: 'Cancel',
  last7: 'Last 7 days', last30: 'Last 30 days', thisMonth: 'This month', lastMonth: 'Last month', thisYear: 'This year',
  prev: 'Previous', next: 'Next', hours: 'Hours', minutes: 'Minutes', pickColour: 'Pick a colour from the screen',
  search: 'Search', noResults: 'Nothing found', remove: 'Remove', undo: 'Undo', record: 'Record', stop: 'Stop', play: 'Play', pause: 'Pause',
  useLocation: 'Use my location', copy: 'Copy', copied: 'Copied', scan: 'Scan', choose: 'Choose', country: 'Country'
}, VB.i18n || {});
const T = k => VB.i18n[k] || k;

/* ----- floating panel: fixed next to an anchor, above it when there is no room below, follows scrolling.
   On a phone (< 576px) it becomes a bottom sheet. Outside click and Escape close it. ----- */
const floatsOpen = new Set();
function floatPanel(anchor, panel, opts = {}) {
  panel.classList.add('vb-float');
  panel.hidden = true;
  const api = {
    panel, anchor,
    get isOpen() { return panel.classList.contains('vb-is-open'); },
    place() {
      if (!panel.isConnected) return;
      if (innerWidth < 576) { panel.classList.add('vb-is-sheet'); panel.style.left = panel.style.top = ''; return; }
      panel.classList.remove('vb-is-sheet');
      const r = anchor.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight, vw = innerWidth, vh = innerHeight, g = 6;
      let top = r.bottom + g, side = 'bottom';
      if (top + h > vh - 4 && r.top - g - h >= 4) { top = r.top - g - h; side = 'top'; }
      else if (top + h > vh - 4) top = Math.max(4, vh - h - 4);
      let left = opts.align === 'end' ? r.right - w : r.left;
      left = Math.max(4, Math.min(vw - w - 4, left));
      panel.style.left = `${Math.round(left)}px`; panel.style.top = `${Math.round(top)}px`;
      panel.setAttribute('data-vb-side', side);
    },
    open() {
      if (api.isOpen) return;
      floatsOpen.forEach(f => { if (f !== api && !f.panel.contains(anchor)) f.close(); });
      if (!panel.isConnected) layerRoot(anchor).appendChild(panel);
      clearTimeout(api._t);
      panel.hidden = false;
      panel.classList.remove('vb-is-closing');
      api.place();
      reflow(panel);
      panel.classList.add('vb-is-open');
      floatsOpen.add(api);
      if (anchor.setAttribute) anchor.setAttribute('aria-expanded', 'true');
      if (opts.onOpen) opts.onOpen();
    },
    close(focusBack) {
      if (!api.isOpen) return;
      panel.classList.remove('vb-is-open');
      panel.classList.add('vb-is-closing');
      floatsOpen.delete(api);
      if (anchor.setAttribute) anchor.setAttribute('aria-expanded', 'false');
      clearTimeout(api._t);
      api._t = setTimeout(() => { if (!api.isOpen) { panel.classList.remove('vb-is-closing'); panel.hidden = true; } }, 280);
      if (opts.onClose) opts.onClose();
      if (focusBack && opts.focus) opts.focus();
    },
    toggle() { if (api.isOpen) api.close(); else api.open(); }
  };
  return api;
}
/* the event path is fixed when the click starts: a day button that re-renders the calendar under the click is gone from
   the DOM by now, but still in the path -- so it counts as inside */
outside.push((e, t) => {
  const path = e.composedPath ? e.composedPath() : [];
  floatsOpen.forEach(f => { if (path.includes(f.panel) || path.includes(f.anchor) || f.panel.contains(t) || f.anchor.contains(t) || !t.isConnected) return; f.close(); });
});
escapes.push(() => { if (!floatsOpen.size) return false; [...floatsOpen].pop().close(true); return true; });
const placeFloats = () => floatsOpen.forEach(f => f.place());
window.addEventListener('scroll', placeFloats, { passive: true, capture: true });
window.addEventListener('resize', placeFloats, { passive: true });
VB.float = floatPanel;

/* a button inside a field's action strip (the clear / reveal strip of 06-forms-more.js), or after a bare input */
function fieldAction(host, input, name, iconName, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'vb-field-action'; b.setAttribute('data-vb-act', name); b.setAttribute('aria-label', label);
  b.innerHTML = `<i class="vb-i">${VB.icon(iconName)}</i>`;
  b.addEventListener('click', onClick);
  if (host.classList.contains('vb-field')) {
    let box = host.querySelector(':scope > .vb-field-actions');
    if (!box) {
      box = document.createElement('span');
      box.className = 'vb-field-actions';
      host.appendChild(box);
      host.classList.add('vb-has-actions');
      const place = () => { box.style.top = `${input.offsetTop}px`; box.style.height = `${input.offsetHeight}px`; };
      place();
      if (window.ResizeObserver) new ResizeObserver(place).observe(input);
    }
    box.insertBefore(b, box.querySelector('.vb-field-caret'));
    host.style.setProperty('--vb-acts', box.children.length);
  } else {
    b.classList.add('vb-input-action');
    input.after(b);
  }
  return b;
}
/* set an input's value the way typing would (so a field's floating label, counters and listeners follow) */
function setInputValue(input, v) {
  if (input.value === v) return;
  input.value = v;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
/* drag inside an element: fn(x 0..1, y 0..1, event) on press and move */
function dragArea(el, fn) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const move = ev => { const r = el.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)), ev); };
    move(e);
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); fn(null, null, null, true); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

/* ----- dates ----- */
const pad2 = n => String(n).padStart(2, '0');
const dDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dIso = d => (d ? `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` : '');
const dAdd = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dSame = (a, b) => !!(a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate());
const dParse = s => {
  const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, m[3] ? +m[3] : 1, m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  return isNaN(d) ? null : d;
};
const localeOf = el => ((el.closest && el.closest('[lang]')) || document.documentElement).getAttribute('lang') || navigator.language || 'en';
const nameCache = {};
function dNames(loc) {
  if (nameCache[loc]) return nameCache[loc];
  const f = (o) => { try { return new Intl.DateTimeFormat(loc, o); } catch (_) { return new Intl.DateTimeFormat('en', o); } };
  const ml = f({ month: 'long' }), ms = f({ month: 'short' }), wl = f({ weekday: 'long' }), ws = f({ weekday: 'short' }), wn = f({ weekday: 'narrow' });
  const months = [...Array(12)].map((_, i) => new Date(2024, i, 1));
  const days = [...Array(7)].map((_, i) => new Date(2024, 0, 7 + i));   // 2024-01-07 is a Sunday
  return (nameCache[loc] = { ml: months.map(d => ml.format(d)), ms: months.map(d => ms.format(d)), wl: days.map(d => wl.format(d)), ws: days.map(d => ws.format(d)), wn: days.map(d => wn.format(d)) });
}
function firstDayOf(el) {
  const a = el.getAttribute('data-vb-first-day');
  if (a !== null && a !== '') return (+a) % 7;
  try { const l = new Intl.Locale(localeOf(el)); const w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; if (w && w.firstDay) return w.firstDay % 7; } catch (_) { /* old browser */ }
  return 1;
}
const FMT_TOKENS = /YYYY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|hh|h|mm|A/g;
function dFormat(d, fmt, loc) {
  if (!d) return '';
  const n = dNames(loc), h = d.getHours();
  const map = { YYYY: d.getFullYear(), MMMM: n.ml[d.getMonth()], MMM: n.ms[d.getMonth()], MM: pad2(d.getMonth() + 1), M: d.getMonth() + 1, DD: pad2(d.getDate()), D: d.getDate(),
    dddd: n.wl[d.getDay()], ddd: n.ws[d.getDay()], HH: pad2(h), H: h, hh: pad2(h % 12 || 12), h: h % 12 || 12, mm: pad2(d.getMinutes()), A: h < 12 ? 'AM' : 'PM' };
  return fmt.replace(FMT_TOKENS, t => map[t]);
}
function dParseFmt(s, fmt, loc) {
  s = String(s || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{1,2}/.test(s)) return dParse(s);
  const order = [];
  const src = fmt.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(FMT_TOKENS, t => {
    if (t === 'dddd' || t === 'ddd') return '[^\\s\\d,.]+';
    order.push(t);
    return t === 'YYYY' ? '(\\d{4})' : t === 'A' ? '([AaPp]\\.?[Mm]\\.?)' : (t === 'MMMM' || t === 'MMM') ? '([^\\s\\d,.]+)' : '(\\d{1,2})';
  });
  const m = new RegExp(`^${src}$`).exec(s);
  if (!m) return null;
  const n = dNames(loc);
  let y = new Date().getFullYear(), mo = 0, da = 1, hh = 0, mi = 0, pm = null;
  order.forEach((t, i) => {
    const v = m[i + 1];
    if (t === 'YYYY') y = +v;
    else if (t === 'MM' || t === 'M') mo = +v - 1;
    else if (t === 'MMMM' || t === 'MMM') { const k = (t === 'MMMM' ? n.ml : n.ms).findIndex(x => x.toLowerCase() === v.toLowerCase()); if (k >= 0) mo = k; }
    else if (t === 'DD' || t === 'D') da = +v;
    else if (t === 'HH' || t === 'H' || t === 'hh' || t === 'h') hh = +v;
    else if (t === 'mm') mi = +v;
    else if (t === 'A') pm = /^p/i.test(v);
  });
  if (pm !== null) hh = (hh % 12) + (pm ? 12 : 0);
  const d = new Date(y, mo, da, hh, mi);
  return d.getMonth() === mo ? d : null;
}

/* ----- calendar: one or two month grids, month and year views, keyboard, single / range / multiple ----- */
function calendarUI(host, o) {
  const loc = o.loc || 'en';
  const names = dNames(loc);
  const months = Math.max(1, Math.min(3, o.months || 1));
  const st = { view: o.view || 'days', value: o.value || null, start: o.start || null, end: o.end || null, values: (o.values || []).slice(), hover: null };
  const anchorDate = st.value || st.start || (st.values[0]) || o.today || new Date();
  st.cursor = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
  st.focus = dDay(anchorDate);
  const min = o.min ? dDay(o.min) : null, max = o.max ? dDay(o.max) : null;
  const disabled = d => (min && d < min) || (max && d > max) || (o.disable && o.disable(d));
  host.classList.add('vb-cal');
  host.innerHTML = `<div class="vb-cal-banner"><small></small><b></b></div><div class="vb-cal-head"><button type="button" class="vb-cal-nav" data-vb-nav="-1" aria-label="${T('prev')}"><i class="vb-i">${VB.icon('arrow-left')}</i></button><button type="button" class="vb-cal-title" aria-live="polite"></button><button type="button" class="vb-cal-nav" data-vb-nav="1" aria-label="${T('next')}"><i class="vb-i">${VB.icon('arrow-right')}</i></button></div><div class="vb-cal-body"></div>`;
  const body = host.querySelector('.vb-cal-body'), title = host.querySelector('.vb-cal-title'), banner = host.querySelector('.vb-cal-banner');
  const isSel = d => (o.mode === 'range' ? (dSame(d, st.start) || dSame(d, st.end)) : o.mode === 'multiple' ? st.values.some(v => dSame(v, d)) : dSame(d, st.value));
  function inRange(d) {
    const a = st.start, b = st.end || (st.start && st.hover);
    if (!a || !b) return false;
    const lo = a < b ? a : b, hi = a < b ? b : a;
    return d > lo && d < hi;
  }
  function dayCell(d, month) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vb-cal-day'; b.textContent = d.getDate();
    b.setAttribute('data-vb-date', dIso(d));
    b.setAttribute('aria-label', d.toLocaleDateString(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
    const out = d.getMonth() !== month;
    if (out) b.classList.add('vb-is-outside');
    if (dSame(d, o.today || new Date())) { b.classList.add('vb-is-today'); b.setAttribute('aria-current', 'date'); }
    if (d.getDay() === 0 || d.getDay() === 6) b.classList.add('vb-is-weekend');
    if (disabled(d)) b.disabled = true;
    if (!out || months === 1) {
      if (isSel(d)) { b.classList.add('vb-is-selected'); b.setAttribute('aria-selected', 'true'); }
      if (o.mode === 'range') {
        const a = st.start, e = st.end || (st.start && st.hover);
        if (a && e) { const lo = a < e ? a : e, hi = a < e ? e : a; if (dSame(d, lo)) b.classList.add('vb-is-start'); if (dSame(d, hi)) b.classList.add('vb-is-end'); }
        if (inRange(d)) b.classList.add(st.end ? 'vb-is-in-range' : 'vb-is-preview');
      }
    }
    b.tabIndex = dSame(d, st.focus) && !out ? 0 : -1;
    return b;
  }
  function monthGrid(y, m) {
    const wrap = document.createElement('div');
    wrap.className = 'vb-cal-month';
    if (months > 1) wrap.innerHTML = `<div class="vb-cal-mtitle">${names.ml[m]} ${y}</div>`;
    const grid = document.createElement('div');
    grid.className = 'vb-cal-grid'; grid.setAttribute('role', 'grid');
    const fd = o.first;
    for (let i = 0; i < 7; i++) { const w = (fd + i) % 7; const s = document.createElement('span'); s.className = 'vb-cal-wd'; s.textContent = names.ws[w].slice(0, 2); s.title = names.wl[w]; grid.appendChild(s); }
    const first = new Date(y, m, 1);
    const lead = (first.getDay() - fd + 7) % 7;
    const start = dAdd(first, -lead);
    const rows = o.fixedRows === false ? Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7) : 6;
    for (let i = 0; i < rows * 7; i++) grid.appendChild(dayCell(dAdd(start, i), m));
    wrap.appendChild(grid);
    return wrap;
  }
  function render(dir) {
    const y = st.cursor.getFullYear(), m = st.cursor.getMonth();
    body.innerHTML = '';
    body.setAttribute('data-vb-view', st.view);
    const sel = st.value || st.end || st.start || st.values[st.values.length - 1] || null;
    banner.querySelector('small').textContent = sel ? sel.getFullYear() : '';
    banner.querySelector('b').textContent = o.mode === 'range' && st.start ? `${dFormat(st.start, 'MMM D', loc)} – ${st.end ? dFormat(st.end, 'MMM D', loc) : '…'}` : sel ? dFormat(sel, 'ddd, MMM D', loc) : '—';
    if (st.view === 'days') {
      const end = new Date(y, m + months - 1, 1);
      title.textContent = months > 1 ? `${names.ms[m]} ${y} – ${names.ms[end.getMonth()]} ${end.getFullYear()}` : `${names.ml[m]} ${y}`;
      for (let k = 0; k < months; k++) { const c = new Date(y, m + k, 1); body.appendChild(monthGrid(c.getFullYear(), c.getMonth())); }
    } else if (st.view === 'months') {
      title.textContent = String(y);
      const g = document.createElement('div'); g.className = 'vb-cal-picks';
      names.ms.forEach((n, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-cal-pick'; b.textContent = n; b.setAttribute('data-vb-month', i);
        const now = o.today || new Date();
        if (i === now.getMonth() && y === now.getFullYear()) b.classList.add('vb-is-today');
        if (sel && sel.getMonth() === i && sel.getFullYear() === y) b.classList.add('vb-is-selected');
        if ((min && new Date(y, i + 1, 0) < min) || (max && new Date(y, i, 1) > max)) b.disabled = true;
        b.tabIndex = i === st.focus.getMonth() ? 0 : -1;
        g.appendChild(b);
      });
      body.appendChild(g);
    } else {
      const y0 = y - (((y % 12) + 12) % 12);
      title.textContent = `${y0} – ${y0 + 11}`;
      const g = document.createElement('div'); g.className = 'vb-cal-picks';
      for (let i = 0; i < 12; i++) {
        const yy = y0 + i;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-cal-pick'; b.textContent = yy; b.setAttribute('data-vb-year', yy);
        if (yy === (o.today || new Date()).getFullYear()) b.classList.add('vb-is-today');
        if (sel && sel.getFullYear() === yy) b.classList.add('vb-is-selected');
        if ((min && yy < min.getFullYear()) || (max && yy > max.getFullYear())) b.disabled = true;
        b.tabIndex = yy === st.focus.getFullYear() ? 0 : -1;
        g.appendChild(b);
      }
      body.appendChild(g);
    }
    title.disabled = st.view === 'years';
    if (dir) { body.classList.remove('vb-is-next', 'vb-is-prev', 'vb-is-zoom'); reflow(body); body.classList.add(dir); }
  }
  function move(n) {
    if (st.view === 'days') st.cursor = new Date(st.cursor.getFullYear(), st.cursor.getMonth() + n, 1);
    else st.cursor = new Date(st.cursor.getFullYear() + n * (st.view === 'years' ? 12 : 1), st.cursor.getMonth(), 1);
    st.focus = st.view === 'days' ? new Date(st.cursor.getFullYear(), st.cursor.getMonth(), Math.min(st.focus.getDate(), new Date(st.cursor.getFullYear(), st.cursor.getMonth() + 1, 0).getDate())) : st.focus;
    render(n > 0 ? 'vb-is-next' : 'vb-is-prev');
  }
  function pick(d) {
    st.focus = d;
    if (o.mode === 'range') {
      if (!st.start || st.end) { st.start = d; st.end = null; }
      else if (d < st.start) { st.end = st.start; st.start = d; }
      else st.end = d;
      st.hover = null;
    } else if (o.mode === 'multiple') {
      const k = st.values.findIndex(v => dSame(v, d));
      if (k >= 0) st.values.splice(k, 1); else st.values.push(d);
      st.values.sort((a, b) => a - b);
    } else st.value = d;
    render();
    const f = body.querySelector(`[data-vb-date="${dIso(d)}"]:not(.vb-is-outside)`) || body.querySelector(`[data-vb-date="${dIso(d)}"]`);
    if (f) f.focus({ preventScroll: true });
    if (o.onPick) o.onPick(api, o.mode !== 'range' || !!st.end);
  }
  host.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !host.contains(t) || t.disabled) return;
    if (t.matches('.vb-cal-nav')) move(+t.getAttribute('data-vb-nav'));
    else if (t === title) { st.view = st.view === 'days' ? 'months' : 'years'; render('vb-is-zoom'); }
    else if (t.hasAttribute('data-vb-month')) {
      const mm = +t.getAttribute('data-vb-month');
      st.cursor = new Date(st.cursor.getFullYear(), mm, 1);
      if (o.monthOnly) { st.value = new Date(st.cursor.getFullYear(), mm, 1); render(); if (o.onPick) o.onPick(api, true); return; }
      st.view = 'days'; st.focus = new Date(st.cursor.getFullYear(), mm, Math.min(st.focus.getDate(), 28)); render('vb-is-zoom');
    } else if (t.hasAttribute('data-vb-year')) { st.cursor = new Date(+t.getAttribute('data-vb-year'), st.cursor.getMonth(), 1); st.view = 'months'; render('vb-is-zoom'); }
    else if (t.hasAttribute('data-vb-date')) {
      const d = dParse(t.getAttribute('data-vb-date'));
      if (t.classList.contains('vb-is-outside')) st.cursor = new Date(d.getFullYear(), d.getMonth(), 1);
      pick(d);
    }
  });
  host.addEventListener('pointerover', e => {
    if (o.mode !== 'range' || !st.start || st.end) return;
    const t = e.target.closest('.vb-cal-day');
    if (!t || t.disabled) return;
    const d = dParse(t.getAttribute('data-vb-date'));
    if (dSame(d, st.hover)) return;
    st.hover = d;
    body.querySelectorAll('.vb-cal-day').forEach(b => {
      const x = dParse(b.getAttribute('data-vb-date'));
      const lo = st.start < d ? st.start : d, hi = st.start < d ? d : st.start;
      b.classList.toggle('vb-is-preview', x > lo && x < hi);
      b.classList.toggle('vb-is-start', dSame(x, lo));
      b.classList.toggle('vb-is-end', dSame(x, hi));
    });
  });
  host.addEventListener('keydown', e => {
    const t = e.target;
    if (st.view === 'days' && t.matches('.vb-cal-day')) {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      let d = null;
      const cur = dParse(t.getAttribute('data-vb-date'));
      if (step) d = dAdd(cur, step);
      else if (e.key === 'Home') d = dAdd(cur, -((cur.getDay() - o.first + 7) % 7));
      else if (e.key === 'End') d = dAdd(cur, 6 - ((cur.getDay() - o.first + 7) % 7));
      else if (e.key === 'PageUp' || e.key === 'PageDown') { const n = e.key === 'PageUp' ? -1 : 1; d = new Date(cur.getFullYear() + (e.shiftKey ? n : 0), cur.getMonth() + (e.shiftKey ? 0 : n), cur.getDate()); }
      if (!d) return;
      e.preventDefault();
      st.focus = d;
      const first = new Date(st.cursor.getFullYear(), st.cursor.getMonth(), 1), last = new Date(st.cursor.getFullYear(), st.cursor.getMonth() + months, 0);
      if (d < first || d > last) { st.cursor = new Date(d.getFullYear(), d.getMonth() - (d > last ? months - 1 : 0), 1); render(d > last ? 'vb-is-next' : 'vb-is-prev'); }
      else render();
      const f = body.querySelector(`[data-vb-date="${dIso(d)}"]:not(.vb-is-outside)`);
      if (f) f.focus();
    } else if (t.matches('.vb-cal-pick')) {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
      if (!step) return;
      e.preventDefault();
      const all = [...body.querySelectorAll('.vb-cal-pick')], k = all.indexOf(t) + step;
      if (all[k]) { all.forEach(b => { b.tabIndex = -1; }); all[k].tabIndex = 0; all[k].focus(); }
    }
  });
  const api = {
    el: host, st,
    get value() { return st.value; }, get start() { return st.start; }, get end() { return st.end; }, get values() { return st.values.slice(); },
    set(v) {
      if (o.mode === 'range') { st.start = v && v[0] ? dDay(v[0]) : null; st.end = v && v[1] ? dDay(v[1]) : null; }
      else if (o.mode === 'multiple') st.values = (v || []).map(dDay);
      else st.value = v ? dDay(v) : null;
      const a = st.value || st.start || st.values[0];
      if (a) { st.cursor = new Date(a.getFullYear(), a.getMonth(), 1); st.focus = a; }
      render();
    },
    show(d) { st.cursor = new Date(d.getFullYear(), d.getMonth(), 1); st.focus = dDay(d); render(); },
    view(v) { st.view = v; render(); },
    focus() { const f = body.querySelector('[tabindex="0"]'); if (f) f.focus({ preventScroll: true }); },
    render
  };
  render();
  return api;
}

/* .vb-calendar: an inline calendar. data-vb-mode single | range | multiple, data-vb-months 1-3, data-vb-value
   (ISO date; a range is "start/end", multiple dates comma-separated), data-vb-min / -max, data-vb-disable="weekends",
   data-vb-name -> hidden input, data-vb-first-day 0-6. Fires vb:change { value, start, end, values }. */
const calDisable = el => {
  const d = (el.getAttribute('data-vb-disable') || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!d.length) return null;
  const set = new Set(d.filter(x => /^\d{4}-/.test(x)));
  const wk = d.includes('weekends');
  return x => (wk && (x.getDay() === 0 || x.getDay() === 6)) || set.has(dIso(x));
};
VB.register('calendar', '.vb-calendar', el => {
  const mode = el.getAttribute('data-vb-mode') || 'single';
  const raw = el.getAttribute('data-vb-value') || '';
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; }
  const parts = mode === 'range' ? raw.split('/') : mode === 'multiple' ? raw.split(',') : [raw];
  const dates = parts.map(dParse);
  const cal = calendarUI(el, {
    mode, loc: localeOf(el), first: firstDayOf(el), months: +el.getAttribute('data-vb-months') || 1,
    min: dParse(el.getAttribute('data-vb-min')), max: dParse(el.getAttribute('data-vb-max')), disable: calDisable(el),
    value: mode === 'single' ? dates[0] : null, start: mode === 'range' ? dates[0] : null, end: mode === 'range' ? dates[1] : null,
    values: mode === 'multiple' ? dates.filter(Boolean) : [],
    onPick(c) {
      const v = mode === 'range' ? (c.start ? `${dIso(c.start)}/${dIso(c.end)}` : '') : mode === 'multiple' ? c.values.map(dIso).join(',') : dIso(c.value);
      el.setAttribute('data-vb-value', v);
      if (hidden) hidden.value = v;
      emit(el, 'change', { value: c.value, start: c.start, end: c.end, values: c.values, iso: v });
    }
  });
  if (hidden) { hidden.value = raw; el.appendChild(hidden); }
  return { el, get value() { return cal.value; }, get start() { return cal.start; }, get end() { return cal.end; }, get values() { return cal.values; }, set: v => cal.set(v), show: d => cal.show(d) };
});

/* ----- time: scrolling columns or a clock dial ----- */
function timeUI(host, o) {
  const h24 = o.h24 !== false;
  const step = Math.max(1, o.step || 1);
  const st = { h: o.value ? o.value.h : 12, m: o.value ? o.value.m : 0, part: 'h' };
  host.classList.add('vb-time');
  host.setAttribute('data-vb-look', o.look || 'columns');
  const emitChange = final => { if (o.onChange) o.onChange({ h: st.h, m: st.m }, final); };
  if ((o.look || 'columns') === 'clock') {
    host.innerHTML = `<div class="vb-clock-read"><button type="button" class="vb-clock-part" data-vb-part="h"></button><span>:</span><button type="button" class="vb-clock-part" data-vb-part="m"></button>${h24 ? '' : '<span class="vb-clock-ampm"><button type="button" data-vb-ap="am">AM</button><button type="button" data-vb-ap="pm">PM</button></span>'}</div><div class="vb-clock-dial" role="slider" tabindex="0"><span class="vb-clock-hand"></span><span class="vb-clock-dot"></span></div>`;
    const dial = host.querySelector('.vb-clock-dial'), hand = host.querySelector('.vb-clock-hand');
    const paint = () => {
      host.querySelector('[data-vb-part="h"]').textContent = pad2(h24 ? st.h : (st.h % 12 || 12));
      host.querySelector('[data-vb-part="m"]').textContent = pad2(st.m);
      host.querySelectorAll('.vb-clock-part').forEach(b => b.classList.toggle('vb-is-active', b.getAttribute('data-vb-part') === st.part));
      host.querySelectorAll('[data-vb-ap]').forEach(b => b.classList.toggle('vb-is-active', (b.getAttribute('data-vb-ap') === 'pm') === (st.h >= 12)));
      dial.querySelectorAll('.vb-clock-num').forEach(n => n.remove());
      const isH = st.part === 'h';
      const nums = isH ? (h24 ? [...Array(24).keys()] : [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) : [...Array(12)].map((_, i) => i * 5);
      nums.forEach(v => {
        const inner = isH && h24 && (v === 0 || v > 12);
        const pos = isH ? (v % 12) : v / 5;
        const a = (pos / 12) * Math.PI * 2, r = inner ? 28 : 41;
        const s = document.createElement('span');
        s.className = 'vb-clock-num' + (inner ? ' vb-is-inner' : '');
        s.textContent = isH ? (h24 ? pad2(v) : v) : pad2(v);
        s.style.left = `${50 + Math.sin(a) * r}%`; s.style.top = `${50 - Math.cos(a) * r}%`;
        const cur = isH ? (h24 ? st.h : (st.h % 12 || 12)) : st.m;
        if (cur === v) s.classList.add('vb-is-active');
        dial.appendChild(s);
      });
      const val = isH ? st.h % 12 : st.m / 5;
      const inner = isH && h24 && (st.h === 0 || st.h > 12);
      hand.style.transform = `rotate(${(val / 12) * 360}deg)`;
      hand.style.height = inner ? '28%' : '41%';
      dial.setAttribute('aria-valuenow', isH ? st.h : st.m);
      dial.setAttribute('aria-label', isH ? T('hours') : T('minutes'));
    };
    dragArea(dial, (x, y, e, end) => {
      if (end) { if (st.part === 'h') { st.part = 'm'; paint(); emitChange(false); } else emitChange(true); return; }
      const dx = x - .5, dy = y - .5;
      let a = Math.atan2(dx, -dy) / (Math.PI * 2); if (a < 0) a += 1;
      const dist = Math.hypot(dx, dy);
      if (st.part === 'h') {
        let hv = Math.round(a * 12) % 12;
        if (h24) { if (dist < .35) hv = hv === 0 ? 0 : hv + 12; else if (hv === 0) hv = 12; }
        else hv = (st.h >= 12 ? 12 : 0) + hv;
        st.h = hv;
      } else st.m = (Math.round(a * 60 / step) * step) % 60;
      paint(); emitChange(false);
    });
    dial.addEventListener('keydown', e => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (!d) { if (e.key === 'Enter') { if (st.part === 'h') st.part = 'm'; paint(); emitChange(st.part === 'm' && e.key === 'Enter'); } return; }
      e.preventDefault();
      if (st.part === 'h') st.h = (st.h + d + 24) % 24; else st.m = (st.m + d * step + 60) % 60;
      paint(); emitChange(false);
    });
    host.addEventListener('click', e => {
      const p = e.target.closest('[data-vb-part]'); if (p) { st.part = p.getAttribute('data-vb-part'); paint(); }
      const ap = e.target.closest('[data-vb-ap]'); if (ap) { const pm = ap.getAttribute('data-vb-ap') === 'pm'; if (pm !== (st.h >= 12)) st.h = (st.h + 12) % 24; paint(); emitChange(false); }
    });
    paint();
    return { el: host, set(v) { st.h = v.h; st.m = v.m; paint(); }, get value() { return { h: st.h, m: st.m }; }, reset() { st.part = 'h'; paint(); } };
  }
  /* columns */
  const cols = [['h', h24 ? [...Array(24).keys()] : [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], T('hours')], ['m', [...Array(Math.ceil(60 / step))].map((_, i) => i * step), T('minutes')]];
  host.innerHTML = cols.map(([k, vals, lab]) => `<div class="vb-time-col" role="listbox" aria-label="${lab}" data-vb-col="${k}">${vals.map(v => `<button type="button" class="vb-time-opt" role="option" data-vb-v="${v}">${pad2(v)}</button>`).join('')}</div>`).join('')
    + (h24 ? '' : '<div class="vb-time-col vb-time-ap" data-vb-col="ap"><button type="button" class="vb-time-opt" data-vb-v="am">AM</button><button type="button" class="vb-time-opt" data-vb-v="pm">PM</button></div>');
  const paint = smooth => {
    host.querySelectorAll('.vb-time-col').forEach(col => {
      const k = col.getAttribute('data-vb-col');
      const cur = k === 'h' ? (h24 ? st.h : (st.h % 12 || 12)) : k === 'm' ? st.m : (st.h >= 12 ? 'pm' : 'am');
      let on = null;
      col.querySelectorAll('.vb-time-opt').forEach(b => { const hit = String(b.getAttribute('data-vb-v')) === String(cur); b.classList.toggle('vb-is-selected', hit); b.setAttribute('aria-selected', hit); b.tabIndex = hit ? 0 : -1; if (hit) on = b; });
      if (on && col.clientHeight) col.scrollTo({ top: on.offsetTop - col.clientHeight / 2 + on.offsetHeight / 2, behavior: smooth ? 'smooth' : 'auto' });
    });
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('.vb-time-opt'); if (!b) return;
    const k = b.parentElement.getAttribute('data-vb-col'), v = b.getAttribute('data-vb-v');
    if (k === 'h') st.h = h24 ? +v : ((+v % 12) + (st.h >= 12 ? 12 : 0));
    else if (k === 'm') st.m = +v;
    else if ((v === 'pm') !== (st.h >= 12)) st.h = (st.h + 12) % 24;
    paint(true); emitChange(k === 'm');
  });
  host.addEventListener('keydown', e => {
    const b = e.target.closest('.vb-time-opt'); if (!b) return;
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return;
    e.preventDefault();
    const sib = d > 0 ? b.nextElementSibling : b.previousElementSibling;
    if (sib) { sib.click(); sib.focus(); }
  });
  paint(false);
  return { el: host, set(v) { st.h = v.h; st.m = v.m; paint(false); }, get value() { return { h: st.h, m: st.m }; }, repaint: () => paint(false), reset() {} };
}
/* .vb-timepicker: an inline time picker (data-vb-variant columns | clock), data-vb-value "14:30", data-vb-step, data-vb-12h */
VB.register('timepicker', '.vb-timepicker', el => {
  const m = /^(\d{1,2}):(\d{2})/.exec(el.getAttribute('data-vb-value') || '');
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  const t = timeUI(el, { look: variantOf(el) || 'columns', h24: !el.hasAttribute('data-vb-12h'), step: +el.getAttribute('data-vb-step') || 1, value: m ? { h: +m[1], m: +m[2] } : { h: 9, m: 0 },
    onChange(v) { const s = `${pad2(v.h)}:${pad2(v.m)}`; el.setAttribute('data-vb-value', s); if (hidden) hidden.value = s; emit(el, 'change', { value: s, hours: v.h, minutes: v.m }); } });
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; hidden.value = el.getAttribute('data-vb-value') || ''; el.appendChild(hidden); }
  return { el, set: s => { const x = /^(\d{1,2}):(\d{2})/.exec(s); if (x) t.set({ h: +x[1], m: +x[2] }); }, get value() { const v = t.value; return `${pad2(v.h)}:${pad2(v.m)}`; } };
});

/* ----- data-vb-picker on a field (or a bare input): date | datetime | time | month | range
   data-vb-format (tokens YYYY MMMM MMM MM M DD D dddd ddd HH H hh h mm A), data-vb-calendar (calendar look),
   data-vb-anim (fade | scale | slide | flip | drop), data-vb-time="clock", data-vb-presets, data-vb-min/-max, data-vb-name. ----- */
const PRESETS = {
  today: () => { const d = dDay(new Date()); return [d, d]; },
  yesterday: () => { const d = dAdd(dDay(new Date()), -1); return [d, d]; },
  '7d': () => { const d = dDay(new Date()); return [dAdd(d, -6), d]; },
  '30d': () => { const d = dDay(new Date()); return [dAdd(d, -29), d]; },
  month: () => { const d = new Date(); return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 0)]; },
  lastmonth: () => { const d = new Date(); return [new Date(d.getFullYear(), d.getMonth() - 1, 1), new Date(d.getFullYear(), d.getMonth(), 0)]; },
  year: () => { const d = new Date(); return [new Date(d.getFullYear(), 0, 1), new Date(d.getFullYear(), 11, 31)]; }
};
const PRESET_LABEL = { today: 'today', yesterday: 'yesterday', '7d': 'last7', '30d': 'last30', month: 'thisMonth', lastmonth: 'lastMonth', year: 'thisYear' };
VB.register('picker', '[data-vb-picker]', el => {
  const kind = el.getAttribute('data-vb-picker') || 'date';
  const input = el.matches('input') ? el : el.querySelector('input:not([type="hidden"])');
  if (!input) return { el };
  const host = el.matches('input') ? (el.closest('.vb-field') || el) : el;
  const loc = localeOf(el);
  const fmt = el.getAttribute('data-vb-format') || { date: 'YYYY-MM-DD', datetime: 'YYYY-MM-DD HH:mm', time: 'HH:mm', month: 'YYYY-MM', range: 'YYYY-MM-DD' }[kind] || 'YYYY-MM-DD';
  const h24 = !/[hA]/.test(fmt);
  if (/^(date|time|datetime-local|month|week)$/.test(input.type)) input.type = 'text';   // the native pop-up would open over ours
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('aria-haspopup', 'dialog');
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) input.inputMode = 'none';
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; (host.matches('input') ? host.parentNode : host).appendChild(hidden); }
  const SEP = ' → ';
  const MULTI = kind === 'multiple';
  const MSEP = fmt.includes(',') ? '; ' : ', ';   /* several days: "2026-12-01, 2026-12-04" in the field, "2026-12-01,2026-12-04" in data-vb-name */
  const read = () => {
    const v = input.value.trim();
    if (kind === 'range') { const [a, b] = v.split(/\s*(?:→|–|\/| to )\s*/); return [dParseFmt(a, fmt, loc), dParseFmt(b, fmt, loc)]; }
    if (MULTI) return v ? v.split(MSEP.trim()).map(x => dParseFmt(x.trim(), fmt, loc)).filter(Boolean) : [];
    if (kind === 'time') { const d = dParseFmt(v, fmt, loc); return d; }
    return dParseFmt(v, fmt, loc);
  };
  const isoOf = v => (MULTI ? v.map(dIso).join(',') : kind === 'range' ? (v[0] ? `${dIso(v[0])}/${dIso(v[1] || v[0])}` : '') : !v ? '' : kind === 'time' ? `${pad2(v.getHours())}:${pad2(v.getMinutes())}` : kind === 'datetime' ? `${dIso(v)}T${pad2(v.getHours())}:${pad2(v.getMinutes())}` : kind === 'month' ? dIso(v).slice(0, 7) : dIso(v));
  const write = (v, silent) => {
    const text = MULTI ? v.map(d => dFormat(d, fmt, loc)).join(MSEP) : kind === 'range' ? (v[0] ? `${dFormat(v[0], fmt, loc)}${SEP}${dFormat(v[1] || v[0], fmt, loc)}` : '') : dFormat(v, fmt, loc);
    if (hidden) hidden.value = isoOf(v);
    if (!silent) { setInputValue(input, text); emit(el, 'change', { value: kind === 'range' ? null : v, start: kind === 'range' ? v[0] : null, end: kind === 'range' ? v[1] : null, iso: isoOf(v), text }); }
    else input.value = text;
  };
  /* the panel, built on first open */
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('data-vb-kind', kind);
  panel.setAttribute('data-vb-anim', el.getAttribute('data-vb-anim') || 'scale');
  COLORS.forEach(c => { if (el.classList.contains(`vb-${c}`) || (host.classList && host.classList.contains(`vb-${c}`))) panel.classList.add(`vb-${c}`); });
  const theme = el.closest('[data-vb-theme]');
  if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  let cal = null, time = null, built = false, draft = null;
  const min = dParse(el.getAttribute('data-vb-min')), max = dParse(el.getAttribute('data-vb-max'));
  function commit(close) {
    if (kind === 'range') write([cal.start, cal.end || cal.start]);
    else if (MULTI) write(cal.values.sort((a, b) => a - b));
    else if (kind === 'time') { const v = time.value; const d = new Date(); d.setHours(v.h, v.m, 0, 0); write(d); }
    else if (kind === 'datetime') { const base = cal.value || dDay(new Date()); const v = time.value; write(new Date(base.getFullYear(), base.getMonth(), base.getDate(), v.h, v.m)); }
    else write(cal.value);
    if (close) fp.close(true);
  }
  function build() {
    built = true;
    const body = document.createElement('div');
    body.className = 'vb-picker-body';
    if (kind === 'range') {
      const keys = (el.getAttribute('data-vb-presets') || 'today,yesterday,7d,30d,month,lastmonth,year').split(',').map(s => s.trim()).filter(k => PRESETS[k]);
      if (keys.length && el.getAttribute('data-vb-presets') !== 'none') {
        const ps = document.createElement('div');
        ps.className = 'vb-picker-presets';
        keys.forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-picker-preset'; b.textContent = T(PRESET_LABEL[k]); b.addEventListener('click', () => { cal.set(PRESETS[k]()); commit(true); }); ps.appendChild(b); });
        body.appendChild(ps);
      }
    }
    if (kind !== 'time') {
      const c = document.createElement('div');
      c.setAttribute('data-vb-variant', el.getAttribute('data-vb-calendar') || 'round');
      body.appendChild(c);
      const v = read();
      cal = calendarUI(c, {
        mode: kind === 'range' ? 'range' : MULTI ? 'multiple' : 'single', loc, first: firstDayOf(el), min, max, disable: calDisable(el),
        months: kind === 'range' ? (+el.getAttribute('data-vb-months') || (innerWidth >= 640 ? 2 : 1)) : 1,
        view: kind === 'month' ? 'months' : 'days', monthOnly: kind === 'month',
        value: kind === 'range' || MULTI ? null : v, values: MULTI ? v : [], start: kind === 'range' ? v[0] : null, end: kind === 'range' ? v[1] : null,
        onPick(c2, final) { if (kind === 'datetime' || MULTI) return; if (final) commit(true); }
      });
    }
    if (kind === 'time' || kind === 'datetime') {
      const t = document.createElement('div');
      body.appendChild(t);
      const v = read();
      time = timeUI(t, { look: el.getAttribute('data-vb-time') || 'columns', h24, step: +el.getAttribute('data-vb-step') || (kind === 'time' ? 5 : 5), value: v ? { h: v.getHours(), m: v.getMinutes() } : { h: new Date().getHours(), m: 0 },
        onChange(_v, final) { if (kind === 'time' && final && (el.getAttribute('data-vb-time') || 'columns') === 'clock') commit(true); } });
    }
    panel.appendChild(body);
    const foot = document.createElement('div');
    foot.className = 'vb-picker-foot';
    const btn = (key, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = `vb-picker-btn ${cls}`; b.textContent = T(key); b.addEventListener('click', fn); foot.appendChild(b); return b; };
    btn('clear', 'vb-is-ghost', () => { if (cal) cal.set(null); write(kind === 'range' ? [null, null] : MULTI ? [] : null); fp.close(true); });
    btn(kind === 'time' || kind === 'datetime' ? 'now' : 'today', 'vb-is-ghost', () => {
      const n = new Date();
      if (cal) cal.set(kind === 'range' ? [n, n] : MULTI ? [...cal.values.filter(d => !dSame(d, n)), n] : n);
      if (time) time.set({ h: n.getHours(), m: n.getMinutes() - (n.getMinutes() % (+el.getAttribute('data-vb-step') || 1)) });
      if (kind === 'date' || kind === 'month') commit(true);
    });
    if (kind !== 'date' && kind !== 'month') btn('done', 'vb-is-main', () => commit(true));
    panel.appendChild(foot);
  }
  const fp = floatPanel(host, panel, {
    focus: () => input.focus({ preventScroll: true }),
    onOpen() {
      if (!built) build();
      else {
        const v = read();
        if (cal) cal.set(kind === 'range' ? v : v);
        if (time && v && kind !== 'range' && !MULTI) time.set({ h: v.getHours(), m: v.getMinutes() });
      }
      if (time && time.repaint) requestAnimationFrame(time.repaint);
      if (time && time.reset) time.reset();
      host.classList.add('vb-is-picking');
    },
    onClose() { host.classList.remove('vb-is-picking'); }
  });
  input.addEventListener('click', () => fp.open());
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && (e.altKey || !fp.isOpen)) { e.preventDefault(); fp.open(); requestAnimationFrame(() => { const f = panel.querySelector('[tabindex="0"]'); if (f) f.focus(); }); }
    else if (e.key === 'Enter') { const v = read(); if (kind === 'range' ? v[0] : MULTI ? v.length : v) { write(v); fp.close(); } }
    else if (e.key === 'Tab') fp.close();
  });
  input.addEventListener('change', e => { if (e.isTrusted) { const v = read(); if (kind === 'range' ? v[0] : MULTI ? v.length : v) write(v, true); } });
  if (!input.readOnly && !input.disabled) fieldAction(host, input, 'picker', kind === 'time' ? 'clock' : 'calendar', T('choose'), () => { fp.toggle(); if (fp.isOpen) requestAnimationFrame(() => { const f = panel.querySelector('.vb-cal [tabindex="0"], .vb-time [tabindex="0"]'); if (f) f.focus({ preventScroll: true }); }); });
  const init = read();
  if (kind === 'range' ? init[0] : MULTI ? init.length : init) write(init, true);
  draft = null;
  return { el, open: () => fp.open(), close: () => fp.close(), toggle: () => fp.toggle(), get value() { return read(); }, set(v) { write(kind === 'range' || MULTI ? (v || (MULTI ? [] : [null, null])).map(x => (x instanceof Date ? x : dParse(x))) : (v instanceof Date ? v : kind === 'time' && typeof v === 'string' ? dParse(`2000-01-01T${v}`) : dParse(v))); } };
});

/* ----- colour ----- */
const clamp01 = v => Math.max(0, Math.min(1, v));
function hsvToRgb(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5) * 255, f(3) * 255, f(1) * 255].map(Math.round);
}
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const [h] = rgbToHsv(r * 255, g * 255, b * 255);
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
const hex2 = n => Math.round(n).toString(16).padStart(2, '0');
function parseColor(str) {
  str = String(str || '').trim();
  let m = /^#?([0-9a-f]{3,8})$/i.exec(str);
  if (m && [3, 4, 6, 8].includes(m[1].length)) {
    let x = m[1]; if (x.length <= 4) x = [...x].map(c => c + c).join('');
    return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1];
  }
  const probe = document.createElement('i');
  probe.style.color = ''; probe.style.color = str;
  if (!probe.style.color) return null;
  probe.style.display = 'none'; document.body.appendChild(probe);
  const c = getComputedStyle(probe).color; probe.remove();
  m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c) || /rgb\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(c);
  return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
}
function colorUI(host, o) {
  const look = o.look || 'classic';
  const st = { h: 0, s: 1, v: 1, a: 1, fmt: o.format || 'hex' };
  const set = rgba => { if (!rgba) return; const [h, s, v] = rgbToHsv(rgba[0], rgba[1], rgba[2]); if (s > 0 && v > 0) st.h = h; st.s = s; st.v = v; st.a = rgba[3] ?? 1; };
  set(parseColor(o.value || '#4f46e5'));
  const alpha = !!o.alpha;
  const sw = (o.swatches || []).filter(Boolean);
  host.classList.add('vb-cp');
  host.setAttribute('data-vb-look', look);
  const area = look === 'wheel' ? '<div class="vb-cp-wheel"><span class="vb-cp-thumb"></span></div>' : look === 'swatches' ? '' : '<div class="vb-cp-sv"><span class="vb-cp-thumb"></span></div>';
  const sliders = look === 'swatches' ? '' : `<div class="vb-cp-row">${window.EyeDropper ? `<button type="button" class="vb-cp-drop" aria-label="${T('pickColour')}"><i class="vb-i">${VB.icon('eyedropper')}</i></button>` : ''}<span class="vb-cp-preview"><i></i></span><div class="vb-cp-sliders">${look === 'wheel' ? '<div class="vb-cp-slider vb-cp-val" role="slider" tabindex="0" aria-label="Brightness"><span class="vb-cp-knob"></span></div>' : '<div class="vb-cp-slider vb-cp-hue" role="slider" tabindex="0" aria-label="Hue"><span class="vb-cp-knob"></span></div>'}${alpha ? '<div class="vb-cp-slider vb-cp-alpha" role="slider" tabindex="0" aria-label="Opacity"><span class="vb-cp-knob"></span></div>' : ''}</div></div>`;
  const inputs = look === 'swatches' ? '' : `<div class="vb-cp-inputs"><button type="button" class="vb-cp-fmt">HEX</button><input class="vb-cp-text" spellcheck="false" aria-label="Colour value"></div>`;
  host.innerHTML = area + sliders + inputs + (sw.length ? `<div class="vb-cp-swatches">${sw.map(c => `<button type="button" class="vb-cp-swatch" style="--vb-sw:${c}" data-vb-color="${c}" aria-label="${c}"></button>`).join('')}</div>` : '');
  const $c = s => host.querySelector(s);
  const rgb = () => hsvToRgb(st.h, st.s, st.v);
  const out = () => {
    const [r, g, b] = rgb();
    if (st.fmt === 'rgb') return st.a < 1 ? `rgba(${r}, ${g}, ${b}, ${+st.a.toFixed(2)})` : `rgb(${r}, ${g}, ${b})`;
    if (st.fmt === 'hsl') { const [h, s, l] = rgbToHsl(r, g, b); return st.a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${+st.a.toFixed(2)})` : `hsl(${h}, ${s}%, ${l}%)`; }
    return `#${hex2(r)}${hex2(g)}${hex2(b)}${st.a < 1 ? hex2(st.a * 255) : ''}`;
  };
  const paint = (skipText) => {
    const [r, g, b] = rgb();
    host.style.setProperty('--vb-cp-h', st.h);
    host.style.setProperty('--vb-cp-rgb', `${r} ${g} ${b}`);
    host.style.setProperty('--vb-cp-a', st.a);
    host.style.setProperty('--vb-cp-v', st.v);
    const t = $c('.vb-cp-sv .vb-cp-thumb');
    if (t) { t.style.left = `${st.s * 100}%`; t.style.top = `${(1 - st.v) * 100}%`; }
    const w = $c('.vb-cp-wheel .vb-cp-thumb');
    if (w) { const a = st.h / 180 * Math.PI; w.style.left = `${50 + Math.sin(a) * st.s * 50}%`; w.style.top = `${50 - Math.cos(a) * st.s * 50}%`; }
    const k = (s, v) => { const n = $c(`${s} .vb-cp-knob`); if (n) { n.style.left = `${v * 100}%`; n.parentElement.setAttribute('aria-valuenow', Math.round(v * 100)); } };
    k('.vb-cp-hue', st.h / 360); k('.vb-cp-alpha', st.a); k('.vb-cp-val', st.v);
    const f = $c('.vb-cp-fmt'); if (f) f.textContent = st.fmt.toUpperCase();
    const ti = $c('.vb-cp-text'); if (ti && !skipText) ti.value = out();
    host.querySelectorAll('.vb-cp-swatch').forEach(s => { const p = parseColor(s.getAttribute('data-vb-color')); s.classList.toggle('vb-is-selected', !!p && p[0] === r && p[1] === g && p[2] === b); });
  };
  const changed = (final, skipText) => { paint(skipText); if (o.onChange) o.onChange(out(), final); };
  const sv = $c('.vb-cp-sv');
  if (sv) dragArea(sv, (x, y, e, end) => { if (end) return changed(true); st.s = x; st.v = 1 - y; changed(false); });
  const wheel = $c('.vb-cp-wheel');
  if (wheel) dragArea(wheel, (x, y, e, end) => { if (end) return changed(true); const dx = x - .5, dy = y - .5; let a = Math.atan2(dx, -dy) * 180 / Math.PI; if (a < 0) a += 360; st.h = a; st.s = clamp01(Math.hypot(dx, dy) * 2); changed(false); });
  [['.vb-cp-hue', 'h', 360], ['.vb-cp-alpha', 'a', 1], ['.vb-cp-val', 'v', 1]].forEach(([sel, key, span]) => {
    const s = $c(sel); if (!s) return;
    dragArea(s, (x, y, e, end) => { if (end) return changed(true); st[key] = x * span; changed(false); });
    s.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d) return; e.preventDefault(); st[key] = Math.max(0, Math.min(span, st[key] + d * span / (e.shiftKey ? 10 : 100))); changed(true); });
  });
  const fb = $c('.vb-cp-fmt');
  if (fb) fb.addEventListener('click', () => { st.fmt = { hex: 'rgb', rgb: 'hsl', hsl: 'hex' }[st.fmt]; changed(false); });
  const ti = $c('.vb-cp-text');
  if (ti) ti.addEventListener('input', () => { const p = parseColor(ti.value); if (p) { set(p); changed(false, true); } });
  if (ti) ti.addEventListener('change', () => changed(true));
  host.addEventListener('click', e => { const s = e.target.closest('.vb-cp-swatch'); if (s) { set(parseColor(s.getAttribute('data-vb-color'))); changed(true); } });
  const dp = $c('.vb-cp-drop');
  if (dp) dp.addEventListener('click', async () => { try { const r = await new window.EyeDropper().open(); set(parseColor(r.sRGBHex)); changed(true); } catch (_) { /* cancelled */ } });
  paint();
  return { el: host, get value() { return out(); }, set(v) { set(parseColor(v)); paint(); }, get rgba() { return [...rgb(), st.a]; } };
}
VB.icons.eyedropper = '<path d="M14.5 4.5l5 5M17 2.5a2.1 2.1 0 013 3l-3 3-3-3z"/><path d="M13.5 7.5L5 16v3h3l8.5-8.5"/>';
VB.icons.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>';
const SWATCHES = '#ef4444,#f97316,#f59e0b,#eab308,#84cc16,#22c55e,#14b8a6,#06b6d4,#0ea5e9,#3b82f6,#6366f1,#8b5cf6,#a855f7,#d946ef,#ec4899,#f43f5e,#0f172a,#475569,#94a3b8,#ffffff';
/* .vb-colorpicker: inline (data-vb-variant classic | wheel | swatches | compact), data-vb-value, data-vb-alpha,
   data-vb-swatches="#..,#.." ("none" = no palette), data-vb-format hex | rgb | hsl, data-vb-name. vb:change { value } */
VB.register('colorpicker', '.vb-colorpicker', el => {
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  const swa = el.getAttribute('data-vb-swatches');
  const ui = colorUI(el, { look: variantOf(el) || 'classic', value: el.getAttribute('data-vb-value'), alpha: el.hasAttribute('data-vb-alpha'), format: el.getAttribute('data-vb-format') || 'hex',
    swatches: swa === 'none' ? [] : (swa || SWATCHES).split(','),
    onChange(v, final) { el.setAttribute('data-vb-value', v); if (hidden) hidden.value = v; emit(el, final ? 'change' : 'input', { value: v }); } });
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; hidden.value = ui.value; el.appendChild(hidden); }
  return { el, get value() { return ui.value; }, set: v => ui.set(v) };
});
/* data-vb-colorpicker on a field / input: the field shows a swatch and opens a colour panel. The attribute's
   value is the panel look (classic | wheel | swatches); data-vb-alpha, data-vb-swatches, data-vb-format as above */
VB.register('colorfield', '[data-vb-colorpicker]', el => {
  const input = el.matches('input') ? el : el.querySelector('input:not([type="hidden"])');
  if (!input) return { el };
  const host = el.matches('input') ? (el.closest('.vb-field') || el) : el;
  if (input.type === 'color') input.type = 'text';
  input.setAttribute('autocomplete', 'off'); input.spellcheck = false;
  /* the swatch is the button on the right (the field's action strip, like the other pickers' buttons) */
  const btn = fieldAction(host, input, 'color', 'eyedropper', T('choose'), () => { fp.toggle(); });
  btn.innerHTML = '<span class="vb-color-chip" aria-hidden="true"></span>';
  btn.addEventListener('mousedown', e => e.preventDefault());
  const chip = btn.firstChild;
  const paintChip = () => { const p = parseColor(input.value); chip.style.setProperty('--vb-sw', p ? `rgba(${p[0]},${p[1]},${p[2]},${p[3]})` : 'transparent'); };
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-color-panel';
  panel.setAttribute('data-vb-anim', el.getAttribute('data-vb-anim') || 'scale');
  const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  let ui = null;
  const swa = el.getAttribute('data-vb-swatches');
  const fp = floatPanel(host, panel, {
    focus: () => input.focus({ preventScroll: true }),
    onOpen() {
      if (!ui) { const box = document.createElement('div'); panel.appendChild(box); ui = colorUI(box, { look: el.getAttribute('data-vb-colorpicker') || 'classic', value: input.value || '#4f46e5', alpha: el.hasAttribute('data-vb-alpha'), format: el.getAttribute('data-vb-format') || 'hex', swatches: swa === 'none' ? [] : (swa || SWATCHES).split(','), onChange(v, final) { setInputValue(input, v); paintChip(); if (final) emit(el, 'change', { value: v }); } }); }
      else if (input.value) ui.set(input.value);
    }
  });
  input.addEventListener('input', paintChip);
  input.addEventListener('click', () => fp.open());
  input.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); fp.open(); } else if (e.key === 'Tab') fp.close(); });
  paintChip();
  return { el, open: () => fp.open(), close: () => fp.close(), get value() { return input.value; }, set(v) { setInputValue(input, v); paintChip(); if (ui) ui.set(v); } };
});

// ---- 10-inputs-plus.js ----
/* ==========================================================================
   More inputs: e-mail completion, one-time code, password strength, input masks
   ========================================================================== */

/* ----- e-mail: completes the domain as you type (Tab or the right arrow accepts) and catches typos ----- */
const EMAIL_DOMAINS = 'gmail.com,outlook.com,hotmail.com,yahoo.com,icloud.com,proton.me,protonmail.com,live.com,aol.com,gmx.com,gmx.de,web.de,yandex.com,mail.com,zoho.com,me.com,msn.com,qq.com,163.com,naver.com'.split(',');
function editDistance(a, b) {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
VB.register('email', '[data-vb-email]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const host = el.matches('input') ? el.parentElement : el;
  if (input.type !== 'email') input.type = 'email';
  const extra = (el.getAttribute('data-vb-email') || '').split(',').map(s => s.trim().toLowerCase()).filter(d => d && d !== 'true');
  const domains = [...extra, ...EMAIL_DOMAINS.filter(d => !extra.includes(d))];
  if (el !== host) for (const a of ['data-vb-suggest', 'data-vb-anim']) if (el.hasAttribute(a)) host.setAttribute(a, el.getAttribute(a));
  if (!host.hasAttribute('data-vb-suggest')) host.setAttribute('data-vb-suggest', 'ghost');
  /* list / chips offer whole addresses (or the domains) once there is a name before the @ */
  const source = () => {
    const v = input.value.trim(), at = v.indexOf('@');
    if (!v || /\s/.test(v)) return [];
    const name = at < 0 ? v : v.slice(0, at), typed = at < 0 ? '' : v.slice(at + 1).toLowerCase();
    if (!name) return [];
    return domains.filter(d => d.startsWith(typed) && d !== typed).slice(0, 6).map(d => ({ value: `${name}@${d}`, html: `${escT(name)}<mark>@${escT(typed)}</mark>${escT(d.slice(typed.length))}`, label: `@${d}` }))
      .map(o => (host.getAttribute('data-vb-suggest') === 'chips' ? { ...o, html: `@${escT(o.value.split('@')[1])}` } : o));
  };
  const sug = suggester(host, input, {
    source,
    ghost: v => { const at = v.lastIndexOf('@'); if (at < 1) return ''; const typed = v.slice(at + 1).toLowerCase(); const hit = typed && domains.find(d => d.startsWith(typed) && d !== typed); return hit ? hit.slice(typed.length) : ''; },
    pick: v => { emit(el, 'select', { value: v }); verify(); }
  });
  /* "Did you mean ...?" for a near-miss domain */
  const tip = document.createElement('button');
  tip.type = 'button'; tip.className = 'vb-email-tip'; tip.hidden = true;
  if (el.classList.contains('vb-field')) el.appendChild(tip); else input.after(tip);
  /* data-vb-verify: a tick (or a cross) drawn in the field once the address is complete */
  const mark = el.hasAttribute('data-vb-verify') ? document.createElement('span') : null;
  if (mark) { mark.className = 'vb-email-mark'; mark.setAttribute('aria-hidden', 'true'); mark.innerHTML = '<svg viewBox="0 0 24 24"><path class="vb-ok" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/><path class="vb-bad" d="M7 7l10 10M17 7L7 17" pathLength="1"/></svg>'; host.appendChild(mark); }
  const valid = v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);
  function verify() {
    if (!mark) return;
    const v = input.value.trim();
    host.classList.toggle('vb-email-ok', !!v && valid(v));
    host.classList.toggle('vb-email-bad', !!v && !valid(v) && document.activeElement !== input);
  }
  const check = () => {
    const v = input.value.trim(), at = v.lastIndexOf('@');
    tip.hidden = true;
    if (at < 1) return;
    const dom = v.slice(at + 1).toLowerCase();
    if (!dom || domains.includes(dom)) return;
    let best = null, bd = 3;
    for (const d of domains) { const k = editDistance(dom, d); if (k < bd) { bd = k; best = d; } }
    if (best && bd <= 2) { tip.innerHTML = 'Did you mean <b></b>?'; tip.querySelector('b').textContent = `${v.slice(0, at + 1)}${best}`; tip.hidden = false; tip.onclick = () => { setInputValue(input, `${v.slice(0, at + 1)}${best}`); tip.hidden = true; verify(); input.focus(); }; }
  };
  input.addEventListener('input', () => { tip.hidden = true; verify(); });
  input.addEventListener('blur', () => { check(); verify(); });
  return { el, input, accept: sug.accept };
});

/* ----- one-time code: N single-character boxes; paste fills them all; vb:complete when full ----- */
VB.register('otp', '.vb-otp', el => {
  const n = Math.max(2, Math.min(12, +el.getAttribute('data-vb-length') || 6));
  const alpha = el.getAttribute('data-vb-type') === 'text';
  const mask = el.hasAttribute('data-vb-mask');
  const groups = +el.getAttribute('data-vb-group') || 0;
  const name = el.getAttribute('data-vb-name');
  el.setAttribute('role', 'group');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Verification code');
  el.innerHTML = '';
  const boxes = [];
  for (let i = 0; i < n; i++) {
    if (groups && i && i % groups === 0) { const s = document.createElement('span'); s.className = 'vb-otp-sep'; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); }
    const b = document.createElement('input');
    b.className = 'vb-otp-box'; b.maxLength = n; b.autocomplete = i === 0 ? 'one-time-code' : 'off';
    b.inputMode = alpha ? 'text' : 'numeric'; if (!alpha) b.pattern = '[0-9]*';
    if (mask) b.type = 'password';
    b.setAttribute('aria-label', `Character ${i + 1} of ${n}`);
    el.appendChild(b); boxes.push(b);
  }
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  const ok = ch => (alpha ? /^[a-z0-9]$/i.test(ch) : /^\d$/.test(ch));
  const value = () => boxes.map(b => b.value).join('');
  const sync = () => {
    const v = value();
    if (hidden) hidden.value = v;
    el.classList.toggle('vb-is-complete', v.length === n);
    boxes.forEach(b => b.classList.toggle('vb-is-filled', !!b.value));
    emit(el, 'input', { value: v });
    if (v.length === n) emit(el, 'complete', { value: v });
  };
  const spread = (from, text) => {
    const chars = [...text].filter(ok);
    let k = from;
    for (const ch of chars) { if (k >= n) break; boxes[k].value = alpha ? ch.toUpperCase() : ch; boxes[k].classList.remove('vb-is-pop'); reflow(boxes[k]); boxes[k].classList.add('vb-is-pop'); k++; }
    boxes[Math.min(k, n - 1)].focus();
    sync();
  };
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => { const v = b.value; b.value = ''; spread(i, v); });
    b.addEventListener('keydown', e => {
      if (e.key === 'Backspace') { e.preventDefault(); if (b.value) b.value = ''; else if (i) { boxes[i - 1].value = ''; boxes[i - 1].focus(); } sync(); }
      else if (e.key === 'ArrowLeft' && i) { e.preventDefault(); boxes[i - 1].focus(); }
      else if (e.key === 'ArrowRight' && i < n - 1) { e.preventDefault(); boxes[i + 1].focus(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !ok(e.key)) e.preventDefault();
    });
    b.addEventListener('paste', e => { e.preventDefault(); spread(i, (e.clipboardData || window.clipboardData).getData('text')); });
    b.addEventListener('focus', () => b.select());
  });
  const init = el.getAttribute('data-vb-value'); if (init) spread(0, init);
  return {
    el, get value() { return value(); },
    clear() { boxes.forEach(b => { b.value = ''; }); boxes[0].focus(); sync(); },
    invalid() { el.classList.remove('vb-is-invalid'); reflow(el); el.classList.add('vb-is-invalid'); setTimeout(() => el.classList.remove('vb-is-invalid'), 700); },
    focus() { (boxes.find(b => !b.value) || boxes[n - 1]).focus(); }
  };
});

/* ----- password strength: data-vb-strength="bar | segments | rules" on a password field ----- */
const STRENGTH_RULES = [['len', '8+ characters', v => v.length >= 8], ['upper', 'An upper-case letter', v => /[A-Z]/.test(v)], ['lower', 'A lower-case letter', v => /[a-z]/.test(v)], ['num', 'A number', v => /\d/.test(v)], ['sym', 'A symbol', v => /[^A-Za-z0-9]/.test(v)]];
const STRENGTH_WORDS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
function passwordScore(v) {
  if (!v) return 0;
  let s = 0;
  s += Math.min(4, Math.floor(v.length / 4));
  s += STRENGTH_RULES.slice(1).filter(r => r[2](v)).length;
  if (/(.)\1{2,}/.test(v)) s -= 1;
  if (/^(?:123|abc|qwe|pass|admin|letmein|welcome)/i.test(v)) s -= 2;
  if (v.length < 6) return 1;
  return Math.max(1, Math.min(4, Math.round(s / 2)));
}
VB.register('strength', '[data-vb-strength]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const look = el.getAttribute('data-vb-strength') || 'segments';
  const meter = document.createElement('div');
  meter.className = 'vb-strength'; meter.setAttribute('data-vb-look', look); meter.setAttribute('aria-live', 'polite');
  meter.innerHTML = `<div class="vb-strength-bar">${'<i></i>'.repeat(4)}</div><span class="vb-strength-word"></span>${look === 'rules' ? `<ul class="vb-strength-rules">${STRENGTH_RULES.map(r => `<li data-vb-rule="${r[0]}">${r[1]}</li>`).join('')}</ul>` : ''}`;
  (el.matches('input') ? input : el).after(meter);
  const sync = () => {
    const v = input.value, s = passwordScore(v);
    meter.style.setProperty('--vb-s', s);
    meter.setAttribute('data-vb-score', v ? s : 0);
    meter.querySelector('.vb-strength-word').textContent = v ? STRENGTH_WORDS[s] : '';
    meter.querySelectorAll('[data-vb-rule]').forEach(li => li.classList.toggle('vb-is-ok', STRENGTH_RULES.find(r => r[0] === li.getAttribute('data-vb-rule'))[2](v)));
    emit(el, 'strength', { score: v ? s : 0 });
  };
  input.addEventListener('input', sync);
  sync();
  return { el, get score() { return passwordScore(input.value); } };
});

/* ----- masks: data-vb-mask="(999) 999-9999" (9 digit, a letter, * either; anything else is kept as typed)
   or a named one: card | date | time | iban | currency (data-vb-currency="EUR") | integer | decimal ----- */
const NAMED_MASKS = { card: '9999 9999 9999 9999', date: '99/99/9999', time: '99:99', iban: 'aa99 **** **** **** **** **** **** **', zip: '99999', ssn: '999-99-9999' };
VB.register('mask', '[data-vb-mask]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const kind = el.getAttribute('data-vb-mask');
  const loc = localeOf(el);
  if (kind === 'currency' || kind === 'decimal' || kind === 'integer') {
    input.inputMode = kind === 'integer' ? 'numeric' : 'decimal';
    const cur = el.getAttribute('data-vb-currency') || '';
    const nf = new Intl.NumberFormat(loc, { maximumFractionDigits: kind === 'integer' ? 0 : 2 });
    const dec = (1.5).toLocaleString(loc).charAt(1);
    const sym = cur ? (() => { try { return new Intl.NumberFormat(loc, { style: 'currency', currency: cur }).formatToParts(1).find(p => p.type === 'currency').value; } catch (_) { return cur; } })() : '';
    if (sym) { el.classList.add('vb-has-prefix'); el.setAttribute('data-vb-prefix', sym); }
    const parse = s => { const t = String(s).replace(new RegExp(`[^0-9${dec === ',' ? ',' : '.'}-]`, 'g'), '').replace(dec, '.'); return t === '' || t === '-' ? null : +t; };
    const fmt = () => {
      const v = input.value;
      const endDec = kind !== 'integer' && v.endsWith(dec);
      const m = v.split(dec);
      const n = parse(v);
      if (n === null) { input.dataset.vbNumber = ''; return; }
      let out = nf.format(Math.trunc(n) || 0).replace(/^-?0$/, n < 0 ? '-0' : '0');
      if (Math.trunc(n) === 0 && n < 0) out = '-0';
      if (kind !== 'integer' && m.length > 1) out += dec + m[1].replace(/\D/g, '').slice(0, 2); else if (endDec) out += dec;
      const atEnd = input.selectionStart === v.length;
      input.value = out; input.dataset.vbNumber = String(n);
      if (atEnd) input.setSelectionRange(out.length, out.length);
    };
    input.addEventListener('input', fmt);
    fmt();
    return { el, get number() { return parse(input.value); } };
  }
  const pat = NAMED_MASKS[kind] || kind;
  const test = (p, ch) => (p === '9' ? /\d/.test(ch) : p === 'a' ? /[a-z]/i.test(ch) : p === '*' ? /[a-z0-9]/i.test(ch) : false);
  if (/^[9\W]+$/.test(pat)) input.inputMode = 'numeric';
  if (!input.placeholder && el.hasAttribute('data-vb-mask-placeholder')) input.placeholder = pat.replace(/[9a*]/g, '_');
  input.maxLength = pat.length;
  const apply = () => {
    const raw = [...input.value].filter(ch => /[a-z0-9]/i.test(ch));
    let out = '', k = 0;
    for (const p of pat) {
      if (k >= raw.length) break;
      if (p === '9' || p === 'a' || p === '*') { while (k < raw.length && !test(p, raw[k])) k++; if (k < raw.length) out += p === 'a' ? raw[k++].toUpperCase() : raw[k++]; }
      else out += p;
    }
    const atEnd = input.selectionStart === input.value.length;
    input.value = out;
    if (atEnd) input.setSelectionRange(out.length, out.length);
    el.classList.toggle('vb-is-complete', out.length === pat.length);
  };
  input.addEventListener('input', e => { if (e.inputType && e.inputType.startsWith('delete')) { el.classList.remove('vb-is-complete'); return; } apply(); });
  apply();
  return { el, get raw() { return input.value.replace(/[^a-z0-9]/gi, ''); }, get complete() { return input.value.length === pat.length; } };
});

// ---- 11-phone-emoji-ranking.js ----
/* ==========================================================================
   More inputs: phone number (country + format), emoji picker (inline, or on a field), ranking
   ========================================================================== */
/* ----- phone: a country button (flag + dial code, searchable list) in front of a tel field; formats as you type,
   keeps the E.164 number (+4420...) in data-vb-name's hidden input. data-vb-country="GB", data-vb-countries="GB,FR,DE" ----- */
const DIAL = 'AF93AL355DZ213AS1AD376AO244AI1AG1AR54AM374AW297AU61AT43AZ994BS1BH973BD880BB1BY375BE32BZ501BJ229BM1BT975BO591BA387BW267BR55BN673BG359BF226BI257KH855CM237CA1CV238KY1CF236TD235CL56CN86CO57KM269CG242CD243CR506CI225HR385CU53CW599CY357CZ420DK45DJ253DM1DO1EC593EG20SV503GQ240ER291EE372SZ268ET251FJ679FI358FR33GF594PF689GA241GM220GE995DE49GH233GI350GR30GL299GD1GP590GU1GT502GN224GW245GY592HT509HN504HK852HU36IS354IN91ID62IR98IQ964IE353IL972IT39JM1JP81JO962KZ7KE254KI686XK383KW965KG996LA856LV371LB961LS266LR231LY218LI423LT370LU352MO853MG261MW265MY60MV960ML223MT356MH692MQ596MR222MU230YT262MX52FM691MD373MC377MN976ME382MS1MA212MZ258MM95NA264NR674NP977NL31NC687NZ64NI505NE227NG234KP850MK389NO47OM968PK92PW680PS970PA507PG675PY595PE51PH63PL48PT351PR1QA974RE262RO40RU7RW250KN1LC1VC1WS685SM378ST239SA966SN221RS381SC248SL232SG65SX1SK421SI386SB677SO252ZA27KR82SS211ES34LK94SD249SR597SE46CH41SY963TW886TJ992TZ255TH66TL670TG228TO676TT1TN216TR90TM993TC1TV688UG256UA380AE971GB44US1UY598UZ998VU678VA39VE58VN84VG1VI1YE967ZM260ZW263FO298JE44GG44IM44CK682NU683FK500';
const COUNTRIES = (() => { const out = []; DIAL.replace(/([A-Z]{2})(\d+)/g, (m, c, d) => { out.push([c, d]); return ''; }); return out; })();
const PHONE_MASK = { US: '(###) ###-####', CA: '(###) ###-####', GB: '#### ######', DE: '#### ########', FR: '# ## ## ## ##', ES: '### ## ## ##', IT: '### ### ####', NL: '# ########', BE: '### ## ## ##', CH: '## ### ## ##', AT: '### #######',
  AU: '### ### ###', NZ: '## ### ####', JP: '##-####-####', CN: '### #### ####', IN: '#####-#####', ID: '###-####-#####', SG: '#### ####', MY: '##-### ####', PH: '### ### ####', TH: '## ### ####', VN: '### ### ####',
  KR: '##-####-####', BR: '(##) #####-####', MX: '## #### ####', AR: '## ####-####', RO: '### ### ###', PL: '### ### ###', PT: '### ### ###', SE: '##-### ## ##', NO: '### ## ###', DK: '## ## ## ##', IE: '## ### ####', ZA: '## ### ####', AE: '## ### ####', TR: '### ### ## ##', RU: '### ###-##-##' };
const flagOf = c => String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
function regionNames(loc) { try { return new Intl.DisplayNames([loc, 'en'], { type: 'region' }); } catch (_) { return { of: c => c }; } }
function applyPattern(digits, pat) {
  let out = '', k = 0;
  for (const ch of pat) { if (k >= digits.length) break; if (ch === '#') out += digits[k++]; else out += ch; }
  return k < digits.length ? out + digits.slice(k) : out;
}
const PHONE_CC_LOOK = { 'panel-aside': 'filled', 'icon-panel': 'filled', 'icon-divider': 'outline', 'icon-push': 'outline', 'circle-flood': 'filled' };
VB.register('phone', '.vb-phone', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  input.type = 'tel'; input.inputMode = 'tel'; if (!input.autocomplete) input.autocomplete = 'tel-national';
  const loc = localeOf(el), rn = regionNames(loc);
  const only = (el.getAttribute('data-vb-countries') || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
  const list = COUNTRIES.filter(([c]) => !only.length || only.includes(c)).map(([c, d]) => ({ c, d, n: rn.of(c) || c })).sort((a, b) => a.n.localeCompare(b.n, loc));
  const guess = (() => { try { return (new Intl.Locale(loc).maximize().region) || 'US'; } catch (_) { return 'US'; } })();
  let cur = list.find(x => x.c === (el.getAttribute('data-vb-country') || '').toUpperCase()) || list.find(x => x.c === guess) || list[0];
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  /* the country button: in front of a .vb-field it is a field of the same look (its base input variant), so it gets the
     same border, fill or line; the icon looks take their plain counterpart (the icon stays on the number) */
  const field = input.closest('.vb-field');
  let btn;
  if (field && field.parentNode === el) {
    const cc = document.createElement('span');
    const look = variantOf(field);
    cc.className = ['vb-field', 'vb-phone-cc', 'vb-has-placeholder', ...[...field.classList].filter(c => /^vb-(xs|sm|lg|xl|[a-z]+)$/.test(c) && c !== 'vb-field' && !c.startsWith('vb-is-') && !c.startsWith('vb-has-'))].join(' ');
    const plain = PHONE_CC_LOOK[look] || look;
    if (plain) cc.setAttribute('data-vb-variant', plain);
    cc.setAttribute('data-vb-icon', 'none');
    cc.innerHTML = `<button type="button" class="vb-field-input vb-phone-country" aria-haspopup="listbox"></button><label class="vb-field-label"><span class="vb-field-text">${T('country')}</span></label>`;
    el.insertBefore(cc, el.firstChild);
    btn = cc.firstChild;
    VB.init(cc);
    /* it looks used (filled) when the number is */
    const mirror = () => { const on = field.classList.contains('vb-is-filled'); btn.value = on ? 'x' : ''; cc.classList.toggle('vb-is-filled', on); };
    new MutationObserver(mirror).observe(field, { attributes: true, attributeFilter: ['class'] });
    mirror();
  } else {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vb-phone-country vb-input-group-text'; btn.setAttribute('aria-haspopup', 'listbox');
    el.insertBefore(btn, el.firstChild);
  }
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-phone-panel';
  panel.innerHTML = `<input class="vb-phone-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}"><div class="vb-phone-list" role="listbox"></div>`;
  const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  const search = panel.querySelector('input'), box = panel.querySelector('.vb-phone-list');
  const fill = q => {
    q = q.trim().toLowerCase().replace(/^\+/, '');
    box.innerHTML = '';
    list.filter(x => !q || x.n.toLowerCase().includes(q) || x.d.startsWith(q) || x.c.toLowerCase() === q).forEach(x => {
      const o = document.createElement('button');
      o.type = 'button'; o.className = 'vb-phone-opt'; o.setAttribute('role', 'option'); o.setAttribute('data-vb-c', x.c);
      o.innerHTML = `<span class="vb-flag">${flagOf(x.c)}</span><span></span><small>+${x.d}</small>`;
      o.children[1].textContent = x.n;
      if (x === cur) o.setAttribute('aria-selected', 'true');
      box.appendChild(o);
    });
  };
  const fp = floatPanel(el, panel, { focus: () => btn.focus(), onOpen() { search.value = ''; fill(''); requestAnimationFrame(() => { search.focus(); const s = box.querySelector('[aria-selected]'); if (s) s.scrollIntoView({ block: 'center' }); }); } });
  const digits = () => input.value.replace(/\D/g, '');
  const sync = silent => {
    btn.innerHTML = `<span class="vb-flag">${flagOf(cur.c)}</span><span>+${cur.d}</span><i class="vb-i">${VB.icon('chevron-down')}</i>`;
    btn.setAttribute('aria-label', `${cur.n} +${cur.d}`);
    el.setAttribute('data-vb-country', cur.c);
    const d = digits().replace(/^0+/, cur.c === 'IT' ? '' : '');
    const e164 = d ? `+${cur.d}${d}` : '';
    if (hidden) hidden.value = e164;
    if (!silent) emit(el, 'change', { country: cur.c, dial: cur.d, national: input.value, e164 });
  };
  const format = () => {
    let raw = input.value;
    if (/^\s*(\+|00)/.test(raw)) {
      const d = raw.replace(/\D/g, '').replace(/^00/, '');
      const hit = list.filter(x => d.startsWith(x.d)).sort((a, b) => b.d.length - a.d.length || (a.c === cur.c ? -1 : 1))[0];
      if (!hit) { input.value = `+${d}`; return; }       /* still typing the dial code (they are prefix-free) */
      cur = hit; raw = d.slice(hit.d.length);
    }
    const d = raw.replace(/\D/g, '');
    const pat = PHONE_MASK[cur.c];
    const next = pat ? applyPattern(d, pat) : d.replace(/(\d{3})(?=\d)/g, '$1 ');
    if (next !== input.value) { const atEnd = input.selectionStart === input.value.length; input.value = next; if (atEnd) input.setSelectionRange(next.length, next.length); }
    sync();
  };
  input.addEventListener('input', format);
  btn.addEventListener('click', () => fp.toggle());
  search.addEventListener('input', () => fill(search.value));
  search.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); const f = box.querySelector('.vb-phone-opt'); if (f) f.focus(); } else if (e.key === 'Enter') { e.preventDefault(); const f = box.querySelector('.vb-phone-opt'); if (f) f.click(); } });
  box.addEventListener('keydown', e => { const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (!d) return; e.preventDefault(); const n = e.target[d]; if (n) n.focus(); else if (e.key === 'ArrowUp') search.focus(); });
  box.addEventListener('click', e => { const o = e.target.closest('.vb-phone-opt'); if (!o) return; cur = list.find(x => x.c === o.getAttribute('data-vb-c')); format(); fp.close(); input.focus(); });
  format(); sync(true);
  return { el, get country() { return cur.c; }, setCountry(c) { const x = list.find(y => y.c === String(c).toUpperCase()); if (x) { cur = x; format(); } }, get e164() { return hidden ? hidden.value : ''; } };
});

VB.icons.smile = '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/><path d="M9 9.5h.01M15 9.5h.01"/>';
/* ----- emoji: a picker panel (search, categories, recent). data-vb-emoji on a field / textarea / [contenteditable]
   adds a smile button that inserts at the caret; .vb-emoji is an inline picker. vb:select { emoji } ----- */
const EMOJI = [
  ['Smileys', '😀 grin happy|😃 smile happy|😄 laugh happy|😁 beam grin|😆 laugh squint|😅 sweat laugh|🤣 rofl laugh|😂 joy tears laugh|🙂 slight smile|🙃 upside|😉 wink|😊 blush smile|😇 angel halo|🥰 love hearts|😍 heart eyes love|🤩 star struck|😘 kiss|😗 kiss|😚 kiss|😋 yum tongue|😛 tongue|😜 wink tongue|🤪 zany crazy|😝 squint tongue|🤑 money|🤗 hug|🤭 oops hand|🤫 shush quiet|🤔 think|🤐 zipper|🤨 raised eyebrow|😐 neutral|😑 expressionless|😶 no mouth|😏 smirk|😒 unamused|🙄 eye roll|😬 grimace|😌 relieved|😔 pensive|😪 sleepy|🤤 drool|😴 sleep|😷 mask sick|🤒 thermometer sick|🤕 bandage hurt|🤢 nausea|🤮 vomit|🥵 hot|🥶 cold|🥴 woozy|😵 dizzy|🤯 mind blown|🤠 cowboy|🥳 party|😎 cool sunglasses|🤓 nerd|🧐 monocle|😕 confused|😟 worried|🙁 frown|😮 open mouth wow|😯 hushed|😲 astonished|😳 flushed|🥺 pleading|😦 frown|😧 anguished|😨 fearful|😰 anxious sweat|😥 sad relieved|😢 cry|😭 sob cry|😱 scream|😖 confounded|😣 persevere|😞 disappointed|😓 sweat|😩 weary|😫 tired|🥱 yawn|😤 triumph steam|😡 angry pout|😠 angry|🤬 swear|😈 devil|👿 imp|💀 skull|💩 poop|🤡 clown|👻 ghost|👽 alien|🤖 robot|😺 cat smile|😸 cat grin|😹 cat joy|😻 cat heart|🙈 see no evil monkey|🙉 hear no evil|🙊 speak no evil'],
  ['People', '👋 wave hello|🤚 hand|✋ raised hand|🖐 hand fingers|👌 ok|🤌 pinched|🤏 pinch small|✌️ victory peace|🤞 fingers crossed luck|🤟 love you|🤘 rock|🤙 call me|👈 left|👉 right|👆 up|👇 down|☝️ point up|👍 thumbs up like yes|👎 thumbs down no|✊ fist|👊 punch|🤛 fist left|🤜 fist right|👏 clap|🙌 raise hands|👐 open hands|🤲 palms|🤝 handshake deal|🙏 pray thanks please|✍️ write|💅 nail polish|💪 muscle strong|🧠 brain|👀 eyes look|👁 eye|👄 mouth|🗣 speak|👶 baby|🧒 child|👦 boy|👧 girl|🧑 person|👨 man|👩 woman|🧓 older|👴 old man|👵 old woman|👮 police|🕵️ detective|💂 guard|👷 builder worker|🤴 prince|👸 princess|🧑‍💻 developer coder|🧑‍🔧 mechanic|🧑‍🍳 cook chef|🧑‍🚀 astronaut|🧑‍⚕️ doctor health|🧑‍🏫 teacher|🧑‍🎨 artist|🦸 superhero|🧙 wizard|🧛 vampire|🧜 merperson|🧚 fairy|💃 dance|🕺 dance man|🏃 run|🚶 walk|🧘 yoga|🛌 sleep bed|👫 couple|👪 family'],
  ['Nature', '🐶 dog|🐱 cat|🐭 mouse|🐹 hamster|🐰 rabbit bunny|🦊 fox|🐻 bear|🐼 panda|🐨 koala|🐯 tiger|🦁 lion|🐮 cow|🐷 pig|🐸 frog|🐵 monkey|🐔 chicken|🐧 penguin|🐦 bird|🐤 chick|🦆 duck|🦅 eagle|🦉 owl|🦇 bat|🐺 wolf|🐴 horse|🦄 unicorn|🐝 bee|🐛 bug|🦋 butterfly|🐌 snail|🐞 ladybug|🐢 turtle|🐍 snake|🦎 lizard|🐙 octopus|🦀 crab|🐠 fish tropical|🐬 dolphin|🐳 whale|🦈 shark|🐊 crocodile|🐘 elephant|🦒 giraffe|🐪 camel|🌵 cactus|🎄 christmas tree|🌲 tree evergreen|🌳 tree|🌴 palm|🌱 seedling plant|🌿 herb|☘️ shamrock|🍀 clover luck|🍁 maple leaf|🍂 leaves fall|🌷 tulip|🌹 rose|🌺 hibiscus|🌸 blossom|🌼 flower|🌻 sunflower|🌞 sun face|🌝 moon face|🌙 moon|⭐ star|🌟 glow star|✨ sparkles|⚡ lightning zap|🔥 fire hot|🌈 rainbow|☀️ sun|⛅ cloud sun|☁️ cloud|🌧 rain|⛈ storm|❄️ snow|☃️ snowman|💧 drop water|🌊 wave ocean|🌍 earth globe|🌋 volcano'],
  ['Food', '🍏 apple green|🍎 apple|🍐 pear|🍊 orange|🍋 lemon|🍌 banana|🍉 watermelon|🍇 grapes|🍓 strawberry|🫐 blueberries|🍒 cherries|🍑 peach|🥭 mango|🍍 pineapple|🥥 coconut|🥝 kiwi|🍅 tomato|🥑 avocado|🍆 eggplant|🥔 potato|🥕 carrot|🌽 corn|🌶 pepper hot|🥒 cucumber|🥦 broccoli|🍄 mushroom|🥜 peanuts|🍞 bread|🥐 croissant|🥨 pretzel|🧀 cheese|🥚 egg|🍳 cooking egg|🥞 pancakes|🥓 bacon|🍗 chicken leg|🍔 burger|🍟 fries|🍕 pizza|🌭 hot dog|🥪 sandwich|🌮 taco|🌯 burrito|🥗 salad|🍝 pasta spaghetti|🍜 noodles ramen|🍲 stew|🍛 curry|🍣 sushi|🍱 bento|🥟 dumpling|🍤 shrimp|🍚 rice|🍙 rice ball|🍦 ice cream|🍩 donut|🍪 cookie|🎂 cake birthday|🍰 cake slice|🧁 cupcake|🍫 chocolate|🍬 candy|🍭 lollipop|🍯 honey|☕ coffee|🍵 tea|🧃 juice|🥤 drink soda|🍺 beer|🍻 cheers beers|🥂 champagne toast|🍷 wine|🍸 cocktail|🍹 tropical drink|🍾 bottle party'],
  ['Activity', '⚽ soccer football|🏀 basketball|🏈 american football|⚾ baseball|🎾 tennis|🏐 volleyball|🏉 rugby|🎱 billiards|🏓 ping pong|🏸 badminton|🥅 goal|🏒 hockey|⛳ golf|🏹 archery|🎣 fishing|🥊 boxing|🥋 martial arts|⛸ skate|🎿 ski|🏂 snowboard|🏋️ weights gym|🤸 cartwheel|🚴 cycling bike|🏊 swim|🏄 surf|🧗 climb|🏆 trophy win|🥇 gold medal first|🥈 silver second|🥉 bronze third|🏅 medal|🎖 military medal|🎫 ticket|🎟 ticket admission|🎪 circus|🎭 theatre|🎨 art palette|🎬 movie clapper|🎤 microphone sing|🎧 headphones music|🎼 score music|🎹 piano|🥁 drum|🎷 sax|🎺 trumpet|🎸 guitar|🎻 violin|🎲 dice game|♟ chess|🎯 target bullseye|🎳 bowling|🎮 video game controller|🧩 puzzle|🎁 gift present|🎈 balloon|🎉 party popper tada|🎊 confetti|🎀 ribbon'],
  ['Travel', '🚗 car|🚕 taxi|🚙 suv|🚌 bus|🚎 trolleybus|🏎 race car|🚓 police car|🚑 ambulance|🚒 fire engine|🚐 van|🛻 pickup|🚚 truck delivery|🚛 lorry|🚜 tractor|🛵 scooter|🏍 motorcycle|🚲 bicycle|🛴 kick scooter|🚨 siren|🚔 police|⛽ fuel gas station|🔋 battery|🔌 plug charge ev|🅿️ parking|🚦 traffic light|🛣 motorway road|🗺 map|🧭 compass|📍 pin location|🏁 finish flag|✈️ plane flight|🛫 departure|🛬 arrival|🚁 helicopter|🚀 rocket launch|🛸 ufo|🚂 train|🚆 train|🚇 metro|🚊 tram|🚢 ship|⛵ sailboat|🛶 canoe|⚓ anchor|🏠 house home|🏡 house garden|🏢 office|🏥 hospital|🏦 bank|🏨 hotel|🏪 shop store|🏫 school|🏭 factory|🏰 castle|🗼 tower|🗽 statue liberty|⛪ church|🕌 mosque|🛕 temple|⛲ fountain|⛺ tent camping|🌁 fog|🌃 night|🏙 city|🌅 sunrise|🌇 sunset|🎡 ferris wheel|🎢 roller coaster|🏖 beach|🏝 island|🏔 mountain snow|⛰ mountain|🗻 fuji'],
  ['Objects', '⌚ watch|📱 phone mobile|💻 laptop computer|⌨️ keyboard|🖥 desktop|🖨 printer|🖱 mouse computer|💾 floppy save|💿 disc|📷 camera|📸 camera flash|📹 video camera|🎥 movie camera|📺 tv|📻 radio|🎙 studio mic|⏰ alarm clock|⏳ hourglass|📡 satellite|💡 bulb idea|🔦 flashlight|🕯 candle|🧯 extinguisher|💸 money wings|💵 dollar|💶 euro|💷 pound|💴 yen|💳 credit card|🧾 receipt|💎 gem diamond|⚖️ scales|🧰 toolbox|🔧 wrench|🔨 hammer|🛠 tools|⚙️ gear settings|🔩 bolt|🧲 magnet|🔫 water pistol|💣 bomb|🔪 knife|🛡 shield|🔑 key|🗝 old key|🔒 lock|🔓 unlock|🚪 door|🛏 bed|🛋 couch|🚿 shower|🛁 bath|🧴 lotion|🧹 broom|🧺 basket|🧻 paper|🧼 soap|🛒 cart shopping|🎒 backpack|👓 glasses|🕶 sunglasses|👔 tie|👕 shirt|👖 jeans|👗 dress|👟 shoe sneaker|👠 heel|👑 crown|🎩 top hat|💍 ring|💼 briefcase|📦 package box|📫 mailbox|✉️ envelope mail|📧 email|📨 incoming|📝 memo note|📄 page document|📑 tabs|📊 bar chart|📈 chart up|📉 chart down|📋 clipboard|📅 calendar date|📆 calendar|🗂 dividers|📁 folder|📂 open folder|📌 pushpin|📎 paperclip|✂️ scissors|🖊 pen|✏️ pencil|🔍 search magnifier|🔎 search|🔗 link|📚 books|📖 book open|🔔 bell notification|🔕 mute bell|📣 megaphone|📢 loudspeaker|💬 speech chat|💭 thought|🗨 speech'],
  ['Symbols', '❤️ heart love red|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart|🤍 white heart|🤎 brown heart|💔 broken heart|❣️ heart exclamation|💕 two hearts|💞 revolving hearts|💓 beating heart|💗 growing heart|💖 sparkling heart|💘 cupid|💝 heart gift|✅ check done yes|☑️ ballot check|✔️ check|❌ cross no|❎ cross box|➕ plus add|➖ minus|➗ divide|✖️ multiply|❓ question|❔ question white|❗ exclamation|❕ exclamation white|‼️ double exclamation|⁉️ interrobang|💯 hundred perfect|🔴 red circle|🟠 orange circle|🟡 yellow circle|🟢 green circle|🔵 blue circle|🟣 purple circle|⚫ black circle|⚪ white circle|🟥 red square|🟩 green square|🟦 blue square|⬛ black square|⬜ white square|🔶 orange diamond|🔷 blue diamond|♻️ recycle|⚠️ warning|🚫 prohibited|⛔ no entry|📵 no phones|🔞 18|☢️ radioactive|🆗 ok button|🆕 new|🆓 free|🆙 up|🆒 cool|🔝 top|🔙 back|🔜 soon|▶️ play|⏸ pause|⏹ stop|⏺ record|⏭ next|⏮ previous|🔀 shuffle|🔁 repeat|🔼 up|🔽 down|➡️ right arrow|⬅️ left arrow|⬆️ up arrow|⬇️ down arrow|↩️ return|🔃 refresh|♾ infinity|💲 dollar sign|💱 currency|©️ copyright|®️ registered|™️ trademark|#️⃣ hash|*️⃣ asterisk|🔟 ten|🔢 numbers|🔤 abc|ℹ️ info|🆘 sos|⏏️ eject|🔅 dim|🔆 bright|📶 signal|🛜 wifi|🔇 mute|🔈 speaker|🔊 loud'],
  ['Flags', '🏳️ white flag|🏴 black flag|🏁 chequered|🚩 triangular flag|🏳️‍🌈 rainbow flag|🇺🇳 united nations|🇪🇺 european union|🇺🇸 usa united states|🇬🇧 uk united kingdom britain|🇨🇦 canada|🇦🇺 australia|🇳🇿 new zealand|🇮🇪 ireland|🇫🇷 france|🇩🇪 germany|🇪🇸 spain|🇮🇹 italy|🇵🇹 portugal|🇳🇱 netherlands|🇧🇪 belgium|🇨🇭 switzerland|🇦🇹 austria|🇸🇪 sweden|🇳🇴 norway|🇩🇰 denmark|🇫🇮 finland|🇵🇱 poland|🇷🇴 romania|🇬🇷 greece|🇹🇷 turkey|🇺🇦 ukraine|🇷🇺 russia|🇯🇵 japan|🇰🇷 korea|🇨🇳 china|🇹🇼 taiwan|🇭🇰 hong kong|🇸🇬 singapore|🇮🇩 indonesia|🇲🇾 malaysia|🇹🇭 thailand|🇻🇳 vietnam|🇵🇭 philippines|🇮🇳 india|🇵🇰 pakistan|🇦🇪 uae emirates|🇸🇦 saudi arabia|🇮🇱 israel|🇪🇬 egypt|🇿🇦 south africa|🇳🇬 nigeria|🇰🇪 kenya|🇲🇦 morocco|🇧🇷 brazil|🇦🇷 argentina|🇲🇽 mexico|🇨🇱 chile|🇨🇴 colombia|🇵🇪 peru']
].map(([cat, s]) => [cat, s.split('|').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; })]);
const EMOJI_ICON = { Smileys: '😀', People: '👋', Nature: '🌿', Food: '🍔', Activity: '⚽', Travel: '🚗', Objects: '💡', Symbols: '❤️', Flags: '🏁' };
/* emoji the system font cannot draw as one picture (newer ones on older systems) come out as several glyphs:
   measure them once and leave those out */
let emojiOk = null;
function emojiFilter() {
  if (emojiOk) return emojiOk;
  const c = document.createElement('canvas').getContext('2d');
  if (!c) return (emojiOk = () => true);
  c.font = '20px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  const one = c.measureText('😀').width || 20;
  const memo = new Map();
  return (emojiOk = e => { if (!memo.has(e)) memo.set(e, c.measureText(e).width <= one * 1.35); return memo.get(e); });
}
function emojiUI(host, onPick) {
  const okE = emojiFilter();
  const KEY = 'vb-emoji-recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } };
  host.classList.add('vb-emoji-ui');
  host.innerHTML = `<input class="vb-emoji-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}"><div class="vb-emoji-tabs" role="tablist"><button type="button" role="tab" data-vb-cat="Recent" title="Recent">🕘</button>${EMOJI.map(([c]) => `<button type="button" role="tab" data-vb-cat="${c}" title="${c}">${EMOJI_ICON[c]}</button>`).join('')}</div><div class="vb-emoji-grid" role="listbox"></div><div class="vb-emoji-foot"><span class="vb-emoji-big"></span><span class="vb-emoji-name"></span></div>`;
  const grid = host.querySelector('.vb-emoji-grid'), search = host.querySelector('.vb-emoji-search'), big = host.querySelector('.vb-emoji-big'), nm = host.querySelector('.vb-emoji-name');
  const cell = ([e, k]) => `<button type="button" class="vb-emoji-cell" role="option" data-vb-e="${e}" title="${k.split(' ')[0]}">${e}</button>`;
  const fill = q => {
    q = q.trim().toLowerCase();
    if (q) { const hits = EMOJI.flatMap(([, l]) => l).filter(([e, k]) => k.includes(q) && okE(e)); grid.innerHTML = hits.length ? hits.slice(0, 120).map(cell).join('') : `<p class="vb-emoji-none">${T('noResults')}</p>`; return; }
    const r = recent().map(e => EMOJI.flatMap(([, l]) => l).find(x => x[0] === e) || [e, '']);
    grid.innerHTML = (r.length ? `<h6 data-vb-sec="Recent">Recent</h6>${r.map(cell).join('')}` : '') + EMOJI.map(([c, l]) => { const ok = l.filter(([e]) => okE(e)); return ok.length ? `<h6 data-vb-sec="${c}">${c}</h6>${ok.map(cell).join('')}` : ''; }).join('');
    host.querySelectorAll('[data-vb-cat]').forEach(b => { b.hidden = b.getAttribute('data-vb-cat') !== 'Recent' && !grid.querySelector(`h6[data-vb-sec="${b.getAttribute('data-vb-cat')}"]`); });
  };
  const mark = () => {
    const top = grid.scrollTop + 8;
    let curSec = null;
    grid.querySelectorAll('h6').forEach(h => { if (h.offsetTop - grid.offsetTop <= top) curSec = h.getAttribute('data-vb-sec'); });
    host.querySelectorAll('[data-vb-cat]').forEach(b => b.classList.toggle('vb-is-active', b.getAttribute('data-vb-cat') === (curSec || 'Recent')));
  };
  grid.addEventListener('scroll', mark, { passive: true });
  host.addEventListener('click', e => {
    const c = e.target.closest('[data-vb-cat]');
    if (c) { search.value = ''; fill(''); const h = grid.querySelector(`h6[data-vb-sec="${c.getAttribute('data-vb-cat')}"]`); grid.scrollTop = h ? h.offsetTop - grid.offsetTop : 0; mark(); return; }
    const b = e.target.closest('.vb-emoji-cell'); if (!b) return;
    const em = b.getAttribute('data-vb-e');
    try { localStorage.setItem(KEY, JSON.stringify([em, ...recent().filter(x => x !== em)].slice(0, 24))); } catch (_) { /* private mode */ }
    b.classList.remove('vb-is-pop'); reflow(b); b.classList.add('vb-is-pop');
    onPick(em, e);
  });
  grid.addEventListener('pointerover', e => { const b = e.target.closest('.vb-emoji-cell'); if (!b) return; big.textContent = b.getAttribute('data-vb-e'); nm.textContent = b.title; });
  search.addEventListener('input', () => fill(search.value));
  grid.addEventListener('keydown', e => {
    const cells = [...grid.querySelectorAll('.vb-emoji-cell')], i = cells.indexOf(document.activeElement); if (i < 0) return;
    const cols = Math.max(1, Math.round(grid.clientWidth / (cells[0].offsetWidth || 32)));
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (!d) return;
    e.preventDefault(); const n = cells[i + d]; if (n) n.focus();
  });
  search.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); const f = grid.querySelector('.vb-emoji-cell'); if (f) { if (e.key === 'Enter') f.click(); else f.focus(); } } });
  fill(''); mark();
  return { reset() { search.value = ''; fill(''); grid.scrollTop = 0; mark(); }, focus() { search.focus({ preventScroll: true }); } };
}
function insertAtCaret(target, text) {
  if (target.isContentEditable) { target.focus(); document.execCommand('insertText', false, text); return; }
  const s = target.selectionStart ?? target.value.length, e = target.selectionEnd ?? s;
  target.setRangeText(text, s, e, 'end');
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.focus();
}
VB.register('emoji-inline', '.vb-emoji', el => { emojiUI(el, (em) => emit(el, 'select', { emoji: em })); return { el }; });
VB.register('emoji', '[data-vb-emoji]', el => {
  const target = el.matches('input, textarea, [contenteditable]') ? el : el.querySelector('input, textarea, [contenteditable]');
  if (!target) return { el };
  const host = el.matches('input, textarea') ? (el.closest('.vb-field') || el) : el;
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-emoji-panel';
  const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  let ui = null, range = null;
  const keepOpen = el.getAttribute('data-vb-emoji') === 'multi';
  const fp = floatPanel(host, panel, {
    align: 'end', focus: () => target.focus(),
    onOpen() { if (!ui) ui = emojiUI(panel, em => { if (range && target.isContentEditable) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); } insertAtCaret(target, em); if (target.isContentEditable) range = getSelection().rangeCount ? getSelection().getRangeAt(0).cloneRange() : null; emit(el, 'select', { emoji: em }); if (!keepOpen) fp.close(); }); else ui.reset(); requestAnimationFrame(() => ui.focus()); }
  });
  const remember = () => { if (target.isContentEditable) { const s = getSelection(); if (s.rangeCount && target.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); } };
  ['keyup', 'mouseup', 'blur'].forEach(ev => target.addEventListener(ev, remember));
  const btn = fieldAction(host, target, 'emoji', 'smile', 'Emoji', () => fp.toggle());
  btn.addEventListener('mousedown', e => e.preventDefault());
  return { el, open: () => fp.open(), close: () => fp.close() };
});

/* ----- ranking: drag (or Space + arrows) to put a list in order. <ol class="vb-ranking"><li data-vb-value="a">A</li>...
   data-vb-variant numbered | cards | podium | compact | chips; data-vb-name keeps "a,b,c" ----- */
VB.register('ranking', '.vb-ranking', el => {
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.after(hidden); }
  const live = document.createElement('span'); live.className = 'vb-visually-hidden'; live.setAttribute('aria-live', 'assertive'); el.after(live);
  const items = () => [...el.children].filter(c => c.tagName === 'LI');
  const horizontal = variantOf(el) === 'chips';
  items().forEach(li => {
    li.classList.add('vb-ranking-item');
    li.tabIndex = 0;
    if (!li.getAttribute('data-vb-value')) li.setAttribute('data-vb-value', li.textContent.trim());
    if (!li.querySelector('.vb-ranking-handle')) li.insertAdjacentHTML('afterbegin', `<span class="vb-ranking-handle" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg></span><span class="vb-ranking-num" aria-hidden="true"></span>`);
  });
  el.setAttribute('role', 'listbox');
  const sync = silent => {
    const list = items();
    list.forEach((li, i) => { li.style.setProperty('--vb-rank', i + 1); li.querySelector('.vb-ranking-num').textContent = i + 1; li.setAttribute('aria-posinset', i + 1); li.setAttribute('aria-setsize', list.length); li.setAttribute('data-vb-rank', i + 1); });
    const order = list.map(li => li.getAttribute('data-vb-value'));
    if (hidden) hidden.value = order.join(',');
    if (!silent) emit(el, 'change', { order });
  };
  /* the shared drag engine (13-sortable.js); its FLIP also animates the keyboard moves */
  const eng = sortable(el, { item: '.vb-ranking-item', axis: horizontal ? 'x' : 'y', ghostClass: 'vb-ranking-ghost', tilt: horizontal ? 0 : 1.5, onDrop: () => sync() });
  const flip = eng.flip;
  el.addEventListener('keydown', e => {
    const li = e.target.closest('.vb-ranking-item'); if (!li) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const on = !li.classList.contains('vb-is-grabbed'); items().forEach(x => x.classList.remove('vb-is-grabbed')); li.classList.toggle('vb-is-grabbed', on); li.setAttribute('aria-grabbed', on); live.textContent = on ? `${li.textContent.trim()} grabbed, position ${items().indexOf(li) + 1}. Use the arrow keys, Space to drop.` : `Dropped at position ${items().indexOf(li) + 1}.`; return; }
    const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (!d) return;
    e.preventDefault();
    const list = items(), i = list.indexOf(li);
    if (li.classList.contains('vb-is-grabbed')) {
      const j = i + d; if (j < 0 || j >= list.length) return;
      flip(() => el.insertBefore(li, d > 0 ? list[j].nextElementSibling : list[j]));
      li.focus(); sync(); live.textContent = `Position ${j + 1} of ${list.length}`;
    } else if (list[i + d]) list[i + d].focus();
  });
  sync(true);
  return { el, get order() { return items().map(li => li.getAttribute('data-vb-value')); }, set(order) { flip(() => order.forEach(v => { const li = items().find(x => x.getAttribute('data-vb-value') === v); if (li) el.appendChild(li); })); sync(); } };
});

// ---- 12-codes-display.js ----
/* ==========================================================================
   Display: avatar, avatar group, keyboard keys (kbd), QR code, barcodes (Code 128, EAN-13, UPC-A, Code 39, ITF-14)
   ========================================================================== */

/* ----- avatar: a picture, else initials on a colour taken from the name. data-vb-name, data-vb-status
   online | away | busy | offline, data-vb-shape circle | rounded | square | hex | squircle,
   data-vb-variant solid | soft | outline | ring | story | glass ----- */
const AVATAR_TONES = ['#4f46e5', '#0ea5e9', '#14b8a6', '#22c55e', '#84cc16', '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#0891b2'];
const initialsOf = n => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : (p[0] || '')[1] || '')).toUpperCase(); };
const toneOf = n => { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0; return AVATAR_TONES[h % AVATAR_TONES.length]; };
VB.register('avatar', '.vb-avatar', el => {
  const name = el.getAttribute('data-vb-name') || (el.querySelector('img') && el.querySelector('img').alt) || el.getAttribute('aria-label') || '';
  if (!COLORS.some(c => el.classList.contains(`vb-${c}`)) && !el.style.getPropertyValue('--vb-c')) el.style.setProperty('--vb-c', toneOf(name));
  const img = el.querySelector('img');
  const fallback = () => { if (el.querySelector('.vb-avatar-text')) return; const s = document.createElement('span'); s.className = 'vb-avatar-text'; s.textContent = initialsOf(name); el.prepend(s); el.classList.add('vb-is-initials'); };
  if (img) { img.addEventListener('error', () => { img.remove(); fallback(); }); if (img.complete && !img.naturalWidth && img.src) { img.remove(); fallback(); } }
  else if (!el.querySelector('.vb-i, svg') && !el.textContent.trim()) fallback();
  if (name && !el.hasAttribute('aria-label') && !img) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); }
  if (name && !el.title) el.title = name;
  const st = el.getAttribute('data-vb-status');
  if (st && !el.querySelector('.vb-avatar-status')) { const d = document.createElement('span'); d.className = 'vb-avatar-status'; d.setAttribute('aria-label', st); el.appendChild(d); }
  return { el };
});
/* .vb-avatar-group: overlapping avatars; data-vb-max="4" folds the rest into "+N" (its title lists them).
   data-vb-variant stack | spread | grid */
VB.register('avatar-group', '.vb-avatar-group', el => {
  const max = +el.getAttribute('data-vb-max') || 0;
  const all = [...el.querySelectorAll(':scope > .vb-avatar')];
  all.forEach((a, i) => a.style.setProperty('--vb-i', i));
  if (max && all.length > max) {
    const extra = all.slice(max);
    extra.forEach(a => { a.hidden = true; });
    const more = document.createElement('span');
    more.className = 'vb-avatar vb-avatar-more';
    more.textContent = `+${extra.length}`;
    more.title = extra.map(a => a.getAttribute('data-vb-name') || a.title || '').filter(Boolean).join(', ');
    more.setAttribute('aria-label', `${extra.length} more`);
    more.style.setProperty('--vb-i', max);
    ['data-vb-shape', 'data-vb-variant'].forEach(k => { const v = all[0].getAttribute(k); if (v) more.setAttribute(k, v); });
    el.appendChild(more);
  }
  el.setAttribute('role', 'group');
  return { el };
});

/* ----- kbd: <kbd class="vb-kbd" data-vb-keys="mod+shift+p"></kbd> draws the key caps (⌘ on Apple, Ctrl elsewhere);
   data-vb-listen presses them when the user does (vb:press). data-vb-variant classic | flat | outline | dark | glass | soft ----- */
const isApple = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY_GLYPH = { mod: isApple ? '⌘' : 'Ctrl', cmd: '⌘', meta: isApple ? '⌘' : 'Win', ctrl: isApple ? '⌃' : 'Ctrl', control: isApple ? '⌃' : 'Ctrl', alt: isApple ? '⌥' : 'Alt', option: '⌥', shift: isApple ? '⇧' : 'Shift',
  enter: '↵', return: '↵', esc: 'Esc', escape: 'Esc', tab: '⇥', backspace: '⌫', delete: 'Del', space: 'Space', up: '↑', down: '↓', left: '←', right: '→', pageup: 'PgUp', pagedown: 'PgDn', home: 'Home', end: 'End', caps: '⇪' };
const KEY_EVT = { mod: isApple ? 'Meta' : 'Control', cmd: 'Meta', meta: 'Meta', ctrl: 'Control', control: 'Control', alt: 'Alt', option: 'Alt', shift: 'Shift', enter: 'Enter', return: 'Enter', esc: 'Escape', escape: 'Escape', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
VB.register('kbd', '.vb-kbd[data-vb-keys]', el => {
  const combo = el.getAttribute('data-vb-keys').toLowerCase().split(/\s*\+\s*/).filter(Boolean);
  const look = variantOf(el);
  el.setAttribute('aria-label', combo.map(k => (KEY_EVT[k] || k).replace(' ', 'Space').replace('Control', 'Ctrl').replace('Meta', isApple ? 'Command' : 'Windows')).join(' + '));
  el.innerHTML = combo.map((k, i) => `${i && el.hasAttribute('data-vb-plus') ? '<span class="vb-kbd-plus" aria-hidden="true">+</span>' : ''}<kbd class="vb-kbd-key"${look ? ` data-vb-variant="${look}"` : ''} aria-hidden="true">${(KEY_GLYPH[k] || (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1))).replace(/</g, '&lt;')}</kbd>`).join('');
  el.classList.add('vb-is-combo');
  if (el.hasAttribute('data-vb-listen')) {
    const want = combo.map(k => KEY_EVT[k] || k);
    const keys = [...el.querySelectorAll('.vb-kbd-key')];
    const down = new Set();
    const paint = () => keys.forEach((kc, i) => kc.classList.toggle('vb-is-down', down.has(want[i].toLowerCase())));
    window.addEventListener('keydown', e => {
      down.add(e.key.toLowerCase()); paint();
      const mods = { Control: e.ctrlKey, Meta: e.metaKey, Alt: e.altKey, Shift: e.shiftKey };
      const ok = want.every(w => (w in mods ? mods[w] : e.key.toLowerCase() === w.toLowerCase())) && Object.entries(mods).every(([m, on]) => !on || want.includes(m));
      if (ok) { el.classList.remove('vb-is-hit'); reflow(el); el.classList.add('vb-is-hit'); emit(el, 'press', { keys: want }); }
    });
    window.addEventListener('keyup', e => { down.delete(e.key.toLowerCase()); if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && down.size > 3) down.clear(); paint(); });
    window.addEventListener('blur', () => { down.clear(); paint(); });
  }
  return { el };
});

/* ----- QR code (ISO/IEC 18004, byte mode, versions 1-40, error correction L / M / Q / H) ----- */
const QR_ECC_CW = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
const QR_BLOCKS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
const QR_ECL = { L: 0, M: 1, Q: 2, H: 3 };
const QR_FMT = [1, 0, 3, 2];
const gfMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; };
function qrRawModules(v) { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
const qrDataCw = (v, e) => Math.floor(qrRawModules(v) / 8) - QR_ECC_CW[e][v] * QR_BLOCKS[e][v];
function qrEncode(text, eclName = 'M', minVer = 1) {
  const bytes = [...new TextEncoder().encode(String(text))];
  const e = QR_ECL[eclName] ?? 1;
  let ver = Math.max(1, minVer), cap;
  for (; ver <= 40; ver++) { cap = qrDataCw(ver, e) * 8; if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap) break; }
  if (ver > 40) throw new Error('Text too long for a QR code');
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; data.push(b); }
  /* Reed-Solomon per block, then interleave */
  const nb = QR_BLOCKS[e][ver], eccLen = QR_ECC_CW[e][ver], raw = Math.floor(qrRawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
  const div = new Array(eccLen).fill(0); div[eccLen - 1] = 1;
  for (let i = 0, root = 1; i < eccLen; i++) { for (let j = 0; j < eccLen; j++) { div[j] = gfMul(div[j], root); if (j + 1 < eccLen) div[j] ^= div[j + 1]; } root = gfMul(root, 2); }
  const blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1)); k += dat.length;
    const rem = new Array(eccLen).fill(0);
    for (const b of dat) { const f = b ^ rem.shift(); rem.push(0); div.forEach((c, j) => { rem[j] ^= gfMul(c, f); }); }
    if (i < nShort) dat.push(0);
    blocks.push(dat.concat(rem));
  }
  const all = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) all.push(b[i]); });
  /* the matrix */
  const size = ver * 4 + 17;
  const mod = [...Array(size)].map(() => new Array(size).fill(false)), fn = [...Array(size)].map(() => new Array(size).fill(false));
  const setF = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const align = [];
  if (ver > 1) { const n = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2; align.push(6); for (let p = size - 7; align.length < n; p -= step) align.splice(1, 0, p); }
  align.forEach((ay, i) => align.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const formatBits = mask => {
    const d = (QR_FMT[e] << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
    setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
    setF(8, size - 8, true);
  };
  formatBits(0);
  if (ver >= 7) {
    let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); setF(a, c, bit); setF(c, a, bit); }
  }
  for (let right = size - 1, i = 0; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
      if (!fn[y][x] && i < all.length * 8) { mod[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
  const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
  const penalty = () => {
    let s = 0, dark = 0;
    const line = get => {
      let run = 0, col = false; const hist = [0, 0, 0, 0, 0, 0, 0];
      const add = len => { if (hist[0] === 0) len += size; hist.pop(); hist.unshift(len); };
      const count = () => { const n = hist[1], core = n > 0 && hist[2] === n && hist[3] === n * 3 && hist[4] === n && hist[5] === n; return (core && hist[0] >= n * 4 && hist[6] >= n ? 1 : 0) + (core && hist[6] >= n * 4 && hist[0] >= n ? 1 : 0); };
      for (let i = 0; i < size; i++) {
        if (get(i) === col) { run++; if (run === 5) s += 3; else if (run > 5) s++; }
        else { add(run); if (!col) s += count() * 40; col = get(i); run = 1; }
      }
      if (col) { add(run); run = 0; } run += size; add(run); s += count() * 40;
    };
    for (let y = 0; y < size; y++) line(x => mod[y][x]);
    for (let x = 0; x < size; x++) line(y => mod[y][x]);
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) s += 3; }
    mod.forEach(r => r.forEach(c => { if (c) dark++; }));
    s += (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
    return s;
  };
  let best = 0, bestP = Infinity;
  for (let m = 0; m < 8; m++) { applyMask(m); formatBits(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } applyMask(m); }
  applyMask(best); formatBits(best);
  return { size, version: ver, modules: mod, isFinder: (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7) };
}
VB.qr = qrEncode;
function qrSvg(q, look = 'square', margin = 4, logo = '') {
  const n = q.size, W = n + margin * 2, m = q.modules;
  const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && m[y][x];
  let body = '';
  const eye = (x, y) => {
    x += margin; y += margin;
    if (look === 'dots') return `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="3" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="${x + 3.5}" cy="${y + 3.5}" r="1.5"/>`;
    const r1 = look === 'rounded' || look === 'fluid' ? 2 : 0, r2 = look === 'rounded' || look === 'fluid' ? 1 : 0;
    if (look === 'leaf') {
      const leaf = (x0, y0, sz, r) => `M${x0 + r} ${y0}H${x0 + sz}V${y0 + sz - r}A${r} ${r} 0 0 1 ${x0 + sz - r} ${y0 + sz}H${x0}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
      return `<path d="${leaf(x + .5, y + .5, 6, 2.5)}" fill="none" stroke="currentColor" stroke-width="1"/><path d="${leaf(x + 2, y + 2, 3, 1.2)}"/>`;
    }
    return `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="${r1}" fill="none" stroke="currentColor" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r2}"/>`;
  };
  const cells = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] && !q.isFinder(x, y)) cells.push([x, y]);
  if (look === 'dots') body = cells.map(([x, y]) => `M${x + margin + .5} ${y + margin + .08}a.42 .42 0 100 .84a.42 .42 0 100-.84z`).join('');
  else if (look === 'rounded') body = cells.map(([x, y]) => `M${x + margin + .3} ${y + margin + .05}h.4a.25 .25 0 01.25.25v.4a.25 .25 0 01-.25.25h-.4a.25 .25 0 01-.25-.25v-.4a.25 .25 0 01.25-.25z`).join('');
  else if (look === 'fluid') {
    body = cells.map(([x, y]) => {
      const X = x + margin, Y = y + margin;
      let p = `M${X + .5} ${Y}a.5 .5 0 110 1a.5 .5 0 110-1z`;
      if (on(x + 1, y) && !q.isFinder(x + 1, y)) p += `M${X + .5} ${Y}h1v1h-1z`;
      if (on(x, y + 1) && !q.isFinder(x, y + 1)) p += `M${X} ${Y + .5}h1v1h-1z`;
      return p;
    }).join('');
  } else body = cells.map(([x, y]) => `M${x + margin} ${y + margin}h1v1h-1z`).join('');
  const eyes = eye(0, 0) + eye(n - 7, 0) + eye(0, n - 7);
  const lg = logo ? (() => { const s = Math.round(n * .22) + (Math.round(n * .22) % 2 === n % 2 ? 0 : 1), o = (W - s) / 2; return `<rect x="${o - .6}" y="${o - .6}" width="${s + 1.2}" height="${s + 1.2}" rx="1.2" class="vb-qr-bg"/><image href="${logo.replace(/"/g, '&quot;')}" x="${o}" y="${o}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`; })() : '';
  return `<svg class="vb-qr-svg" viewBox="0 0 ${W} ${W}" shape-rendering="${look === 'square' ? 'crispEdges' : 'geometricPrecision'}" role="img"><rect width="${W}" height="${W}" class="vb-qr-bg"/><path d="${body}"/>${eyes}${lg}</svg>`;
}
/* <div class="vb-qr" data-vb-value="https://..." data-vb-variant="square | dots | rounded | fluid | leaf" data-vb-ecc="M" data-vb-logo="logo.svg" data-vb-download></div> */
VB.register('qr', '.vb-qr', el => {
  const draw = () => {
    const value = el.getAttribute('data-vb-value') || el.textContent.trim();
    const logo = el.getAttribute('data-vb-logo') || '';
    try {
      const q = qrEncode(value, (el.getAttribute('data-vb-ecc') || (logo ? 'H' : 'M')).toUpperCase());
      el.innerHTML = qrSvg(q, variantOf(el) || 'square', +(el.getAttribute('data-vb-margin') ?? 4), logo);
      el.querySelector('svg').setAttribute('aria-label', el.getAttribute('aria-label') || `QR code: ${value}`);
      el.setAttribute('data-vb-version', q.version);
      if (el.hasAttribute('data-vb-download')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-qr-download'; b.setAttribute('aria-label', 'Download PNG'); b.innerHTML = `<i class="vb-i">${VB.icon('download')}</i>`;
        b.addEventListener('click', () => api.toPNG().then(url => { const a = document.createElement('a'); a.href = url; a.download = 'qr-code.png'; a.click(); }));
        el.appendChild(b);
      }
    } catch (err) { el.innerHTML = `<span class="vb-qr-error">${err.message}</span>`; }
  };
  const api = {
    el, draw,
    set(v) { el.setAttribute('data-vb-value', v); draw(); },
    toSVG() { const s = el.querySelector('svg').cloneNode(true); const cs = getComputedStyle(el); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('fill', cs.color); s.setAttribute('color', cs.color); s.querySelectorAll('.vb-qr-bg').forEach(r => r.setAttribute('fill', cs.getPropertyValue('--vb-qr-bg').trim() || '#fff')); return new XMLSerializer().serializeToString(s); },
    toPNG(px = 1024) { return new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(img, 0, 0, px, px); res(c.toDataURL('image/png')); }; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(api.toSVG())}`; }); }
  };
  draw();
  return api;
});

/* ----- barcodes ----- */
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const widthsToBits = (w, startBar = true) => { let s = '', bar = startBar; for (const d of w) { s += (bar ? '1' : '0').repeat(+d); bar = !bar; } return s; };
function code128(text) {
  const codes = [];
  const digitRun = i => { let k = i; while (k < text.length && /\d/.test(text[k])) k++; return k - i; };
  let set = digitRun(0) >= 4 && (digitRun(0) === text.length || digitRun(0) >= 6) ? 'C' : 'B';
  codes.push(set === 'C' ? 105 : 104);
  for (let i = 0; i < text.length;) {
    if (set === 'B' && digitRun(i) >= (i + digitRun(i) === text.length ? 4 : 6)) { if (digitRun(i) % 2) { codes.push(text.charCodeAt(i) - 32); i++; } codes.push(99); set = 'C'; continue; }
    if (set === 'C') {
      if (digitRun(i) >= 2) { codes.push(+text.slice(i, i + 2)); i += 2; continue; }
      codes.push(100); set = 'B'; continue;
    }
    const c = text.charCodeAt(i);
    if (c < 32 || c > 126) throw new Error('Code 128 takes printable ASCII only');
    codes.push(c - 32); i++;
  }
  codes.push(codes.reduce((s, c, i) => s + (i ? c * i : c), 0) % 103);
  codes.push(106);
  return { bits: codes.map(c => widthsToBits(C128[c])).join(''), text, guards: [] };
}
const EAN_L = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' ');
const EAN_G = '0100111 0110011 0011011 0100001 0011101 0111001 0000101 0010001 0001001 0010111'.split(' ');
const EAN_R = EAN_L.map(p => [...p].map(b => (b === '1' ? '0' : '1')).join(''));
const EAN_PAR = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' ');
const gtinCheck = d => { const s = [...d].reverse().reduce((t, c, i) => t + +c * (i % 2 ? 1 : 3), 0); return String((10 - s % 10) % 10); };
function ean13(text) {
  let d = text.replace(/\D/g, '');
  if (d.length === 12) d += gtinCheck(d);
  if (d.length !== 13) throw new Error('EAN-13 needs 12 or 13 digits');
  if (gtinCheck(d.slice(0, 12)) !== d[12]) throw new Error('EAN-13 check digit does not match');
  const par = EAN_PAR[+d[0]];
  const left = [...d.slice(1, 7)].map((c, i) => (par[i] === 'L' ? EAN_L : EAN_G)[+c]).join('');
  const right = [...d.slice(7)].map(c => EAN_R[+c]).join('');
  return { bits: `101${left}01010${right}101`, text: d, ean: true };
}
function code39(text) {
  const T39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100', $: '010101000', '/': '010100010', '+': '010001010', '%': '000101010' };
  const t = text.toUpperCase();
  if (/[^0-9A-Z\-. $/+%]/.test(t)) throw new Error('Code 39 takes 0-9, A-Z and - . space $ / + %');
  return { bits: [...`*${t}*`].map(c => widthsToBits([...T39[c]].map(b => (b === '1' ? '3' : '1')).join('')) + '0').join('').slice(0, -1), text: t };
}
function itf14(text) {
  let d = text.replace(/\D/g, '');
  if (d.length === 13) d += gtinCheck(d);
  if (d.length !== 14) throw new Error('ITF-14 needs 13 or 14 digits');
  const P = '00110 10001 01001 11000 00101 10100 01100 00011 10010 01010'.split(' ');
  let s = '1010';
  for (let i = 0; i < 14; i += 2) { const a = P[+d[i]], b = P[+d[i + 1]]; for (let k = 0; k < 5; k++) { s += '1'.repeat(a[k] === '1' ? 3 : 1); s += '0'.repeat(b[k] === '1' ? 3 : 1); } }
  return { bits: `${s}11101`, text: d, bearer: true };
}
const BARCODES = { code128, ean13, ean: ean13, upc: t => { const d = t.replace(/\D/g, ''); const r = ean13(`0${d.length === 11 ? d + gtinCheck(d) : d}`); r.text = r.text.slice(1); r.upc = true; return r; }, code39, itf14 };
VB.barcode = (text, format = 'code128') => (BARCODES[String(format).toLowerCase().replace(/[^a-z0-9]/g, '')] || code128)(String(text));
function barcodeSvg(r, look, h) {
  const q = 10, mod = r.bits.length, W = mod + q * 2;
  const tall = look === 'tall' ? 1.6 : 1;
  const H = Math.round((h || 56) * tall);
  const text = look !== 'minimal';
  let rects = '';
  for (let i = 0, run = 0; i <= mod; i++) {
    if (r.bits[i] === '1') run++;
    else if (run) {
      const x = i - run;
      const guard = r.ean && (x < 3 || (x >= 45 && x < 50) || x >= mod - 3);
      rects += `M${x + q} 0h${run}v${H + (guard && text ? 6 : 0)}h${-run}z`;
      run = 0;
    }
  }
  const fh = text ? 14 : 0;
  let label = '';
  if (text) {
    if (r.ean) {
      const d = r.upc ? `0${r.text}` : r.text;
      label = `<text x="${q - 3}" y="${H + 12}" text-anchor="end">${r.upc ? d[1] : d[0]}</text><text x="${q + 3 + 21}" y="${H + 12}" text-anchor="middle" textLength="38">${d.slice(1, 7)}</text><text x="${q + 50 + 21}" y="${H + 12}" text-anchor="middle" textLength="38">${d.slice(7)}</text>`;
    } else label = `<text x="${W / 2}" y="${H + 12}" text-anchor="middle">${r.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  }
  const bearer = r.bearer && look !== 'minimal' ? `<path d="M0 -6h${W}v4H0zM0 ${H + 2}h${W}v4H0z"/>` : '';
  return `<svg class="vb-barcode-svg" viewBox="${r.bearer ? -2 : 0} ${r.bearer ? -6 : 0} ${W + (r.bearer ? 4 : 0)} ${H + fh + (r.bearer ? 12 : 4)}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" role="img"><rect class="vb-barcode-bg" x="${r.bearer ? -2 : 0}" y="${r.bearer ? -6 : 0}" width="${W + (r.bearer ? 4 : 0)}" height="${H + fh + (r.bearer ? 12 : 4)}"/><path d="${rects}"/>${bearer}${label}</svg>`;
}
/* <div class="vb-barcode" data-vb-value="4006381333931" data-vb-format="ean13 | upc | code128 | code39 | itf14" data-vb-variant="classic | tall | minimal | label"></div> */
VB.register('barcode', '.vb-barcode', el => {
  const draw = () => {
    const v = el.getAttribute('data-vb-value') || el.textContent.trim();
    const f = el.getAttribute('data-vb-format') || 'code128';
    try { el.innerHTML = barcodeSvg(VB.barcode(v, f), variantOf(el) || 'classic', +el.getAttribute('data-vb-height') || 0); el.querySelector('svg').setAttribute('aria-label', `${f.toUpperCase()} barcode: ${v}`); el.classList.remove('vb-is-invalid'); }
    catch (err) { el.innerHTML = `<span class="vb-barcode-error">${err.message}</span>`; el.classList.add('vb-is-invalid'); }
  };
  draw();
  return { el, set(v) { el.setAttribute('data-vb-value', v); draw(); }, draw };
});

// ---- 13-sortable.js ----
/* ==========================================================================
   Sortable -- ONE drag engine for everything that is put in order by hand: the ranking, Pro's kanban board, tasks,
   agenda and nestable lists. Pointer drag (mouse, touch, pen) with a floating copy; the others glide out of the way
   (FLIP); several lists (drag between them); nesting (drag right to put an item under the one above it, left to take
   it out); drop rules. Public: VB.sortable(el, options).
     item       selector of the draggable items (direct children of a list)
     lists      selector of the lists inside el (default: el itself is the one list)
     axis       'y' (default) or 'x' (wrapping rows: chips)
     handle     selector: only drag from it
     nest       px of sideways drag that nests / un-nests an item (0 = flat); childList: tag of the child lists (ol),
                childClass / childSel: their class / selector
     lists      may also be a function returning the lists
     canDrop(item, fromList, toList) -> false blocks a list (it gets .vb-is-blocked)
     onMove(item, list), onDrop(item, fromList, toList, index)
     ghostClass ('vb-drag-ghost'), tilt (degrees)
   ========================================================================== */
function sortable(root, o = {}) {
  const itemSel = o.item || ':scope > *';
  let d = null;
  const lists = () => (typeof o.lists === 'function' ? o.lists() : o.lists ? $$(o.lists, root) : [root]);
  const childSel = o.childSel || o.childList || 'ol';
  const itemsOf = l => [...l.children].filter(c => c.matches(itemSel));
  const flip = fn => {
    const els = $$(itemSel, root);
    const before = new Map(els.map(x => [x, x.getBoundingClientRect()]));
    fn();
    if (reducedMotion()) return;
    els.forEach(x => {
      const a = before.get(x); if (!a || (d && x === d.el)) return;
      const b = x.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) x.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };
  const blocked = l => o.canDrop && d && !o.canDrop(d.el, d.from, l);
  root.addEventListener('pointerdown', e => {
    const el = e.target.closest(itemSel);
    if (!el || e.button !== 0 || !root.contains(el) || (o.enabled && !o.enabled())) return;
    if (o.handle ? !e.target.closest(o.handle) : e.target.closest('input, textarea, select, button, a[href], [contenteditable="true"], .vb-no-drag')) return;
    if (el.parentElement.closest(itemSel) && !o.nest && !o.lists) return;   // a nested item of a flat list: not ours
    const r = el.getBoundingClientRect();
    d = { el, x0: e.clientX, y0: e.clientY, bx: e.clientX, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, from: el.parentElement, id: e.pointerId };
    if (o.handle) e.preventDefault();
  });
  const move = e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
      d.moved = true;
      const r = d.el.getBoundingClientRect();
      d.ghost = d.el.cloneNode(true);
      d.ghost.classList.add(o.ghostClass || 'vb-drag-ghost');
      d.ghost.style.width = `${r.width}px`; d.ghost.style.height = `${r.height}px`;
      layerRoot(root).appendChild(d.ghost);
      d.el.classList.add('vb-is-dragging'); root.classList.add('vb-is-sorting');
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX - d.dx}px, ${e.clientY - d.dy}px) rotate(${o.tilt ?? 1.5}deg)`;
    /* the innermost list under the pointer (never one inside the dragged item) */
    const pad = o.pad ?? 16;
    const under = lists().filter(l => !d.el.contains(l)).filter(l => { const r = l.getBoundingClientRect(); return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad * 2; });
    let list = under.filter(l => !under.some(m => m !== l && l.contains(m))).pop() || (o.nest ? d.el.parentElement : null);
    root.querySelectorAll('.vb-is-target, .vb-is-blocked').forEach(x => x.classList.remove('vb-is-target', 'vb-is-blocked'));
    if (!list) return;
    if (blocked(list)) { list.classList.add('vb-is-blocked'); return; }
    list.classList.add('vb-is-target');
    const sibs = itemsOf(list).filter(x => x !== d.el);
    const before = sibs.find(x => { const r = x.getBoundingClientRect(); return o.axis === 'x' ? e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2) : e.clientY < r.top + r.height / 2; }) || null;
    /* nesting: sideways drag moves the item one level in (under the item above) or out (after its parent item) */
    if (o.nest) {
      const shift = e.clientX - d.bx;
      const prev = before ? before.previousElementSibling : sibs[sibs.length - 1];
      if (shift > o.nest && prev && prev !== d.el && prev.matches(itemSel)) {
        let sub = prev.querySelector(`:scope > ${childSel}`);
        if (!sub) { sub = document.createElement(o.childList || 'ol'); if (o.childClass) sub.className = o.childClass; prev.appendChild(sub); }
        if (!blocked(sub)) { d.bx = e.clientX; flip(() => sub.appendChild(d.el)); o.onMove && o.onMove(d.el, sub); return; }
      }
      const parentItem = d.el.parentElement.closest(itemSel);
      if (shift < -o.nest && parentItem && root.contains(parentItem)) { d.bx = e.clientX; flip(() => parentItem.after(d.el)); o.onMove && o.onMove(d.el, d.el.parentElement); return; }
    }
    if (d.el.parentElement !== list || d.el.nextElementSibling !== before) { flip(() => list.insertBefore(d.el, before)); o.onMove && o.onMove(d.el, list); }
  };
  const end = e => {
    if (!d || e.pointerId !== d.id) return;
    const s = d; d = null;
    if (!s.moved) return;
    const r = s.el.getBoundingClientRect(), g = s.ghost;
    g.animate([{ transform: g.style.transform }, { transform: `translate(${r.left}px, ${r.top}px)` }], { duration: 170, easing: 'ease-out' }).onfinish = () => g.remove();
    setTimeout(() => {
      s.el.classList.remove('vb-is-dragging', 'vb-is-dropped'); root.classList.remove('vb-is-sorting');
      root.querySelectorAll('.vb-is-target, .vb-is-blocked').forEach(x => x.classList.remove('vb-is-target', 'vb-is-blocked'));
      reflow(s.el); s.el.classList.add('vb-is-dropped');
      if (o.nest) $$(childSel, root).forEach(l => { if (!l.children.length && l !== root && l.parentElement.closest(itemSel)) l.remove(); });   // empty child lists
    }, 160);
    o.onDrop && o.onDrop(s.el, s.from, s.el.parentElement, itemsOf(s.el.parentElement).indexOf(s.el));
  };
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  return { flip, items: itemsOf, get dragging() { return !!(d && d.moved); } };
}
VB.sortable = (t, opts) => { const el = resolve(t); return el ? sortable(el, opts) : null; };

// ---- 98-shared.js ----
/* ==========================================================================
   Internals shared with Variants Bootstrap Pro (VB._ -- not a public API): Pro's bundle takes these helpers
   from here and registers its components in the same VB registry.
   ========================================================================== */
VB._ = { $, $$, uid, emit, resolve, realTarget, layerRoot, findIn, reflow, nextFrame, variantOf, store, registry, initOne, toggles, dismissers, outside, escapes,
  COLORS, splitChars, svgWith, T, floatPanel, fieldAction, setInputValue, dragArea, localeOf, fmtSize, dParse, dIso, dFormat, dNames, pad2, calendarUI, timeUI, colorUI, parseColor, reducedMotion, trapFocus, lockScroll, unlockScroll,
  COUNTRIES, flagOf, regionNames, sortable, popSetup, suggester, markMatch, escT };

// ---- 99-boot.js ----
/* ----- start: initialise everything once the DOM is ready ----- */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
