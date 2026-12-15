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
