/* ==========================================================================
   Radio groups (.vb-radios)
     VB.get(group, 'radios').select(2)   choose an option by index (fires the input's change + vb:change)
     .index / .value                     the current choice
     .refresh()                          re-read the options after changing them (or the inputs) in code
   Event: vb:change { index, value, input } on the group.
   The travelling variants share ONE dot that the script moves between the circles:
     glide / tunnel  CSS transition of the dot's transform (tunnel also clips it to the circles)
     hop / worm      Web Animations (jumps through every circle in between / stretches and catches up)
     segment         the dot is a pill sized to the chosen option
   ========================================================================== */
const RADIO_INK = ['glide', 'tunnel', 'hop', 'worm', 'segment'];
const RADIO_SVG = { check: 'M27 52 L44 68 L74 33', draw: 'M50 5 a45 45 0 1 1 0 90 a45 45 0 1 1 0 -90' };
const reducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/* position of el's border box inside host's padding box, from layout offsets (never from an animated, transformed box) */
function offsetIn(el, host) {
  let x = 0, y = 0;
  for (let n = el; n && n !== host; n = n.offsetParent) {
    x += n.offsetLeft; y += n.offsetTop;
    const p = n.offsetParent;
    if (p && p !== host) { x += p.clientLeft; y += p.clientTop; }
  }
  return { x, y };
}

