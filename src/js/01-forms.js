/* ==========================================================================
   Forms: buttons, progress buttons, fields, checks, select, search, step form
   ========================================================================== */

/* ----- buttons ----- */
VB.register('btn', '.vb-btn', el => {
  let label = el.querySelector(':scope > .vb-btn-label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'vb-btn-label';
    /* a .vb-btn-part (an end cell: icon, price) stays outside the label, at the end it was written at */
    const isPart = n => n.nodeType === 1 && n.classList.contains('vb-btn-part');
    const nodes = Array.from(el.childNodes);
    const firstReal = nodes.find(n => n.nodeType === 1 || n.textContent.trim());
    const endPart = [...nodes].reverse().find(n => n.nodeType === 1 || n.textContent.trim());
    nodes.forEach(n => { if (!isPart(n)) label.appendChild(n); });
    el.insertBefore(label, isPart(endPart) && endPart !== firstReal ? endPart : null);
  }
  el.setAttribute('data-vb-text', label.textContent.replace(/\s+/g, ' ').trim());
  if (variantOf(el) === 'wave') splitChars(label);  // words kept: the label is a flex row, loose letters would each get its gap
  const setXY = e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--vb-x', `${e.clientX - r.left}px`);
    el.style.setProperty('--vb-y', `${e.clientY - r.top}px`);
  };
  el.addEventListener('pointerenter', setXY);
  el.addEventListener('pointerleave', setXY);
  if (el.hasAttribute('data-vb-ripple')) VB.init(el);
  return { el, label };
});

/* ----- progress buttons ----- */
VB.register('pbtn', '.vb-pbtn', el => {
  if (!el.querySelector(':scope > .vb-pbtn-content')) {
    const content = document.createElement('span');
    content.className = 'vb-pbtn-content';
    while (el.firstChild) content.appendChild(el.firstChild);
    el.appendChild(content);
    const prog = document.createElement('span');
    prog.className = 'vb-pbtn-progress';
    prog.innerHTML = '<span class="vb-pbtn-inner"></span>';
    el.appendChild(prog);
  }
  let timer = null;
  const api = {
    el,
    start() {
      clearTimeout(timer);
      el.classList.remove('vb-is-success', 'vb-is-error');
      el.style.setProperty('--vb-p', 0);
      if (variantOf(el) === 'circle') {
        el.style.setProperty('--vb-h', `${el.offsetHeight}px`);
        el.style.width = `${el.offsetWidth}px`;
        reflow(el);
      }
      el.classList.add('vb-is-loading');
      el.setAttribute('aria-busy', 'true');
      emit(el, 'progress-start');
      return api;
    },
    set(p) { el.style.setProperty('--vb-p', Math.max(0, Math.min(1, +p || 0))); return api; },
    done(ok = true) {
      api.set(1);
      setTimeout(() => {
        el.classList.remove('vb-is-loading');
        el.removeAttribute('aria-busy');
        el.classList.add(ok ? 'vb-is-success' : 'vb-is-error');
        emit(el, 'progress-done', { ok });
        timer = setTimeout(api.reset, 1600);
      }, 300);
      return api;
    },
    reset() {
      el.classList.remove('vb-is-loading', 'vb-is-success', 'vb-is-error');
      el.style.setProperty('--vb-p', 0);
      el.style.width = '';
      return api;
    }
  };
  if (el.hasAttribute('data-vb-demo')) {
    el.addEventListener('click', e => {
      e.preventDefault();
      if (el.classList.contains('vb-is-loading')) return;
      api.start();
      let p = 0;
      const tick = setInterval(() => {
        p += Math.random() * 0.12 + 0.04;
        if (p >= 1) { clearInterval(tick); api.done(el.getAttribute('data-vb-demo') !== 'error'); } else api.set(p);
      }, 180);
    });
  }
  return api;
});
VB.progressButton = el => VB.get(el, 'pbtn');

