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
