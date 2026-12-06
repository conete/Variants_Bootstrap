/* ==========================================================================
   Content: spinners, progress, loading bar, grid reveal, cards, tables,
            accordion, page transitions, animated text
   ========================================================================== */

/* ----- spinners: add the child elements each variant needs ----- */
const SPINNER_PARTS = { dots: 3, pulse: 2, bars: 5, orbit: 8, squares: 2, wave: 5, clock: 2, ripple: 2, flip: 1, grid: 9 };
VB.register('spinner', '.vb-spinner', el => {
  const n = SPINNER_PARTS[variantOf(el)] || 0;
  if (n && !el.children.length) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.setProperty('--vb-i', i);
      if (variantOf(el) === 'grid') p.style.setProperty('--vb-d', (i % 3) + Math.floor(i / 3));
      el.appendChild(p);
    }
  }
  if (!el.hasAttribute('role')) el.setAttribute('role', 'status');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Loading');
  return { el };
});

/* ----- progress ----- */
VB.register('progress', '.vb-progress', el => {
  let bar = el.querySelector('.vb-progress-bar');
  if (!bar) { bar = document.createElement('div'); bar.className = 'vb-progress-bar'; el.appendChild(bar); }
  const v = variantOf(el);
  const dial = v === 'circle' || v === 'gauge';
  const read = () => parseFloat(el.style.getPropertyValue('--vb-value') || el.getAttribute('data-vb-value') || '0') || 0;
  const label = el.hasAttribute('data-vb-label') || dial || /^\s*\d+(\.\d+)?%\s*$/.test(bar.textContent);
  el.setAttribute('role', 'progressbar');
  el.setAttribute('aria-valuemin', '0');
  el.setAttribute('aria-valuemax', '100');
  const api = {
    el,
    set(value) {
      const val = Math.max(0, Math.min(100, +value || 0));
      el.style.setProperty('--vb-value', val);
      el.setAttribute('aria-valuenow', String(Math.round(val)));
      if (label) bar.textContent = `${Math.round(val)}%`;
      return api;
    },
    get value() { return read(); }
  };
  const target = read();
  if (el.hasAttribute('data-vb-animate') || dial) { el.style.setProperty('--vb-value', 0); nextFrame(() => api.set(target)); } else api.set(target);
  return api;
});
VB.progress = t => VB.get(t, 'progress');

/* ----- page-top loading bar ----- */
VB.loadingBar = (() => {
  let bar = null, p = 0, trickle = null;
  const set = v => { p = Math.max(p, Math.min(1, v)); if (bar) { bar.style.setProperty('--vb-p', p); bar.setAttribute('data-vb-pct', `${Math.round(p * 100)}%`); } };
  return {
    start({ variant = '', color = '', label = 'Loading', root = null } = {}) {
      if (!bar) { bar = document.createElement('div'); bar.innerHTML = '<i></i>'; (root ? layerRoot(root) : document.body).appendChild(bar); }
      bar.setAttribute('data-vb-label', label);
      bar.className = `vb-topbar${color ? ` vb-${color}` : ''}`;
      bar.setAttribute('data-vb-variant', variant);
      p = 0; set(0.08);
      clearInterval(trickle);
      trickle = setInterval(() => set(p + (0.9 - p) * 0.08), 250);
      return this;
    },
    set(v) { set(v); return this; },
    done() {
      clearInterval(trickle);
      set(1);
      const b = bar; bar = null;
      if (b) { setTimeout(() => b.classList.add('vb-is-done'), 300); setTimeout(() => b.remove(), 800); }
      return this;
    }
  };
})();

/* ----- shared IntersectionObserver: adds .vb-is-in / runs a callback once visible ----- */
const seen = new WeakMap();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { const fn = seen.get(en.target); io.unobserve(en.target); if (fn) fn(); } });
}, { threshold: 0.15 }) : null;
const whenVisible = (el, fn) => { if (!io) { fn(); return; } seen.set(el, fn); io.observe(el); };