/* ----- floating-label fields ----- */
VB.register('field', '.vb-field', el => {
  const input = el.querySelector('.vb-field-input') || el.querySelector('input, textarea, select');
  const label = el.querySelector('.vb-field-label') || el.querySelector('label');
  if (!input) return { el };
  input.classList.add('vb-field-input');
  if (label) {
    label.classList.add('vb-field-label');
    if (!input.id) input.id = uid('abf');
    label.htmlFor = input.id;
    if (!label.querySelector('.vb-field-text')) {
      const t = document.createElement('span');
      t.className = 'vb-field-text';
      while (label.firstChild) t.appendChild(label.firstChild);
      label.appendChild(t);
    }
  }
  if ((input.getAttribute('placeholder') || '').trim()) el.classList.add('vb-has-placeholder');
  const sync = () => el.classList.toggle('vb-is-filled', input.value !== '');
  ['input', 'change', 'blur'].forEach(ev => input.addEventListener(ev, sync));
  sync();
  const extra = fieldExtras(el, input);  // 06-forms-more.js: types, counter, reveal, clear, validation
  return {
    el, input, sync, validate: extra.validate,
    setState(state, help) {
      el.classList.toggle('vb-is-valid', state === 'valid');
      el.classList.toggle('vb-is-invalid', state === 'invalid');
      let h = el.querySelector('.vb-field-help');
      if (help != null) {
        if (!h) { h = document.createElement('span'); h.className = 'vb-field-help'; el.appendChild(h); }
        h.textContent = help;
      }
    }
  };
});

/* ----- checkboxes / radios / switches ----- */
const CHECK_PATHS = {
  check: ['M20 52 L42 73 L82 27'],
  cross: ['M24 24 L76 76', 'M76 24 L24 76'],
  circle: ['M48 6 C22 7 6 26 7 50 C8 77 28 94 52 93 C77 92 94 73 93 49 C92 24 72 7 40 12'],
  scribble: ['M12 16 L86 12 L12 32 L88 30 L12 50 L88 48 L12 68 L88 66 L14 86 L86 86'],
  swirl: ['M50 50 C50 44 58 44 58 50 C58 58 44 60 42 50 C40 38 62 34 66 50 C70 66 44 74 34 56 C26 40 40 24 58 26 C80 28 90 50 80 68 C70 88 40 92 22 74 C6 58 10 30 30 16'],
  diagonal: ['M18 84 L84 16'],
  heart: ['M50 86 C20 64 8 46 14 30 C20 14 42 12 50 30 C58 12 80 14 86 30 C92 46 80 64 50 86 Z'],
  bounce: ['M20 52 L42 73 L82 27']
};
const SVGNS = 'http://www.w3.org/2000/svg';
function svgWith(paths, { viewBox = '0 0 100 100', ghost = false, stretch = false } = {}) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (stretch) svg.setAttribute('preserveAspectRatio', 'none');
  if (ghost) {
    const g = document.createElementNS(SVGNS, 'path');
    g.setAttribute('d', paths[0]); g.setAttribute('class', 'vb-check-ghost');
    svg.appendChild(g);
  }
  for (const d of paths) {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('pathLength', '1');
    svg.appendChild(p);
  }
  return svg;
}
VB.register('check', '.vb-check', el => {
  const input = el.querySelector('input[type="checkbox"], input[type="radio"]');
  if (!input) return { el };
  input.classList.add('vb-check-input');
  let box = el.querySelector('.vb-check-box');
  if (!box) {
    box = document.createElement('span');
    box.className = 'vb-check-box';
    input.after(box);
  }
  let label = el.querySelector('.vb-check-label');
  if (!label) {
    const loose = Array.from(el.childNodes).filter(n => n !== input && n !== box && (n.nodeType === 1 || n.textContent.trim()));
    if (loose.length) { label = document.createElement('span'); label.className = 'vb-check-label'; loose.forEach(n => label.appendChild(n)); el.appendChild(label); }
  }
  const v = variantOf(el) || (input.type === 'radio' ? 'dot' : 'check');
  if (v === 'switch-text') { box.setAttribute('data-vb-on', el.getAttribute('data-vb-on') || 'ON'); box.setAttribute('data-vb-off', el.getAttribute('data-vb-off') || 'OFF'); }
  if (!box.querySelector('svg') && CHECK_PATHS[v]) box.appendChild(svgWith(CHECK_PATHS[v], { ghost: v === 'heart' }));
  if (v === 'strike' && !box.querySelector('svg')) box.appendChild(svgWith(CHECK_PATHS.check));  // the line through the label is CSS
  return { el, input };
});

