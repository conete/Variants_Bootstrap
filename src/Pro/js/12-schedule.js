/* ==========================================================================
   Scheduling: resource timeline, time tracker, timesheet, month / week scheduler, booking page with round-robin hosts
   ========================================================================== */
const dayMs = 864e5;
const isoD = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dateOf = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a, b) => Math.round((dateOf(isoD(b)) - dateOf(isoD(a))) / dayMs);
const locOf = el => localeOf(el) || document.documentElement.lang || 'en';
const mondayOf = d => addD(d, -((d.getDay() + 6) % 7));
const hm2 = s => { const m = /(\d{1,2}):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const toHm = m => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;

/* ----- resource timeline: people (or machines) down, days across, their bookings as bars; drag a bar to move it,
   onto another row to reassign it, its right edge to make it longer; each row shows its load against data-vb-capacity
   (hours per day). <div class="vb-resources" data-vb-start="2026-12-14" data-vb-days="14"><div class="vb-resource"
   data-vb-name="Ada" data-vb-capacity="8"><div class="vb-alloc" data-vb-start=".." data-vb-end=".." data-vb-hours="6">…
   vb:change { booking, resource, start, end } ----- */
VB.register('resources', '.vb-resources', el => {
  const loc = locOf(el), from = dateOf(el.getAttribute('data-vb-start')) || mondayOf(new Date()), days = +el.getAttribute('data-vb-days') || 14;
  const rows = [...el.querySelectorAll(':scope > .vb-resource')];
  el.innerHTML = `<div class="vb-rs-head"><div class="vb-rs-corner">${escH(el.getAttribute('data-vb-label') || 'Team')}</div><div class="vb-rs-days">${Array.from({ length: days }, (_, i) => { const d = addD(from, i), we = d.getDay() === 0 || d.getDay() === 6, today = isoD(d) === isoD(new Date()); return `<span class="${we ? 'vb-is-weekend' : ''}${today ? ' vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</span>`; }).join('')}</div></div><div class="vb-rs-body"></div>`;
  el.style.setProperty('--vb-days', days);
  const body = el.querySelector('.vb-rs-body');
  rows.forEach((r, i) => {
    const name = r.getAttribute('data-vb-name') || `Resource ${i + 1}`, bookings = [...r.querySelectorAll('.vb-alloc')];
    r.innerHTML = `<div class="vb-rs-who"><span class="vb-avatar vb-sm" data-vb-name="${escH(name)}"></span><span><b>${escH(name)}</b><small>${escH(r.getAttribute('data-vb-role') || '')}</small></span><span class="vb-rs-load"><i></i><em></em></span></div><div class="vb-rs-track">${Array.from({ length: days }, (_, k) => { const d = addD(from, k); return `<span class="vb-rs-cell${d.getDay() === 0 || d.getDay() === 6 ? ' vb-is-weekend' : ''}"></span>`; }).join('')}</div>`;
    const track = r.querySelector('.vb-rs-track');
    bookings.forEach((b, k) => { b.style.setProperty('--vb-bk', b.getAttribute('data-vb-color') || PALETTE[(i + k) % PALETTE.length]); if (!b.querySelector('.vb-alloc-grip')) b.insertAdjacentHTML('beforeend', '<span class="vb-alloc-grip"></span>'); b.tabIndex = 0; track.appendChild(b); });
    body.appendChild(r);
  });
  const now = document.createElement('span'); now.className = 'vb-rs-now';
  const di = daysBetween(from, new Date()); if (di >= 0 && di < days) { now.style.setProperty('--vb-t', (di + (new Date().getHours() / 24)) / days); body.appendChild(now); }
  /* place bars, stack overlaps in lanes, compute each row's load */
  function layout() {
    el.querySelectorAll('.vb-resource').forEach(r => {
      const cap = +r.getAttribute('data-vb-capacity') || 8, lanes = [];
      const bs = [...r.querySelectorAll('.vb-alloc')].map(b => ({ b, a: daysBetween(from, dateOf(b.getAttribute('data-vb-start'))), z: daysBetween(from, dateOf(b.getAttribute('data-vb-end') || b.getAttribute('data-vb-start'))) })).sort((p, q) => p.a - q.a);
      let hours = 0;
      bs.forEach(x => { let l = lanes.findIndex(e => e < x.a); if (l < 0) { l = lanes.length; lanes.push(x.z); } else lanes[l] = x.z; const a = clamp(x.a, 0, days), z = clamp(x.z + 1, 0, days); x.b.style.setProperty('--vb-a', a / days); x.b.style.setProperty('--vb-w', Math.max(0, z - a) / days); x.b.style.setProperty('--vb-lane', l); x.b.hidden = z <= 0 || a >= days; for (let d = Math.max(0, x.a); d <= Math.min(days - 1, x.z); d++) { const wd = addD(from, d).getDay(); if (wd && wd !== 6) hours += +x.b.getAttribute('data-vb-hours') || cap; } });
      r.style.setProperty('--vb-lanes', Math.max(1, lanes.length));
      const work = Array.from({ length: days }, (_, d) => addD(from, d).getDay()).filter(w => w && w !== 6).length, pct = Math.round(hours / (cap * work || 1) * 100);
      const load = r.querySelector('.vb-rs-load'); load.style.setProperty('--vb-p', `${Math.min(100, pct)}%`); load.querySelector('em').textContent = `${pct}%`; load.className = `vb-rs-load${pct > 100 ? ' vb-is-over' : pct > 85 ? ' vb-is-high' : ''}`;
    });
  }
  layout();
  pdrag(body, {
    selector: '.vb-alloc',
    start(e, b) { const t = b.parentElement.getBoundingClientRect(); return { b, resize: !!e.target.closest('.vb-alloc-grip'), s: dateOf(b.getAttribute('data-vb-start')), e: dateOf(b.getAttribute('data-vb-end') || b.getAttribute('data-vb-start')), dw: t.width / days }; },
    move(e, s, dx) {
      const n = Math.round(dx / s.dw);
      if (s.resize) s.b.setAttribute('data-vb-end', isoD(addD(s.e, Math.max(n, -daysBetween(s.s, s.e)))));
      else { s.b.setAttribute('data-vb-start', isoD(addD(s.s, n))); s.b.setAttribute('data-vb-end', isoD(addD(s.e, n))); const over = document.elementFromPoint(e.clientX, e.clientY), row = over && over.closest && over.closest('.vb-resource'); if (row && row !== s.b.closest('.vb-resource')) row.querySelector('.vb-rs-track').appendChild(s.b); }
      s.b.classList.add('vb-is-moving'); el.classList.add('vb-is-sorting'); layout();
    },
    end(e, s, moved) { s.b.classList.remove('vb-is-moving'); el.classList.remove('vb-is-sorting'); if (!moved) return; s.b.classList.remove('vb-is-dropped'); reflow(s.b); s.b.classList.add('vb-is-dropped'); emit(el, 'change', { booking: s.b, resource: s.b.closest('.vb-resource').querySelector('b').textContent, start: s.b.getAttribute('data-vb-start'), end: s.b.getAttribute('data-vb-end') }); }
  });
  return { el, layout };
});

/* ----- time tracker: what you are doing, the project, a start / stop button and the running clock; today's entries
   with their durations and a total by project. data-vb-projects="Web,App:#db2777", data-vb-store="key" keeps them.
   vb:start, vb:stop { entry } ----- */
const fmtDur = s => `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(Math.floor(s % 60))}`;
VB.register('timer', '.vb-timer', el => {
  const projects = (el.getAttribute('data-vb-projects') || 'General').split(',').map((p, i) => { const [n, c] = p.split(':'); return { n: n.trim(), c: c || PALETTE[i % PALETTE.length] }; });
  const key = el.getAttribute('data-vb-store');
  let entries = []; try { entries = JSON.parse((key && localStorage.getItem(key)) || el.getAttribute('data-vb-entries') || '[]'); } catch (_) { entries = []; }
  let run = null, tick = 0;
  el.innerHTML = `<div class="vb-timer-bar"><input class="vb-timer-what" placeholder="What are you working on?" aria-label="Description"><select class="vb-timer-proj" aria-label="Project">${projects.map(p => `<option>${escH(p.n)}</option>`).join('')}</select><span class="vb-timer-clock">0:00:00</span><button type="button" class="vb-timer-go" aria-label="Start"><span></span></button></div><div class="vb-timer-split"></div><ol class="vb-timer-list"></ol>`;
  const what = el.querySelector('.vb-timer-what'), proj = el.querySelector('.vb-timer-proj'), clock = el.querySelector('.vb-timer-clock'), go = el.querySelector('.vb-timer-go'), list = el.querySelector('.vb-timer-list'), split = el.querySelector('.vb-timer-split');
  const colorOf = n => (projects.find(p => p.n === n) || projects[0]).c;
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(entries)); } catch (_) { /* full */ } };
  const hhmm = t => new Date(t).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' });
  function draw() {
    const total = entries.reduce((a, e) => a + (e.end - e.start) / 1000, 0) + (run ? (Date.now() - run.start) / 1000 : 0);
    const by = {}; entries.forEach(e => { by[e.project] = (by[e.project] || 0) + (e.end - e.start) / 1000; }); if (run) by[run.project] = (by[run.project] || 0) + (Date.now() - run.start) / 1000;
    split.innerHTML = `<div class="vb-timer-stack">${Object.entries(by).map(([p, s]) => `<i style="--vb-p:${s / (total || 1)};background:${colorOf(p)}" title="${escH(p)} ${fmtDur(s)}"></i>`).join('')}</div><div class="vb-timer-legend">${Object.entries(by).map(([p, s]) => `<span><i style="background:${colorOf(p)}"></i>${escH(p)} <b>${fmtDur(s)}</b></span>`).join('')}<span class="vb-timer-total">Today <b>${fmtDur(total)}</b></span></div>`;
    list.innerHTML = [...entries].reverse().map((e, i) => `<li style="--vb-i:${i}"><i class="vb-timer-dot" style="background:${colorOf(e.project)}"></i><span class="vb-timer-desc">${escH(e.what || '(no description)')}<small>${escH(e.project)}</small></span><time>${hhmm(e.start)} – ${hhmm(e.end)}</time><b>${fmtDur((e.end - e.start) / 1000)}</b><button type="button" class="vb-timer-again" data-i="${entries.length - 1 - i}" aria-label="Continue">${icon('play2')}</button><button type="button" class="vb-timer-del" data-i="${entries.length - 1 - i}" aria-label="${T('remove')}">${icon('x')}</button></li>`).join('');
  }
  const start = (w, p) => { run = { what: w ?? what.value.trim(), project: p || proj.value, start: Date.now() }; what.value = run.what; proj.value = run.project; el.classList.add('vb-is-running'); go.setAttribute('aria-label', 'Stop'); clearInterval(tick); tick = setInterval(() => { clock.textContent = fmtDur((Date.now() - run.start) / 1000); if (Math.floor(Date.now() / 1000) % 5 === 0) draw(); }, 250); emit(el, 'start', { entry: run }); draw(); };
  const stop = () => { if (!run) return; const e = { ...run, end: Date.now() }; if (e.end - e.start > 999) entries.push(e); run = null; clearInterval(tick); clock.textContent = '0:00:00'; el.classList.remove('vb-is-running'); go.setAttribute('aria-label', 'Start'); save(); draw(); list.firstElementChild?.classList.add('vb-is-new'); emit(el, 'stop', { entry: e }); };
  go.addEventListener('click', () => (run ? stop() : start()));
  what.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (run) stop(); else start(); } });
  list.addEventListener('click', e => { const d = e.target.closest('.vb-timer-del'), a = e.target.closest('.vb-timer-again'); if (d) { entries.splice(+d.getAttribute('data-i'), 1); save(); draw(); } if (a) { const x = entries[+a.getAttribute('data-i')]; stop(); start(x.what, x.project); } });
  draw();
  return { el, start: () => start(), stop, get entries() { return entries.slice(); }, get running() { return run; } };
});