/* ----- grid rows ----- */
VB.register('row', '.vb-row[data-vb-variant="reveal"], .vb-row[data-vb-variant="masonry"]', el => {
  if (variantOf(el) === 'masonry') {
    const m = (el.className.match(/vb-cols-(\d)/) || [])[1];
    if (m) el.style.setProperty('--vb-cols', m);
    return { el };
  }
  Array.from(el.children).forEach((c, i) => c.style.setProperty('--vb-i', i));
  whenVisible(el, () => el.classList.add('vb-is-visible'));
  return { el };
});

/* ----- cards ----- */
VB.register('card', '.vb-card[data-vb-variant="tilt"], .vb-card[data-vb-variant="flip"]', el => {
  if (variantOf(el) === 'flip') {
    el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
    el.addEventListener('click', e => { if (!e.target.closest('a, button, input')) el.classList.toggle('vb-is-flipped'); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.classList.toggle('vb-is-flipped'); } });
    return { el };
  }
  const max = parseFloat(el.getAttribute('data-vb-tilt') || '10');
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--vb-rx', `${(x - 0.5) * max * 2}deg`);
    el.style.setProperty('--vb-ry', `${(0.5 - y) * max * 2}deg`);
    el.style.setProperty('--vb-gx-pos', `${x * 100}%`);
    el.style.setProperty('--vb-gy-pos', `${y * 100}%`);
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--vb-rx', '0deg'); el.style.setProperty('--vb-ry', '0deg'); });
  return { el };
});

/* ----- tables: mobile ready. Every cell gets its column's header as data-label; when the table does not fit its box
   (it overflows, or its columns would get narrower than --vb-table-col, 5em) it becomes cards (data-vb-responsive="stack",
   the default) or scrolls sideways ("scroll", and any sticky table); "none" leaves it alone. ----- */
VB.register('table', 'table.vb-table', el => {
  const mode = () => { const m = el.getAttribute('data-vb-responsive'); return m === 'none' ? 'none' : (m === 'scroll' || el.hasAttribute('data-vb-sticky')) ? 'scroll' : 'stack'; };
  const label = () => {
    const heads = $$(':scope > thead > tr:last-child > th', el).map(th => th.textContent.trim());
    $$(':scope > :is(tbody, tfoot) > tr', el).forEach(tr => Array.from(tr.children).forEach((td, i) => { if (!td.hasAttribute('data-label') && heads[i]) td.setAttribute('data-label', heads[i]); }));
  };
  label();
  let need = 0, busy = false;
  const colMin = () => { const v = parseFloat(getComputedStyle(el).getPropertyValue('--vb-table-col')) || 5; return v * (parseFloat(getComputedStyle(el).fontSize) || 16); };
  const fit = () => {
    if (busy || !el.isConnected) return;
    const box = el.parentElement; if (!box) return;
    const m = mode(), cls = m === 'scroll' ? 'vb-is-scrolling' : 'vb-is-stacked';
    el.classList.remove(m === 'scroll' ? 'vb-is-stacked' : 'vb-is-scrolling');
    if (m === 'none') { el.classList.remove('vb-is-stacked', 'vb-is-scrolling'); return; }
    const avail = box.clientWidth - (parseFloat(getComputedStyle(box).paddingLeft) || 0) - (parseFloat(getComputedStyle(box).paddingRight) || 0);
    if (!avail) return;
    busy = true;
    if (el.classList.contains(cls)) {
      if (avail >= need) { el.classList.remove(cls); if (el.offsetWidth > avail + 1) el.classList.add(cls); }
    } else {
      const cols = Math.max(1, ...$$(':scope > :is(thead, tbody) > tr', el).map(tr => tr.children.length));
      need = Math.max(el.offsetWidth, cols * colMin());
      if (el.offsetWidth > avail + 1 || (m === 'stack' && avail < cols * colMin())) el.classList.add(cls);
    }
    busy = false;
  };
  if (window.ResizeObserver && el.parentElement) { const ro = new ResizeObserver(() => requestAnimationFrame(fit)); ro.observe(el.parentElement); }
  new MutationObserver(() => { label(); need = 0; requestAnimationFrame(fit); }).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-vb-responsive', 'data-vb-variant'] });
  requestAnimationFrame(fit);
  return { el, fit };
});