/* ----- select ----- */
const openSelects = new Set();
VB.register('select', 'select.vb-select', select => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-sel';
  select.classList.forEach(c => { if (c !== 'vb-select') wrap.classList.add(c); });
  for (const a of ['data-vb-variant', 'data-vb-search', 'style', 'title']) if (select.hasAttribute(a)) wrap.setAttribute(a, select.getAttribute(a));
  wrap.tabIndex = select.disabled ? -1 : 0;
  wrap.setAttribute('role', 'combobox');
  wrap.setAttribute('aria-expanded', 'false');
  wrap.setAttribute('aria-haspopup', 'listbox');
  const lab = select.id && document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
  if (lab) { if (!lab.id) lab.id = uid('abl'); wrap.setAttribute('aria-labelledby', lab.id); lab.addEventListener('click', e => { e.preventDefault(); wrap.focus(); }); }
  else if (select.getAttribute('aria-label')) wrap.setAttribute('aria-label', select.getAttribute('aria-label'));
  select.before(wrap);
  wrap.appendChild(select);
  select.tabIndex = -1;
  const toggle = document.createElement('div');
  toggle.className = 'vb-sel-toggle';
  toggle.innerHTML = '<span class="vb-sel-value"></span>';
  const valueEl = toggle.firstChild;
  const panel = document.createElement('div');
  panel.className = 'vb-sel-panel';
  const list = document.createElement('ul');
  list.className = 'vb-sel-list';
  list.setAttribute('role', 'listbox');
  list.id = uid('abls');
  wrap.setAttribute('aria-controls', list.id);
  let search = null;
  if (wrap.hasAttribute('data-vb-search')) {
    search = document.createElement('input');
    search.className = 'vb-sel-search';
    search.type = 'text';
    search.placeholder = wrap.getAttribute('data-vb-search') || 'Filter...';
    if (search.placeholder === '' || search.placeholder === 'true') search.placeholder = 'Filter...';
    search.setAttribute('aria-label', 'Filter options');
    panel.appendChild(search);
  }
  panel.appendChild(list);
  wrap.append(toggle, panel);
  let items = [];
  let focusIdx = -1;
  const variant = variantOf(wrap);

  function build() {
    list.textContent = '';
    items = [];
    let i = 0;
    const add = opt => {
      if (opt.value === '' && (opt.disabled || opt.hidden)) return;
      const li = document.createElement('li');
      li.className = 'vb-sel-opt';
      li.setAttribute('role', 'option');
      li.id = uid('abo');
      li.style.setProperty('--vb-i', i++);
      const color = opt.getAttribute('data-vb-color');
      if (color) {
        li.style.setProperty('--vb-tile', color);
        const sw = document.createElement('span'); sw.className = 'vb-sel-swatch'; li.appendChild(sw);
      }
      li.appendChild(document.createTextNode(opt.textContent));
      if (opt.disabled) li.classList.add('vb-is-disabled');
      li._opt = opt;
      li.addEventListener('click', () => choose(li));
      list.appendChild(li);
      items.push(li);
    };
    for (const node of select.children) {
      if (node.tagName === 'OPTGROUP') {
        const g = document.createElement('li'); g.className = 'vb-sel-group'; g.textContent = node.label; g.setAttribute('role', 'presentation');
        list.appendChild(g);
        Array.from(node.children).forEach(add);
      } else if (node.tagName === 'OPTION') add(node);
    }
    wrap.style.setProperty('--vb-n', items.length);
    if (variant === 'circular') items.forEach((li, k) => li.style.setProperty('--vb-angle', `${(360 / items.length) * k}deg`));
    if (variant === 'boxes') wrap.style.setProperty('--vb-cols', Math.min(4, Math.ceil(Math.sqrt(items.length))));
    render();
  }
  function render() {
    const opt = select.options[select.selectedIndex];
    const placeholder = opt && opt.value === '' && (opt.disabled || opt.hidden);
    valueEl.textContent = opt ? opt.textContent : '';
    valueEl.classList.toggle('vb-is-placeholder', !!placeholder);
    items.forEach(li => { const on = li._opt === opt && !placeholder; li.classList.toggle('vb-is-selected', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function choose(li) {
    if (li.classList.contains('vb-is-disabled')) return;
    select.selectedIndex = li._opt.index;
    render();
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    wrap.focus();
  }
  function visible() { return items.filter(li => !li.classList.contains('vb-is-hidden') && !li.classList.contains('vb-is-disabled')); }
  function setFocus(idx) {
    const vis = visible();
    if (!vis.length) return;
    focusIdx = (idx + vis.length) % vis.length;
    items.forEach(li => li.classList.remove('vb-is-focus'));
    const li = vis[focusIdx];
    li.classList.add('vb-is-focus');
    wrap.setAttribute('aria-activedescendant', li.id);
    li.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    if (select.disabled || wrap.classList.contains('vb-is-open')) return;
    openSelects.forEach(s => s !== api && s.close());
    wrap.classList.add('vb-is-open');
    wrap.setAttribute('aria-expanded', 'true');
    openSelects.add(api);
    const sel = visible().findIndex(li => li.classList.contains('vb-is-selected'));
    setFocus(Math.max(0, sel));
    if (search) setTimeout(() => search.focus(), 50);
    emit(wrap, 'show');
  }
  function close() {
    if (!wrap.classList.contains('vb-is-open')) return;
    wrap.classList.remove('vb-is-open');
    wrap.setAttribute('aria-expanded', 'false');
    wrap.removeAttribute('aria-activedescendant');
    openSelects.delete(api);
    if (search) { search.value = ''; items.forEach(li => li.classList.remove('vb-is-hidden')); }
    emit(wrap, 'hide');
  }
  toggle.addEventListener('click', () => (wrap.classList.contains('vb-is-open') ? close() : open()));
  panel.addEventListener('click', e => { if (e.target === panel && variant === 'overlay') close(); });
  if (search) {
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      items.forEach(li => li.classList.toggle('vb-is-hidden', !!q && !li.textContent.toLowerCase().includes(q)));
      setFocus(0);
    });
    search.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) { keys(e); } });
  }
  function keys(e) {
    const isOpen = wrap.classList.contains('vb-is-open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      if (!isOpen) { open(); return; }
      setFocus(focusIdx + d);
    } else if (e.key === 'Enter' || (e.key === ' ' && e.target === wrap)) {
      e.preventDefault();
      if (!isOpen) open(); else { const li = visible()[focusIdx]; if (li) choose(li); }
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault(); e.stopPropagation(); close(); wrap.focus();
    } else if (e.key === 'Tab') close();
    else if (e.key.length === 1 && e.target === wrap) {
      const k = e.key.toLowerCase();
      const vis = visible();
      const idx = vis.findIndex((li, n) => n > focusIdx && li.textContent.trim().toLowerCase().startsWith(k));
      const any = idx >= 0 ? idx : vis.findIndex(li => li.textContent.trim().toLowerCase().startsWith(k));
      if (any >= 0) { if (!isOpen) open(); setFocus(any); }
    }
  }
  wrap.addEventListener('keydown', e => { if (e.target === wrap) keys(e); });
  select.addEventListener('change', render);
  const api = { el: wrap, select, open, close, refresh: build, toggle: () => (wrap.classList.contains('vb-is-open') ? close() : open()) };
  build();
  return api;
});
outside.push((e, t) => openSelects.forEach(s => { if (!s.el.contains(t)) s.close(); }));
escapes.push(() => { if (!openSelects.size) return false; openSelects.forEach(s => s.close()); return true; });

