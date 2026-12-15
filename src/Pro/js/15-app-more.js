/* ==========================================================================
   App, more: notification center, product tour, onboarding checklist, split panes, permissions matrix, status page,
   NPS survey, CSV importer
   ========================================================================== */

/* ----- notification center: a bell with a count (it rings on news) and a panel that pops (data-vb-anim, the pop
   engine): All / Unread / Mentions, grouped by day, avatars or icons, inline actions, mark one or all read, dismiss.
   data-vb-items JSON; .add(item). vb:read, vb:action ----- */
VB.register('notifications', '.vb-notifs', el => {
  let items = []; try { items = JSON.parse(el.getAttribute('data-vb-items') || '[]'); } catch (_) { items = []; }
  items.forEach((n, i) => { n.id = n.id || `n${i}`; });
  let tab = 'all';
  el.innerHTML = `<button type="button" class="vb-nt-bell" aria-label="Notifications" aria-expanded="false">${icon('bell')}<b class="vb-nt-count"></b></button><div class="vb-nt-panel vb-pop" role="dialog" aria-label="Notifications"><header><b>Notifications</b><button type="button" class="vb-nt-all">Mark all as read</button></header><div class="vb-nt-tabs">${[['all', 'All'], ['unread', 'Unread'], ['mention', 'Mentions']].map(([k, l]) => `<button type="button" data-tab="${k}">${l}</button>`).join('')}</div><div class="vb-nt-list"></div></div>`;
  const bell = el.querySelector('.vb-nt-bell'), panel = el.querySelector('.vb-nt-panel'), list = el.querySelector('.vb-nt-list');
  popSetup(panel, el.getAttribute('data-vb-anim') || 'spring', []);
  const dayLab = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? (VB.i18n.today || 'Today') : d.toDateString() === new Date(now - dayMs).toDateString() ? (VB.i18n.yesterday || 'Yesterday') : (VB.i18n.earlier || 'Earlier'); };
  function draw() {
    const unread = items.filter(n => !n.read).length, c = el.querySelector('.vb-nt-count');
    c.textContent = unread > 99 ? '99+' : unread || ''; c.hidden = !unread;
    el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-tab') === tab));
    const shown = items.filter(n => tab === 'all' || (tab === 'unread' ? !n.read : n.type === 'mention')).sort((a, b) => b.time - a.time);
    let last = null;
    list.innerHTML = shown.map((n, i) => { const d = dayLab(n.time), head = d !== last ? `<h6>${escH(d)}</h6>` : ''; last = d; return `${head}<div class="vb-nt-item${n.read ? '' : ' vb-is-unread'}" data-id="${n.id}" style="--vb-i:${i}">${n.who ? `<span class="vb-avatar vb-sm" data-vb-name="${escH(n.who)}"></span>` : `<span class="vb-nt-icon vb-${n.color || 'primary'}">${icon(n.icon || 'bell')}</span>`}<div><p>${n.who ? `<b>${escH(n.who)}</b> ` : ''}${escH(n.text)}</p><time>${escH(P.relTime(new Date(n.time)))}</time>${n.actions ? `<span class="vb-nt-acts">${n.actions.map((a, k) => `<button type="button" class="vb-btn vb-xs"${k ? ' data-vb-fill="outline"' : ''} data-act="${escH(a)}">${escH(a)}</button>`).join('')}</span>` : ''}</div><button type="button" class="vb-nt-x" aria-label="Dismiss">${icon('x')}</button></div>`; }).join('') || `<div class="vb-nt-empty">${icon('check-circle')}<p>You are all caught up</p></div>`;
    VB.init(list);
  }
  const set = on => { el.classList.toggle('vb-is-open', on); bell.setAttribute('aria-expanded', String(on)); };
  bell.addEventListener('click', () => set(!el.classList.contains('vb-is-open')));
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); draw(); return; }
    if (e.target.closest('.vb-nt-all')) { items.forEach(n => { n.read = true; }); draw(); emit(el, 'read', { all: true }); return; }
    const it = e.target.closest('.vb-nt-item'); if (!it) return; const n = items.find(x => x.id === it.getAttribute('data-id'));
    if (e.target.closest('.vb-nt-x')) { it.classList.add('vb-is-leaving'); setTimeout(() => { items = items.filter(x => x !== n); draw(); }, 220); return; }
    const a = e.target.closest('[data-act]'); if (a) { emit(el, 'action', { item: n, action: a.getAttribute('data-act') }); n.actions = null; n.text += ` -- ${a.getAttribute('data-act').toLowerCase()}`; }
    if (!n.read) { n.read = true; emit(el, 'read', { item: n }); }
    draw();
  });
  outside.push((e, t) => { if (!el.contains(t)) set(false); });
  escapes.push(() => { if (!el.classList.contains('vb-is-open')) return false; set(false); bell.focus(); return true; });
  draw();
  return { el, add(n) { items.push({ id: uid('nt'), time: Date.now(), ...n }); draw(); bell.classList.remove('vb-is-ring'); reflow(bell); bell.classList.add('vb-is-ring'); }, open: () => set(true), close: () => set(false) };
});