VB.register('radios', '.vb-radios', el => {
  const v = variantOf(el) || 'dot';
  if (!el.hasAttribute('role')) el.setAttribute('role', 'radiogroup');
  let items = [];
  const build = () => {
    items = $$('.vb-radio', el).map(lab => {
      const input = lab.querySelector('input[type="radio"]');
      if (!input) return null;
      input.classList.add('vb-radio-input');
      let box = lab.querySelector('.vb-radio-box');
      if (!box) {
        box = document.createElement('span');
        box.className = 'vb-radio-box';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = '<span class="vb-radio-dot"></span>';
        input.after(box);
      }
      if (!lab.querySelector('.vb-radio-label')) {
        const loose = Array.from(lab.childNodes).filter(n => n !== input && n !== box && (n.nodeType === 1 || n.textContent.trim()));
        if (loose.length) { const s = document.createElement('span'); s.className = 'vb-radio-label'; loose.forEach(n => s.appendChild(n)); lab.appendChild(s); }
      }
      if (RADIO_SVG[v] && !box.querySelector('svg')) box.appendChild(svgWith([RADIO_SVG[v]]));
      return { lab, input, box, dot: box.querySelector('.vb-radio-dot') || box };
    }).filter(Boolean);
  };
  build();

  /* the shared dot */
  const mode = RADIO_INK.includes(v) ? v : null;
  let ink = null, dot = null;
  if (mode) {
    ink = document.createElement('span');
    ink.className = 'vb-radios-ink';
    ink.setAttribute('aria-hidden', 'true');
    dot = document.createElement('i');
    dot.className = 'vb-radios-dot';
    ink.appendChild(dot);
    el.appendChild(ink);
    el.classList.add('vb-has-ink');
  }
  /* centre + dot size of an option's circle (or the option's whole box for the segment pill) */
  const geo = it => {
    if (mode === 'segment') { const o = offsetIn(it.lab, el); return { x: o.x, y: o.y, w: it.lab.offsetWidth, h: it.lab.offsetHeight }; }
    const o = offsetIn(it.box, el);
    const d = it.dot.offsetWidth || it.box.clientWidth * .45;
    return { x: o.x + it.box.offsetWidth / 2, y: o.y + it.box.offsetHeight / 2, w: d, h: d, r: it.box.clientWidth / 2 };
  };
  const at = g => `translate(${g.x - g.w / 2}px, ${g.y - g.h / 2}px)`;
  const stop = () => { if (dot && dot.getAnimations) dot.getAnimations().forEach(a => a.cancel()); };
  function place(i, jump) {
    if (!ink) return;
    if (i < 0 || !items[i]) { ink.classList.remove('vb-is-placed'); return; }
    const g = geo(items[i]);
    if (jump) dot.style.transition = 'none';
    dot.style.width = `${g.w}px`;
    dot.style.height = `${g.h}px`;
    dot.style.transformOrigin = '';
    dot.style.transform = mode === 'segment' ? `translate(${g.x}px, ${g.y}px)` : at(g);
    if (jump) { reflow(dot); dot.style.transition = ''; }
    ink.classList.add('vb-is-placed');
  }
  /* tunnel: the ink layer only shows through the inside of the circles */
  function clip() {
    if (mode !== 'tunnel' || !items.length) return;
    const d = items.map(it => { const g = geo(it), r = g.r; return `M${g.x - r} ${g.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }).join('');
    ink.style.clipPath = `path('${d}')`;
  }
  let moveTimer = 0;
  function hop(from, to) {
    const step = to > from ? 1 : -1, pts = [];
    for (let i = from; i !== to + step; i += step) pts.push(geo(items[i]));
    const n = pts.length - 1, lift = Math.max(pts[0].w * 2.4, 16), frames = [];
    const T = (p, dy, sx, sy) => `translate(${p.x - p.w / 2}px, ${p.y - p.w / 2 - dy}px) scale(${sx}, ${sy})`;
    frames.push({ transform: T(pts[0], 0, 1, 1), offset: 0, easing: 'ease-out' });
    for (let k = 1; k <= n; k++) {
      const a = pts[k - 1], b = pts[k];
      frames.push({ transform: T({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.w }, lift, .85, 1.15), offset: (k - .5) / n, easing: 'ease-in' });
      frames.push({ transform: T(b, 0, 1.3, .7), offset: (k - .16) / n, easing: 'ease-out' });
      frames.push({ transform: T(b, 0, 1, 1), offset: k / n, easing: 'ease-out' });
    }
    return dot.animate(frames, { duration: Math.min(1400, n * 300) });
  }
  function worm(a, b) {
    const d = a.w, len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const T = (p, w) => ({ transform: `translate(${p.x - d / 2}px, ${p.y - d / 2}px) rotate(${ang}deg)`, width: `${w}px` });
    dot.style.transformOrigin = `${d / 2}px 50%`;
    const anim = dot.animate([{ ...T(a, d), offset: 0, easing: 'cubic-bezier(.6, 0, .4, 1)' }, { ...T(a, len + d), offset: .5, easing: 'cubic-bezier(.6, 0, .4, 1)' }, { ...T(b, d), offset: 1 }], { duration: 620 });
    anim.onfinish = () => { dot.style.transformOrigin = ''; };
    return anim;
  }
  function go(next, prev) {
    if (!ink) return;
    stop();
    if (next < 0 || prev < 0 || !ink.classList.contains('vb-is-placed') || reducedMotion()) { place(next, true); return; }
    const a = geo(items[prev]), b = geo(items[next]);
    if ((mode === 'hop' || mode === 'worm') && dot.animate) {
      place(next, true);                                    // the end state; the animation plays over it
      if (mode === 'hop') hop(prev, next); else worm(a, b);
      return;
    }
    ink.classList.add('vb-is-moving');
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => ink.classList.remove('vb-is-moving'), 420);
    place(next, false);
  }

  /* selection bookkeeping + the enter / leave classes */
  let cur = items.findIndex(it => it.input.checked);
  let flagTimer = 0;
  const mark = () => items.forEach((it, i) => it.lab.classList.toggle('vb-is-checked', i === cur));
  mark();
  function sync(fire) {
    const next = items.findIndex(it => it.input.checked);
    if (next === cur) { mark(); return; }
    const prev = cur;
    cur = next;
    mark();
    items.forEach(it => it.lab.classList.remove('vb-is-picked', 'vb-was-checked'));
    reflow(el);
    if (prev >= 0 && items[prev]) items[prev].lab.classList.add('vb-was-checked');
    if (next >= 0) items[next].lab.classList.add('vb-is-picked');
    clearTimeout(flagTimer);
    flagTimer = setTimeout(() => items.forEach(it => it.lab.classList.remove('vb-is-picked', 'vb-was-checked')), 1500);
    go(next, prev);
    if (fire) emit(el, 'change', { index: next, value: next >= 0 ? items[next].input.value : null, input: next >= 0 ? items[next].input : null });
  }
  el.addEventListener('change', e => { if (e.target && e.target.classList && e.target.classList.contains('vb-radio-input')) sync(true); });
  const form = el.closest('form');
  if (form) form.addEventListener('reset', () => setTimeout(() => sync(true)));
  const relayout = () => {
    if (mode === 'segment') el.classList.toggle('vb-is-wrapped', items.some(it => it.lab.offsetTop !== items[0].lab.offsetTop));
    clip(); stop(); place(cur, true);
  };
  requestAnimationFrame(relayout);
  if (window.ResizeObserver && ink) new ResizeObserver(relayout).observe(el);
  if (ink && document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  return {
    el,
    get index() { return cur; },
    get value() { return cur >= 0 ? items[cur].input.value : null; },
    select(i) {
      const it = items[i];
      if (!it || it.input.disabled) return;
      it.input.checked = true;
      it.input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    refresh() { build(); sync(false); mark(); relayout(); }
  };
});
