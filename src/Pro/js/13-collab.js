/* ==========================================================================
   Collaboration: anchored comment threads, version history with a diff, a threaded team feed, a video / audio call
   grid, live polls, a Q&A moderation queue, a voice recorder that writes what you say
   ========================================================================== */
const ago = t => P.relTime(new Date(t));
const msgHtml = m => `<div class="vb-cm-msg"><span class="vb-avatar vb-xs" data-vb-name="${escH(m.who)}"></span><div><b>${escH(m.who)}</b> <time>${escH(m.time ? ago(m.time) : 'now')}</time><p>${escH(m.text)}</p></div></div>`;

/* ----- anchored comments: <div class="vb-comments" data-vb-threads='{"t1":[{"who":"Ada","text":"...","time":...}]}'>
   <div class="vb-comments-doc">text with <mark data-vb-thread="t1">anchors</mark></div></div>; the threads sit in the
   margin next to their anchors (pushed down so they never overlap), hover / click links a card and its text; select
   any text to start a new thread; reply, resolve. vb:comment, vb:resolve ----- */
VB.register('comments', '.vb-comments', el => {
  let threads = {}; try { threads = JSON.parse(el.getAttribute('data-vb-threads') || '{}'); } catch (_) { threads = {}; }
  const me = el.getAttribute('data-vb-user') || 'You';
  const doc = el.querySelector('.vb-comments-doc') || el.firstElementChild;
  const rail = document.createElement('aside'); rail.className = 'vb-cm-rail'; el.appendChild(rail);
  const add = document.createElement('button'); add.type = 'button'; add.className = 'vb-cm-add'; add.innerHTML = `${icon('chat')} Comment`; add.hidden = true; el.appendChild(add);
  let active = null;
  const card = id => rail.querySelector(`[data-thread="${CSS.escape(id)}"]`), marks = id => doc.querySelectorAll(`mark[data-vb-thread="${CSS.escape(id)}"]`);
  function draw() {
    rail.innerHTML = Object.entries(threads).filter(([id]) => marks(id).length).map(([id, list]) => `<article class="vb-cm-card${list.resolved ? ' vb-is-resolved' : ''}" data-thread="${escH(id)}" tabindex="0">${list.map(msgHtml).join('')}<div class="vb-cm-reply"><input placeholder="Reply…" aria-label="Reply"><button type="button" class="vb-cm-resolve" title="Resolve">${icon('check')}</button></div></article>`).join('');
    VB.init(rail); place();
  }
  /* each card at its anchor's height, pushed down past the one above */
  function place() {
    const top0 = el.getBoundingClientRect().top; let y = 0;
    [...rail.children].map(c => { const m = marks(c.getAttribute('data-thread'))[0]; return [c, m ? m.getBoundingClientRect().top - top0 : 0]; }).sort((a, b) => a[1] - b[1]).forEach(([c, want]) => {
      const t = active === c.getAttribute('data-thread') ? Math.max(0, want - 8) : Math.max(y, want - 8);
      c.style.transform = `translateY(${t}px)`; y = t + c.offsetHeight + 10;
    });
  }
  const activate = id => { active = id; doc.querySelectorAll('mark[data-vb-thread]').forEach(m => m.classList.toggle('vb-is-active', m.getAttribute('data-vb-thread') === id)); rail.querySelectorAll('.vb-cm-card').forEach(c => c.classList.toggle('vb-is-active', c.getAttribute('data-thread') === id)); place(); };
  doc.addEventListener('click', e => { const m = e.target.closest('mark[data-vb-thread]'); if (m) activate(m.getAttribute('data-vb-thread')); });
  doc.addEventListener('mouseover', e => { const m = e.target.closest('mark[data-vb-thread]'); rail.querySelectorAll('.vb-cm-card').forEach(c => c.classList.toggle('vb-is-hot', !!m && c.getAttribute('data-thread') === m.getAttribute('data-vb-thread'))); });
  rail.addEventListener('focusin', e => { const c = e.target.closest('.vb-cm-card'); if (c && active !== c.getAttribute('data-thread')) activate(c.getAttribute('data-thread')); });
  rail.addEventListener('click', e => {
    const c = e.target.closest('.vb-cm-card'); if (!c) return; const id = c.getAttribute('data-thread');
    if (e.target.closest('.vb-cm-resolve')) { threads[id].resolved = !threads[id].resolved; marks(id).forEach(m => m.classList.toggle('vb-is-resolved', threads[id].resolved)); draw(); emit(el, 'resolve', { thread: id, resolved: threads[id].resolved }); return; }
    if (active !== id) activate(id);
  });
  rail.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('.vb-cm-reply input') || !e.target.value.trim()) return;
    const id = e.target.closest('.vb-cm-card').getAttribute('data-thread'), m = { who: me, text: e.target.value.trim(), time: Date.now() };
    threads[id].push(m); draw(); activate(id); const n = card(id); n.querySelector('.vb-cm-msg:last-of-type').classList.add('vb-is-new'); n.querySelector('input').focus();
    emit(el, 'comment', { thread: id, message: m });
  });
  /* a selection in the document offers "Comment" */
  document.addEventListener('selectionchange', () => {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !doc.contains(s.anchorNode) || !doc.contains(s.focusNode)) { setTimeout(() => { if (!add.matches(':hover')) add.hidden = true; }, 150); return; }
    const r = s.getRangeAt(0).getBoundingClientRect(), b = el.getBoundingClientRect();
    add.style.left = `${r.left - b.left + r.width / 2}px`; add.style.top = `${r.top - b.top - 6}px`; add.hidden = false;
  });
  add.addEventListener('mousedown', e => e.preventDefault());
  add.addEventListener('click', () => {
    const s = getSelection(); if (!s.rangeCount) return;
    const id = uid('th'), m = document.createElement('mark'); m.setAttribute('data-vb-thread', id);
    try { s.getRangeAt(0).surroundContents(m); } catch (_) { const r = s.getRangeAt(0); m.appendChild(r.extractContents()); r.insertNode(m); }
    s.removeAllRanges(); add.hidden = true; threads[id] = []; draw(); activate(id);
    const c = card(id); c.classList.add('vb-is-new'); c.querySelector('input').placeholder = 'Add a comment…'; c.querySelector('input').focus();
  });
  if (window.ResizeObserver) new ResizeObserver(() => place()).observe(el);
  draw();
  return { el, get threads() { return JSON.parse(JSON.stringify(threads)); }, activate };
});