/* ----- accordion ----- */
VB.register('accordion', '.vb-accordion', el => {
  const items = $$(':scope > .vb-accordion-item', el);
  items.forEach(item => {
    const head = item.querySelector(':scope > .vb-accordion-header');
    const body = item.querySelector(':scope > .vb-accordion-body');
    if (!head || !body) return;
    if (body.children.length !== 1 || body.childNodes.length !== 1) {
      const inner = document.createElement('div');
      while (body.firstChild) inner.appendChild(body.firstChild);
      body.appendChild(inner);
    }
    if (!body.id) body.id = uid('abacc');
    if (head.tagName === 'BUTTON' && !head.type) head.type = 'button';
    head.setAttribute('aria-controls', body.id);
    head.setAttribute('aria-expanded', item.classList.contains('vb-is-open') ? 'true' : 'false');
    body.setAttribute('role', 'region');
    head.addEventListener('click', () => api.toggle(items.indexOf(item)));
  });
  const api = {
    el,
    toggle(i, force) {
      const item = items[i];
      if (!item) return;
      const on = force == null ? !item.classList.contains('vb-is-open') : !!force;
      if (on && !el.hasAttribute('data-vb-multiple')) items.forEach(o => { if (o !== item) { o.classList.remove('vb-is-open'); const h = o.querySelector('.vb-accordion-header'); if (h) h.setAttribute('aria-expanded', 'false'); } });
      item.classList.toggle('vb-is-open', on);
      const h = item.querySelector('.vb-accordion-header');
      if (h) h.setAttribute('aria-expanded', on ? 'true' : 'false');
      emit(el, on ? 'show' : 'hide', { index: i, item });
    }
  };
  return api;
});