/* ----- product tour: steps that light one element at a time (the rest dims, the light glides to the next one), a card
   beside it with the text, progress dots, Back / Next / Skip, arrow keys and Esc; hotspots (pulsing beacons) start it.
   <div class="vb-tour" data-vb-steps='[{"target":"#search","title":"Search","text":"...","placement":"bottom"}]'>
   .start(i) / .stop(); vb:step, vb:finish ----- */
VB.register('tour', '.vb-tour', el => {
  let steps = []; try { steps = JSON.parse(el.getAttribute('data-vb-steps') || '[]'); } catch (_) { steps = []; }
  const scope = el.getAttribute('data-vb-scope') ? document.querySelector(el.getAttribute('data-vb-scope')) : el.parentElement || document;
  let i = -1, layer = null, card = null;
  const find = s => (scope.querySelector ? scope.querySelector(s.target) : null) || document.querySelector(s.target);
  const beacons = () => { if (!el.hasAttribute('data-vb-beacons')) return; steps.forEach((s, k) => { const t = find(s); if (!t || t.querySelector(':scope > .vb-tour-beacon')) return; if (getComputedStyle(t).position === 'static') t.style.position = 'relative'; t.insertAdjacentHTML('beforeend', `<button type="button" class="vb-tour-beacon" data-step="${k}" aria-label="Show me: ${escH(s.title || '')}"></button>`); t.querySelector(':scope > .vb-tour-beacon').addEventListener('click', ev => { ev.stopPropagation(); start(k); }); }); };
  function place() {
    if (layer && !el.isConnected) { stop(); return; }
    const s = steps[i], t = find(s); if (!t || !layer) return;
    const r = t.getBoundingClientRect(), pad = s.padding ?? 6;
    Object.assign(layer.querySelector('.vb-tour-hole').style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const cw = card.offsetWidth, ch = card.offsetHeight, vw = innerWidth, vh = innerHeight, gap = 14;
    let pl = s.placement || 'bottom';
    if (pl === 'bottom' && r.bottom + ch + gap > vh) pl = 'top'; if (pl === 'top' && r.top - ch - gap < 0) pl = 'bottom';
    let x = pl === 'right' ? r.right + gap : pl === 'left' ? r.left - cw - gap : r.left + r.width / 2 - cw / 2, y = pl === 'bottom' ? r.bottom + gap : pl === 'top' ? r.top - ch - gap : r.top + r.height / 2 - ch / 2;
    x = clamp(x, 8, vw - cw - 8); y = clamp(y, 8, vh - ch - 8);
    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; card.setAttribute('data-vb-placement', pl);
    card.style.setProperty('--vb-ax', `${clamp(r.left + r.width / 2 - x, 16, cw - 16)}px`);
  }
  function show(k) {
    i = clamp(k, 0, steps.length - 1); const s = steps[i], t = find(s);
    if (t) t.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    card.innerHTML = `<div class="vb-tour-step">${i + 1} / ${steps.length}</div>${s.title ? `<h5>${escH(s.title)}</h5>` : ''}<p>${escH(s.text || '')}</p><footer><span class="vb-tour-dots">${steps.map((_, k2) => `<i${k2 === i ? ' class="vb-is-on"' : k2 < i ? ' class="vb-is-done"' : ''}></i>`).join('')}</span><button type="button" class="vb-tour-skip" data-t="skip">${i === steps.length - 1 ? '' : 'Skip'}</button>${i ? '<button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-t="back">Back</button>' : ''}<button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-t="next">${i === steps.length - 1 ? 'Done' : 'Next'}</button></footer>`;
    card.classList.remove('vb-is-in'); reflow(card); card.classList.add('vb-is-in');
    setTimeout(place, 0); setTimeout(place, 380);
    card.querySelector('[data-t="next"]').focus({ preventScroll: true });
    emit(el, 'step', { index: i, step: s });
  }
  function start(k = 0) {
    if (!steps.length) return;
    if (!layer) {
      layer = document.createElement('div'); layer.className = 'vb-tour-layer'; layer.innerHTML = '<div class="vb-tour-hole"></div>';
      card = document.createElement('div'); card.className = 'vb-tour-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
      layer.appendChild(card); document.body.appendChild(layer);
      layer.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) { if (e.target === layer) stop(); return; } const a = b.getAttribute('data-t'); if (a === 'next') { if (i === steps.length - 1) { stop(true); return; } show(i + 1); } else if (a === 'back') show(i - 1); else stop(); });
      addEventListener('resize', place); addEventListener('scroll', place, true);
      document.addEventListener('keydown', key, true);
    }
    show(k);
  }
  const key = e => { if (!layer) return; if (e.key === 'Escape') { e.stopPropagation(); stop(); } else if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); };
  function stop(done) { if (!layer) return; removeEventListener('resize', place); removeEventListener('scroll', place, true); document.removeEventListener('keydown', key, true); const l = layer; l.classList.add('vb-is-out'); setTimeout(() => l.remove(), 300); layer = card = null; emit(el, done ? 'finish' : 'skip', { index: i }); }
  el.addEventListener('click', e => { if (e.target.closest('[data-vb-tour-start]')) start(0); });
  setTimeout(beacons, 300);
  return { el, start, stop, next: () => show(i + 1), back: () => show(i - 1) };
});

