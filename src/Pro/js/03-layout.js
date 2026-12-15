/* ==========================================================================
   App structure: app layout, sidebar (collapse to icons, nested groups, phone drawer), table of contents (scrollspy),
   file tree, carousel, command palette (Ctrl / Cmd + K), context menu, hover card
   ========================================================================== */

/* ----- app layout: <div class="vb-app"><aside class="vb-sidebar">…</aside><header class="vb-app-bar">…</header>
   <main class="vb-app-main">…</main><aside class="vb-app-aside">…</aside></div>
   [data-vb-toggle="sidebar"] / [data-vb-toggle="aside"] buttons; Ctrl/Cmd+B folds the sidebar; data-vb-persist keeps it ----- */
VB.register('app', '.vb-app', el => {
  const key = el.getAttribute('data-vb-persist');
  const side = el.querySelector(':scope > .vb-sidebar');
  const mobile = () => window.matchMedia('(max-width: 767.98px)').matches;
  let shade = el.querySelector(':scope > .vb-app-shade');
  if (!shade) { shade = document.createElement('div'); shade.className = 'vb-app-shade'; el.appendChild(shade); }
  if (key) { try { const s = JSON.parse(localStorage.getItem(`vb-app-${key}`) || '{}'); if (s.folded) el.classList.add('vb-is-folded'); if (s.aside === false) el.classList.add('vb-no-aside'); } catch (_) { /* private mode */ } }
  const save = () => { if (key) try { localStorage.setItem(`vb-app-${key}`, JSON.stringify({ folded: el.classList.contains('vb-is-folded'), aside: !el.classList.contains('vb-no-aside') })); } catch (_) { /* private mode */ } };
  const api = {
    el,
    toggleSidebar(on) { if (mobile()) { const open = on ?? !el.classList.contains('vb-is-drawer'); el.classList.toggle('vb-is-drawer', open); if (open && side) { const f = side.querySelector('a, button'); if (f) f.focus({ preventScroll: true }); } } else { el.classList.toggle('vb-is-folded', on === undefined ? undefined : !on); save(); } emit(el, 'sidebar', { folded: el.classList.contains('vb-is-folded'), drawer: el.classList.contains('vb-is-drawer') }); },
    toggleAside(on) { el.classList.toggle('vb-no-aside', on === undefined ? undefined : !on); el.classList.toggle('vb-is-aside', mobile() && !el.classList.contains('vb-no-aside')); save(); emit(el, 'aside', { open: !el.classList.contains('vb-no-aside') }); }
  };
  if (mobile()) el.classList.add('vb-no-aside');
  shade.addEventListener('click', () => { el.classList.remove('vb-is-drawer', 'vb-is-aside'); if (mobile()) el.classList.add('vb-no-aside'); });
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-vb-toggle="sidebar"], [data-vb-toggle="aside"]');
    if (t && el.contains(t)) { e.preventDefault(); if (t.getAttribute('data-vb-toggle') === 'sidebar') api.toggleSidebar(); else api.toggleAside(); }
    else if (mobile() && el.classList.contains('vb-is-drawer') && e.target.closest('.vb-sidebar a[href]')) el.classList.remove('vb-is-drawer');
  });
  if (!el.hasAttribute('data-vb-no-shortcut')) window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'b' && !e.target.closest('input, textarea, [contenteditable]') && el.isConnected) { e.preventDefault(); api.toggleSidebar(); } });
  escapes.push(() => { if (el.classList.contains('vb-is-drawer') || el.classList.contains('vb-is-aside')) { el.classList.remove('vb-is-drawer', 'vb-is-aside'); if (mobile()) el.classList.add('vb-no-aside'); return true; } return false; });
  return api;
});

/* ----- sidebar: groups (<h6>), links with icons and badges, nested lists that open, the current page.
   On its own, data-vb-toggle="sidebar" folds it; inside .vb-app the layout does. data-vb-variant default | floating | inset | dark | glass ----- */