/* ----- search ----- */
const openSearches = new Set();
VB.register('search', '.vb-search', el => {
  const input = el.querySelector('.vb-search-input');
  const btn = el.querySelector('.vb-search-btn');
  if (!input || !btn) return { el };
  const variant = variantOf(el);
  const open = () => {
    if (variant === 'morph') {
      const r = btn.getBoundingClientRect();
      el.style.setProperty('--vb-x', `${r.left + r.width / 2}px`);
      el.style.setProperty('--vb-y', `${r.top + r.height / 2}px`);
    }
    el.classList.add('vb-is-open');
    openSearches.add(api);
    setTimeout(() => input.focus(), variant === 'morph' ? 120 : 30);
    if (variant === 'morph') { btn.dataset.vbIcon = btn.innerHTML; btn.innerHTML = '<span class="vb-i">' + VB.icon('x') + '</span>'; }
  };
  const close = () => {
    el.classList.remove('vb-is-open');
    openSearches.delete(api);
    if (variant === 'morph' && btn.dataset.vbIcon) { btn.innerHTML = btn.dataset.vbIcon; delete btn.dataset.vbIcon; }
    if (document.activeElement === input) input.blur();
  };
  btn.addEventListener('click', e => {
    if (variant === 'pill') return;
    if (!el.classList.contains('vb-is-open')) { e.preventDefault(); open(); return; }
    if (!input.value.trim()) { e.preventDefault(); close(); }
  });
  el.addEventListener('submit', e => {
    const ev = emit(el, 'search', { query: input.value });
    if (!el.getAttribute('action') || !ev) e.preventDefault();
    if (variant === 'morph') close();
  });
  input.addEventListener('focus', () => { if (variant !== 'morph' && variant !== 'pill') { el.classList.add('vb-is-open'); openSearches.add(api); } });
  const api = { el, open, close, input };
  return api;
});
outside.push((e, t) => openSearches.forEach(s => { if (!s.el.contains(t) && !s.input.value.trim()) s.close(); }));
escapes.push(() => { if (!openSearches.size) return false; openSearches.forEach(s => s.close()); return true; });

