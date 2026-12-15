/* ==========================================================================
   Work: kanban board, tasks, timeline, agenda (day), gantt, filter bar, inbox, KPI + trend, empty state
   ========================================================================== */

/* drag and drop: the base library's engine (VB._.sortable) */

/* ----- kanban board: <div class="vb-board"><section class="vb-board-col" data-vb-title="To do" data-vb-limit="4"><article class="vb-board-card">…
   drag cards between columns (or Space + arrows); vb:move { card, from, to, index }.
   data-vb-variant default | compact | colored | glass | notion | swimlane     data-vb-size sm | md | lg
   data-vb-move    both (default) | forward (left to right only) | backward | within (own column only) | none
   cards: data-vb-due, data-vb-priority (low | medium | high | urgent), data-vb-progress="3/5", data-vb-comments, data-vb-files,
          data-vb-amount (+ column data-vb-probability: weighted forecast, the deal pipeline); columns fold (vb:collapse) ----- */
const PRIO = { urgent: 'danger', high: 'warning', medium: 'info', low: 'secondary' };
VB.register('board', '.vb-board', el => {
  const cols = [...el.querySelectorAll(':scope > .vb-board-col')];
  const live = document.createElement('span'); live.className = 'vb-visually-hidden'; live.setAttribute('aria-live', 'assertive'); el.appendChild(live);
  const fmtAmt = v => P.format(v, el.getAttribute('data-vb-format') || 'compact');
  const mode = () => el.getAttribute('data-vb-move') || 'both';
  const allowed = (fromCol, toCol) => { const m = mode(), a = cols.indexOf(fromCol), b = cols.indexOf(toCol); return a === b ? m !== 'none' : m === 'both' || (m === 'forward' && b > a) || (m === 'backward' && b < a); };
  cols.forEach((col, ci) => {
    const title = col.getAttribute('data-vb-title') || `Column ${ci + 1}`;
    let list = col.querySelector(':scope > .vb-board-list');
    if (!list) { list = document.createElement('div'); list.className = 'vb-board-list'; col.querySelectorAll(':scope > .vb-board-card').forEach(c => list.appendChild(c)); col.appendChild(list); }
    if (!col.querySelector('.vb-board-head')) col.insertAdjacentHTML('afterbegin', `<header class="vb-board-head"><span class="vb-board-dot"></span><b></b><span class="vb-board-count"></span><span class="vb-board-sum"></span><span class="vb-board-actions"><button type="button" class="vb-board-fold" aria-label="Fold column" aria-expanded="true">${icon('chevron-left')}</button><button type="button" class="vb-board-add" aria-label="${T('addCard')}">${icon('plus')}</button></span></header>`);
    col.querySelector('.vb-board-head b').textContent = title;
    col.style.setProperty('--vb-col', col.getAttribute('data-vb-color') || PALETTE[ci % PALETTE.length]);
    col.style.setProperty('--vb-ci', ci);
    list.setAttribute('role', 'list'); list.setAttribute('aria-label', title);
    col.querySelector('.vb-board-fold').addEventListener('click', e => { const on = col.classList.toggle('vb-is-folded'); e.currentTarget.setAttribute('aria-expanded', String(!on)); emit(el, 'collapse', { column: title, folded: on }); });
    col.querySelector('.vb-board-head').addEventListener('click', e => { if (col.classList.contains('vb-is-folded') && !e.target.closest('button')) col.querySelector('.vb-board-fold').click(); });
    col.querySelector('.vb-board-add').addEventListener('click', () => {
      const card = document.createElement('article'); card.className = 'vb-board-card vb-is-new'; card.innerHTML = '<div class="vb-board-edit" contenteditable="true" role="textbox" aria-label="Card title"></div>';
      list.prepend(card); const ed = card.firstChild; ed.focus();
      const done = () => { const t = ed.textContent.trim(); if (!t) { card.remove(); count(); return; } card.innerHTML = '<h5></h5>'; card.querySelector('h5').textContent = t; prep(card); count(); emit(el, 'add', { card, column: title }); };
      ed.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.blur(); } if (e.key === 'Escape') { ed.textContent = ''; ed.blur(); } });
      ed.addEventListener('blur', done, { once: true });
      count();
    });
  });
  /* card chrome from data attributes: a meta row (due date, checklist, comments, files), a priority flag, the amount */
  const prep = (c, i) => {
    c.tabIndex = 0; c.setAttribute('role', 'listitem');
    if (i !== undefined) c.style.setProperty('--vb-i', i);
    if (c.querySelector(':scope > .vb-board-meta')) return;
    const due = c.getAttribute('data-vb-due'), pr = c.getAttribute('data-vb-priority'), prog = c.getAttribute('data-vb-progress'), com = c.getAttribute('data-vb-comments'), files = c.getAttribute('data-vb-files'), amt = c.getAttribute('data-vb-amount');
    if (pr) c.insertAdjacentHTML('afterbegin', `<span class="vb-board-prio vb-${PRIO[pr] || 'secondary'}" title="${escH(pr)}">${icon('flag')}</span>`);
    let meta = '';
    if (amt) meta += `<b class="vb-board-amt">${escH(fmtAmt(+amt))}</b>`;
    if (due) { const d = new Date(`${due}T23:59`), late = d < new Date(), soon = !late && d - new Date() < 2 * 864e5; meta += `<span class="vb-board-due${late ? ' vb-is-late' : soon ? ' vb-is-soon' : ''}">${icon('calendar')}${escH(d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short' }))}</span>`; }
    if (prog) { const [x, y] = prog.split('/').map(Number); meta += `<span class="vb-board-check${x >= y ? ' vb-is-done' : ''}">${icon('check-circle')}${x}/${y}<i style="--vb-p:${y ? x / y : 0}"></i></span>`; }
    if (com) meta += `<span>${icon('chat')}${escH(com)}</span>`;
    if (files) meta += `<span>${icon('paperclip')}${escH(files)}</span>`;
    if (meta) { const foot = c.querySelector(':scope > footer'); (foot || c).insertAdjacentHTML(foot ? 'afterbegin' : 'beforeend', `<div class="vb-board-meta">${meta}</div>`); }
  };
  el.querySelectorAll('.vb-board-card').forEach((c, i) => prep(c, i));
  const count = () => cols.forEach(col => {
    const cards = [...col.querySelectorAll('.vb-board-card')], n = cards.length, lim = +col.getAttribute('data-vb-limit') || 0;
    const cnt = col.querySelector('.vb-board-count'), was = cnt.textContent;
    cnt.textContent = lim ? `${n} / ${lim}` : n;
    if (was && was !== cnt.textContent) { cnt.classList.remove('vb-is-bump'); reflow(cnt); cnt.classList.add('vb-is-bump'); }
    col.classList.toggle('vb-is-over-limit', !!lim && n > lim);
    col.classList.toggle('vb-is-empty', !n);
    const amts = cards.map(c => +c.getAttribute('data-vb-amount') || 0), sum = amts.reduce((a, b) => a + b, 0), prob = col.getAttribute('data-vb-probability');
    col.querySelector('.vb-board-sum').innerHTML = sum ? `${escH(fmtAmt(sum))}${prob !== null ? ` <small title="weighted">≈ ${escH(fmtAmt(sum * (+prob || 0) / 100))} · ${escH(prob)}%</small>` : ''}` : '';
    if (sum && prob === null) col.querySelector('.vb-board-sum').innerHTML = escH(fmtAmt(sum));
  });
  /* the weighted forecast of the whole pipeline */
  const forecast = () => cols.reduce((t, col) => t + [...col.querySelectorAll('.vb-board-card')].reduce((a, c) => a + (+c.getAttribute('data-vb-amount') || 0), 0) * (+(col.getAttribute('data-vb-probability') ?? 100)) / 100, 0);
  const titleOf = list => list.closest('.vb-board-col').getAttribute('data-vb-title');
  const colOf = n => n.closest('.vb-board-col');
  sortable(el, {
    item: '.vb-board-card', lists: '.vb-board-list', tilt: 2.5,
    enabled: () => mode() !== 'none',
    canDrop: (card, from, to) => allowed(colOf(from), colOf(to)),
    onMove: () => count(),
    onDrop(card, from, to, index) { count(); emit(el, 'move', { card, from: titleOf(from), to: titleOf(to), index, forecast: forecast() }); }
  });
  /* blocked drop: the column shakes */
  el.addEventListener('pointerup', () => { const b = el.querySelector('.vb-board-list.vb-is-blocked'); if (b) { const c = colOf(b); c.classList.remove('vb-is-refused'); reflow(c); c.classList.add('vb-is-refused'); } }, true);
  /* select: click (Ctrl / Cmd adds) */
  el.addEventListener('click', e => {
    const card = e.target.closest('.vb-board-card'); if (!card || e.target.closest('button, a, [contenteditable]') || !el.hasAttribute('data-vb-select')) return;
    const multi = el.getAttribute('data-vb-select') === 'multiple' && (e.ctrlKey || e.metaKey);
    if (!multi) el.querySelectorAll('.vb-board-card.vb-is-selected').forEach(x => x !== card && x.classList.remove('vb-is-selected'));
    card.classList.toggle('vb-is-selected');
    emit(el, 'select', { cards: [...el.querySelectorAll('.vb-board-card.vb-is-selected')] });
  });
  /* keyboard: Space lifts a card; arrows move it (left / right = column, within the move rule), Space drops */
  el.addEventListener('keydown', e => {
    const card = e.target.closest('.vb-board-card'); if (!card || e.target.isContentEditable) return;
    if (e.key === ' ' || e.key === 'Enter') { if (mode() === 'none') return; e.preventDefault(); const on = !card.classList.contains('vb-is-grabbed'); card.classList.toggle('vb-is-grabbed', on); live.textContent = on ? `${card.textContent.trim()} picked up in ${titleOf(card.parentElement)}` : `dropped in ${titleOf(card.parentElement)}`; if (!on) emit(el, 'move', { card, to: titleOf(card.parentElement), index: [...card.parentElement.children].indexOf(card), forecast: forecast() }); return; }
    const k = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!k) return;
    e.preventDefault();
    const list = card.parentElement, ci = cols.indexOf(colOf(list));
    if (!card.classList.contains('vb-is-grabbed')) { const sib = k[1] > 0 ? card.nextElementSibling : k[1] < 0 ? card.previousElementSibling : (cols[ci + k[0]] && cols[ci + k[0]].querySelector('.vb-board-card')); if (sib) sib.focus(); return; }
    if (k[0]) { const to = cols[ci + k[0]]; if (!to) return; if (!allowed(cols[ci], to)) { live.textContent = `${to.getAttribute('data-vb-title')} is not allowed`; return; } to.querySelector('.vb-board-list').prepend(card); live.textContent = `moved to ${to.getAttribute('data-vb-title')}`; }
    else { const sib = k[1] > 0 ? card.nextElementSibling : card.previousElementSibling; if (sib) list.insertBefore(card, k[1] > 0 ? sib.nextElementSibling : sib); }
    card.focus(); count();
  });
  count();
  return { el, refresh: count, get forecast() { return forecast(); }, get columns() { return cols.map(c => ({ title: c.getAttribute('data-vb-title'), cards: [...c.querySelectorAll('.vb-board-card')] })); } };
});