VB.register('sidebar', '.vb-sidebar', el => {
  el.querySelectorAll('li:has(> ul)').forEach(li => {
    li.classList.add('vb-has-sub');
    const a = li.querySelector(':scope > a, :scope > button');
    const sub = li.querySelector(':scope > ul');
    if (!a || !sub) return;
    a.setAttribute('aria-expanded', li.classList.contains('vb-is-open') || !!sub.querySelector('.vb-is-active'));
    if (sub.querySelector('.vb-is-active')) li.classList.add('vb-is-open');
    if (!a.querySelector('.vb-sidebar-caret')) a.insertAdjacentHTML('beforeend', `<i class="vb-i vb-sidebar-caret">${VB.icon('chevron-down')}</i>`);
    a.addEventListener('click', e => { if (el.closest('.vb-is-folded') && !e.detail) return; e.preventDefault(); const on = !li.classList.contains('vb-is-open'); li.classList.toggle('vb-is-open', on); a.setAttribute('aria-expanded', on); });
  });
  /* a label for every link, used as the tooltip when the sidebar is folded to icons */
  el.querySelectorAll('a, button').forEach(a => { const txt = (a.querySelector('span') || a).textContent.trim(); if (txt && !a.hasAttribute('data-vb-tip')) a.setAttribute('data-vb-tip', txt); });
  el.addEventListener('click', e => {
    const a = e.target.closest('a[href]:not([href="#"]), a[data-vb-page]'); if (!a || a.closest('.vb-has-sub > a') === a) return;
    el.querySelectorAll('.vb-is-active').forEach(x => x.classList.remove('vb-is-active'));
    a.classList.add('vb-is-active');
  });
  if (!el.closest('.vb-app')) el.addEventListener('click', e => { if (e.target.closest('[data-vb-toggle="sidebar"]')) { e.preventDefault(); el.classList.toggle('vb-is-folded'); } });
  return { el };
});

/* ----- table of contents: <nav class="vb-toc" data-vb-target="#article" data-vb-levels="h2,h3" data-vb-variant="list | line | dots | numbered"> ----- */
VB.register('toc', '.vb-toc', el => {
  const target = el.getAttribute('data-vb-target') ? findIn(el, el.getAttribute('data-vb-target')) : document.querySelector('main') || document.body;
  if (!target) return { el };
  const heads = [...target.querySelectorAll(el.getAttribute('data-vb-levels') || 'h2, h3')].filter(h => h.textContent.trim());
  heads.forEach((h, i) => { if (!h.id) h.id = (h.textContent.trim().toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'section') + (document.getElementById(h.textContent.trim().toLowerCase()) ? `-${i}` : ''); });
  const title = el.getAttribute('data-vb-title') ?? T('onThisPage');
  el.innerHTML = `${title ? `<p class="vb-toc-title">${escH(title)}</p>` : ''}<span class="vb-toc-ink" aria-hidden="true"></span><ol class="vb-toc-list">${heads.map(h => `<li data-vb-level="${h.tagName[1]}"><a href="#${h.id}">${escH(h.textContent.trim())}</a></li>`).join('')}</ol>${el.hasAttribute('data-vb-progress') ? '<span class="vb-toc-progress"><i></i></span>' : ''}`;
  const links = [...el.querySelectorAll('a')], ink = el.querySelector('.vb-toc-ink');
  const scroller = (() => { let p = target; while (p && p !== document.body) { const o = getComputedStyle(p).overflowY; if (/(auto|scroll)/.test(o) && p.scrollHeight > p.clientHeight) return p; p = p.parentElement; } return window; })();
  let cur = -1;
  const mark = () => {
    const top = scroller === window ? 0 : scroller.getBoundingClientRect().top;
    let k = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top - top < 90) k = i; });
    const max = scroller === window ? document.documentElement.scrollHeight - innerHeight : scroller.scrollHeight - scroller.clientHeight;
    const y = scroller === window ? scrollY : scroller.scrollTop;
    if (max > 0 && y >= max - 4) k = heads.length - 1;
    el.style.setProperty('--vb-read', max > 0 ? Math.min(1, y / max) : 0);
    if (k === cur) return;
    cur = k;
    links.forEach((a, i) => { a.classList.toggle('vb-is-active', i === k); a.classList.toggle('vb-is-read', i < k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const a = links[k];
    if (a && ink) { ink.style.transform = `translateY(${a.offsetTop}px)`; ink.style.height = `${a.offsetHeight}px`; }
  };
  (scroller === window ? window : scroller).addEventListener('scroll', mark, { passive: true });
  el.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const h = document.getElementById(a.getAttribute('href').slice(1)); if (!h) return; e.preventDefault(); h.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); history.replaceState(null, '', a.getAttribute('href')); });
  requestAnimationFrame(mark);
  return { el, refresh: mark };
});

