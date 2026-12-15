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