/* ----- tasks: <ul class="vb-tasks" data-vb-name="todo"><li data-vb-done data-vb-due="2026-12-09" data-vb-priority="high">Text</li>
   add box, tick, double-click to edit, delete, drag to reorder, All / Active / Done filter; data-vb-variant list | cards | minimal | notebook ----- */
VB.register('tasks', '.vb-tasks', el => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-tasks-box'; ['data-vb-variant'].forEach(a => { if (el.hasAttribute(a)) wrap.setAttribute(a, el.getAttribute(a)); });
  COLORS.forEach(c => { if (el.classList.contains(`vb-${c}`)) wrap.classList.add(`vb-${c}`); });
  el.before(wrap);
  wrap.innerHTML = `<form class="vb-tasks-add"><span class="vb-tasks-plus">${icon('plus')}</span><input placeholder="${T('addTask')}" aria-label="${T('addTask')}"><kbd class="vb-kbd">↵</kbd></form><div class="vb-tasks-filter" role="tablist"><button type="button" data-vb-f="all" class="vb-is-active">${T('all')} <span></span></button><button type="button" data-vb-f="active">${T('active')} <span></span></button><button type="button" data-vb-f="done">${T('completed')} <span></span></button><button type="button" class="vb-tasks-clear">${T('clearDone')}</button></div>`;
  wrap.appendChild(el);
  const loc = localeOf(el);
  const prep = li => {
    li.classList.add('vb-task');
    const text = li.querySelector('.vb-task-text') ? li.querySelector('.vb-task-text').textContent : li.textContent.trim();
    const due = li.getAttribute('data-vb-due'), pr = li.getAttribute('data-vb-priority');
    const dd = due ? dParse(due) : null, today = new Date(); today.setHours(0, 0, 0, 0);
    const late = dd && dd < today && !li.hasAttribute('data-vb-done');
    li.innerHTML = `<span class="vb-drag-handle" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="1.4"/><circle cx="15" cy="7" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="17" r="1.4"/><circle cx="15" cy="17" r="1.4"/></svg></span><label class="vb-task-check"><input type="checkbox"${li.hasAttribute('data-vb-done') ? ' checked' : ''}><span></span></label><span class="vb-task-text"></span>${pr ? `<span class="vb-task-pri" data-vb-p="${escH(pr)}" title="${escH(pr)} priority"></span>` : ''}${dd ? `<time class="vb-task-due${late ? ' vb-is-late' : ''}" datetime="${escH(due)}">${icon('calendar')}${escH(dSame(dd, today) ? T('today') : dd.toLocaleDateString(loc, { month: 'short', day: 'numeric' }))}</time>` : ''}<button type="button" class="vb-task-del" aria-label="${T('remove')}">${icon('trash')}</button>`;
    li.querySelector('.vb-task-text').textContent = text;
    li.querySelector('input').setAttribute('aria-label', text);
  };
  const dSame = (a, b) => a && b && a.toDateString() === b.toDateString();
  const items = () => [...el.querySelectorAll(':scope > li')];
  items().forEach(prep);
  let filter = 'all';
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; wrap.appendChild(hidden); }
  const sync = silent => {
    const all = items(), done = all.filter(li => li.hasAttribute('data-vb-done'));
    const n = { all: all.length, active: all.length - done.length, done: done.length };
    wrap.querySelectorAll('[data-vb-f]').forEach(b => { b.querySelector('span').textContent = n[b.getAttribute('data-vb-f')]; b.classList.toggle('vb-is-active', b.getAttribute('data-vb-f') === filter); });
    all.forEach(li => { li.hidden = (filter === 'active' && li.hasAttribute('data-vb-done')) || (filter === 'done' && !li.hasAttribute('data-vb-done')); });
    wrap.querySelector('.vb-tasks-clear').hidden = !done.length;
    const data = all.map(li => ({ text: li.querySelector('.vb-task-text').textContent, done: li.hasAttribute('data-vb-done'), due: li.getAttribute('data-vb-due') || null, priority: li.getAttribute('data-vb-priority') || null }));
    if (hidden) hidden.value = JSON.stringify(data);
    if (!silent) emit(el, 'change', { tasks: data });
  };
  wrap.querySelector('.vb-tasks-add').addEventListener('submit', e => {
    e.preventDefault();
    const inp = e.currentTarget.querySelector('input'), t = inp.value.trim(); if (!t) return;
    const li = document.createElement('li'); li.textContent = t; el.prepend(li); prep(li); li.classList.add('vb-is-new'); inp.value = ''; sync();
  });
  wrap.querySelector('.vb-tasks-filter').addEventListener('click', e => { const b = e.target.closest('[data-vb-f]'); if (b) { filter = b.getAttribute('data-vb-f'); sync(true); } if (e.target.closest('.vb-tasks-clear')) { items().filter(li => li.hasAttribute('data-vb-done')).forEach(li => li.remove()); sync(); } });
  el.addEventListener('change', e => { const li = e.target.closest('.vb-task'); if (!li || e.target.type !== 'checkbox') return; li.toggleAttribute('data-vb-done', e.target.checked); if (e.target.checked) { li.classList.remove('vb-is-ticked'); reflow(li); li.classList.add('vb-is-ticked'); } sync(); });
  el.addEventListener('click', e => { const del = e.target.closest('.vb-task-del'); if (!del) return; const li = del.closest('.vb-task'); li.classList.add('vb-is-leaving'); setTimeout(() => { li.remove(); sync(); }, 220); });
  el.addEventListener('dblclick', e => {
    const t = e.target.closest('.vb-task-text'); if (!t) return;
    t.contentEditable = 'true'; t.focus(); document.getSelection().selectAllChildren(t);
    const done = () => { t.contentEditable = 'false'; if (!t.textContent.trim()) t.closest('.vb-task').remove(); sync(); };
    t.addEventListener('blur', done, { once: true });
    t.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); t.blur(); } }, { once: false });
  });
  sortable(wrap, { item: '.vb-task', lists: '.vb-tasks', handle: '.vb-drag-handle', onDrop() { sync(); } });
  sync(true);
  return { el: wrap, add(t) { const li = document.createElement('li'); li.textContent = t; el.prepend(li); prep(li); sync(); }, get tasks() { return JSON.parse(hidden ? hidden.value : '[]'); } };
});