/* ----- file tree: nested <ul> of <li> (a <ul> inside = a folder). Arrow keys like a tree, Enter selects,
   data-vb-variant default | lines | compact | ide; vb:select { path } ----- */
const EXT_ICON = { js: '#eab308', ts: '#3178c6', jsx: '#06b6d4', tsx: '#06b6d4', json: '#a16207', css: '#a855f7', scss: '#db2777', html: '#ea580c', md: '#64748b', py: '#3b82f6', svg: '#f59e0b', png: '#22c55e', jpg: '#22c55e', lock: '#94a3b8', yml: '#ef4444', yaml: '#ef4444', env: '#ca8a04', txt: '#64748b', sql: '#0ea5e9', go: '#06b6d4', rs: '#ea580c' };
VB.register('filetree', '.vb-filetree', el => {
  el.setAttribute('role', 'tree');
  const items = [];
  const prep = (ul, depth) => {
    ul.setAttribute('role', depth ? 'group' : 'tree');
    [...ul.children].forEach(li => {
      const sub = li.querySelector(':scope > ul');
      let label = li.querySelector(':scope > .vb-ft-item');
      if (!label) {
        label = document.createElement('span'); label.className = 'vb-ft-item';
        [...li.childNodes].filter(n => n !== sub).forEach(n => label.appendChild(n));
        li.prepend(label);
      }
      const name = label.textContent.trim();
      const ext = sub ? '' : (name.split('.').pop() || '').toLowerCase();
      li.setAttribute('role', 'treeitem');
      li.style.setProperty('--vb-depth', depth);
      if (sub) { li.classList.add('vb-ft-folder'); li.setAttribute('aria-expanded', li.hasAttribute('data-vb-open')); }
      label.innerHTML = `${sub ? `<i class="vb-i vb-ft-caret">${VB.icon('chevron-right')}</i>` : '<span class="vb-ft-pad"></span>'}<span class="vb-ft-icon" style="--vb-ft:${EXT_ICON[ext] || 'var(--vb-muted)'}">${sub ? `<i class="vb-i vb-ft-closed">${VB.icon('folder')}</i><i class="vb-i vb-ft-open">${VB.icon('folder-open')}</i>` : icon('file')}</span><span class="vb-ft-name"></span>${li.getAttribute('data-vb-badge') ? `<em class="vb-ft-badge">${escH(li.getAttribute('data-vb-badge'))}</em>` : ''}`;
      label.querySelector('.vb-ft-name').textContent = name;
      label.tabIndex = -1;
      items.push(li);
      if (sub) prep(sub, depth + 1);
    });
  };
  const root = el.matches('ul') ? el : el.querySelector('ul');
  if (!root) return { el };
  prep(root, 0);
  const visible = () => items.filter(li => !li.parentElement.closest('[aria-expanded="false"]') || li.parentElement === root);
  const pathOf = li => { const p = []; let x = li; while (x && x !== el && x.matches('li')) { p.unshift(x.querySelector(':scope > .vb-ft-item .vb-ft-name').textContent); x = x.parentElement.closest('li'); } return p.join('/'); };
  let focusLi = items.find(li => li.classList.contains('vb-is-active')) || items[0];
  if (focusLi) focusLi.querySelector('.vb-ft-item').tabIndex = 0;
  const focus = li => { items.forEach(x => { x.querySelector('.vb-ft-item').tabIndex = -1; }); li.querySelector('.vb-ft-item').tabIndex = 0; li.querySelector('.vb-ft-item').focus(); focusLi = li; };
  const toggle = (li, on) => { if (!li.classList.contains('vb-ft-folder')) return; const open = on ?? li.getAttribute('aria-expanded') !== 'true'; li.setAttribute('aria-expanded', open); emit(li, open ? 'expand' : 'collapse', { path: pathOf(li) }); };
  const select = li => { items.forEach(x => { x.classList.remove('vb-is-active'); x.removeAttribute('aria-selected'); }); li.classList.add('vb-is-active'); li.setAttribute('aria-selected', 'true'); emit(li, 'select', { path: pathOf(li), folder: li.classList.contains('vb-ft-folder') }); };
  el.addEventListener('click', e => { const lab = e.target.closest('.vb-ft-item'); if (!lab) return; const li = lab.parentElement; toggle(li); if (!li.classList.contains('vb-ft-folder')) select(li); focus(li); });
  el.addEventListener('keydown', e => {
    const li = e.target.closest('li'); if (!li) return;
    const vis = visible(), i = vis.indexOf(li);
    const open = li.getAttribute('aria-expanded') === 'true';
    if (e.key === 'ArrowDown' && vis[i + 1]) focus(vis[i + 1]);
    else if (e.key === 'ArrowUp' && vis[i - 1]) focus(vis[i - 1]);
    else if (e.key === 'ArrowRight') { if (li.classList.contains('vb-ft-folder') && !open) toggle(li, true); else if (open) focus(li.querySelector(':scope > ul > li')); }
    else if (e.key === 'ArrowLeft') { if (open) toggle(li, false); else { const p = li.parentElement.closest('li'); if (p && el.contains(p)) focus(p); } }
    else if (e.key === 'Enter' || e.key === ' ') { toggle(li); if (!li.classList.contains('vb-ft-folder')) select(li); }
    else if (e.key === 'Home') focus(vis[0]); else if (e.key === 'End') focus(vis[vis.length - 1]);
    else return;
    e.preventDefault();
  });
  return { el, expandAll() { items.forEach(li => toggle(li, true)); }, collapseAll() { items.forEach(li => toggle(li, false)); } };
});