/* ----- onboarding checklist: a progress ring, steps that tick themselves off (the tick draws, the bar fills), the next
   one open with its text and a button, confetti when all are done; it folds into a small launcher. <ol class="vb-checklist">
   <li data-vb-done data-vb-action="Invite">Invite your team<p>…</p></li>  .done(i); vb:step, vb:complete ----- */
VB.register('checklist', '.vb-checklist', el => {
  const steps = [...el.querySelectorAll(':scope > li')].map(li => ({ title: li.firstChild && li.firstChild.nodeType === 3 ? li.firstChild.textContent.trim() : (li.querySelector('b, h5') || li).textContent.trim(), body: (li.querySelector('p') || {}).innerHTML || '', action: li.getAttribute('data-vb-action') || '', done: li.hasAttribute('data-vb-done') }));
  const title = el.getAttribute('data-vb-title') || 'Get started';
  const wrap = document.createElement('div'); wrap.className = `vb-ck ${[...el.classList].filter(c => c !== 'vb-checklist').join(' ')}`;
  if (el.getAttribute('data-vb-variant')) wrap.setAttribute('data-vb-variant', el.getAttribute('data-vb-variant'));
  el.replaceWith(wrap); wrap.__vbSrc = el;
  let open = steps.findIndex(s => !s.done);
  function draw(fresh) {
    const n = steps.filter(s => s.done).length, p = n / (steps.length || 1);
    wrap.classList.toggle('vb-is-complete', n === steps.length);
    wrap.innerHTML = `<header class="vb-ck-head"><span class="vb-ck-ring" style="--vb-p:${p}"><em>${Math.round(p * 100)}%</em></span><div><b>${escH(n === steps.length ? 'All done -- nice work!' : title)}</b><small>${n} of ${steps.length} steps</small></div><button type="button" class="vb-ck-fold" aria-label="Fold">${icon('chevron-down')}</button></header><i class="vb-ck-bar" style="--vb-p:${p}"></i><ol class="vb-ck-list">${steps.map((s, k) => `<li class="vb-ck-step${s.done ? ' vb-is-done' : ''}${k === open ? ' vb-is-open' : ''}${k === fresh ? ' vb-is-fresh' : ''}" data-k="${k}"><button type="button" class="vb-ck-row"><span class="vb-ck-tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" pathLength="1"/></svg></span><span class="vb-ck-title">${escH(s.title)}</span>${icon('chevron-right')}</button><div class="vb-ck-body"><div>${s.body ? `<p>${s.body}</p>` : ''}${!s.done ? `<button type="button" class="vb-btn vb-sm" data-vb-variant="swap-up" data-go="${k}">${escH(s.action || 'Mark as done')}</button>` : ''}</div></div></li>`).join('')}</ol>`;
  }
  const confetti = () => { if (reducedMotion()) return; const box = document.createElement('div'); box.className = 'vb-ck-confetti'; box.innerHTML = Array.from({ length: 36 }, (_, k) => `<i style="--x:${(Math.random() * 2 - 1) * 160}px;--y:${-60 - Math.random() * 160}px;--r:${Math.random() * 720 - 360}deg;--d:${Math.random() * .25}s;background:${PALETTE[k % PALETTE.length]}"></i>`).join(''); wrap.appendChild(box); setTimeout(() => box.remove(), 1600); };
  const done = k => { if (steps[k].done) return; steps[k].done = true; open = steps.findIndex(s => !s.done); draw(k); emit(wrap, 'step', { index: k, step: steps[k] }); if (open < 0) { confetti(); emit(wrap, 'complete', {}); } };
  wrap.addEventListener('click', e => {
    if (e.target.closest('.vb-ck-fold')) { wrap.classList.toggle('vb-is-folded'); return; }
    const g = e.target.closest('[data-go]'); if (g) { done(+g.getAttribute('data-go')); return; }
    const row = e.target.closest('.vb-ck-row'); if (row) { const k = +row.closest('[data-k]').getAttribute('data-k'); open = open === k ? -1 : k; wrap.querySelectorAll('.vb-ck-step').forEach(li => li.classList.toggle('vb-is-open', +li.getAttribute('data-k') === open)); }
  });
  draw();
  const api = { el: wrap, done, reset() { steps.forEach(s => { s.done = false; }); open = 0; draw(); } };
  store.set(wrap, { checklist: api });
  return api;
});