/* ----- timeline: <ol class="vb-timeline" data-vb-variant="..."><li data-vb-status="success" data-vb-time="09:24" data-vb-icon="check">…
   data-vb-variant default | icons | cards | alternate | compact | split | rail | glow | horizontal | log
   data-vb-anim    rise (default) | slide | pop | none -- items come in as they scroll into view, the rail draws itself down
   data-vb-density comfortable | compact;  <li data-vb-group="Today"> starts a dated group (a sticky header) ----- */
const tlIO = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vb-is-seen'); tlIO.unobserve(e.target); } }), { threshold: .15 }) : null;
VB.register('timeline', '.vb-timeline', el => {
  let k = 0;
  [...el.children].forEach(li => {
    if (li.hasAttribute('data-vb-group') && !li.querySelector('.vb-tl-mark')) { li.classList.add('vb-tl-group'); if (!li.textContent.trim()) li.textContent = li.getAttribute('data-vb-group'); if (tlIO && !reducedMotion()) tlIO.observe(li); else li.classList.add('vb-is-seen'); return; }
    li.classList.add('vb-tl-item');
    li.style.setProperty('--vb-i', k++);
    if (li.getAttribute('data-vb-status') === 'current') li.setAttribute('aria-current', 'true');
    if (!li.querySelector(':scope > .vb-tl-mark')) {
      const ic = li.getAttribute('data-vb-icon');
      li.insertAdjacentHTML('afterbegin', `<span class="vb-tl-mark" aria-hidden="true">${ic ? icon(ic) : ''}</span>`);
      if (li.getAttribute('data-vb-time') && !li.querySelector('.vb-tl-time')) li.insertAdjacentHTML('beforeend', `<time class="vb-tl-time">${escH(li.getAttribute('data-vb-time'))}</time>`);
      const body = document.createElement('div'); body.className = 'vb-tl-body';
      [...li.childNodes].filter(n => !(n.nodeType === 1 && (n.classList.contains('vb-tl-mark') || n.classList.contains('vb-tl-time')))).forEach(n => body.appendChild(n));
      li.querySelector('.vb-tl-mark').after(body);
    }
    if (tlIO && !reducedMotion() && el.getAttribute('data-vb-anim') !== 'none') tlIO.observe(li); else li.classList.add('vb-is-seen');
  });
  /* a horizontal timeline scrolls with the wheel too */
  if (variantOf(el) === 'horizontal') el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  return { el, add(html, status) { const li = document.createElement('li'); if (status) li.setAttribute('data-vb-status', status); li.innerHTML = html; el.prepend(li); VB.get(el, 'timeline'); li.classList.add('vb-tl-item', 'vb-is-new'); return li; } };
});