/* ----- carousel: <div class="vb-carousel" data-vb-variant="slide | fade | cards | coverflow | multi | peek"
   data-vb-autoplay="5000" data-vb-per-view="3"> <div class="vb-slide">…</div> … </div>  dots / thumbs / arrows / swipe / keys ----- */
VB.register('carousel', '.vb-carousel', el => {
  const look = variantOf(el) || 'slide';
  const slides = [...el.querySelectorAll(':scope > .vb-slide, :scope > .vb-carousel-track > .vb-slide')];
  if (!slides.length) return { el };
  let track = el.querySelector(':scope > .vb-carousel-track');
  if (!track) { track = document.createElement('div'); track.className = 'vb-carousel-track'; slides.forEach(s => track.appendChild(s)); el.prepend(track); }
  el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel'); el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
  const n = slides.length;
  const perView = () => (look === 'multi' ? Math.max(1, Math.round(+getComputedStyle(el).getPropertyValue('--vb-per-view') || +el.getAttribute('data-vb-per-view') || 3)) : 1);
  slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', `${i + 1} / ${n}`); s.style.setProperty('--vb-i', i); });
  const ui = document.createElement('div');
  ui.className = 'vb-carousel-ui';
  const thumbs = el.hasAttribute('data-vb-thumbs');
  ui.innerHTML = `<button type="button" class="vb-carousel-arrow" data-vb-dir="-1" aria-label="${T('prev')}">${icon('chevron-left')}</button><button type="button" class="vb-carousel-arrow" data-vb-dir="1" aria-label="${T('next')}">${icon('chevron-right')}</button><div class="vb-carousel-dots${thumbs ? ' vb-is-thumbs' : ''}" role="tablist">${slides.map((s, i) => { const img = thumbs && s.querySelector('img'); return `<button type="button" role="tab" data-vb-to="${i}" aria-label="${i + 1}">${img ? `<img src="${escH(img.currentSrc || img.src)}" alt="">` : '<i></i>'}</button>`; }).join('')}</div>${el.hasAttribute('data-vb-autoplay') ? '<span class="vb-carousel-bar"><i></i></span>' : ''}`;
  el.appendChild(ui);
  let cur = Math.max(0, slides.findIndex(s => s.classList.contains('vb-is-active'))), timer = 0, paused = false;
  const loop = !el.hasAttribute('data-vb-no-loop');
  const go = (k, user) => {
    const pv = perView(), last = look === 'multi' ? Math.max(0, n - pv) : n - 1;
    k = loop ? ((k % (last + 1)) + last + 1) % (last + 1) : Math.max(0, Math.min(last, k));
    const dir = k > cur ? 1 : -1;
    cur = k;
    el.style.setProperty('--vb-cur', k);
    el.setAttribute('data-vb-dir', dir);
    slides.forEach((s, i) => {
      const d = i - k;
      s.style.setProperty('--vb-d', look === 'multi' ? d : (loop && Math.abs(d) > n / 2 ? d - Math.sign(d) * n : d));
      s.classList.toggle('vb-is-active', look === 'multi' ? i >= k && i < k + pv : i === k);
      s.setAttribute('aria-hidden', !s.classList.contains('vb-is-active'));
      s.inert = !s.classList.contains('vb-is-active') && look !== 'cards';
    });
    ui.querySelectorAll('[data-vb-to]').forEach((b, i) => { b.classList.toggle('vb-is-active', i === k); b.setAttribute('aria-selected', i === k); });
    const bar = ui.querySelector('.vb-carousel-bar i'); if (bar) { bar.style.animation = 'none'; reflow(bar); bar.style.animation = ''; }
    if (user) restart();
    emit(el, 'slide', { index: k });
  };
  const restart = () => { clearInterval(timer); const ms = +el.getAttribute('data-vb-autoplay'); if (ms && !reducedMotion()) { el.style.setProperty('--vb-auto', `${ms}ms`); timer = setInterval(() => { if (!paused && !document.hidden) go(cur + 1); }, ms); } };
  ui.addEventListener('click', e => { const a = e.target.closest('[data-vb-dir]'), d = e.target.closest('[data-vb-to]'); if (a) go(cur + +a.getAttribute('data-vb-dir'), true); if (d) go(+d.getAttribute('data-vb-to'), true); });
  el.addEventListener('keydown', e => { if (e.target !== el && !e.target.closest('.vb-carousel-ui')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(cur + d, true); } });
  el.addEventListener('pointerenter', () => { paused = true; el.classList.add('vb-is-paused'); });
  el.addEventListener('pointerleave', () => { paused = false; el.classList.remove('vb-is-paused'); });
  /* swipe */
  let sx = null, sy = 0, dx = 0;
  track.addEventListener('pointerdown', e => { if (e.button !== 0) return; sx = e.clientX; sy = e.clientY; dx = 0; track.classList.add('vb-is-dragging'); });
  window.addEventListener('pointermove', e => { if (sx === null) return; dx = e.clientX - sx; if (Math.abs(dx) > Math.abs(e.clientY - sy)) el.style.setProperty('--vb-drag', `${dx}px`); });
  window.addEventListener('pointerup', () => { if (sx === null) return; track.classList.remove('vb-is-dragging'); el.style.setProperty('--vb-drag', '0px'); if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1), true); sx = null; });
  track.addEventListener('click', e => { if (Math.abs(dx) > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', e => e.preventDefault());
  go(cur); restart();
  return { el, go: k => go(k, true), next: () => go(cur + 1, true), prev: () => go(cur - 1, true), get index() { return cur; } };
});

/* ----- command palette: <dialog class="vb-command" id="cmdk"> <section data-vb-label="Pages"><a href="#" data-vb-keys="g d">Dashboard</a> …
   data-vb-hotkey="mod+k" opens it from anywhere; [data-vb-toggle="command"] buttons too. vb:select { value, el } ----- */
VB.register('command', '.vb-command', el => {
  const groups = [...el.querySelectorAll(':scope > section')];
  const box = document.createElement('div'); box.className = 'vb-command-box';
  box.innerHTML = `<div class="vb-command-search">${icon('search')}<input type="search" placeholder="${escH(el.getAttribute('data-vb-placeholder') || 'Type a command or search…')}" aria-label="${T('search')}"><kbd class="vb-kbd">Esc</kbd></div><div class="vb-command-list" role="listbox"></div><div class="vb-command-foot"><span><kbd class="vb-kbd">↑</kbd><kbd class="vb-kbd">↓</kbd> to move</span><span><kbd class="vb-kbd">↵</kbd> to choose</span></div>`;
  const list = box.querySelector('.vb-command-list'), input = box.querySelector('input');
  groups.forEach(g => {
    const sec = document.createElement('div'); sec.className = 'vb-command-group';
    if (g.getAttribute('data-vb-label')) sec.innerHTML = `<h6>${escH(g.getAttribute('data-vb-label'))}</h6>`;
    [...g.children].forEach(it => { it.classList.add('vb-command-item'); it.setAttribute('role', 'option'); it.tabIndex = -1; if (it.getAttribute('data-vb-icon') && !it.querySelector('.vb-i')) it.insertAdjacentHTML('afterbegin', icon(it.getAttribute('data-vb-icon'))); if (it.getAttribute('data-vb-keys') && !it.querySelector('.vb-kbd')) it.insertAdjacentHTML('beforeend', `<kbd class="vb-kbd" data-vb-keys="${escH(it.getAttribute('data-vb-keys').replace(/ /g, '+'))}"></kbd>`); sec.appendChild(it); });
    list.appendChild(sec); g.remove();
  });
  list.insertAdjacentHTML('beforeend', `<p class="vb-command-none" hidden>${T('noResults')}</p>`);
  el.appendChild(box);
  el.setAttribute('aria-label', el.getAttribute('aria-label') || 'Command palette');
  const isDialog = el.tagName === 'DIALOG';
  let sel = 0;
  const visible = () => [...list.querySelectorAll('.vb-command-item')].filter(x => !x.hidden);
  const paint = () => { const v = visible(); v.forEach((x, i) => x.classList.toggle('vb-is-active', i === sel)); const a = v[sel]; if (a) a.scrollIntoView({ block: 'nearest' }); };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.querySelectorAll('.vb-command-item').forEach(x => { const txt = (x.textContent + ' ' + (x.getAttribute('data-vb-keywords') || '')).toLowerCase(); x.hidden = !!q && !q.split(/\s+/).every(w => txt.includes(w)); });
    list.querySelectorAll('.vb-command-group').forEach(g => { g.hidden = !g.querySelector('.vb-command-item:not([hidden])'); });
    list.querySelector('.vb-command-none').hidden = !!visible().length;
    sel = 0; paint();
  };
  const api = {
    el,
    open() { if (isDialog) { if (!el.open) el.showModal(); } else el.classList.add('vb-is-open'); input.value = ''; filter(); requestAnimationFrame(() => input.focus()); emit(el, 'show'); },
    close() { if (isDialog) { if (el.open) el.close(); } else el.classList.remove('vb-is-open'); emit(el, 'hide'); },
    get isOpen() { return isDialog ? el.open : el.classList.contains('vb-is-open'); }
  };
  const choose = it => { if (!it) return; emit(el, 'select', { value: it.getAttribute('data-vb-value') || it.textContent.trim(), el: it }); if (it.tagName === 'A' && it.getAttribute('href') && it.getAttribute('href') !== '#') location.href = it.href; api.close(); };
  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    const v = visible();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, v.length); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + v.length) % Math.max(1, v.length); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(v[sel]); }
  });
  list.addEventListener('click', e => { const it = e.target.closest('.vb-command-item'); if (it) { e.preventDefault(); choose(it); } });
  list.addEventListener('pointermove', e => { const it = e.target.closest('.vb-command-item'); if (!it) return; const i = visible().indexOf(it); if (i !== sel) { sel = i; paint(); } });
  el.addEventListener('click', e => { if (e.target === el) api.close(); });
  if (isDialog) el.addEventListener('cancel', () => emit(el, 'hide'));
  else escapes.push(() => { if (api.isOpen) { api.close(); return true; } return false; });
  const hk = (el.getAttribute('data-vb-hotkey') || 'mod+k').toLowerCase().split('+');
  window.addEventListener('keydown', e => {
    const want = k => (k === 'mod' ? (e.metaKey || e.ctrlKey) : k === 'shift' ? e.shiftKey : k === 'alt' ? e.altKey : e.key.toLowerCase() === k);
    if (hk.every(want) && el.isConnected) { e.preventDefault(); api.isOpen ? api.close() : api.open(); }
  });
  return api;
});
toggles.command = (trigger, target) => { const t = target || document.querySelector('.vb-command'); const a = t && VB.get(t, 'command'); if (a) a.open(); };
VB.command = t => VB.get(resolve(t) || document.querySelector('.vb-command'), 'command');