/* ----- split panes: <div class="vb-split" data-vb-direction="row"><div>…</div><div>…</div></div> -- a gutter between
   each pair; drag it (or focus it and use the arrows), double-click to fold the pane before it and again to restore;
   data-vb-min (px), data-vb-sizes="30,70", data-vb-persist="key" remembers. Splits nest. vb:resize ----- */
VB.register('split', '.vb-split', el => {
  const vertical = el.getAttribute('data-vb-direction') === 'column', panes = [...el.children].filter(c => !c.classList.contains('vb-split-gutter'));
  const min = +el.getAttribute('data-vb-min') || 60, key = el.getAttribute('data-vb-persist') && `vb-split-${el.getAttribute('data-vb-persist')}`;
  let sizes = (el.getAttribute('data-vb-sizes') || '').split(',').map(Number).filter(Boolean);
  try { const s = key && JSON.parse(localStorage.getItem(key)); if (s && s.length === panes.length) sizes = s; } catch (_) { /* none */ }
  if (sizes.length !== panes.length) sizes = panes.map(() => 100 / panes.length);
  el.classList.toggle('vb-is-column', vertical);
  const gutters = panes.slice(1).map((p, i) => { const g = document.createElement('div'); g.className = 'vb-split-gutter'; g.tabIndex = 0; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical'); g.setAttribute('data-i', i); g.innerHTML = '<i></i>'; p.before(g); return g; });
  const apply = () => { panes.forEach((p, i) => { p.style.flex = `${sizes[i]} 1 0`; p.classList.toggle('vb-is-folded', sizes[i] < .5); }); gutters.forEach((g, i) => g.setAttribute('aria-valuenow', Math.round(sizes[i]))); };
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(sizes)); } catch (_) { /* full */ } emit(el, 'resize', { sizes: sizes.slice() }); };
  const total = () => (vertical ? el.clientHeight : el.clientWidth) - gutters.length * 8;
  const minPct = () => min / Math.max(1, total()) * 100;
  const moveBy = (i, d) => { const a = sizes[i], b = sizes[i + 1], m = minPct(); let na = clamp(a + d, m, a + b - m); sizes[i] = na; sizes[i + 1] = a + b - na; apply(); };
  pdrag(el, { selector: ':scope > .vb-split-gutter', threshold: 0, start(e, g) { if (g.parentElement !== el) return false; g.classList.add('vb-is-active'); el.classList.add('vb-is-resizing'); return { g, i: +g.getAttribute('data-i'), a: sizes[+g.getAttribute('data-i')], b: sizes[+g.getAttribute('data-i') + 1] }; }, move(e, s, dx, dy) { sizes[s.i] = s.a; sizes[s.i + 1] = s.b; el.classList.remove('vb-is-animating'); moveBy(s.i, (vertical ? dy : dx) / total() * 100); }, end(e, s) { s.g.classList.remove('vb-is-active'); el.classList.remove('vb-is-resizing'); save(); } });
  const folded = {};
  el.addEventListener('dblclick', e => { const g = e.target.closest('.vb-split-gutter'); if (!g || g.parentElement !== el) return; const i = +g.getAttribute('data-i'); el.classList.add('vb-is-animating'); if (sizes[i] < .5) { const back = folded[i] || 30; sizes[i + 1] -= back; sizes[i] = back; } else { folded[i] = sizes[i]; sizes[i + 1] += sizes[i]; sizes[i] = 0; } apply(); save(); setTimeout(() => el.classList.remove('vb-is-animating'), 400); });
  el.addEventListener('keydown', e => { const g = e.target.closest('.vb-split-gutter'); if (!g || g.parentElement !== el) return; const d = { ArrowLeft: -2, ArrowUp: -2, ArrowRight: 2, ArrowDown: 2 }[e.key]; if (d) { e.preventDefault(); moveBy(+g.getAttribute('data-i'), d * (e.shiftKey ? 5 : 1)); save(); } });
  apply();
  return { el, get sizes() { return sizes.slice(); }, set(s) { sizes = s.slice(); apply(); save(); } };
});

/* ----- permissions matrix: roles across, permissions down (grouped by resource); each cell a toggle -- or a level
   (none / view / edit / admin, click to cycle) with data-vb-levels; a column header ticks the whole role; changed cells
   glow and a bar slides up with "n changes" -- Save or Undo; search. data-vb-roles, data-vb-groups, data-vb-grants JSON.
   vb:save { grants } ----- */