/* ----- agenda (one day): <div class="vb-agenda" data-vb-start="08:00" data-vb-end="18:00"><div class="vb-event" data-vb-from="09:00" data-vb-to="10:30">…
   overlapping events share the width; a "now" line; data-vb-variant timegrid (default) | list | cards
   data-vb-move: none (default) | time (time grid: drag an event to move it, its lower edge to change the end, in data-vb-step
   minutes, 15 by default) | order (list: drag to reorder and, sideways, to nest an event under the one above -- the
   ranking's drag engine). vb:change { event, from, to } / { order } ----- */
const hm = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
VB.register('agenda', '.vb-agenda', el => {
  const look = variantOf(el) || 'timegrid', moveMode = el.getAttribute('data-vb-move') || 'none';
  const from = hm(el.getAttribute('data-vb-start')) ?? 8 * 60, to = hm(el.getAttribute('data-vb-end')) ?? 18 * 60;
  const step = +el.getAttribute('data-vb-step') || 15;
  const all = () => [...el.querySelectorAll('.vb-event')];
  const stamp = ev => { const t = ev.querySelector(':scope > .vb-event-time'); const txt = `${ev.getAttribute('data-vb-from')} – ${ev.getAttribute('data-vb-to') || ''}`; if (t) t.textContent = txt; else ev.insertAdjacentHTML('afterbegin', `<time class="vb-event-time">${escH(txt)}</time>`); };
  all().forEach((ev, i) => { ev.style.setProperty('--vb-ev', ev.getAttribute('data-vb-color') || PALETTE[i % PALETTE.length]); ev.style.setProperty('--vb-i', i); stamp(ev); ev.tabIndex = 0; });
  el.addEventListener('click', e => { const ev = e.target.closest('.vb-event'); if (ev && !el.classList.contains('vb-is-sorting')) emit(el, 'select', { event: ev }); });
  if (look === 'list' || look === 'cards') {
    el.classList.add('vb-is-list');
    if (moveMode === 'order') {
      el.classList.add('vb-is-movable');
      const order = () => { const walk = list => [...list.children].filter(c => c.matches('.vb-event')).map(ev => ({ event: ev, children: walk(ev.querySelector(':scope > .vb-agenda-sub') || document.createElement('div')) })); return walk(el); };
      sortable(el, { item: '.vb-event', lists: () => [el, ...el.querySelectorAll('.vb-agenda-sub')], nest: 36, childList: 'div', childClass: 'vb-agenda-sub', childSel: '.vb-agenda-sub', onDrop: () => emit(el, 'change', { order: order() }) });
    }
    return { el };
  }
  el.style.setProperty('--vb-hours', (to - from) / 60);
  const grid = document.createElement('div'); grid.className = 'vb-agenda-grid';
  for (let t = Math.ceil(from / 60) * 60; t <= to; t += 60) grid.insertAdjacentHTML('beforeend', `<span class="vb-agenda-hour" style="--vb-t:${(t - from) / (to - from)}"><b>${hhmm(t)}</b></span>`);
  el.prepend(grid);
  /* lay out: columns for overlaps */
  const layout = () => {
    const evs = all().map(ev => ({ ev, a: hm(ev.getAttribute('data-vb-from')), b: hm(ev.getAttribute('data-vb-to')) })).filter(x => x.a !== null).map(x => ({ ...x, b: x.b ?? x.a + 30 })).sort((p, q) => p.a - q.a || q.b - p.b);
    const lanes = [];
    let cluster = [], clusterEnd = -1;
    const flush = () => { const n = Math.max(...cluster.map(c => c.lane)) + 1; cluster.forEach(c => { c.n = n; }); cluster = []; };
    evs.forEach(e => {
      if (e.a >= clusterEnd && cluster.length) { flush(); lanes.length = 0; }
      let lane = lanes.findIndex(end => end <= e.a); if (lane < 0) { lane = lanes.length; lanes.push(e.b); } else lanes[lane] = e.b;
      e.lane = lane; cluster.push(e); clusterEnd = Math.max(clusterEnd, e.b);
    });
    if (cluster.length) flush();
    evs.forEach(e => { const st = e.ev.style; st.setProperty('--vb-top', (e.a - from) / (to - from)); st.setProperty('--vb-h', (Math.max(e.b, e.a + 15) - e.a) / (to - from)); st.setProperty('--vb-lane', e.lane); st.setProperty('--vb-lanes', e.n); e.ev.classList.toggle('vb-is-short', (e.b - e.a) < 45); });
  };
  layout();
  const now = document.createElement('span'); now.className = 'vb-agenda-now'; el.appendChild(now);
  const tick = () => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); now.hidden = m < from || m > to || el.hasAttribute('data-vb-no-now'); now.style.setProperty('--vb-t', (m - from) / (to - from)); };
  tick(); setInterval(tick, 60000);
  /* move / resize in the time grid */
  if (moveMode === 'time') {
    el.classList.add('vb-is-movable');
    all().forEach(ev => { if (!ev.querySelector('.vb-event-grip')) ev.insertAdjacentHTML('beforeend', '<span class="vb-event-grip" aria-hidden="true"></span>'); });
    const perPx = () => (to - from) / el.querySelector('.vb-agenda-grid').getBoundingClientRect().height;
    pdrag(el, {
      selector: '.vb-event',
      start(e, ev) { return { ev, resize: !!e.target.closest('.vb-event-grip'), a: hm(ev.getAttribute('data-vb-from')), b: hm(ev.getAttribute('data-vb-to')) ?? hm(ev.getAttribute('data-vb-from')) + 30 }; },
      move(e, s, dx, dy) {
        const dm = Math.round(dy * perPx() / step) * step;
        let a = s.a, b = s.b;
        if (s.resize) b = clamp(s.b + dm, s.a + step, to); else { a = clamp(s.a + dm, from, to - (s.b - s.a)); b = a + (s.b - s.a); }
        s.ev.setAttribute('data-vb-from', hhmm(a)); s.ev.setAttribute('data-vb-to', hhmm(b)); stamp(s.ev);
        s.ev.classList.add('vb-is-moving'); el.classList.add('vb-is-sorting'); layout();
      },
      end(e, s, moved) { s.ev.classList.remove('vb-is-moving'); setTimeout(() => el.classList.remove('vb-is-sorting')); if (moved) { s.ev.classList.remove('vb-is-dropped'); reflow(s.ev); s.ev.classList.add('vb-is-dropped'); emit(el, 'change', { event: s.ev, from: s.ev.getAttribute('data-vb-from'), to: s.ev.getAttribute('data-vb-to') }); } }
    });
    /* keyboard: arrows move by a step, Shift + arrows change the end */
    el.addEventListener('keydown', e => {
      const ev = e.target.closest('.vb-event'); const d = { ArrowUp: -step, ArrowDown: step }[e.key]; if (!ev || !d) return;
      e.preventDefault();
      let a = hm(ev.getAttribute('data-vb-from')), b = hm(ev.getAttribute('data-vb-to')) ?? a + 30;
      if (e.shiftKey) b = clamp(b + d, a + step, to); else { const len = b - a; a = clamp(a + d, from, to - len); b = a + len; }
      ev.setAttribute('data-vb-from', hhmm(a)); ev.setAttribute('data-vb-to', hhmm(b)); stamp(ev); layout();
      emit(el, 'change', { event: ev, from: hhmm(a), to: hhmm(b) });
    });
  }
  return { el, layout };
});