/* ----- context menu: data-vb-contextmenu="#menu" on any area; the menu is a .vb-menu list (submenus: nested <ul>) ----- */
VB.register('contextmenu', '[data-vb-contextmenu]', area => {
  const menu = findIn(area, area.getAttribute('data-vb-contextmenu'));
  if (!menu) return { el: area };
  menu.classList.add('vb-menu', 'vb-context');
  menu.setAttribute('role', 'menu');
  menu.querySelectorAll('li').forEach(li => { li.setAttribute('role', li.querySelector(':scope > ul') ? 'none' : 'none'); const a = li.querySelector(':scope > a, :scope > button'); if (a) { a.setAttribute('role', 'menuitem'); a.tabIndex = -1; } if (li.querySelector(':scope > ul')) li.classList.add('vb-has-sub'); });
  const panel = menu;
  const close = () => { panel.classList.remove('vb-is-open'); panel.hidden = true; };
  close();
  area.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (panel.parentElement !== layerRoot(area)) layerRoot(area).appendChild(panel);
    panel.hidden = false;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    panel.style.left = `${Math.min(e.clientX, innerWidth - w - 6)}px`; panel.style.top = `${Math.min(e.clientY, innerHeight - h - 6)}px`;
    reflow(panel); panel.classList.add('vb-is-open');
    panel.__vbFrom = e.target;
    const f = panel.querySelector('[role="menuitem"]'); if (f) f.focus({ preventScroll: true });
    emit(area, 'contextmenu', { target: e.target });
  });
  panel.addEventListener('click', e => { const a = e.target.closest('[role="menuitem"]'); if (!a || a.parentElement.classList.contains('vb-has-sub')) return; emit(area, 'command', { value: a.getAttribute('data-vb-value') || a.textContent.trim(), target: panel.__vbFrom }); close(); });
  panel.addEventListener('keydown', e => { const all = [...panel.querySelectorAll(':scope > li > [role="menuitem"]')], i = all.indexOf(document.activeElement); const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); (all[(i + d + all.length) % all.length] || all[0]).focus(); } else if (e.key === 'Enter') { e.preventDefault(); document.activeElement.click(); } });
  outside.push((e, t) => { if (!panel.hidden && !panel.contains(t)) close(); });
  escapes.push(() => { if (panel.hidden) return false; close(); return true; });
  window.addEventListener('scroll', close, { passive: true, capture: true });
  return { el: area, menu: panel, close };
});