/* ----- timesheet: a week of hours, projects down and days across; type 1.5 or 1:30, totals per row and per day
   (a bar against the day target, over in red), the week against 40 h; add a row, move between weeks, submit (it
   locks). data-vb-rows='[{"project":"Web","task":"Design","hours":[2,3,0,4,1,0,0],"billable":true}]' vb:change, vb:submit ----- */
VB.register('timesheet', '.vb-timesheet', el => {
  const loc = locOf(el), target = +el.getAttribute('data-vb-target') || 8, weekT = target * 5;
  let week = mondayOf(dateOf(el.getAttribute('data-vb-week')) || new Date()), sheets = {}, locked = {};
  try { sheets[isoD(week)] = JSON.parse(el.getAttribute('data-vb-rows') || '[]'); } catch (_) { sheets[isoD(week)] = []; }
  const rows = () => (sheets[isoD(week)] = sheets[isoD(week)] || [{ project: '', task: '', hours: [0, 0, 0, 0, 0, 0, 0] }]);
  const parse = v => { v = String(v).trim().replace(',', '.'); const m = /^(\d+):(\d\d)$/.exec(v); return m ? +m[1] + +m[2] / 60 : +v || 0; };
  const show = h => (h ? (Math.round(h * 100) / 100).toString() : '');
  function draw() {
    const rs = rows(), lock = locked[isoD(week)], days = Array.from({ length: 7 }, (_, i) => addD(week, i));
    const dayT = days.map((_, i) => rs.reduce((a, r) => a + (+r.hours[i] || 0), 0)), tot = dayT.reduce((a, b) => a + b, 0), bill = rs.filter(r => r.billable).reduce((a, r) => a + r.hours.reduce((x, y) => x + (+y || 0), 0), 0);
    el.innerHTML = `<div class="vb-ts-head"><button type="button" class="vb-ts-nav" data-nav="-1" aria-label="Previous week">${icon('chevron-left')}</button><b>${escH(days[0].toLocaleDateString(loc, { day: 'numeric', month: 'short' }))} – ${escH(days[6].toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' }))}</b><button type="button" class="vb-ts-nav" data-nav="1" aria-label="Next week">${icon('chevron-right')}</button><span class="vb-ts-ring" style="--vb-p:${Math.min(1, tot / weekT)}"><em>${show(tot) || 0}</em><small>/ ${weekT} h</small></span><span class="vb-ts-bill">${show(bill) || 0} h billable</span>${lock ? `<span class="vb-badge vb-success" data-vb-variant="soft">${icon('check')} Submitted</span>` : `<button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-submit>Submit week</button>`}</div>
      <div class="vb-ts-scroll"><table class="vb-ts-table"><thead><tr><th>Project / task</th>${days.map(d => `<th class="${d.getDay() === 0 || d.getDay() === 6 ? 'vb-is-weekend' : ''}${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</th>`).join('')}<th>Total</th><th></th></tr></thead><tbody>${rs.map((r, i) => `<tr style="--vb-i:${i}"><td class="vb-ts-name"><input value="${escH(r.project)}" placeholder="Project" data-f="project" data-r="${i}"${lock ? ' disabled' : ''}><input value="${escH(r.task)}" placeholder="Task" data-f="task" data-r="${i}"${lock ? ' disabled' : ''}><label class="vb-ts-billable" title="Billable"><input type="checkbox" data-f="billable" data-r="${i}"${r.billable ? ' checked' : ''}${lock ? ' disabled' : ''}>$</label></td>${r.hours.map((h, d) => `<td><input class="vb-ts-h" inputmode="decimal" value="${show(+h)}" data-r="${i}" data-d="${d}" aria-label="${escH(r.project)} ${escH(days[d].toLocaleDateString(loc, { weekday: 'long' }))}"${lock ? ' disabled' : ''}></td>`).join('')}<td class="vb-ts-tot">${show(r.hours.reduce((a, b) => a + (+b || 0), 0)) || '0'}</td><td>${lock ? '' : `<button type="button" class="vb-ts-del" data-del="${i}" aria-label="${T('remove')}">${icon('x')}</button>`}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th>${lock ? '' : `<button type="button" class="vb-ts-add" data-add>${icon('plus')} Add a row</button>`}</th>${dayT.map((h, d) => `<td class="${h > target ? 'vb-is-over' : ''}"><span class="vb-ts-day" style="--vb-p:${Math.min(1, h / target)}"></span>${show(h) || 0}</td>`).join('')}<td class="vb-ts-tot">${show(tot) || 0}</td><td></td></tr></tfoot></table></div>`;
  }
  el.addEventListener('change', e => {
    const t = e.target, r = rows()[+t.getAttribute('data-r')]; if (!r) return;
    if (t.classList.contains('vb-ts-h')) r.hours[+t.getAttribute('data-d')] = parse(t.value);
    else if (t.type === 'checkbox') r.billable = t.checked; else r[t.getAttribute('data-f')] = t.value;
    const k = t.getAttribute('data-d'), f = t.getAttribute('data-f'), sel = t.classList.contains('vb-ts-h') ? `.vb-ts-h[data-r="${t.getAttribute('data-r')}"][data-d="${k}"]` : null;
    draw(); emit(el, 'change', { week: isoD(week), rows: rows() });
    const back = sel ? el.querySelector(sel) : el.querySelector(`[data-f="${f}"][data-r="${t.getAttribute('data-r')}"]`); if (back && t.type !== 'checkbox') { back.classList.add('vb-is-saved'); }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('vb-ts-h')) { e.preventDefault(); const r = +e.target.getAttribute('data-r'), d = +e.target.getAttribute('data-d'); e.target.dispatchEvent(new Event('change', { bubbles: true })); const n = el.querySelector(`.vb-ts-h[data-r="${r + (e.shiftKey ? -1 : 1)}"][data-d="${d}"]`) || el.querySelector(`.vb-ts-h[data-r="${r}"][data-d="${d}"]`); if (n) n.focus(); } });
  el.addEventListener('click', e => {
    const n = e.target.closest('[data-nav]'); if (n) { week = addD(week, 7 * +n.getAttribute('data-nav')); el.classList.remove('vb-is-sliding'); reflow(el); el.classList.add('vb-is-sliding'); el.style.setProperty('--vb-dir', n.getAttribute('data-nav')); draw(); return; }
    if (e.target.closest('[data-add]')) { rows().push({ project: '', task: '', hours: [0, 0, 0, 0, 0, 0, 0] }); draw(); el.querySelector(`[data-f="project"][data-r="${rows().length - 1}"]`).focus(); return; }
    const d = e.target.closest('[data-del]'); if (d) { rows().splice(+d.getAttribute('data-del'), 1); draw(); emit(el, 'change', { week: isoD(week), rows: rows() }); return; }
    if (e.target.closest('[data-submit]')) { locked[isoD(week)] = true; draw(); emit(el, 'submit', { week: isoD(week), rows: rows() }); }
  });
  draw();
  return { el, get rows() { return rows(); }, get week() { return isoD(week); } };
});