/* ----- version history & diff: <div class="vb-diff"><template data-vb-version="v3" data-vb-author="Ada" data-vb-time="...">text</template>…
   the versions down the side, the change from the one before (or any two: Shift-click) as a unified or split diff with
   the changed words marked, +n / -n, "Restore". VB.diff(a, b) is the line diff on its own. vb:restore ----- */
function lcs(a, b) {
  const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push(['=', a[i], b[j]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]);
  return out;
}
const wordDiff = (a, b) => { const tk = s => s.split(/(\s+|[.,;:!?()])/).filter(x => x !== ''); const d = lcs(tk(a), tk(b)); return [d.filter(x => x[0] !== '+').map(x => (x[0] === '-' ? `<del>${escH(x[1])}</del>` : escH(x[1]))).join(''), d.filter(x => x[0] !== '-').map(x => (x[0] === '+' ? `<ins>${escH(x[1])}</ins>` : escH(x[x[0] === '=' ? 2 : 1]))).join('')]; };
VB.diff = (a, b) => lcs(String(a).split('\n'), String(b).split('\n'));
VB.register('diff', '.vb-diff', el => {
  const vers = [...el.querySelectorAll(':scope > template')].map((t, i) => ({ id: t.getAttribute('data-vb-version') || `v${i + 1}`, who: t.getAttribute('data-vb-author') || '', time: t.getAttribute('data-vb-time'), note: t.getAttribute('data-vb-note') || '', text: t.innerHTML.replace(/^\n/, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') }));
  let sel = vers.length - 1, base = Math.max(0, sel - 1), mode = el.getAttribute('data-vb-view') || 'unified';
  el.innerHTML = `<aside class="vb-df-list"></aside><section class="vb-df-main"><header class="vb-df-head"></header><div class="vb-df-body"></div></section>`;
  const list = el.querySelector('.vb-df-list'), head = el.querySelector('.vb-df-head'), body = el.querySelector('.vb-df-body');
  function draw() {
    list.innerHTML = vers.map((v, i) => i).reverse().map(i => { const v = vers[i]; return `<button type="button" class="vb-df-ver${i === sel ? ' vb-is-on' : ''}${i === base && base !== sel ? ' vb-is-base' : ''}" data-i="${i}"><span class="vb-avatar vb-xs" data-vb-name="${escH(v.who)}"></span><span><b>${escH(v.note || v.id)}</b><small>${escH(v.who)}${v.time ? ` · ${escH(ago(+v.time || v.time))}` : ''}</small></span>${i === vers.length - 1 ? '<em>current</em>' : ''}</button>`; }).join('');
    const d = VB.diff(vers[base].text, vers[sel].text), add = d.filter(x => x[0] === '+').length, rem = d.filter(x => x[0] === '-').length;
    head.innerHTML = `<b>${escH(vers[base].id)} → ${escH(vers[sel].id)}</b><span class="vb-df-stat"><ins>+${add}</ins><del>−${rem}</del><i style="--a:${add};--r:${rem}"></i></span><span class="vb-df-views"><button type="button" data-v="unified"${mode === 'unified' ? ' class="vb-is-on"' : ''}>Unified</button><button type="button" data-v="split"${mode === 'split' ? ' class="vb-is-on"' : ''}>Split</button></span>${sel < vers.length - 1 ? `<button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-restore>${icon('history')} Restore ${escH(vers[sel].id)}</button>` : ''}`;
    /* pair a removed line with the added one after it to mark the changed words */
    const rows = []; let ln = 0, rn = 0;
    for (let k = 0; k < d.length; k++) {
      const x = d[k];
      if (x[0] === '=') { ln++; rn++; rows.push(['=', ln, rn, escH(x[1]), escH(x[2])]); }
      else if (x[0] === '-' && d[k + 1] && d[k + 1][0] === '+') { const [a, b] = wordDiff(x[1], d[k + 1][1]); ln++; rn++; rows.push(['~', ln, rn, a, b]); k++; }
      else if (x[0] === '-') { ln++; rows.push(['-', ln, '', escH(x[1]), '']); }
      else { rn++; rows.push(['+', '', rn, '', escH(x[1])]); }
    }
    body.className = `vb-df-body vb-is-${mode}`;
    body.innerHTML = mode === 'split'
      ? rows.map((r, i) => `<div class="vb-df-row vb-is-${{ '=': 'same', '~': 'change', '-': 'del', '+': 'add' }[r[0]]}" style="--vb-i:${i}"><span class="vb-df-n">${r[1]}</span><code>${r[3] || ' '}</code><span class="vb-df-n">${r[2]}</span><code>${r[4] || ' '}</code></div>`).join('')
      : rows.flatMap((r, i) => (r[0] === '~' ? [['-', r[1], '', r[3]], ['+', '', r[2], r[4]]] : [[r[0], r[1], r[2], r[0] === '+' ? r[4] : r[3]]]).map(x => `<div class="vb-df-row vb-is-${{ '=': 'same', '-': 'del', '+': 'add' }[x[0]]}" style="--vb-i:${i}"><span class="vb-df-n">${x[1]}</span><span class="vb-df-n">${x[2]}</span><span class="vb-df-sign">${x[0] === '=' ? ' ' : x[0]}</span><code>${x[3] || ' '}</code></div>`)).join('');
    VB.init(list);
  }
  el.addEventListener('click', e => {
    const v = e.target.closest('.vb-df-ver'); if (v) { const i = +v.getAttribute('data-i'); if (e.shiftKey) base = i; else { sel = i; base = Math.max(0, i - 1); } if (base > sel) [base, sel] = [sel, base]; draw(); return; }
    const m = e.target.closest('[data-v]'); if (m) { mode = m.getAttribute('data-v'); draw(); return; }
    if (e.target.closest('[data-restore]')) { vers.push({ ...vers[sel], id: `v${vers.length + 1}`, note: `Restored ${vers[sel].id}`, time: Date.now(), who: el.getAttribute('data-vb-user') || 'You' }); emit(el, 'restore', { version: vers[sel], text: vers[sel].text }); sel = vers.length - 1; base = sel - 1; draw(); list.querySelector('.vb-df-ver').classList.add('vb-is-new'); }
  });
  draw();
  return { el, get versions() { return vers.map(v => ({ ...v })); }, compare(a, b) { base = a; sel = b; draw(); } };
});

/* ----- team feed: a channel -- messages grouped by day (sticky dividers), runs by one person folded together,
   reactions that count (click to add yours), "n replies" opens the thread on the side, a composer with @mentions
   (the autocomplete engine) and emoji; data-vb-messages JSON. vb:send, vb:react ----- */
VB.register('feed', '.vb-feed', el => {
  let msgs = []; try { msgs = JSON.parse(el.getAttribute('data-vb-messages') || '[]'); } catch (_) { msgs = []; }
  const me = el.getAttribute('data-vb-user') || 'You', people = [...new Set(msgs.flatMap(m => [m.who, ...(m.replies || []).map(r => r.who)]))];
  msgs.forEach((m, i) => { m.id = m.id || `m${i}`; m.reactions = m.reactions || {}; m.replies = m.replies || []; });
  el.innerHTML = `<header class="vb-fd-head">${icon('hash')}<b>${escH(el.getAttribute('data-vb-channel') || 'general')}</b><span class="vb-avatar-group">${people.slice(0, 4).map(p => `<span class="vb-avatar vb-xs" data-vb-name="${escH(p)}"></span>`).join('')}</span></header><div class="vb-fd-main"><div class="vb-fd-list"></div><aside class="vb-fd-thread" hidden></aside></div><form class="vb-fd-compose"><span class="vb-field vb-fd-field" data-vb-variant="outline" data-vb-anim="pop"><input class="vb-field-input" placeholder="Message #${escH(el.getAttribute('data-vb-channel') || 'general')}" aria-label="Message"></span><button type="submit" class="vb-btn" data-vb-variant="lift" aria-label="${T('send')}">${icon('send')}</button></form>`;
  const list = el.querySelector('.vb-fd-list'), thread = el.querySelector('.vb-fd-thread'), form = el.querySelector('.vb-fd-compose'), input = form.querySelector('input');
  /* @mentions: the suggestion engine on the last word that starts with @ */
  suggester(form.querySelector('.vb-field'), input, { hideEmpty: true, source: () => { const m = /@(\w*)$/.exec(input.value); if (!m) return []; return people.filter(p => p.toLowerCase().startsWith(m[1].toLowerCase()) || p.toLowerCase().includes(` ${m[1].toLowerCase()}`)).map(p => ({ value: input.value.replace(/@\w*$/, `@${p.split(' ')[0]} `), label: p, q: m[1] })); } });
  const dayOf = t => new Date(t).toDateString(), dayLab = t => { const d = new Date(t), today = new Date(); return dayOf(t) === dayOf(today) ? (VB.i18n.today || 'Today') : dayOf(t) === dayOf(today - dayMs) ? (VB.i18n.yesterday || 'Yesterday') : d.toLocaleDateString(locOf(el), { weekday: 'long', day: 'numeric', month: 'long' }); };
  const textHtml = t => escH(t).replace(/@(\w+)/g, '<span class="vb-fd-mention">@$1</span>');
  const reacts = m => `<div class="vb-fd-reacts">${Object.entries(m.reactions).filter(([, w]) => w.length).map(([e, w]) => `<button type="button" class="vb-fd-react${w.includes(me) ? ' vb-is-mine' : ''}" data-r="${escH(e)}" title="${escH(w.join(', '))}">${e} <b>${w.length}</b></button>`).join('')}<button type="button" class="vb-fd-react vb-fd-add" data-pick aria-label="React">${icon('smile')}+</button></div>`;
  const one = (m, compact, inThread) => `<div class="vb-fd-msg${compact ? ' vb-is-compact' : ''}" data-id="${m.id}">${compact ? `<time class="vb-fd-t">${new Date(m.time).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' })}</time>` : `<span class="vb-avatar vb-sm" data-vb-name="${escH(m.who)}"></span>`}<div class="vb-fd-body">${compact ? '' : `<div class="vb-fd-meta"><b>${escH(m.who)}</b><time>${new Date(m.time).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' })}</time></div>`}<p>${textHtml(m.text)}</p>${reacts(m)}${!inThread && m.replies.length ? `<button type="button" class="vb-fd-replies" data-thread="${m.id}"><span class="vb-avatar-group">${[...new Set(m.replies.map(r => r.who))].slice(0, 3).map(p => `<span class="vb-avatar vb-xs" data-vb-name="${escH(p)}"></span>`).join('')}</span>${m.replies.length} ${m.replies.length === 1 ? 'reply' : 'replies'}<small>last ${escH(ago(m.replies[m.replies.length - 1].time))}</small></button>` : ''}</div><span class="vb-fd-tools"><button type="button" data-pick aria-label="React">${icon('smile')}</button>${inThread ? '' : `<button type="button" data-thread="${m.id}" aria-label="Reply in thread">${icon('reply')}</button>`}</span></div>`;
  function draw(newId) {
    let out = '', last = null, prev = null;
    msgs.forEach(m => { if (dayOf(m.time) !== last) { out += `<div class="vb-fd-day"><span>${escH(dayLab(m.time))}</span></div>`; last = dayOf(m.time); prev = null; } out += one(m, prev && prev.who === m.who && m.time - prev.time < 5 * 6e4); prev = m; });
    list.innerHTML = out; VB.init(list);
    if (newId) { const n = list.querySelector(`[data-id="${newId}"]`); if (n) n.classList.add('vb-is-new'); }
    list.scrollTop = list.scrollHeight;
  }
  let openId = null;
  function drawThread() {
    const m = msgs.find(x => x.id === openId); if (!m) { thread.hidden = true; return; }
    thread.hidden = false;
    thread.innerHTML = `<header><b>Thread</b><button type="button" class="vb-close" data-close aria-label="Close"></button></header><div class="vb-fd-tlist">${one(m, false, true)}<div class="vb-fd-day vb-is-sub"><span>${m.replies.length} ${m.replies.length === 1 ? 'reply' : 'replies'}</span></div>${m.replies.map((r, i) => one({ ...r, id: `${m.id}.${i}`, reactions: r.reactions || {} }, false, true)).join('')}</div><form class="vb-fd-tform"><input placeholder="Reply…" aria-label="Reply"></form>`;
    VB.init(thread);
  }
  el.addEventListener('click', e => {
    const th = e.target.closest('[data-thread]'); if (th) { openId = th.getAttribute('data-thread'); drawThread(); thread.classList.remove('vb-is-in'); reflow(thread); thread.classList.add('vb-is-in'); return; }
    if (e.target.closest('[data-close]')) { openId = null; drawThread(); return; }
    const r = e.target.closest('[data-r], [data-pick]'); if (!r) return;
    const node = r.closest('[data-id]'), id = node.getAttribute('data-id'), [mid, ri] = id.split('.');
    const m = ri !== undefined ? msgs.find(x => x.id === mid).replies[+ri] : msgs.find(x => x.id === mid); m.reactions = m.reactions || {};
    const emo = r.getAttribute('data-r') || ['👍', '🎉', '❤️', '😄', '🚀', '👀'][Math.floor(Math.random() * 6)];
    const w = m.reactions[emo] = m.reactions[emo] || []; const k = w.indexOf(me); if (k >= 0) w.splice(k, 1); else w.push(me);
    if (ri !== undefined || openId === mid) drawThread(); draw();
    const b = el.querySelector(`[data-id="${id}"] [data-r="${CSS.escape(emo)}"]`); if (b) b.classList.add('vb-is-pop');
    emit(el, 'react', { message: m, emoji: emo, on: k < 0 });
  });
  const send = (text, parent) => {
    const m = { id: uid('msg'), who: me, text, time: Date.now(), reactions: {}, replies: [] };
    if (parent) { parent.replies.push(m); drawThread(); draw(); thread.querySelector('.vb-fd-msg:last-child')?.classList.add('vb-is-new'); } else { msgs.push(m); draw(m.id); }
    emit(el, 'send', { message: m, thread: parent ? parent.id : null });
  };
  form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; input.dispatchEvent(new Event('input')); send(t); });
  thread.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; send(t, msgs.find(x => x.id === openId)); thread.querySelector('.vb-fd-tform input').focus(); });
  draw();
  return { el, send: t => send(t), receive(m) { msgs.push({ id: uid('msg'), time: Date.now(), reactions: {}, replies: [], ...m }); draw(msgs[msgs.length - 1].id); }, get messages() { return msgs; } };
});