/* ----- page transitions ----- */
VB.register('pages', '.vb-pages', el => {
  const pages = $$(':scope > .vb-page', el);
  let cur = Math.max(0, pages.findIndex(p => p.classList.contains('vb-is-current')));
  pages.forEach((p, i) => p.classList.toggle('vb-is-current', i === cur));
  let busy = false, dots = null;
  if (el.hasAttribute('data-vb-dots')) {
    dots = document.createElement('div');
    dots.className = 'vb-pages-dots';
    pages.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Page ${i + 1}`); b.addEventListener('click', () => api.go(i)); dots.appendChild(b); });
    el.after(dots);
  }
  const paint = () => { if (dots) Array.from(dots.children).forEach((b, i) => b.classList.toggle('vb-is-active', i === cur)); };
  paint();
  const api = {
    el,
    get index() { return cur; },
    go(to) {
      if (busy || pages.length < 2) return api;
      let n = to === 'next' ? cur + 1 : to === 'prev' ? cur - 1 : +to;
      const dir = to === 'prev' || (typeof to === 'number' && n < cur) ? -1 : 1;
      n = (n + pages.length) % pages.length;
      if (n === cur) return api;
      busy = true;
      const out = pages[cur], inn = pages[n];
      el.style.setProperty('--vb-d', dir);
      out.classList.add('vb-is-out');
      inn.classList.add('vb-is-in');
      let left = 2;
      const finish = () => {
        if (--left > 0) return;
        clearTimeout(guard);
        out.classList.remove('vb-is-out', 'vb-is-current');
        inn.classList.remove('vb-is-in');
        inn.classList.add('vb-is-current');
        out.removeEventListener('animationend', onOut); inn.removeEventListener('animationend', onIn);
        busy = false;
        emit(el, 'page', { index: n });
      };
      const onOut = e => { if (e.target === out) finish(); };
      const onIn = e => { if (e.target === inn) finish(); };
      out.addEventListener('animationend', onOut);
      inn.addEventListener('animationend', onIn);
      const guard = setTimeout(() => { left = 1; finish(); }, 1600);
      cur = n;
      paint();
      return api;
    }
  };
  const auto = parseInt(el.getAttribute('data-vb-autoplay') || '0', 10);
  if (auto > 0) { let t = setInterval(() => (el.isConnected ? api.go('next') : clearInterval(t)), Math.max(1500, auto)); }
  return api;
});
VB.pages = t => VB.get(t, 'pages');
toggles.page = (trigger, target) => {
  const t = target || trigger.closest('.vb-pages');
  if (t) VB.pages(t).go(trigger.getAttribute('data-vb-go') || 'next');
};

/* ----- animated text ----- */
const SPLIT_TEXT = ['rise', 'drop', 'flip', 'zoom', 'blur', 'wave', 'typewriter', 'scramble'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?';
VB.register('text', '.vb-text', el => {
  const v = variantOf(el);
  el.setAttribute('data-vb-text', el.textContent.replace(/\s+/g, ' ').trim());
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('data-vb-text'));
  const count = SPLIT_TEXT.includes(v) ? splitChars(el) : 0;
  if (count) $$('.vb-word', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  const chars = () => $$('.vb-ch', el);
  let timers = [];
  const clear = () => { timers.forEach(t => clearInterval(t) || clearTimeout(t)); timers = []; };
  const play = () => {
    clear();
    el.classList.add('vb-is-in');
    if (v === 'typewriter') {
      const cs = chars(); cs.forEach(c => c.classList.remove('vb-is-typed'));
      let i = 0;
      timers.push(setInterval(() => { if (i < cs.length) cs[i++].classList.add('vb-is-typed'); else clear(); }, 60));
    } else if (v === 'scramble') {
      chars().forEach((c, i) => {
        const real = c.textContent;
        if (!real.trim()) return;
        c.classList.add('vb-is-scrambling');
        let n = 0;
        const iv = setInterval(() => {
          if (++n > 6 + i * 1.2) { clearInterval(iv); c.textContent = real; c.classList.remove('vb-is-scrambling'); }
          else c.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }, 45);
        timers.push(iv);
      });
    }
  };
  const reset = () => { clear(); el.classList.remove('vb-is-in'); if (v === 'typewriter') chars().forEach(c => c.classList.remove('vb-is-typed')); };
  const trigger = el.getAttribute('data-vb-trigger') || 'view';
  if (trigger === 'hover') { el.addEventListener('pointerenter', play); el.addEventListener('pointerleave', reset); }
  else if (trigger === 'load') nextFrame(play);
  else if (trigger === 'loop') {
    // its own timer: play()/reset() clear `timers`, which must not cancel the next cycle
    let loopT = null;
    const cycle = () => { clearTimeout(loopT); if (!el.isConnected) return; reset(); nextFrame(play); loopT = setTimeout(cycle, Math.max(3200, count * 70 + 2200)); };
    whenVisible(el, cycle);
  } else whenVisible(el, play);
  return { el, play, reset };
});

/* ----- tables, round 2: column / cross hover and rotated headers ----- */
VB.register('table-more', 'table.vb-table:is([data-vb-hover="column"], [data-vb-hover="cross"], [data-vb-head="rotated"])', el => {
  if (el.getAttribute('data-vb-head') === 'rotated') {
    $$(':scope > thead > tr > th', el).forEach((th, i) => {
      if (i && !th.querySelector(':scope > .vb-th-rot')) { const s = document.createElement('span'); s.className = 'vb-th-rot'; while (th.firstChild) s.appendChild(th.firstChild); th.appendChild(s); }
    });
  }
  const clear = () => $$('.vb-is-col', el).forEach(c => c.classList.remove('vb-is-col'));
  el.addEventListener('pointerover', e => {
    if (!/^(column|cross)$/.test(el.getAttribute('data-vb-hover') || '')) return;
    const cell = realTarget(e).closest('td, th');
    if (!cell || !el.contains(cell) || cell.closest('table') !== el) return;
    clear();
    const i = cell.cellIndex;
    $$(':scope > :is(thead, tbody, tfoot) > tr', el).forEach(tr => { const c = tr.cells[i]; if (c) c.classList.add('vb-is-col'); });
  });
  el.addEventListener('pointerleave', clear);
  return { el };
});