/* ----- scheduler: month, week and list views of events; drag an event to another day (month) or time (week), its
   lower edge to change the end, click a free day to add one. <div class="vb-scheduler" data-vb-date="2026-12-15"
   data-vb-view="month"><div class="vb-appt" data-vb-date="2026-12-15" data-vb-from="09:00" data-vb-to="10:00">Stand-up</div>
   (data-vb-end-date for several days, no times = all day). vb:change, vb:create, vb:select ----- */
VB.register('scheduler', '.vb-scheduler', el => {
  const loc = locOf(el);
  let cur = dateOf(el.getAttribute('data-vb-date')) || new Date(), view = el.getAttribute('data-vb-view') || 'month', seq = 0;
  const evs = [...el.querySelectorAll(':scope > .vb-appt')].map((n, i) => ({ id: `e${seq++}`, title: n.innerHTML, date: n.getAttribute('data-vb-date'), end: n.getAttribute('data-vb-end-date') || n.getAttribute('data-vb-date'), from: n.getAttribute('data-vb-from'), to: n.getAttribute('data-vb-to'), color: n.getAttribute('data-vb-color') || PALETTE[i % PALETTE.length] }));
  const H0 = hm2(el.getAttribute('data-vb-start')) ?? 7 * 60, H1 = hm2(el.getAttribute('data-vb-end')) ?? 20 * 60;
  el.innerHTML = `<div class="vb-sch-bar"><button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-go="today">${escH(VB.i18n.today || 'Today')}</button><button type="button" class="vb-sch-nav" data-go="-1" aria-label="Previous">${icon('chevron-left')}</button><button type="button" class="vb-sch-nav" data-go="1" aria-label="Next">${icon('chevron-right')}</button><h4 class="vb-sch-title"></h4><div class="vb-sch-views" role="tablist">${['month', 'week', 'list'].map(v => `<button type="button" role="tab" data-view="${v}">${v[0].toUpperCase()}${v.slice(1)}</button>`).join('')}</div></div><div class="vb-sch-body"></div>`;
  const body = el.querySelector('.vb-sch-body'), title = el.querySelector('.vb-sch-title');
  const on = (e, d) => { const a = dateOf(e.date), b = dateOf(e.end) || a; return d >= a && d <= b; };
  const chip = (e, d) => { const a = isoD(d) === e.date, b = isoD(d) === e.end; return `<div class="vb-sch-chip${e.from ? '' : ' vb-is-allday'}${a ? ' vb-is-first' : ''}${b ? ' vb-is-last' : ''}" data-id="${e.id}" style="--vb-ev:${e.color}" tabindex="0">${e.from && a ? `<time>${e.from}</time>` : ''}<span>${a || d.getDay() === 1 ? e.title : '&nbsp;'}</span></div>`; };
  function draw(dir = 0) {
    el.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-view') === view));
    body.style.setProperty('--vb-dir', dir); body.classList.remove('vb-is-sliding'); reflow(body); if (dir) body.classList.add('vb-is-sliding');
    if (view === 'month') {
      const first = new Date(cur.getFullYear(), cur.getMonth(), 1), start = mondayOf(first);
      title.textContent = first.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
      body.innerHTML = `<div class="vb-sch-month"><div class="vb-sch-wd">${Array.from({ length: 7 }, (_, i) => `<span>${escH(addD(start, i).toLocaleDateString(loc, { weekday: 'short' }))}</span>`).join('')}</div><div class="vb-sch-grid">${Array.from({ length: 42 }, (_, i) => {
        const d = addD(start, i), list = evs.filter(e => on(e, d)).sort((a, b) => (a.from ? 1 : 0) - (b.from ? 1 : 0) || String(a.from).localeCompare(String(b.from))), more = list.length - 3;
        return `<div class="vb-sch-day${d.getMonth() !== cur.getMonth() ? ' vb-is-outside' : ''}${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}" data-date="${isoD(d)}"><b>${d.getDate()}</b>${list.slice(0, 3).map(e => chip(e, d)).join('')}${more > 0 ? `<button type="button" class="vb-sch-more" data-more="${isoD(d)}">+${more} more</button>` : ''}</div>`;
      }).join('')}</div></div>`;
    } else if (view === 'week') {
      const start = mondayOf(cur), days = Array.from({ length: 7 }, (_, i) => addD(start, i));
      title.textContent = `${days[0].toLocaleDateString(loc, { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })}`;
      const hours = []; for (let t = Math.ceil(H0 / 60) * 60; t < H1; t += 60) hours.push(t);
      body.innerHTML = `<div class="vb-sch-week" style="--vb-span:${H1 - H0}"><div class="vb-sch-wk-head"><span></span>${days.map(d => `<span class="${isoD(d) === isoD(new Date()) ? 'vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</span>`).join('')}</div><div class="vb-sch-allday"><span>all day</span>${days.map(d => `<div data-date="${isoD(d)}">${evs.filter(e => !e.from && on(e, d)).map(e => chip(e, d)).join('')}</div>`).join('')}</div><div class="vb-sch-wk-body"><div class="vb-sch-hours">${hours.map(t => `<span style="--vb-t:${(t - H0) / (H1 - H0)}">${toHm(t)}</span>`).join('')}</div>${days.map(d => {
        const list = evs.filter(e => e.from && e.date === isoD(d)).map(e => ({ e, a: hm2(e.from), b: hm2(e.to) ?? hm2(e.from) + 60 })).sort((p, q) => p.a - q.a);
        const lanes = []; list.forEach(x => { let l = lanes.findIndex(z => z <= x.a); if (l < 0) { l = lanes.length; lanes.push(x.b); } else lanes[l] = x.b; x.l = l; });
        return `<div class="vb-sch-col${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}" data-date="${isoD(d)}">${list.map(x => `<div class="vb-sch-ev" data-id="${x.e.id}" tabindex="0" style="--vb-ev:${x.e.color};--vb-top:${(x.a - H0) / (H1 - H0)};--vb-h:${(x.b - x.a) / (H1 - H0)};--vb-lane:${x.l};--vb-lanes:${lanes.length}"><time>${x.e.from} – ${x.e.to || ''}</time><span>${x.e.title}</span><i class="vb-sch-grip"></i></div>`).join('')}${isoD(d) === isoD(new Date()) ? `<span class="vb-sch-now" style="--vb-t:${((new Date().getHours() * 60 + new Date().getMinutes()) - H0) / (H1 - H0)}"></span>` : ''}</div>`;
      }).join('')}</div></div>`;
    } else {
      title.textContent = `From ${cur.toLocaleDateString(loc, { day: 'numeric', month: 'long' })}`;
      const days = Array.from({ length: 21 }, (_, i) => addD(cur, i)).map(d => [d, evs.filter(e => on(e, d))]).filter(([, l]) => l.length);
      body.innerHTML = `<div class="vb-sch-list">${days.map(([d, l], i) => `<section style="--vb-i:${i}"><h5><b>${d.getDate()}</b>${escH(d.toLocaleDateString(loc, { weekday: 'long', month: 'short' }))}</h5>${l.map(e => `<div class="vb-sch-row" data-id="${e.id}" style="--vb-ev:${e.color}"><i></i><time>${e.from ? `${e.from} – ${e.to || ''}` : 'all day'}</time><span>${e.title}</span></div>`).join('')}</section>`).join('') || '<p class="vb-sch-empty">Nothing planned.</p>'}</div>`;
    }
  }
  el.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { const k = g.getAttribute('data-go'); if (k === 'today') cur = new Date(); else { const n = +k; cur = view === 'month' ? new Date(cur.getFullYear(), cur.getMonth() + n, 1) : addD(cur, n * (view === 'week' ? 7 : 14)); } draw(k === 'today' ? 0 : +k); return; }
    const v = e.target.closest('[data-view]'); if (v) { view = v.getAttribute('data-view'); draw(); return; }
    const m = e.target.closest('[data-more]'); if (m) { cur = dateOf(m.getAttribute('data-more')); view = 'week'; draw(); return; }
    const c = e.target.closest('[data-id]'); if (c) { el.querySelectorAll('.vb-is-picked').forEach(x => x.classList.remove('vb-is-picked')); el.querySelectorAll(`[data-id="${c.getAttribute('data-id')}"]`).forEach(x => x.classList.add('vb-is-picked')); emit(el, 'select', { event: evs.find(x => x.id === c.getAttribute('data-id')) }); return; }
    const day = e.target.closest('.vb-sch-day'); if (day && !el.classList.contains('vb-is-sorting')) quickAdd(day);
  });
  /* add in place: a small input in the day */
  function quickAdd(day) {
    if (day.querySelector('.vb-sch-new')) return;
    day.insertAdjacentHTML('beforeend', '<input class="vb-sch-new" placeholder="New event">');
    const inp = day.querySelector('.vb-sch-new'); inp.focus();
    const done = ok => { const t = inp.value.trim(); inp.remove(); if (ok && t) { const ev = { id: `e${seq++}`, title: escH(t), date: day.getAttribute('data-date'), end: day.getAttribute('data-date'), color: PALETTE[seq % PALETTE.length] }; evs.push(ev); draw(); emit(el, 'create', { event: ev }); } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => done(true));
  }
  /* drag: month chips to another day; week events in time (snap 15 min), their grip for the end, sideways to another day */
  pdrag(body, {
    selector: '.vb-sch-chip, .vb-sch-ev',
    start(e, n) { const ev = evs.find(x => x.id === n.getAttribute('data-id')); const col = n.closest('.vb-sch-col'); return { n, ev, o: { ...ev }, resize: !!e.target.closest('.vb-sch-grip'), ph: col ? col.getBoundingClientRect().height : 0 }; },
    move(e, s, dx, dy) {
      el.classList.add('vb-is-sorting'); s.n.classList.add('vb-is-moving');
      const over = document.elementFromPoint(e.clientX, e.clientY), cell = over && over.closest && over.closest('[data-date]');
      const shift = cell ? daysBetween(dateOf(s.o.date), dateOf(cell.getAttribute('data-date'))) : 0;
      if (s.n.classList.contains('vb-sch-ev') && s.ph) {
        const dm = Math.round(dy / s.ph * (H1 - H0) / 15) * 15, a = hm2(s.o.from), b = hm2(s.o.to) ?? a + 60;
        if (s.resize) s.ev.to = toHm(clamp(b + dm, a + 15, H1)); else { const na = clamp(a + dm, H0, H1 - (b - a)); s.ev.from = toHm(na); s.ev.to = toHm(na + b - a); s.ev.date = s.ev.end = isoD(addD(dateOf(s.o.date), shift)); }
      } else { s.ev.date = isoD(addD(dateOf(s.o.date), shift)); s.ev.end = isoD(addD(dateOf(s.o.end), shift)); }
      const key = JSON.stringify([s.ev.date, s.ev.from, s.ev.to]); if (key !== s.last) { s.last = key; draw(); s.n = body.querySelector(`[data-id="${s.ev.id}"]`) || s.n; s.n.classList.add('vb-is-moving'); }
    },
    end(e, s, moved) { setTimeout(() => el.classList.remove('vb-is-sorting')); if (!moved) return; draw(); body.querySelectorAll(`[data-id="${s.ev.id}"]`).forEach(x => x.classList.add('vb-is-dropped')); emit(el, 'change', { event: s.ev, before: s.o }); }
  });
  draw();
  return { el, get events() { return evs.map(e => ({ ...e })); }, add(ev) { evs.push({ id: `e${seq++}`, color: PALETTE[seq % PALETTE.length], end: ev.date, ...ev }); draw(); }, view(v) { view = v; draw(); }, go(d) { cur = dateOf(d) || cur; draw(); } };
});

/* ----- booking page: pick a length, a day (only days someone works) and a time; "round-robin" gives the meeting to
   the free host with the fewest bookings ("collective": everyone must be free; "choose": the guest picks). Then a
   short form and a confirmation with an .ics file. data-vb-hosts='[{"name":"Ada","hours":"09:00-17:00","days":"1-5",
   "busy":["2026-12-16 10:00-11:00"]}]' data-vb-durations="15,30,60" data-vb-mode. vb:book { start, end, host, guest } ----- */
VB.register('booking', '.vb-booking', el => {
  const loc = locOf(el);
  let hosts = []; try { hosts = JSON.parse(el.getAttribute('data-vb-hosts') || '[]'); } catch (_) { hosts = []; }
  hosts.forEach(h => { h.count = h.count || 0; const [a, b] = (h.hours || '09:00-17:00').split('-'); h.a = hm2(a); h.b = hm2(b); const [d0, d1] = (h.days || '1-5').split('-').map(Number); h.days = Array.from({ length: 7 }, (_, d) => (d1 >= d0 ? d >= d0 && d <= d1 : d >= d0 || d <= d1)); h.busy = (h.busy || []).map(x => { const m = /(\S+)\s+(\d\d:\d\d)-(\d\d:\d\d)/.exec(x); return m && { d: m[1], a: hm2(m[2]), b: hm2(m[3]) }; }).filter(Boolean); });
  const durs = (el.getAttribute('data-vb-durations') || '15,30,60').split(',').map(Number), mode = el.getAttribute('data-vb-mode') || 'round-robin';
  let dur = durs.includes(30) ? 30 : durs[0], day = null, slot = null, pickHost = null;
  const free = (h, d, a) => h.days[d.getDay()] && a >= h.a && a + dur <= h.b && !h.busy.some(x => x.d === isoD(d) && a < x.b && a + dur > x.a) && (isoD(d) !== isoD(new Date()) || a > new Date().getHours() * 60 + new Date().getMinutes());
  const who = (d, a) => { const f = hosts.filter(h => free(h, d, a)); if (mode === 'collective') return f.length === hosts.length ? f : []; if (mode === 'choose') return f; return f.sort((x, y) => x.count - y.count).slice(0, 1); };
  const slots = d => { const out = []; for (let a = Math.min(...hosts.map(h => h.a)); a + dur <= Math.max(...hosts.map(h => h.b)); a += Math.min(30, dur)) { const w = who(d, a); if (w.length) out.push({ a, w }); } return out; };
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return 'UTC'; } })();
  el.innerHTML = `<div class="vb-bk-steps"><section class="vb-bk-pick"><aside class="vb-bk-info"><div class="vb-avatar-group">${hosts.map(h => `<span class="vb-avatar vb-sm" data-vb-name="${escH(h.name)}"></span>`).join('')}</div><small>${escH(hosts.map(h => h.name.split(' ')[0]).join(', '))}</small><h4>${escH(el.getAttribute('data-vb-title') || 'Intro call')}</h4><p>${icon('clock2')} <span class="vb-bk-dur"></span></p><div class="vb-bk-durs">${durs.map(d => `<button type="button" data-dur="${d}">${d} min</button>`).join('')}</div><p class="vb-bk-mode">${icon(mode === 'collective' ? 'users' : 'refresh')} ${mode === 'collective' ? 'With the whole team' : mode === 'choose' ? 'Pick who you meet' : 'Round-robin: you meet whoever is free (balanced)'}</p><p class="vb-bk-tz">${icon('globe2')} ${escH(tz)}</p></aside><div class="vb-bk-cal"></div><div class="vb-bk-slots"><b class="vb-bk-day">Pick a day</b><div class="vb-bk-list"></div></div></section><section class="vb-bk-form" hidden><button type="button" class="vb-bk-back">${icon('chevron-left')} Back</button><div class="vb-bk-sum"></div><label class="vb-field" data-vb-variant="outline"><input class="vb-field-input" id="${el.id || 'bk'}-n" required><span class="vb-field-label"><span class="vb-field-text">Your name</span></span></label><label class="vb-field" data-vb-variant="outline"><input class="vb-field-input" type="email" id="${el.id || 'bk'}-e" required><span class="vb-field-label"><span class="vb-field-text">E-mail</span></span></label><label class="vb-field" data-vb-variant="outline"><textarea class="vb-field-input" rows="2"></textarea><span class="vb-field-label"><span class="vb-field-text">Anything we should know?</span></span></label><button type="button" class="vb-btn" data-vb-variant="swap-up" data-confirm>Confirm booking</button></section><section class="vb-bk-done" hidden></section></div>`;
  VB.init(el);
  const pick = el.querySelector('.vb-bk-pick'), form = el.querySelector('.vb-bk-form'), done = el.querySelector('.vb-bk-done'), list = el.querySelector('.vb-bk-list');
  const step = s => { [pick, form, done].forEach(x => { x.hidden = x !== s; }); s.classList.remove('vb-is-in'); reflow(s); s.classList.add('vb-is-in'); };
  const when = () => `${day.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}, ${toHm(slot.a)} – ${toHm(slot.a + dur)}`;
  function drawSlots() {
    el.querySelector('.vb-bk-dur').textContent = `${dur} min`;
    el.querySelectorAll('[data-dur]').forEach(b => b.classList.toggle('vb-is-on', +b.getAttribute('data-dur') === dur));
    if (!day) { list.innerHTML = '<p class="vb-bk-hint">Days with free times are in bold.</p>'; return; }
    el.querySelector('.vb-bk-day').textContent = day.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
    const s = slots(day);
    list.innerHTML = s.length ? s.map((x, i) => `<div class="vb-bk-slot" style="--vb-i:${i}"><button type="button" data-a="${x.a}">${toHm(x.a)}${mode === 'choose' ? '' : `<span class="vb-avatar vb-xs" data-vb-name="${escH(x.w[0].name)}" title="${escH(x.w.map(h => h.name).join(', '))}"></span>`}</button><button type="button" class="vb-bk-next" data-next="${x.a}" tabindex="-1">Next</button></div>`).join('') : '<p class="vb-bk-hint">No free time that day.</p>';
    VB.init(list);
  }
  const cal = calendarUI(el.querySelector('.vb-bk-cal'), { mode: 'single', loc, first: +(el.getAttribute('data-vb-first-day') ?? 1), min: new Date(), disable: d => !slots(d).length, onPick(c) { day = c.value; slot = null; drawSlots(); } });
  el.addEventListener('click', e => {
    const d = e.target.closest('[data-dur]'); if (d) { dur = +d.getAttribute('data-dur'); if (cal.render) cal.render(); drawSlots(); return; }
    const a = e.target.closest('[data-a]'); if (a) { list.querySelectorAll('.vb-bk-slot').forEach(x => x.classList.toggle('vb-is-picked', x.contains(a))); slot = { a: +a.getAttribute('data-a') }; return; }
    const n = e.target.closest('[data-next]'); if (n) {
      slot = slots(day).find(x => x.a === +n.getAttribute('data-next'));
      pickHost = slot.w[0];
      el.querySelector('.vb-bk-sum').innerHTML = `<div class="vb-bk-card"><h4>${escH(el.getAttribute('data-vb-title') || 'Intro call')}</h4><p>${icon('calendar')} ${escH(when())}</p><p>${mode === 'collective' ? icon('users') : `<span class="vb-avatar vb-xs" data-vb-name="${escH(pickHost.name)}"></span>`} ${escH(mode === 'collective' ? hosts.map(h => h.name).join(', ') : pickHost.name)}</p>${mode === 'choose' && slot.w.length > 1 ? `<select class="vb-bk-host" aria-label="Host">${slot.w.map((h, i) => `<option value="${i}">${escH(h.name)}</option>`).join('')}</select>` : ''}</div>`;
      VB.init(el.querySelector('.vb-bk-sum'));
      const hs = el.querySelector('.vb-bk-host'); if (hs) hs.addEventListener('change', () => { pickHost = slot.w[+hs.value]; });
      step(form); setTimeout(() => form.querySelector('input').focus(), 50); return;
    }
    if (e.target.closest('.vb-bk-back')) { step(pick); return; }
    if (e.target.closest('[data-confirm]')) {
      const [nm, em] = form.querySelectorAll('input'); if (!nm.value.trim() || !/^\S+@\S+\.\S+$/.test(em.value)) { form.querySelectorAll('.vb-field').forEach((f, i) => f.classList.toggle('vb-is-invalid', i === 0 ? !nm.value.trim() : i === 1 ? !/^\S+@\S+\.\S+$/.test(em.value) : false)); return; }
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(slot.a / 60), slot.a % 60), end = new Date(start.getTime() + dur * 6e4);
      const hs = mode === 'collective' ? hosts : [pickHost]; hs.forEach(h => { h.count++; h.busy.push({ d: isoD(day), a: slot.a, b: slot.a + dur }); });
      const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Variants Bootstrap//Booking//EN\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@vb\r\nDTSTAMP:${stamp(new Date())}\r\nDTSTART:${stamp(start)}\r\nDTEND:${stamp(end)}\r\nSUMMARY:${(el.getAttribute('data-vb-title') || 'Meeting').replace(/[,;]/g, ' ')} with ${hs.map(h => h.name).join(' and ')}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
      done.innerHTML = `<div class="vb-bk-ok"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><h4>You are booked</h4><p>${escH(when())}</p><p>with <b>${escH(hs.map(h => h.name).join(', '))}</b>${mode === 'round-robin' ? ' (round-robin)' : ''}</p><p class="vb-bk-hint">A confirmation is on its way to ${escH(em.value)}.</p><a class="vb-btn vb-sm" data-vb-fill="outline" download="meeting.ics" href="data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}">${icon('calendar')} Add to calendar</a> <button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-again>Book another</button></div>`;
      step(done);
      emit(el, 'book', { start, end, hosts: hs.map(h => h.name), guest: { name: nm.value, email: em.value } });
      return;
    }
    if (e.target.closest('[data-again]')) { slot = null; form.querySelectorAll('input, textarea').forEach(i => { i.value = ''; }); drawSlots(); step(pick); }
  });
  drawSlots();
  return { el, get hosts() { return hosts.map(h => ({ name: h.name, bookings: h.count })); } };
});