/* ----- call grid: participant tiles that re-arrange by count (grid) or one big speaker and a strip (speaker), a ring
   on whoever talks, muted / hand-raised badges, floating reactions; the bar: microphone, camera (your real camera in
   your tile), screen share, raise hand, reactions, leave. data-vb-people JSON; .speaking(name). vb:leave ----- */
VB.register('callgrid', '.vb-callgrid', el => {
  let people = []; try { people = JSON.parse(el.getAttribute('data-vb-people') || '[]'); } catch (_) { people = []; }
  const me = { name: el.getAttribute('data-vb-user') || 'You', me: true, muted: false, cam: false };
  people = [me, ...people];
  let layout = el.getAttribute('data-vb-layout') || 'grid', stream = null, screen = null, started = Date.now();
  el.innerHTML = `<div class="vb-cg-tiles"></div><div class="vb-cg-bar"><span class="vb-cg-time">0:00</span><button type="button" data-a="mic" aria-label="Microphone">${icon('mic')}</button><button type="button" data-a="cam" aria-label="Camera">${icon('video-off')}</button><button type="button" data-a="screen" aria-label="Share screen">${icon('screen')}</button><button type="button" data-a="hand" aria-label="Raise hand">${icon('hand')}</button><span class="vb-cg-emoji">${['👍', '👏', '😂', '🎉', '❤️'].map(x => `<button type="button" data-e="${x}">${x}</button>`).join('')}</span><button type="button" data-a="layout" aria-label="Layout">${icon('grid')}</button><button type="button" class="vb-cg-leave" data-a="leave" aria-label="Leave">${icon('phone-off')}</button></div>`;
  const tiles = el.querySelector('.vb-cg-tiles');
  const hue2 = n => hue(n) % 360;
  function draw() {
    const n = people.length + (screen ? 1 : 0);
    tiles.className = `vb-cg-tiles vb-is-${layout}`; tiles.style.setProperty('--vb-n', n); tiles.style.setProperty('--vb-cols', Math.ceil(Math.sqrt(n)));
    tiles.innerHTML = (screen ? '<div class="vb-cg-tile vb-is-screen"><video autoplay muted playsinline></video><b class="vb-cg-name">Your screen</b></div>' : '') + people.map((p, i) => `<div class="vb-cg-tile${p.speaking ? ' vb-is-speaking' : ''}${p.me ? ' vb-is-me' : ''}" data-i="${i}" style="--vb-h:${hue2(p.name)}">${p.me && p.cam ? '<video autoplay muted playsinline></video>' : `<span class="vb-avatar vb-xl" data-vb-name="${escH(p.name)}"></span>`}<b class="vb-cg-name">${p.muted ? icon('mic-off') : ''}${escH(p.name)}${p.me ? ' (you)' : ''}</b>${p.hand ? '<span class="vb-cg-hand">✋</span>' : ''}</div>`).join('');
    VB.init(tiles);
    const v = tiles.querySelector('.vb-is-me video'); if (v && stream) v.srcObject = stream;
    const sv = tiles.querySelector('.vb-is-screen video'); if (sv && screen) sv.srcObject = screen;
    el.querySelector('[data-a="mic"]').classList.toggle('vb-is-off', me.muted); el.querySelector('[data-a="mic"]').innerHTML = icon(me.muted ? 'mic-off' : 'mic');
    el.querySelector('[data-a="cam"]').classList.toggle('vb-is-on', me.cam); el.querySelector('[data-a="cam"]').innerHTML = icon(me.cam ? 'video' : 'video-off');
    el.querySelector('[data-a="hand"]').classList.toggle('vb-is-on', !!me.hand); el.querySelector('[data-a="screen"]').classList.toggle('vb-is-on', !!screen);
  }
  const burst = e => { const t = tiles.querySelector('.vb-is-me') || tiles; const f = document.createElement('span'); f.className = 'vb-cg-float'; f.textContent = e; f.style.left = `${20 + Math.random() * 60}%`; t.appendChild(f); setTimeout(() => f.remove(), 2200); };
  el.addEventListener('click', async e => {
    const em = e.target.closest('[data-e]'); if (em) { burst(em.getAttribute('data-e')); emit(el, 'react', { emoji: em.getAttribute('data-e') }); return; }
    const a = e.target.closest('[data-a]'); if (!a) return; const k = a.getAttribute('data-a');
    if (k === 'mic') me.muted = !me.muted;
    if (k === 'hand') me.hand = !me.hand;
    if (k === 'layout') layout = layout === 'grid' ? 'speaker' : 'grid';
    if (k === 'cam') { if (me.cam) { me.cam = false; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; } else { try { stream = await navigator.mediaDevices.getUserMedia({ video: true }); me.cam = true; } catch (_) { VB.notify && VB.notify({ title: 'No camera', message: 'The browser did not allow the camera.', type: 'warning' }); } } }
    if (k === 'screen') { if (screen) { screen.getTracks().forEach(t => t.stop()); screen = null; } else { try { screen = await navigator.mediaDevices.getDisplayMedia({ video: true }); screen.getVideoTracks()[0].addEventListener('ended', () => { screen = null; draw(); }); layout = 'speaker'; } catch (_) { /* cancelled */ } } }
    if (k === 'leave') { [stream, screen].forEach(s => s && s.getTracks().forEach(t => t.stop())); stream = screen = null; el.classList.add('vb-is-left'); emit(el, 'leave', {}); return; }
    draw();
  });
  const clock = setInterval(() => { if (!el.isConnected) { clearInterval(clock); return; } const s = (Date.now() - started) / 1000; el.querySelector('.vb-cg-time').textContent = `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`; }, 1000);
  /* the demo: someone speaks now and then (.speaking(name) for real audio levels) */
  const speaking = name => { people.forEach(p => { p.speaking = p.name === name; }); tiles.querySelectorAll('.vb-cg-tile[data-i]').forEach(t => t.classList.toggle('vb-is-speaking', people[+t.getAttribute('data-i')].speaking)); if (layout === 'speaker' && !screen) { const i = people.findIndex(p => p.name === name); if (i > 0) { people.unshift(people.splice(i, 1)[0]); draw(); } } };
  if (el.hasAttribute('data-vb-demo')) { let k = 0; const t = setInterval(() => { if (!el.isConnected || el.classList.contains('vb-is-left')) { clearInterval(t); return; } const others = people.filter(p => !p.me && !p.muted); if (others.length) speaking(others[k++ % others.length].name); }, 2600); }
  draw();
  return { el, speaking, add(p) { people.push(p); draw(); }, remove(name) { people = people.filter(p => p.name !== name || p.me); draw(); }, layout(l) { layout = l; draw(); } };
});