/* ----- hover card: data-vb-hovercard="#template" (or data-vb-hovercard-html) shows a rich card after a short hover ----- */
VB.register('hovercard', '[data-vb-hovercard]', el => {
  let card = null, t = 0;
  const open = () => {
    if (!card) {
      card = document.createElement('div'); card.className = 'vb-hovercard';
      const src = findIn(el, el.getAttribute('data-vb-hovercard'));
      if (src) card.appendChild(src.content ? src.content.cloneNode(true) : src.cloneNode(true));
      card.addEventListener('pointerenter', () => clearTimeout(t)); card.addEventListener('pointerleave', hide);
      layerRoot(el).appendChild(card); VB.init(card);
    }
    const r = el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const below = r.bottom + h + 10 < innerHeight;
    card.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
    card.style.top = `${below ? r.bottom + 8 : r.top - h - 8}px`;
    card.setAttribute('data-vb-side', below ? 'bottom' : 'top');
    card.classList.add('vb-is-open');
  };
  const hide = () => { clearTimeout(t); t = setTimeout(() => card && card.classList.remove('vb-is-open'), 180); };
  el.addEventListener('pointerenter', () => { clearTimeout(t); t = setTimeout(open, +el.getAttribute('data-vb-delay') || 350); });
  el.addEventListener('pointerleave', hide);
  el.addEventListener('focus', open); el.addEventListener('blur', hide);
  return { el, open, close: hide };
});