/* ----- gantt: <div class="vb-gantt" data-vb-scale="day | week | month"><div class="vb-task-row" data-vb-start="2026-12-01" data-vb-end="2026-12-09"
   data-vb-progress="60" data-vb-id="a" data-vb-after="x">Design</div>… drag a bar to move it, its right edge to resize; vb:change ----- */
VB.register('gantt', '.vb-gantt', el => {
  const rows = [...el.querySelectorAll(':scope > .vb-task-row')];
  const scale = el.getAttribute('data-vb-scale') || 'day';
  const loc = localeOf(el);
  const tasks = rows.map((r, i) => ({ r, i, id: r.getAttribute('data-vb-id') || `t${i}`, name: r.textContent.trim(), s: dParse(r.getAttribute('data-vb-start')), e: dParse(r.getAttribute('data-vb-end') || r.getAttribute('data-vb-start')), p: +r.getAttribute('data-vb-progress') || 0, after: (r.getAttribute('data-vb-after') || '').split(',').filter(Boolean), group: r.hasAttribute('data-vb-group'), ms: r.hasAttribute('data-vb-milestone'), color: r.getAttribute('data-vb-color') })).filter(t => t.s);
  if (!tasks.length) return { el };
  const DAY = 864e5;
  let min = new Date(Math.min(...tasks.map(t => t.s))), max = new Date(Math.max(...tasks.map(t => t.e)));
  min = new Date(min.getFullYear(), min.getMonth(), min.getDate() - (scale === 'day' ? 2 : 7)); max = new Date(max.getFullYear(), max.getMonth(), max.getDate() + (scale === 'day' ? 3 : 10));
  const days = Math.round((max - min) / DAY);
  const colW = scale === 'day' ? 2.4 : scale === 'week' ? .8 : .28;   /* em per day */
  el.style.setProperty('--vb-day', `${colW}em`);
  el.style.setProperty('--vb-days', days);
  const head = [];
  if (scale === 'day') for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); head.push(`<span class="vb-gantt-tick${d.getDay() === 0 || d.getDay() === 6 ? ' vb-is-weekend' : ''}" style="--vb-x:${k}"><small>${d.toLocaleDateString(loc, { weekday: 'narrow' })}</small>${d.getDate()}</span>`); }
  else { for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); if (scale === 'week' ? d.getDay() === 1 : d.getDate() === 1) head.push(`<span class="vb-gantt-tick vb-is-wide" style="--vb-x:${k}">${scale === 'week' ? d.toLocaleDateString(loc, { month: 'short', day: 'numeric' }) : d.toLocaleDateString(loc, { month: 'short', year: '2-digit' })}</span>`); } }
  const months = []; for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); if (k === 0 || d.getDate() === 1) months.push(`<span class="vb-gantt-month" style="--vb-x:${k}">${d.toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</span>`); }
  el.innerHTML = `<div class="vb-gantt-names"><div class="vb-gantt-corner">${escH(el.getAttribute('data-vb-label') || 'Task')}</div>${tasks.map(t => `<div class="vb-gantt-name${t.group ? ' vb-is-group' : ''}" data-vb-id="${escH(t.id)}">${escH(t.name)}</div>`).join('')}</div>
    <div class="vb-gantt-scroll"><div class="vb-gantt-chart"><div class="vb-gantt-head">${scale === 'day' ? `<div class="vb-gantt-months">${months.join('')}</div>` : ''}<div class="vb-gantt-ticks">${head.join('')}</div></div>
    <div class="vb-gantt-rows">${tasks.map(t => `<div class="vb-gantt-row"></div>`).join('')}<svg class="vb-gantt-links" aria-hidden="true"></svg><span class="vb-gantt-today"></span></div></div></div>`;
  const rowsBox = el.querySelector('.vb-gantt-rows'), links = el.querySelector('.vb-gantt-links');
  const dayOf = d => Math.round((d - min) / DAY);
  const bars = tasks.map((t, i) => {
    const b = document.createElement('div');
    b.className = `vb-gantt-bar${t.group ? ' vb-is-group' : ''}${t.ms ? ' vb-is-milestone' : ''}`; b.tabIndex = 0;
    b.setAttribute('role', 'img'); b.setAttribute('aria-label', `${t.name}: ${t.s.toLocaleDateString(loc)} – ${t.e.toLocaleDateString(loc)}, ${t.p}%`);
    if (t.color) b.style.setProperty('--vb-bar', t.color);
    b.innerHTML = t.ms ? '' : `<i class="vb-gantt-progress"></i><span>${escH(t.name)}</span>${t.group ? '' : '<b class="vb-gantt-resize" aria-hidden="true"></b>'}`;
    rowsBox.children[i].appendChild(b);
    t.bar = b; return b;
  });
  const place = () => {
    tasks.forEach((t, i) => { const x0 = dayOf(t.s), x1 = dayOf(t.e) + 1; t.bar.style.setProperty('--vb-x', x0); t.bar.style.setProperty('--vb-w', t.ms ? 0 : Math.max(1, x1 - x0)); t.bar.style.setProperty('--vb-p', t.p / 100); t.bar.style.setProperty('--vb-row', i); });
    const em = parseFloat(getComputedStyle(el).fontSize) || 16, dw = colW * em, rh = rowsBox.children[0].offsetHeight || 36;
    links.setAttribute('width', days * dw); links.setAttribute('height', tasks.length * rh);
    links.innerHTML = `<defs><marker id="vbgA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs>` + tasks.flatMap((t, i) => t.after.map(a => { const p = tasks.find(x => x.id === a); if (!p) return ''; const j = tasks.indexOf(p); const x1 = (dayOf(p.e) + 1) * dw, y1 = j * rh + rh / 2, x2 = dayOf(t.s) * dw, y2 = i * rh + rh / 2; const mx = Math.max(x1 + 10, x2 - 10); return `<path d="M${x1} ${y1}H${mx}V${y2}H${x2 - 2}" marker-end="url(#vbgA)"/>`; })).join('');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const td = el.querySelector('.vb-gantt-today'); td.hidden = today < min || today > max; td.style.setProperty('--vb-x', dayOf(today) + .5);
  };
  place();
  if (window.ResizeObserver) new ResizeObserver(() => place()).observe(rowsBox);   /* drawn while hidden (a tab): measure again when shown */
  /* drag to move / resize (snaps to days) */
  rowsBox.addEventListener('pointerdown', e => {
    const b = e.target.closest('.vb-gantt-bar'); if (!b || b.classList.contains('vb-is-group') || el.hasAttribute('data-vb-readonly')) return;
    const t = tasks.find(x => x.bar === b), resize = !!e.target.closest('.vb-gantt-resize');
    const em = parseFloat(getComputedStyle(el).fontSize) || 16, dw = colW * em, x0 = e.clientX, s0 = t.s, e0 = t.e;
    b.setPointerCapture(e.pointerId); b.classList.add('vb-is-dragging');
    const mv = ev => { const dd = Math.round((ev.clientX - x0) / dw); if (resize) t.e = new Date(Math.max(s0.getTime(), e0.getTime() + dd * DAY)); else { t.s = new Date(s0.getTime() + dd * DAY); t.e = new Date(e0.getTime() + dd * DAY); } place(); };
    const up = () => { b.releasePointerCapture(e.pointerId); b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.classList.remove('vb-is-dragging'); if (t.s.getTime() !== s0.getTime() || t.e.getTime() !== e0.getTime()) emit(el, 'change', { id: t.id, name: t.name, start: dIso(t.s), end: dIso(t.e) }); };
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up);
  });
  el.querySelector('.vb-gantt-scroll').scrollLeft = Math.max(0, (dayOf(new Date()) - 3) * colW * 16);
  return { el, get tasks() { return tasks.map(t => ({ id: t.id, name: t.name, start: dIso(t.s), end: dIso(t.e), progress: t.p })); } };
});