const LEVELS = ['none', 'view', 'edit', 'admin'];
VB.register('permissions', '.vb-permissions', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const roles = read('data-vb-roles') || [], groups = read('data-vb-groups') || [], levels = el.hasAttribute('data-vb-levels');
  let saved = read('data-vb-grants') || {}, grants = JSON.parse(JSON.stringify(saved)), q = '';
  const k = (perm, role) => `${perm}|${role}`, val = (perm, role) => grants[k(perm, role)] ?? (levels ? 'none' : false);
  el.innerHTML = `<div class="vb-pm-tools"><label class="vb-pm-search">${icon('search')}<input type="search" placeholder="Find a permission" aria-label="Find a permission"></label>${levels ? `<span class="vb-pm-legend">${LEVELS.map(l => `<span class="vb-pm-lv vb-is-${l}">${l}</span>`).join('')}</span>` : ''}</div><div class="vb-pm-scroll"><table class="vb-pm-table"></table></div><div class="vb-pm-save" hidden><span></span><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-undo>Undo</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-save>Save changes</button></div>`;
  const table = el.querySelector('table'), bar = el.querySelector('.vb-pm-save');
  const cell = (perm, role) => { const v = val(perm, role), ch = (saved[k(perm, role)] ?? (levels ? 'none' : false)) !== v; return `<td class="${ch ? 'vb-is-changed' : ''}"><button type="button" class="vb-pm-cell${levels ? ` vb-pm-lv vb-is-${v}` : v ? ' vb-is-on' : ''}" data-p="${escH(perm)}" data-r="${escH(role)}" aria-pressed="${levels ? v !== 'none' : !!v}" aria-label="${escH(role)}: ${escH(perm)}">${levels ? escH(v) : `<span>${icon('check')}</span>`}</button></td>`; };
  function draw() {
    table.innerHTML = `<thead><tr><th></th>${roles.map(r => `<th><button type="button" class="vb-pm-role" data-role="${escH(r)}"><span class="vb-avatar vb-xs" data-vb-name="${escH(r)}"></span>${escH(r)}</button></th>`).join('')}</tr></thead><tbody>${groups.map(g => { const ps = g.perms.filter(p => !q || p.toLowerCase().includes(q) || g.name.toLowerCase().includes(q)); return ps.length ? `<tr class="vb-pm-group"><th colspan="${roles.length + 1}">${icon(g.icon || 'shield')}${escH(g.name)}</th></tr>${ps.map(p => `<tr><th>${escH(p)}</th>${roles.map(r => cell(`${g.name}: ${p}`, r)).join('')}</tr>`).join('')}` : ''; }).join('')}</tbody>`;
    VB.init(table);
    const n = Object.keys({ ...grants, ...saved }).filter(x => (saved[x] ?? (levels ? 'none' : false)) !== (grants[x] ?? (levels ? 'none' : false))).length;
    bar.hidden = !n; bar.querySelector('span').textContent = `${n} unsaved change${n === 1 ? '' : 's'}`;
  }
  el.addEventListener('click', e => {
    const c = e.target.closest('.vb-pm-cell');
    if (c) { const kk = k(c.getAttribute('data-p'), c.getAttribute('data-r')), v = val(c.getAttribute('data-p'), c.getAttribute('data-r')); grants[kk] = levels ? LEVELS[(LEVELS.indexOf(v) + 1) % LEVELS.length] : !v; draw(); const n2 = el.querySelector(`.vb-pm-cell[data-p="${CSS.escape(c.getAttribute('data-p'))}"][data-r="${CSS.escape(c.getAttribute('data-r'))}"]`); if (n2) n2.classList.add('vb-is-pop'); return; }
    const r = e.target.closest('[data-role]'); if (r) { const role = r.getAttribute('data-role'), all = groups.flatMap(g => g.perms.map(p => `${g.name}: ${p}`)), on = !all.every(p => (levels ? val(p, role) !== 'none' : val(p, role))); all.forEach(p => { grants[k(p, role)] = levels ? (on ? 'edit' : 'none') : on; }); draw(); return; }
    if (e.target.closest('[data-undo]')) { grants = JSON.parse(JSON.stringify(saved)); draw(); return; }
    if (e.target.closest('[data-save]')) { saved = JSON.parse(JSON.stringify(grants)); bar.classList.add('vb-is-saved'); setTimeout(() => { bar.classList.remove('vb-is-saved'); draw(); }, 600); emit(el, 'save', { grants: { ...grants } }); }
  });
  el.querySelector('.vb-pm-search input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  draw();
  return { el, get grants() { return { ...grants }; } };
});

/* ----- status page: the overall state on top, each component with 90 day-bars (hover for the day and its incident)
   and its uptime, then incidents as a timeline. <div class="vb-status"><div class="vb-service" data-vb-name="API"
   data-vb-days="ooooodxoo…" data-vb-status="ok">  o = up, d = degraded, x = outage, m = maintenance, . = no data ----- */