/* ----- step form ----- */
VB.register('stepform', '.vb-stepform', form => {
  const steps = $$('.vb-step', form);
  if (!steps.length) return { el: form };
  let cur = 0;
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'vb-stepform-next';
  next.setAttribute('aria-label', 'Next question');
  next.innerHTML = `<span class="vb-i">${VB.icon('arrow-right')}</span>`;
  const nav = document.createElement('div');
  nav.className = 'vb-stepform-nav';
  nav.innerHTML = '<span class="vb-stepform-count"></span><span class="vb-stepform-progress"><i></i></span>';
  const err = document.createElement('div');
  err.className = 'vb-stepform-error';
  err.setAttribute('aria-live', 'polite');
  let msg = $('.vb-stepform-message', form);
  if (!msg) { msg = document.createElement('div'); msg.className = 'vb-stepform-message'; msg.textContent = form.getAttribute('data-vb-message') || 'Thank you, all done!'; form.appendChild(msg); }
  const list = steps[0].parentElement;
  list.after(err, nav);
  form.appendChild(next);
  form.noValidate = true;
  const field = i => steps[i].querySelector('input, textarea, select');
  function place() {
    const f = field(cur);
    if (!f) return;
    const fr = form.getBoundingClientRect(), r = f.getBoundingClientRect();
    next.style.top = `${r.top - fr.top + r.height / 2 - next.offsetHeight / 2}px`;
    next.classList.toggle('vb-is-visible', !!f.value);
  }
  function show(i) {
    steps.forEach((s, k) => { s.classList.toggle('vb-is-current', k === i); s.classList.toggle('vb-is-past', k < i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    nav.firstChild.textContent = `${i + 1} / ${steps.length}`;
    nav.querySelector('.vb-stepform-progress').style.setProperty('--vb-p', i / steps.length);
    err.textContent = '';
    cur = i;
    setTimeout(() => { place(); const f = field(i); if (f && form.contains(document.activeElement)) f.focus(); }, 60);
  }
  function advance() {
    const f = field(cur);
    if (f && !f.checkValidity()) { err.textContent = f.validationMessage; f.focus(); return; }
    if (cur < steps.length - 1) { show(cur + 1); const nf = field(cur); if (nf) setTimeout(() => nf.focus(), 80); return; }
    nav.querySelector('.vb-stepform-progress').style.setProperty('--vb-p', 1);
    form.classList.add('vb-is-complete');
    emit(form, 'complete', { data: Object.fromEntries(new FormData(form)) });
  }
  next.addEventListener('click', advance);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); advance(); } });
  form.addEventListener('input', place);
  form.addEventListener('submit', e => { e.preventDefault(); advance(); });
  show(0);
  return { el: form, next: advance, go: show, reset() { form.reset(); form.classList.remove('vb-is-complete'); show(0); } };
});