/* ----- filter bar: <div class="vb-filters" data-vb-count="128"><div class="vb-filter" data-vb-key="brand" data-vb-label="Brand" data-vb-type="multi | single | range"
   data-vb-options="Audi,BMW,Tesla" data-vb-min="0" data-vb-max="100000"></div>… vb:filter { filters } ----- */
VB.register('filters', '.vb-filters', el => {
  const defs = [...el.querySelectorAll(':scope > .vb-filter')];
  const st = {};
  const bar = document.createElement('div'); bar.className = 'vb-filters-bar';
  const chips = document.createElement('div'); chips.className = 'vb-filters-chips';
  defs.forEach(f => {
    const key = f.getAttribute('data-vb-key'), label = f.getAttribute('data-vb-label') || key, type = f.getAttribute('data-vb-type') || 'multi';
    const opts = (f.getAttribute('data-vb-options') || '').split(',').map(s => s.trim()).filter(Boolean);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'vb-filter-btn';
    btn.innerHTML = `<span>${escH(label)}</span><b class="vb-filter-n"></b><i class="vb-i">${VB.icon('chevron-down')}</i>`;
    const wrap = document.createElement('span'); wrap.className = 'vb-filter-wrap'; wrap.appendChild(btn);
    const panel = document.createElement('div'); panel.className = 'vb-picker-panel vb-filter-panel';
    if (type === 'range') {
      const lo = +f.getAttribute('data-vb-min') || 0, hi = +f.getAttribute('data-vb-max') || 100, step = +f.getAttribute('data-vb-step') || 1, fm = f.getAttribute('data-vb-format') || '';
      panel.innerHTML = `<h6>${escH(label)}</h6><div class="vb-range" data-vb-variant="fill"><input type="range" min="${lo}" max="${hi}" step="${step}" value="${lo}" aria-label="${escH(label)} from"><input type="range" min="${lo}" max="${hi}" step="${step}" value="${hi}" aria-label="${escH(label)} to"></div><p class="vb-filter-range"><span></span><span></span></p>`;
      const ins = panel.querySelectorAll('input');
      const sync = () => { const a = +ins[0].value, b = +ins[1].value; panel.querySelectorAll('.vb-filter-range span')[0].textContent = P.format(a, fm); panel.querySelectorAll('.vb-filter-range span')[1].textContent = P.format(b, fm); if (a === lo && b === hi) delete st[key]; else st[key] = { from: a, to: b, text: `${P.format(a, fm)} – ${P.format(b, fm)}` }; changed(); };
      ins.forEach(i => i.addEventListener('input', sync));
      f.__reset = () => { ins[0].value = lo; ins[1].value = hi; ins.forEach(i => i.dispatchEvent(new Event('input', { bubbles: true }))); };
      setTimeout(() => { panel.querySelectorAll('.vb-filter-range span')[0].textContent = P.format(lo, fm); panel.querySelectorAll('.vb-filter-range span')[1].textContent = P.format(hi, fm); });
    } else {
      panel.innerHTML = `<h6>${escH(label)}</h6>${opts.length > 7 ? `<input class="vb-filter-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}">` : ''}<div class="vb-filter-opts">${opts.map((o, i) => `<label class="vb-check vb-sm" data-vb-variant="${type === 'single' ? 'dot' : 'check'}"><input type="${type === 'single' ? 'radio' : 'checkbox'}" name="${uid('flt')}-${key}" value="${escH(o)}"> <span class="vb-check-label">${escH(o)}</span></label>`).join('')}</div>`;
      panel.querySelectorAll('.vb-filter-opts input[type="radio"]').forEach(r => { r.name = `flt-${key}`; });
      panel.addEventListener('change', () => { const v = [...panel.querySelectorAll('input:checked')].map(i => i.value); if (v.length) st[key] = { values: v, text: v.join(', ') }; else delete st[key]; changed(); });
      const s = panel.querySelector('.vb-filter-search'); if (s) s.addEventListener('input', () => { const q = s.value.toLowerCase(); panel.querySelectorAll('.vb-filter-opts label').forEach(l => { l.hidden = !l.textContent.toLowerCase().includes(q); }); });
      f.__reset = () => { panel.querySelectorAll('input:checked').forEach(i => { i.checked = false; }); delete st[key]; };
    }
    const fp = floatPanel(wrap, panel, { focus: () => btn.focus(), onOpen() { VB.init(panel); } });
    btn.addEventListener('click', () => fp.toggle());
    f.__btn = btn; f.__label = label; f.__key = key;
    bar.appendChild(wrap);
  });
  const countEl = document.createElement('span'); countEl.className = 'vb-filters-count';
  const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'vb-filters-clear'; clear.textContent = T('clearAll');
  clear.addEventListener('click', () => { defs.forEach(f => f.__reset && f.__reset()); Object.keys(st).forEach(k => delete st[k]); changed(); });
  bar.append(countEl, clear);
  el.prepend(bar); el.appendChild(chips);
  function changed() {
    defs.forEach(f => { const v = st[f.__key]; f.__btn.classList.toggle('vb-is-on', !!v); f.__btn.querySelector('.vb-filter-n').textContent = v ? (v.values ? v.values.length : '1') : ''; });
    chips.innerHTML = Object.entries(st).map(([k, v]) => `<span class="vb-chip vb-sm" data-vb-variant="soft" data-vb-key="${escH(k)}"><b>${escH(defs.find(f => f.__key === k).__label)}:</b>&nbsp;${escH(v.text)}<button type="button" class="vb-chip-close" aria-label="${T('remove')}"></button></span>`).join('');
    clear.hidden = !Object.keys(st).length;
    const n = el.getAttribute('data-vb-count'); countEl.textContent = n ? `${n} ${T('results')}` : '';
    emit(el, 'filter', { filters: JSON.parse(JSON.stringify(st)) });
  }
  chips.addEventListener('click', e => { const x = e.target.closest('.vb-chip-close'); if (!x) return; e.stopPropagation(); const k = x.closest('[data-vb-key]').getAttribute('data-vb-key'); const f = defs.find(d => d.__key === k); if (f && f.__reset) f.__reset(); delete st[k]; changed(); }, true);
  changed();
  return { el, get filters() { return JSON.parse(JSON.stringify(st)); }, count(n) { el.setAttribute('data-vb-count', n); countEl.textContent = `${n} ${T('results')}`; } };
});