VB.register('statuspage', '.vb-status', el => {
  const svcs = [...el.querySelectorAll(':scope > .vb-service')].map(s => ({ name: s.getAttribute('data-vb-name'), days: (s.getAttribute('data-vb-days') || '').padStart(90, '.').slice(-90), status: s.getAttribute('data-vb-status') || 'ok', notes: (() => { try { return JSON.parse(s.getAttribute('data-vb-notes') || '{}'); } catch (_) { return {}; } })() }));
  const incidents = el.querySelector(':scope > .vb-timeline');
  const worst = svcs.some(s => s.status === 'outage') ? 'outage' : svcs.some(s => s.status === 'degraded') ? 'degraded' : svcs.some(s => s.status === 'maintenance') ? 'maintenance' : 'ok';
  const LAB = { ok: 'Operational', degraded: 'Degraded performance', outage: 'Major outage', maintenance: 'Under maintenance' }, DAY = { o: 'ok', d: 'degraded', x: 'outage', m: 'maintenance', '.': 'none' };
  const head = document.createElement('div'); head.className = `vb-st-banner vb-is-${worst}`;
  head.innerHTML = `${icon(worst === 'ok' ? 'check-circle' : worst === 'maintenance' ? 'wrench' : 'alert')}<div><b>${worst === 'ok' ? 'All systems operational' : worst === 'maintenance' ? 'Scheduled maintenance in progress' : worst === 'outage' ? 'We are having a major outage' : 'Some systems are degraded'}</b><small>Updated ${escH(new Date().toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' }))}</small></div>`;
  const tip = document.createElement('div'); tip.className = 'vb-chart-tip vb-st-tip'; tip.hidden = true;
  const list = document.createElement('div'); list.className = 'vb-st-list';
  list.innerHTML = svcs.map((s, i) => { const up = s.days.replace(/\./g, '').split('').reduce((a, c) => a + (c === 'o' || c === 'm' ? 1 : c === 'd' ? .98 : .9), 0) / Math.max(1, s.days.replace(/\./g, '').length) * 100; return `<section class="vb-st-svc" style="--vb-i:${i}"><div class="vb-st-top"><b>${escH(s.name)}</b><span class="vb-st-state vb-is-${s.status}">${LAB[s.status] || s.status}</span></div><div class="vb-st-days" data-s="${i}">${s.days.split('').map((c, d) => `<i class="vb-is-${DAY[c] || 'none'}" data-d="${d}" style="--vb-d:${d}"></i>`).join('')}</div><div class="vb-st-foot"><small>90 days ago</small><small>${up.toFixed(2)}% uptime</small><small>Today</small></div></section>`; }).join('');
  el.prepend(head, list); el.appendChild(tip);
  if (incidents) { const h = document.createElement('h4'); h.className = 'vb-st-h'; h.textContent = 'Past incidents'; incidents.before(h); }
  list.addEventListener('pointermove', e => {
    const d = e.target.closest('[data-d]'); if (!d) { tip.hidden = true; return; }
    const s = svcs[+d.parentElement.getAttribute('data-s')], k = +d.getAttribute('data-d'), date = new Date(Date.now() - (89 - k) * dayMs), c = s.days[k], key = date.toISOString().slice(0, 10);
    tip.innerHTML = `<b>${escH(date.toLocaleDateString(locOf(el), { day: 'numeric', month: 'short', year: 'numeric' }))}</b><div><i class="vb-st-dot vb-is-${DAY[c]}"></i><span>${escH(c === '.' ? 'No data' : LAB[DAY[c]] || '')}</span></div>${s.notes[key] ? `<div><span>${escH(s.notes[key])}</span></div>` : ''}`;
    tip.hidden = false; const r = el.getBoundingClientRect(), dr = d.getBoundingClientRect();
    tip.style.transform = `translate(${clamp(dr.left - r.left - tip.offsetWidth / 2, 0, r.width - tip.offsetWidth)}px, ${dr.top - r.top - tip.offsetHeight - 8}px)`;
  });
  list.addEventListener('pointerleave', () => { tip.hidden = true; });
  return { el };
});

/* ----- NPS survey: "How likely are you to recommend us?" 0-10 (red / amber / green), the pick pops, a follow-up that
   fits the score (detractor / passive / promoter), a comment, a thank-you; data-vb-results='{"0":4,...,"10":38}'
   shows the result view instead: the score on a gauge and the three groups. vb:submit { score, comment } ----- */