/* ----- live poll: a question and its options; vote and the bars grow to the new shares (yours is marked), the total
   counts up; .set(counts) for votes coming in live. data-vb-variant bars | cards | emoji. vb:vote ----- */
VB.register('poll', '.vb-poll', el => {
  const opts = [...el.querySelectorAll(':scope > [data-vb-votes], :scope > li, :scope > .vb-poll-opt')].map(o => ({ text: o.innerHTML, n: +o.getAttribute('data-vb-votes') || 0 }));
  const q = el.getAttribute('data-vb-question') || '', multi = el.hasAttribute('data-vb-multiple');
  let mine = new Set();
  el.innerHTML = `${q ? `<h4 class="vb-poll-q">${escH(q)}</h4>` : ''}<div class="vb-poll-opts">${opts.map((o, i) => `<button type="button" class="vb-poll-opt" data-i="${i}" style="--vb-i:${i}"><span class="vb-poll-fill"></span><span class="vb-poll-text">${o.text}</span><b class="vb-poll-pct"></b></button>`).join('')}</div><p class="vb-poll-foot"><span class="vb-poll-total"></span> votes${el.hasAttribute('data-vb-live') ? ' · <span class="vb-poll-live">live</span>' : ''}</p>`;
  const draw = () => {
    const tot = opts.reduce((a, o) => a + o.n, 0) || 0, max = Math.max(...opts.map(o => o.n));
    el.classList.toggle('vb-is-voted', mine.size > 0 || el.hasAttribute('data-vb-results'));
    el.querySelectorAll('.vb-poll-opt').forEach((b, i) => { const p = tot ? opts[i].n / tot * 100 : 0; b.style.setProperty('--vb-p', `${p}%`); b.querySelector('.vb-poll-pct').textContent = `${Math.round(p)}%`; b.classList.toggle('vb-is-mine', mine.has(i)); b.classList.toggle('vb-is-lead', opts[i].n === max && tot > 0); b.setAttribute('aria-pressed', String(mine.has(i))); });
    el.querySelector('.vb-poll-total').textContent = tot.toLocaleString();
  };
  el.addEventListener('click', e => { const b = e.target.closest('.vb-poll-opt'); if (!b) return; const i = +b.getAttribute('data-i'); if (mine.has(i)) { mine.delete(i); opts[i].n--; } else { if (!multi) mine.forEach(k => { opts[k].n--; }), mine.clear(); mine.add(i); opts[i].n++; } draw(); emit(el, 'vote', { index: i, votes: opts.map(o => o.n), mine: [...mine] }); });
  if (el.hasAttribute('data-vb-live')) { const t = setInterval(() => { if (!el.isConnected) { clearInterval(t); return; } const i = Math.floor(Math.pow(Math.random(), 1.6) * opts.length); opts[i].n += 1 + Math.floor(Math.random() * 3); draw(); }, 1400); }
  draw();
  return { el, set(counts) { counts.forEach((c, i) => { if (opts[i]) opts[i].n = c; }); draw(); }, get votes() { return opts.map(o => o.n); } };
});

