/* variantsbootstrap.com -- the hero demo, the live gallery (drawn from the same specs as the components page),
   the real numbers (component / variant counts from the specs, file sizes measured by build.py). */
(function () {
  'use strict';
  const SITE = window.VB_SITE || {};
  const SPECS = window.VB_SPECS || [];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const spec = id => SPECS.find(s => s.id === id);
  const defaults = s => Object.fromEntries(s.params.map(p => [p.key, p.default ?? '']));
  const draw = (id, params, uid) => { const s = spec(id); return s ? s.render({ ...defaults(s), ...params }, uid || `vbs-${id}-${Math.random().toString(36).slice(2, 7)}`) : ''; };
  const variantsOf = s => { const v = s.params.find(p => p.key === 'variant'); return v ? v.options.filter(Boolean) : []; };

  /* public URLs from build.py */
  document.querySelectorAll('[data-site="version"]').forEach(n => { n.textContent = SITE.version || VB.version; });
  document.querySelectorAll('[data-site-href]').forEach(a => {
    const k = a.getAttribute('data-site-href');
    if (k === 'repo' && SITE.repo) a.href = SITE.repo;
    if (k === 'license' && SITE.repo) a.href = SITE.repo + '/blob/main/LICENSE';
  });
  $('#vbs-year').textContent = new Date().getFullYear();

  /* ---------------- hero: one button, many variants ---------------- */
  const LOOKS = [
    { variant: 'swap-up' }, { variant: 'orbit', shape: 'pill' }, { variant: 'slide', fill: 'outline' }, { variant: 'shine', fill: 'gradient' },
    { variant: 'jelly', color: 'accent', shape: 'pill' }, { variant: 'border-draw', fill: 'outline', color: 'teal' }, { variant: 'letters-drop', color: 'dark' },
    { variant: 'circle', color: 'success' }, { variant: '3d', color: 'warning' }, { variant: 'neon', fill: 'outline', color: 'info' },
    { variant: 'doors', color: 'danger' }, { variant: 'cube' }, { fill: 'neumorph', variant: 'lift' }, { variant: 'blob', color: 'accent' }
  ];
  let li = 0, paused = false, timer = null;
  function showLook() {
    const L = LOOKS[li % LOOKS.length];
    const attrs = [['class', `vb-btn vb-lg${L.color ? ' vb-' + L.color : ''}`], ['data-vb-variant', L.variant], L.fill && ['data-vb-fill', L.fill], L.shape && ['data-vb-shape', L.shape]].filter(Boolean);
    $('#vbs-demo-stage').innerHTML = `<button type="button" ${attrs.map(([k, v]) => `${k}="${v}"`).join(' ')}>Get started</button>`;
    $('#vbs-demo-code').innerHTML = `<span class="t">&lt;button</span> ${attrs.map(([k, v]) => k === 'data-vb-variant' ? `<span class="k">${k}</span>=<mark>"${esc(v)}"</mark>` : `<span class="k">${k}</span>=<span class="v">"${esc(v)}"</span>`).join(' ')}<span class="t">&gt;</span>Get started<span class="t">&lt;/button&gt;</span>`;
  }
  const run = () => { clearInterval(timer); timer = setInterval(() => { if (!paused) { li++; showLook(); } }, 2600); };
  $('#vbs-demo-pause').addEventListener('click', e => { paused = !paused; e.currentTarget.textContent = paused ? 'play' : 'pause'; });
  $('#vbs-demo-stage').addEventListener('pointerenter', () => { paused = true; });
  $('#vbs-demo-stage').addEventListener('pointerleave', () => { paused = $('#vbs-demo-pause').textContent === 'play'; });
  showLook(); run();

  /* ---------------- real numbers ---------------- */
  const families = SPECS.length;
  const variants = SPECS.reduce((n, s) => n + s.params.filter(p => p.type === 'select' && (p.key === 'variant' || p.attr === 'data-vb-fill' || p.attr === 'data-vb-shape')).reduce((m, p) => m + p.options.filter(Boolean).length, 0), 0);
  const sz = SITE.sizes || {};
  const kb = b => `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`;
  const gz = (sz['variants-bootstrap.min.css'] || {}).gzip + (sz['variants-bootstrap.min.js'] || {}).gzip;
  $('#vbs-stats').innerHTML = [
    [families, 'component families'], [variants, 'variants, fills and shapes'],
    [isNaN(gz) ? '--' : kb(gz), 'CSS + JS, minified + gzipped'], ['0', 'dependencies']
  ].map(([b, s]) => `<div class="vbs-stat"><b>${b}</b><span>${s}</span></div>`).join('');
  const rows = Object.entries(sz).map(([name, s]) => `<tr><td><code>${name}</code></td><td class="vb-cell-num">${kb(s.bytes)}</td><td class="vb-cell-num">${kb(s.gzip)}</td></tr>`).join('');
  $('#vbs-sizes tbody').innerHTML = rows || '<tr><td colspan="3">Run build.py to measure.</td></tr>';

  /* ---------------- get started snippets ---------------- */
  function code(el, text) {
    el.innerHTML = `<pre>${esc(text)}</pre><button type="button" class="vb-btn vb-xs vb-light" data-vb-fill="soft">Copy</button>`;
    el.querySelector('button').addEventListener('click', async e => {
      try { await navigator.clipboard.writeText(text); e.currentTarget.textContent = 'Copied'; } catch (_) { e.currentTarget.textContent = 'Select + copy'; }
      const b = e.currentTarget; setTimeout(() => { b.textContent = 'Copy'; }, 1400);
    });
  }
  const css = SITE.css || 'dist/variants-bootstrap.min.css', js = SITE.js || 'dist/variants-bootstrap.min.js';
  code($('[data-code="cdn"]'), `<link rel="stylesheet" href="${css}">\n<script src="${js}" defer></script>`);
  code($('[data-code="use"]'), '<button class="vb-btn vb-primary vb-lg"\n        data-vb-variant="swap-up"\n        data-vb-shape="pill">Save</button>');
  code($('[data-code="theme"]'), ':root {\n  --vb-primary: #0a7cff;\n  --vb-radius: .4rem;\n}\n<section data-vb-theme="dark">...</section>\n<button class="vb-btn" style="--vb-c:#ff5a1f">Orange</button>');
  $('[data-code="jsd"]').innerHTML = SITE.jsdelivrCss ? `<code>${esc(SITE.jsdelivrCss)}</code>` : '';

  /* ---------------- live gallery ---------------- */
  const GALLERY = [
    { id: 'buttons', label: 'Buttons', params: { text: 'Hover me' }, cols: 4, pick: ['swap-up', 'slide', 'circle', 'shine', 'jelly', 'border-draw', 'cube', 'doors', 'neon', 'letters-flip', 'orbit', 'blob'] },
    { id: 'inputs', label: 'Inputs', params: {}, cols: 3, pick: null },
    { id: 'checks', label: 'Switches', params: {}, cols: 4, pick: null },
    { id: 'nav', label: 'Menus', params: {}, cols: 2, pick: ['frame', 'lift-box', 'glide', 'bubble', 'swoop', 'corners', 'drop-pass', 'scribble'] },
    { id: 'spinners', label: 'Loaders', params: {}, cols: 4, pick: null },
    { id: 'text', label: 'Text', params: {}, cols: 2, pick: ['gradient', 'shine', 'wave', 'glitch', 'typewriter', 'highlight'] },
    { id: 'tables', label: 'Tables', params: { stack: false }, cols: 2, pick: ['ribbon', 'compare', 'newspaper', 'accent-rows'] }
  ].filter(g => spec(g.id));
  /* the tabs element is built whole here: an empty .vb-tabs in the HTML would be set up (with no tabs) before this runs */
  const host = document.createElement('div');
  host.className = 'vb-tabs vbs-gallery-tabs';
  host.id = 'vbs-gallery';
  Object.entries({ 'data-vb-variant': 'lift-box', 'data-vb-justify': 'center', 'data-vb-anim': 'up' }).forEach(([k, v]) => host.setAttribute(k, v));
  host.innerHTML = `<div class="vb-tab-nav">${GALLERY.map((g, i) => `<button class="vb-tab${i ? '' : ' vb-is-active'}"><span>${g.label}</span></button>`).join('')}</div>
    <div class="vb-tab-content">${GALLERY.map((g, i) => `<div class="vb-tab-pane${i ? '' : ' vb-is-active'}" data-g="${g.id}"></div>`).join('')}</div>`;
  function fill(pane, g) {
    const s = spec(g.id);
    const all = variantsOf(s);
    const list = (g.pick || all).filter(v => all.includes(v)).slice(0, g.cols * 3);
    pane.innerHTML = `<div class="vbs-gal-row"><span class="vbs-small">${all.length} variants of <b>${esc(s.name)}</b> -- showing ${list.length}. All of them, with every option: <a href="components/index.html#/${s.id}">${esc(s.name)} on the components page</a>.</span></div>
      <div class="vbs-gal-grid" style="--vbs-cols:${g.cols}">${list.map(v => `<div class="vbs-tile"><div class="vbs-tile-stage">${draw(g.id, { ...g.params, variant: v })}</div><div class="vbs-tile-name">data-vb-variant="${esc(v)}"</div></div>`).join('')}</div>`;
    VB.init(pane);
  }
  GALLERY.forEach((g, i) => { const pane = host.querySelectorAll('.vb-tab-pane')[i]; if (i === 0) fill(pane, g); else pane.dataset.lazy = '1'; });
  host.addEventListener('vb:tab', e => {
    const i = e.detail && e.detail.index;
    const pane = host.querySelectorAll('.vb-tab-pane')[i];
    if (pane && pane.dataset.lazy) { delete pane.dataset.lazy; fill(pane, GALLERY[i]); }
  });
  $('#vbs-gallery-host').appendChild(host);
  VB.init(host);
})();