VB.register('nps', '.vb-nps', el => {
  let res = null; try { res = JSON.parse(el.getAttribute('data-vb-results') || 'null'); } catch (_) { res = null; }
  const q = el.getAttribute('data-vb-question') || 'How likely are you to recommend us to a friend or colleague?', brand = el.getAttribute('data-vb-brand') || 'us';
  const grp = s => (s >= 9 ? 'promoter' : s >= 7 ? 'passive' : 'detractor');
  if (res) {
    const tot = Object.values(res).reduce((a, b) => a + b, 0) || 1, n = g => Object.entries(res).filter(([s]) => grp(+s) === g).reduce((a, [, c]) => a + c, 0), pro = n('promoter') / tot * 100, det = n('detractor') / tot * 100, score = Math.round(pro - det);
    el.classList.add('vb-is-results');
    el.innerHTML = `<div class="vb-nps-score"><svg viewBox="0 0 120 70"><path class="vb-nps-track" d="M10 62a50 50 0 01100 0"/><path class="vb-nps-arc" d="M10 62a50 50 0 01100 0" pathLength="1" style="--vb-p:${(score + 100) / 200}"/></svg><b>${score > 0 ? '+' : ''}${score}</b><small>NPS · ${tot.toLocaleString()} answers</small></div><div class="vb-nps-split"><i class="vb-is-detractor" style="flex:${det}"></i><i class="vb-is-passive" style="flex:${100 - pro - det}"></i><i class="vb-is-promoter" style="flex:${pro}"></i></div><div class="vb-nps-legend"><span><i class="vb-is-detractor"></i>Detractors ${Math.round(det)}%</span><span><i class="vb-is-passive"></i>Passives ${Math.round(100 - pro - det)}%</span><span><i class="vb-is-promoter"></i>Promoters ${Math.round(pro)}%</span></div><div class="vb-nps-bars">${Array.from({ length: 11 }, (_, s) => `<div><i class="vb-is-${grp(s)}" style="--vb-h:${(res[s] || 0) / Math.max(...Object.values(res), 1)}"></i><small>${s}</small></div>`).join('')}</div>`;
    return { el, score };
  }
  el.innerHTML = `<p class="vb-nps-q">${escH(q)}</p><div class="vb-nps-scale" role="radiogroup">${Array.from({ length: 11 }, (_, s) => `<button type="button" role="radio" aria-checked="false" class="vb-is-${grp(s)}" data-s="${s}" style="--vb-i:${s}">${s}</button>`).join('')}</div><div class="vb-nps-ends"><small>Not likely</small><small>Very likely</small></div><div class="vb-nps-more" hidden><label class="vb-nps-follow"></label><textarea rows="3" placeholder="Tell us more (optional)"></textarea><button type="button" class="vb-btn" data-vb-variant="swap-up" data-send>Send</button></div>`;
  let score = null;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-s]');
    if (b) { score = +b.getAttribute('data-s'); el.querySelectorAll('[data-s]').forEach(x => { x.classList.toggle('vb-is-on', x === b); x.setAttribute('aria-checked', String(x === b)); }); const more = el.querySelector('.vb-nps-more'), first = more.hidden; more.hidden = false; if (first) { more.classList.add('vb-is-in'); } el.querySelector('.vb-nps-follow').textContent = { detractor: 'We are sorry. What went wrong?', passive: `What would make ${brand} a 10 for you?`, promoter: `Wonderful! What do you love most about ${brand}?` }[grp(score)]; el.setAttribute('data-vb-group', grp(score)); return; }
    if (e.target.closest('[data-send]')) { const comment = el.querySelector('textarea').value.trim(); el.innerHTML = `<div class="vb-nps-thanks"><span>${grp(score) === 'promoter' ? '💚' : grp(score) === 'passive' ? '🙏' : '🛠️'}</span><b>Thank you!</b><p>${grp(score) === 'detractor' ? 'We read every answer -- someone may get in touch to fix this.' : 'Your answer helps us decide what to build next.'}</p></div>`; emit(el, 'submit', { score, group: grp(score), comment }); }
  });
  return { el, get score() { return score; } };
});

/* ----- CSV importer: drop or paste a CSV (quotes and separators handled), match its columns to your fields (guessed
   from the names, required ones marked), preview the rows with the problems marked (e-mail, number, date, required),
   then import with progress. data-vb-fields='[{"key":"email","label":"E-mail","type":"email","required":true}]'.
   vb:import { rows, skipped } ----- */