/* ----- Q&A queue: the audience asks and up-votes, the moderator approves, dismisses, pins and marks answered; tabs with
   counts, questions re-order by votes with a glide (FLIP). data-vb-questions JSON. vb:moderate, vb:ask ----- */
VB.register('qa', '.vb-qa', el => {
  let qs = []; try { qs = JSON.parse(el.getAttribute('data-vb-questions') || '[]'); } catch (_) { qs = []; }
  qs.forEach((q, i) => { q.id = q.id || `q${i}`; q.state = q.state || 'pending'; q.votes = q.votes || 0; });
  let tab = 'pending'; const voted = new Set();
  const tabs = [['pending', 'Pending'], ['approved', 'Live'], ['answered', 'Answered'], ['dismissed', 'Dismissed']];
  el.innerHTML = `<div class="vb-qa-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l} <b></b></button>`).join('')}</div><ol class="vb-qa-list"></ol><form class="vb-qa-ask"><input placeholder="Ask a question…" aria-label="Ask a question"><button type="submit" class="vb-btn vb-sm" data-vb-variant="lift">Ask</button></form>`;
  const list = el.querySelector('.vb-qa-list');
  const flipDraw = () => {
    const before = new Map([...list.children].map(li => [li.getAttribute('data-id'), li.getBoundingClientRect()]));
    draw();
    [...list.children].forEach(li => { const a = before.get(li.getAttribute('data-id')); if (!a) { li.classList.add('vb-is-new'); return; } const b = li.getBoundingClientRect(); if (a.top !== b.top) li.animate([{ transform: `translateY(${a.top - b.top}px)` }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  };
  function draw() {
    el.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('vb-is-on', b.getAttribute('data-tab') === tab); b.querySelector('b').textContent = qs.filter(q => q.state === b.getAttribute('data-tab')).length; });
    const shown = qs.filter(q => q.state === tab).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.votes - a.votes);
    const acts = tab === 'pending' ? [['approve', 'check', 'Approve'], ['dismiss', 'x', 'Dismiss']] : tab === 'approved' ? [['pin', 'pin', 'Pin'], ['answer', 'check-circle', 'Answered'], ['dismiss', 'x', 'Dismiss']] : [['restore', 'undo', 'Back to the queue']];
    list.innerHTML = shown.map(q => `<li class="vb-qa-q${q.pinned ? ' vb-is-pinned' : ''}" data-id="${q.id}"><button type="button" class="vb-qa-vote${voted.has(q.id) ? ' vb-is-on' : ''}" data-vote aria-label="Up-vote">${icon('arrow-up')}<b>${q.votes}</b></button><div class="vb-qa-body"><p>${escH(q.text)}</p><small><span class="vb-avatar vb-xs" data-vb-name="${escH(q.who || 'Anonymous')}"></span>${escH(q.who || 'Anonymous')} · ${escH(q.time ? ago(q.time) : 'now')}${q.pinned ? ` · ${icon('pin')} pinned` : ''}</small></div><span class="vb-qa-acts">${acts.map(([a, ic, l]) => `<button type="button" data-act="${a}" title="${l}" aria-label="${l}">${icon(ic)}</button>`).join('')}</span></li>`).join('') || `<li class="vb-qa-empty">${tab === 'pending' ? 'All caught up.' : 'Nothing here yet.'}</li>`;
    VB.init(list);
  }
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); draw(); return; }
    const li = e.target.closest('.vb-qa-q'); if (!li) return; const q = qs.find(x => x.id === li.getAttribute('data-id'));
    if (e.target.closest('[data-vote]')) { if (voted.has(q.id)) { voted.delete(q.id); q.votes--; } else { voted.add(q.id); q.votes++; } flipDraw(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return; const act = a.getAttribute('data-act');
    li.classList.add(`vb-is-${act}`);
    setTimeout(() => { if (act === 'pin') q.pinned = !q.pinned; else q.state = { approve: 'approved', dismiss: 'dismissed', answer: 'answered', restore: 'pending' }[act]; flipDraw(); emit(el, 'moderate', { question: q, action: act }); }, act === 'pin' ? 0 : 260);
  });
  el.querySelector('.vb-qa-ask').addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); if (!i.value.trim()) return; const q = { id: uid('q'), text: i.value.trim(), who: el.getAttribute('data-vb-user') || 'You', time: Date.now(), votes: 0, state: 'pending' }; qs.push(q); i.value = ''; tab = 'pending'; flipDraw(); emit(el, 'ask', { question: q }); });
  if (el.hasAttribute('data-vb-live')) { const t = setInterval(() => { if (!el.isConnected) { clearInterval(t); return; } const live = qs.filter(q => q.state === tab); if (live.length) { live[Math.floor(Math.random() * live.length)].votes++; flipDraw(); } }, 1800); }
  draw();
  return { el, add(q) { qs.push({ id: uid('q'), votes: 0, state: 'pending', time: Date.now(), ...q }); flipDraw(); }, get questions() { return qs.map(q => ({ ...q })); } };
});

/* ----- voice recorder: a big microphone button, a live waveform from the microphone, the time, and the words as you
   say them (the browser's speech recognition, where there is one); stop to listen back with a waveform you can click
   to seek; the transcript stays editable. data-vb-lang="en-GB". vb:transcript { text, blob } ----- */
VB.register('recorder', '.vb-recorder', el => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, BARS = 48;
  el.innerHTML = `<div class="vb-rec-top"><button type="button" class="vb-rec-btn" aria-label="Record">${icon('mic')}</button><div class="vb-rec-wave">${'<i></i>'.repeat(BARS)}</div><span class="vb-rec-time">0:00</span></div><audio class="vb-rec-audio" hidden></audio><div class="vb-rec-text" contenteditable="true" spellcheck="true" data-placeholder="${SR ? 'Press the microphone and start talking…' : 'Press the microphone to record (this browser cannot write down speech: type here).'}"></div><p class="vb-rec-note"></p>`;
  const btn = el.querySelector('.vb-rec-btn'), wave = el.querySelector('.vb-rec-wave'), bars = [...wave.children], time = el.querySelector('.vb-rec-time'), text = el.querySelector('.vb-rec-text'), audio = el.querySelector('.vb-rec-audio'), note = el.querySelector('.vb-rec-note');
  let rec = null, mr = null, an = null, raf = 0, t0 = 0, finalText = '', blob = null, peaks = null, stream = null;
  const setBars = vals => bars.forEach((b, i) => b.style.setProperty('--vb-h', (vals[i] ?? .06).toFixed(3)));
  setBars(Array.from({ length: BARS }, (_, i) => .08 + .06 * Math.abs(Math.sin(i * .9))));
  async function start() {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { note.textContent = 'The microphone is not available (blocked, or no device).'; return; }
    const ctx = getAudioCtx(); an = ctx && ctx.createAnalyser(); if (an) { an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an); }
    const chunks = []; mr = window.MediaRecorder ? new MediaRecorder(stream) : null;
    if (mr) { mr.ondataavailable = e => chunks.push(e.data); mr.onstop = async () => { blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }); audio.src = URL.createObjectURL(blob); audio.hidden = false; peaks = await audioPeaks(blob, BARS); if (peaks) setBars(peaks); el.classList.add('vb-has-audio'); emit(el, 'transcript', { text: text.innerText.trim(), blob }); }; mr.start(); }
    if (SR) { rec = new SR(); rec.lang = el.getAttribute('data-vb-lang') || document.documentElement.lang || 'en-US'; rec.continuous = true; rec.interimResults = true; finalText = text.innerText.trim() ? `${text.innerText.trim()} ` : '';
      rec.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += `${e.results[i][0].transcript.trim()} `; else interim += e.results[i][0].transcript; } text.innerHTML = `${escH(finalText)}<span class="vb-rec-interim">${escH(interim)}</span>`; };
      rec.onerror = ev => { note.textContent = ev.error === 'not-allowed' ? 'Speech recognition was not allowed.' : ''; }; rec.start(); }
    el.classList.add('vb-is-recording'); el.classList.remove('vb-has-audio'); audio.hidden = true; btn.innerHTML = icon('stop'); btn.setAttribute('aria-label', 'Stop'); t0 = performance.now(); note.textContent = '';
    const buf = an ? new Uint8Array(an.frequencyBinCount) : null;
    const loop = () => { time.textContent = fmtTime((performance.now() - t0) / 1000); if (an) { an.getByteFrequencyData(buf); setBars(bars.map((_, i) => .06 + (buf[Math.floor(i * buf.length / BARS * .7)] / 255) * .94)); } raf = requestAnimationFrame(loop); };
    loop(); emit(el, 'start', {});
  }
  function stop() { cancelAnimationFrame(raf); if (rec) { rec.onend = null; rec.stop(); rec = null; } if (mr && mr.state !== 'inactive') mr.stop(); if (stream) stream.getTracks().forEach(t => t.stop()); el.classList.remove('vb-is-recording'); btn.innerHTML = icon('mic'); btn.setAttribute('aria-label', 'Record'); text.querySelectorAll('.vb-rec-interim').forEach(s => s.replaceWith(document.createTextNode(s.textContent))); }
  btn.addEventListener('click', () => (el.classList.contains('vb-is-recording') ? stop() : start()));
  /* listen back: the bars fill as it plays, click to seek */
  audio.addEventListener('timeupdate', () => { const p = audio.currentTime / (audio.duration || 1); wave.style.setProperty('--vb-p', p); time.textContent = fmtTime(audio.currentTime); });
  wave.addEventListener('click', e => { if (!el.classList.contains('vb-has-audio')) return; const r = wave.getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * (audio.duration || 0); audio.play(); });
  text.addEventListener('input', () => emit(el, 'edit', { text: text.innerText }));
  return { el, start, stop, get text() { return text.innerText.trim(); }, get blob() { return blob; } };
});