/* ----- inbox: <div class="vb-inbox" data-vb-variant="split | list | compact"><article class="vb-mail" data-vb-from="Ada" data-vb-time="09:24" data-vb-unread data-vb-starred
   data-vb-labels="Work"><h5>Subject</h5><p>Body…</p></article>… click opens it in the reading pane ----- */
VB.register('inbox', '.vb-inbox', el => {
  const mails = [...el.querySelectorAll(':scope > .vb-mail')];
  const list = document.createElement('div'); list.className = 'vb-inbox-list'; list.setAttribute('role', 'list');
  const pane = document.createElement('div'); pane.className = 'vb-inbox-pane'; pane.innerHTML = `<div class="vb-inbox-empty">${icon('inbox')}<p>Select a message</p></div>`;
  const tools = document.createElement('div'); tools.className = 'vb-inbox-tools';
  tools.innerHTML = `<label class="vb-check vb-sm" data-vb-variant="check"><input type="checkbox" aria-label="Select all"> <span class="vb-check-label"></span></label><button type="button" data-vb-act="archive" aria-label="Archive" data-vb-tooltip="Archive">${icon('archive')}</button><button type="button" data-vb-act="delete" aria-label="Delete" data-vb-tooltip="Delete">${icon('trash')}</button><button type="button" data-vb-act="read" aria-label="Mark read" data-vb-tooltip="Mark as read">${icon('mail')}</button><span class="vb-inbox-count"></span>`;
  mails.forEach((m, i) => {
    const from = m.getAttribute('data-vb-from') || '', subj = (m.querySelector('h5, h4') || {}).textContent || '', body = m.querySelector('p, div');
    const labels = (m.getAttribute('data-vb-labels') || '').split(',').filter(Boolean);
    const row = document.createElement('div');
    row.className = 'vb-inbox-row'; row.tabIndex = 0; row.setAttribute('role', 'listitem');
    row.toggleAttribute('data-vb-unread', m.hasAttribute('data-vb-unread'));
    row.innerHTML = `<label class="vb-check vb-sm" data-vb-variant="check"><input type="checkbox" aria-label="Select"> <span class="vb-check-label"></span></label><button type="button" class="vb-inbox-star${m.hasAttribute('data-vb-starred') ? ' vb-is-on' : ''}" aria-label="Star">${icon('star2')}</button><span class="vb-avatar vb-sm" data-vb-name="${escH(from)}"></span><div class="vb-inbox-sum"><b>${escH(from)}</b><span class="vb-inbox-subj">${escH(subj)}</span><span class="vb-inbox-pre">${escH(body ? body.textContent.trim().slice(0, 140) : '')}</span>${labels.map(l => `<em class="vb-inbox-label">${escH(l)}</em>`).join('')}</div><time>${escH(m.getAttribute('data-vb-time') || '')}</time>`;
    row.__mail = m; row.style.setProperty('--vb-i', i);
    list.appendChild(row);
  });
  const head = document.createElement('div'); head.className = 'vb-inbox-side'; head.append(tools, list);
  el.append(head, pane);
  const open = row => {
    list.querySelectorAll('.vb-is-active').forEach(r => r.classList.remove('vb-is-active'));
    row.classList.add('vb-is-active'); row.removeAttribute('data-vb-unread');
    const m = row.__mail;
    pane.innerHTML = `<button type="button" class="vb-inbox-back" aria-label="Back">${icon('arrow-left')}</button><header><h3></h3><div class="vb-inbox-from"><span class="vb-avatar" data-vb-name="${escH(m.getAttribute('data-vb-from') || '')}"></span><div><b>${escH(m.getAttribute('data-vb-from') || '')}</b><small>${escH(m.getAttribute('data-vb-email') || '')}</small></div><time>${escH(m.getAttribute('data-vb-time') || '')}</time></div></header><div class="vb-inbox-body"></div>`;
    pane.querySelector('h3').textContent = (m.querySelector('h5, h4') || {}).textContent || '';
    const body = pane.querySelector('.vb-inbox-body');
    [...m.children].filter(c => !/^H[45]$/.test(c.tagName)).forEach(c => body.appendChild(c.cloneNode(true)));
    el.classList.add('vb-is-reading');
    VB.init(pane); count();
    emit(el, 'open', { mail: m });
  };
  pane.addEventListener('click', e => { if (e.target.closest('.vb-inbox-back')) el.classList.remove('vb-is-reading'); });
  list.addEventListener('click', e => {
    if (e.target.closest('label, input')) return;
    const star = e.target.closest('.vb-inbox-star'); if (star) { star.classList.toggle('vb-is-on'); star.classList.remove('vb-is-pop'); reflow(star); star.classList.add('vb-is-pop'); emit(el, 'star', { mail: star.closest('.vb-inbox-row').__mail, on: star.classList.contains('vb-is-on') }); return; }
    const row = e.target.closest('.vb-inbox-row'); if (row) open(row);
  });
  list.addEventListener('keydown', e => { const row = e.target.closest('.vb-inbox-row'); if (!row) return; if (e.key === 'Enter') open(row); const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (d && row[d]) { e.preventDefault(); row[d].focus(); } });
  const selected = () => [...list.querySelectorAll('.vb-inbox-row')].filter(r => r.querySelector('input').checked);
  tools.addEventListener('change', e => { if (e.target.closest('.vb-inbox-tools > label')) list.querySelectorAll('.vb-inbox-row input').forEach(i => { i.checked = e.target.checked; }); count(); });
  list.addEventListener('change', count);
  tools.addEventListener('click', e => {
    const b = e.target.closest('[data-vb-act]'); if (!b) return;
    const act = b.getAttribute('data-vb-act'), rows = selected();
    if (act === 'read') rows.forEach(r => r.removeAttribute('data-vb-unread'));
    else rows.forEach(r => { r.classList.add('vb-is-leaving'); setTimeout(() => { r.remove(); count(); }, 260); });
    emit(el, act, { mails: rows.map(r => r.__mail) });
    count();
  });
  function count() { const s = selected().length, u = list.querySelectorAll('[data-vb-unread]').length; tools.querySelector('.vb-inbox-count').textContent = s ? `${s} selected` : `${u} unread`; el.classList.toggle('vb-has-selection', !!s); }
  mails.forEach(m => { m.hidden = true; });
  count();
  if (variantOf(el) !== 'list' && innerWidth > 900 && list.firstElementChild && el.hasAttribute('data-vb-open-first')) open(list.firstElementChild);
  return { el, open: i => open(list.children[i]) };
});