function parseCSV(text) {
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : (text.split('\n')[0].includes('\t') ? '\t' : ',');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; } else cur += c;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
VB.register('importer', '.vb-importer', el => {
  let fields = []; try { fields = JSON.parse(el.getAttribute('data-vb-fields') || '[]'); } catch (_) { fields = []; }
  let head = [], rows = [], map = {}, step = 0;
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const check = (f, v) => { v = String(v ?? '').trim(); if (!v) return f.required ? 'required' : ''; if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'not an e-mail'; if (f.type === 'number' && isNaN(+v.replace(',', '.'))) return 'not a number'; if (f.type === 'date' && isNaN(Date.parse(v))) return 'not a date'; return ''; };
  el.innerHTML = `<ol class="vb-im-steps">${['Upload', 'Match columns', 'Review', 'Import'].map((s, i) => `<li data-st="${i}"><i>${i + 1}</i>${s}</li>`).join('')}</ol><div class="vb-im-body"></div>`;
  const body = el.querySelector('.vb-im-body');
  const go = s => { step = s; el.querySelectorAll('[data-st]').forEach(li => { const k = +li.getAttribute('data-st'); li.classList.toggle('vb-is-on', k === s); li.classList.toggle('vb-is-done', k < s); }); draw(); body.classList.remove('vb-is-in'); reflow(body); body.classList.add('vb-is-in'); };
  function load(text) {
    const all = parseCSV(text.replace(/^﻿/, '')); if (!all.length) return;
    head = all[0]; rows = all.slice(1); map = {};
    fields.forEach(f => { const k = head.findIndex(h => norm(h) === norm(f.key) || norm(h) === norm(f.label) || norm(h).includes(norm(f.key)) || (f.aliases || []).some(a => norm(h) === norm(a))); if (k >= 0) map[f.key] = k; });
    go(1);
  }
  function draw() {
    if (step === 0) {
      body.innerHTML = `<label class="vb-im-drop">${icon('upload')}<b>Drop a CSV file here</b><span>or click to choose one</span><input type="file" accept=".csv,text/csv,text/plain" hidden></label><details class="vb-im-paste"><summary>…or paste the text</summary><textarea rows="5" placeholder="name,email,plan&#10;Ada,ada@example.com,Team"></textarea><button type="button" class="vb-btn vb-sm" data-paste>Use this text</button></details>${el.getAttribute('data-vb-sample') ? '<button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-sample>Try a sample file</button>' : ''}`;
      const drop = body.querySelector('.vb-im-drop'), inp = drop.querySelector('input');
      inp.addEventListener('change', () => inp.files[0] && inp.files[0].text().then(load));
      drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('vb-is-over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('vb-is-over'));
      drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('vb-is-over'); const f = e.dataTransfer.files[0]; if (f) f.text().then(load); });
      return;
    }
    if (step === 1) {
      body.innerHTML = `<p class="vb-im-note">${rows.length} rows found. Match each field to a column of your file:</p><div class="vb-im-map">${fields.map(f => `<label><span>${escH(f.label || f.key)}${f.required ? ' <em>*</em>' : ''}</span>${icon('arrow-left')}<select data-f="${escH(f.key)}"><option value="">-- skip --</option>${head.map((h, i) => `<option value="${i}"${map[f.key] === i ? ' selected' : ''}>${escH(h)}</option>`).join('')}</select>${map[f.key] !== undefined ? `<small>e.g. ${escH(rows[0] ? rows[0][map[f.key]] ?? '' : '')}</small>` : '<small></small>'}</label>`).join('')}</div><div class="vb-im-nav"><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-go="0">Back</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-go="2"${fields.some(f => f.required && map[f.key] === undefined) ? ' disabled' : ''}>Review the rows</button></div>`;
      return;
    }
    if (step === 2) {
      const errs = rows.map(r => fields.map(f => check(f, map[f.key] !== undefined ? r[map[f.key]] : ''))), bad = errs.filter(e => e.some(Boolean)).length;
      body.innerHTML = `<p class="vb-im-note"><b class="vb-im-ok">${rows.length - bad} ready</b>${bad ? ` · <b class="vb-im-bad">${bad} with problems</b> (skipped -- fix them in the file, or import the rest)` : ''}</p><div class="vb-im-preview"><table><thead><tr><th>#</th>${fields.map(f => `<th>${escH(f.label || f.key)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 50).map((r, i) => `<tr class="${errs[i].some(Boolean) ? 'vb-is-bad' : ''}" style="--vb-i:${Math.min(i, 20)}"><td>${i + 1}</td>${fields.map((f, k) => `<td${errs[i][k] ? ` class="vb-is-err" title="${escH(errs[i][k])}"` : ''}>${escH(map[f.key] !== undefined ? r[map[f.key]] ?? '' : '')}${errs[i][k] ? `<small>${escH(errs[i][k])}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="vb-im-nav"><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-go="1">Back</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-go="3"${rows.length - bad ? '' : ' disabled'}>Import ${rows.length - bad} rows</button></div>`;
      return;
    }
    const good = rows.filter(r => fields.every(f => !check(f, map[f.key] !== undefined ? r[map[f.key]] : ''))).map(r => Object.fromEntries(fields.filter(f => map[f.key] !== undefined).map(f => [f.key, r[map[f.key]]])));
    body.innerHTML = `<div class="vb-im-run"><div class="vb-im-prog"><i></i></div><p><b class="vb-im-n">0</b> of ${good.length} imported</p></div>`;
    const bar = body.querySelector('.vb-im-prog i'), n = body.querySelector('.vb-im-n'); let k = 0;
    const t = setInterval(() => { k = Math.min(good.length, k + Math.max(1, Math.ceil(good.length / 25))); bar.style.width = `${k / good.length * 100}%`; n.textContent = k; if (k >= good.length) { clearInterval(t); body.querySelector('.vb-im-run').insertAdjacentHTML('beforeend', `<div class="vb-im-done"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><b>Import complete</b><button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-go="0">Import another file</button></div>`); emit(el, 'import', { rows: good, skipped: rows.length - good.length }); } }, 60);
  }
  el.addEventListener('change', e => { const s = e.target.closest('[data-f]'); if (!s) return; if (s.value === '') delete map[s.getAttribute('data-f')]; else map[s.getAttribute('data-f')] = +s.value; draw(); });
  el.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !g.disabled) { go(+g.getAttribute('data-go')); return; } if (e.target.closest('[data-paste]')) load(body.querySelector('textarea').value); if (e.target.closest('[data-sample]')) load(el.getAttribute('data-vb-sample').replace(/\\n/g, '\n')); });
  go(0);
  return { el, load };
});
