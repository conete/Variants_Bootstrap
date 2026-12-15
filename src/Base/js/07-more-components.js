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
