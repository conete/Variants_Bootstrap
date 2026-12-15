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