/* ----- KPI: <div class="vb-kpi" data-vb-value="12480" data-vb-format="currency:USD" data-vb-trend="+12.5" data-vb-spark="3,4,6,5,8">Revenue</div>
   data-vb-variant plain | card (default) | bordered | gradient | split; .vb-kpis = a responsive row of them ----- */
VB.register('kpi', '.vb-kpi', el => {
  const label = el.getAttribute('data-vb-label') || el.textContent.trim();
  const v = +el.getAttribute('data-vb-value'), fmt = el.getAttribute('data-vb-format') || '';
  const trend = el.getAttribute('data-vb-trend'), spark = el.getAttribute('data-vb-spark'), ic = el.getAttribute('data-vb-icon');
  const up = trend && !trend.trim().startsWith('-'), good = el.hasAttribute('data-vb-lower-better') ? !up : up;
  el.innerHTML = `<div class="vb-kpi-top">${ic ? `<span class="vb-kpi-icon">${icon(ic)}</span>` : ''}<span class="vb-kpi-label">${escH(label)}</span>${trend ? `<span class="vb-trend ${good ? 'vb-is-good' : 'vb-is-bad'}">${icon(up ? 'arrow-up' : 'arrow-down')}${escH(trend.replace(/^[+-]/, ''))}%</span>` : ''}</div><div class="vb-kpi-value">${isNaN(v) ? escH(el.getAttribute('data-vb-value') || '') : ''}</div>${el.getAttribute('data-vb-sub') ? `<div class="vb-kpi-sub">${escH(el.getAttribute('data-vb-sub'))}</div>` : ''}${spark ? `<span class="vb-spark${good ? '' : ' vb-danger'}" data-vb-variant="area" data-vb-values="${escH(spark)}"></span>` : ''}`;
  if (!isNaN(v)) P.countUp(el.querySelector('.vb-kpi-value'), v, fmt);
  return { el, set(n) { P.countUp(el.querySelector('.vb-kpi-value'), n, fmt, 600); } };
});
/* trend chip: <span class="vb-trend" data-vb-value="-3.2"></span> */
VB.register('trend', '.vb-trend[data-vb-value]', el => {
  const t = el.getAttribute('data-vb-value'), up = !t.trim().startsWith('-');
  el.classList.add(up !== el.hasAttribute('data-vb-lower-better') ? 'vb-is-good' : 'vb-is-bad');
  el.innerHTML = `${icon(up ? 'arrow-up' : 'arrow-down')}${escH(t.replace(/^[+-]/, ''))}%`;
  return { el };
});
/* number that counts up into view: <span class="vb-count" data-vb-value="12500" data-vb-format="compact"></span> */
VB.register('count', '.vb-count[data-vb-value]', el => { P.countUp(el, +el.getAttribute('data-vb-value'), el.getAttribute('data-vb-format') || ''); return { el }; });

/* ----- empty state: <div class="vb-empty" data-vb-icon="inbox" data-vb-variant="simple | illustrated | dashed | card"><h4>…</h4><p>…</p><button…></div> ----- */
VB.register('empty', '.vb-empty', el => {
  if (!el.querySelector('.vb-empty-art')) {
    const ic = el.getAttribute('data-vb-icon') || 'inbox';
    el.insertAdjacentHTML('afterbegin', `<div class="vb-empty-art" aria-hidden="true">${variantOf(el) === 'illustrated' ? `<svg viewBox="0 0 160 110"><ellipse cx="80" cy="100" rx="58" ry="7" class="vb-empty-shadow"/><rect x="34" y="22" width="92" height="66" rx="12" class="vb-empty-card"/><rect x="46" y="36" width="42" height="7" rx="3.5" class="vb-empty-line"/><rect x="46" y="50" width="68" height="6" rx="3" class="vb-empty-line vb-is-light"/><rect x="46" y="62" width="54" height="6" rx="3" class="vb-empty-line vb-is-light"/><circle cx="118" cy="26" r="14" class="vb-empty-badge"/><path d="M112 26h12M118 20v12" class="vb-empty-plus"/></svg>` : icon(ic)}</div>`);
  }
  return { el };
});
