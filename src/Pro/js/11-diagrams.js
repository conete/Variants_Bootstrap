/* ==========================================================================
   Diagrams & canvas: one node-and-edge engine (dependency graph / PERT, workflow builder, org chart, mind map, ER
   diagram, customer journey) on one pan / zoom surface, shared with the infinite canvas and the whiteboard.
   ========================================================================== */

/* ----- pan & zoom: drag the background to pan, Ctrl / Cmd + wheel (or pinch) to zoom around the pointer; wheel pans
   when wheelPan is on. Returns { fit(box), zoomBy(f, x, y), toWorld(clientX, clientY), get k } ----- */
function panZoom(view, world, { wheelPan = false, min = .2, max = 3, onChange } = {}) {
  const st = { x: 0, y: 0, k: 1 };
  const apply = () => { world.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.k})`; if (onChange) onChange(st); };
  const zoomBy = (f, cx, cy) => {
    const r = view.getBoundingClientRect(); cx = cx ?? r.left + r.width / 2; cy = cy ?? r.top + r.height / 2;
    const k = clamp(st.k * f, min, max), px = cx - r.left, py = cy - r.top;
    st.x = px - (px - st.x) * k / st.k; st.y = py - (py - st.y) * k / st.k; st.k = k; apply();
  };
  view.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0025), e.clientX, e.clientY); }
    else if (wheelPan) { e.preventDefault(); st.x -= e.deltaX; st.y -= e.deltaY; apply(); }
  }, { passive: false });
  pdrag(view, { start(e) { if (e.target.closest('.vb-node, .vb-canvas-item, .vb-dg-tools, .vb-wb-obj, .vb-wb-note, button, input, [contenteditable="true"], .vb-no-pan') || view.__vbTool) return false; view.classList.add('vb-is-panning'); return { x: st.x, y: st.y }; }, move(e, s, dx, dy) { st.x = s.x + dx; st.y = s.y + dy; apply(); }, end() { view.classList.remove('vb-is-panning'); } });
  return {
    st, apply, zoomBy,
    fit(b, pad = 30) { const w = view.clientWidth, h = view.clientHeight; if (!b || !b.w || !w) return; st.k = clamp(Math.min((w - pad * 2) / b.w, (h - pad * 2) / b.h, 1.1), min, max); st.x = (w - b.w * st.k) / 2 - b.x * st.k; st.y = (h - b.h * st.k) / 2 - b.y * st.k; apply(); },
    toWorld(cx, cy) { const r = view.getBoundingClientRect(); return [(cx - r.left - st.x) / st.k, (cy - r.top - st.y) / st.k]; },
    get k() { return st.k; }
  };
}
const zoomTools = (extra = '') => `<div class="vb-dg-tools">${extra}<button type="button" data-z="in" aria-label="Zoom in">${icon('zoom-in')}</button><span class="vb-dg-pct">100%</span><button type="button" data-z="out" aria-label="Zoom out">${icon('zoom-out')}</button><button type="button" data-z="fit" aria-label="Fit">${icon('maximize')}</button></div>`;

/* ----- diagram: <div class="vb-diagram" data-vb-layout="layered | tree | radial | free"><div class="vb-node" data-vb-id="a" data-vb-to="b,c:yes">…
   data-vb-direction right | down, data-vb-edges curve | elbow | straight, data-vb-flow (marching edges), data-vb-critical
   (PERT: data-vb-duration on the nodes, the critical path in red, early / late times), data-vb-edit (drag from a node's
   port to another node to connect, the palette to add, Delete removes, double-click renames), collapsible branches
   on tree / radial. vb:select, vb:connect, vb:add, vb:change ----- */
const NODE_ICON = { start: 'play2', end: 'flag', task: 'check-circle', decision: 'split', email: 'mail', wait: 'hourglass', sms: 'chat', webhook: 'zap', goal: 'target', table: 'table', person: 'user', branch: 'branch', delay: 'clock2' };
VB.register('diagram', '.vb-diagram', el => {
  const did = uid('dg');
  const layout = () => el.getAttribute('data-vb-layout') || 'layered', dir = () => el.getAttribute('data-vb-direction') || (layout() === 'tree' ? 'down' : 'right');
  const edgeStyle = () => el.getAttribute('data-vb-edges') || (layout() === 'tree' ? 'elbow' : layout() === 'radial' ? 'straight' : 'curve');
  const edit = el.hasAttribute('data-vb-edit');
  const srcNodes = [...el.querySelectorAll(':scope > .vb-node')];
  const palette = (el.getAttribute('data-vb-palette') || '').split(',').map(s => s.trim()).filter(Boolean);
  el.innerHTML = `${palette.length ? `<div class="vb-dg-palette vb-no-pan"><b>Add</b>${palette.map(t => `<button type="button" class="vb-dg-pal" data-type="${escH(t)}">${icon(NODE_ICON[t] || 'square')}<span>${escH(t)}</span></button>`).join('')}</div>` : ''}<div class="vb-dg-view"><div class="vb-dg-world"><svg class="vb-dg-edges"><defs><marker id="${did}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs><g></g></svg></div></div>${zoomTools()}`;
  const view = el.querySelector('.vb-dg-view'), world = el.querySelector('.vb-dg-world'), svg = el.querySelector('.vb-dg-edges'), g = svg.querySelector('g');
  const pz = panZoom(view, world, { onChange: s => { el.querySelector('.vb-dg-pct').textContent = `${Math.round(s.k * 100)}%`; } });
  const nodes = new Map(); let edges = [], selected = null;
  const add = (n, i) => {
    const id = n.getAttribute('data-vb-id') || `n${i}`; n.setAttribute('data-vb-id', id); n.tabIndex = 0;
    const type = n.getAttribute('data-vb-type');
    if (type && NODE_ICON[type] && !n.querySelector(':scope > .vb-node-icon')) n.insertAdjacentHTML('afterbegin', `<span class="vb-node-icon">${icon(NODE_ICON[type])}</span>`);
    if (n.getAttribute('data-vb-color')) n.style.setProperty('--vb-node', n.getAttribute('data-vb-color'));
    if (edit && !n.querySelector('.vb-node-port')) n.insertAdjacentHTML('beforeend', '<span class="vb-node-port" title="Drag to connect"></span>');
    world.appendChild(n);
    nodes.set(id, { id, el: n, x: +n.getAttribute('data-vb-x') || 0, y: +n.getAttribute('data-vb-y') || 0, fixed: n.hasAttribute('data-vb-x'), i });
  };
  srcNodes.forEach(add);
  const readEdges = () => { edges = []; nodes.forEach(n => (n.el.getAttribute('data-vb-to') || '').split(',').map(s => s.trim()).filter(Boolean).forEach(t => { const [to, ...lab] = t.split(':'); if (nodes.has(to)) edges.push({ from: n.id, to, label: lab.join(':') }); })); };
  readEdges();
  const collapsed = new Set();
  const kidsOf = id => edges.filter(e => e.from === id).map(e => e.to);
  const hiddenSet = () => { const h = new Set(); const hide = id => kidsOf(id).forEach(k => { if (!h.has(k)) { h.add(k); hide(k); } }); collapsed.forEach(hide); return h; };
  /* ---- layouts ---- */
  function place(animate) {
    const hidden = /^(tree|radial)$/.test(layout()) ? hiddenSet() : new Set();
    const vis = [...nodes.values()].filter(n => !hidden.has(n.id));
    nodes.forEach(n => { n.el.classList.toggle('vb-is-hidden', hidden.has(n.id)); n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; });
    const ins = id => edges.filter(e => e.to === id && !hidden.has(e.from)).map(e => e.from);
    const roots = vis.filter(n => !ins(n.id).length);
    const L = layout(), GX = +el.getAttribute('data-vb-gap') || 56, GY = 26;
    if (L === 'layered') {
      const lvl = new Map(), seen = new Set();
      const depth = id => { if (lvl.has(id)) return lvl.get(id); if (seen.has(id)) return 0; seen.add(id); const p = ins(id); const d = p.length ? 1 + Math.max(...p.map(depth)) : 0; lvl.set(id, d); return d; };
      vis.forEach(n => depth(n.id));
      const layers = []; vis.forEach(n => { (layers[lvl.get(n.id)] = layers[lvl.get(n.id)] || []).push(n); });
      for (let pass = 0; pass < 2; pass++) layers.forEach((ly, d) => { if (!d) return; const pos = new Map(layers[d - 1].map((n, i) => [n.id, i])); ly.forEach(n => { const p = ins(n.id).filter(x => pos.has(x)).map(x => pos.get(x)); n.bc = p.length ? p.reduce((a, b) => a + b, 0) / p.length : n.i; }); ly.sort((a, b) => a.bc - b.bc); });
      const down = dir() === 'down';
      const across = layers.map(ly => Math.max(...ly.map(n => (down ? n.h : n.w)))), along = layers.map(ly => ly.reduce((a, n) => a + (down ? n.w : n.h), 0) + GY * (ly.length - 1)), big = Math.max(...along);
      let off = 0;
      layers.forEach((ly, d) => { let p = (big - along[d]) / 2; ly.forEach(n => { if (!n.fixed) { if (down) { n.x = p; n.y = off + (across[d] - n.h) / 2; } else { n.x = off + (across[d] - n.w) / 2; n.y = p; } } p += (down ? n.w : n.h) + GY; }); off += across[d] + GX; });
    } else if (L === 'tree') {
      const kids = id => kidsOf(id).filter(k => !hidden.has(k)), done = new Set(), down = dir() !== 'right';
      const widthOf = n => { if (done.has(n.id)) return 0; done.add(n.id); const ks = kids(n.id).map(k => nodes.get(k)); n.ks = ks; const s = ks.reduce((a, k) => a + widthOf(k), 0) + GY * Math.max(0, ks.length - 1); n.sw = Math.max(down ? n.w : n.h, s); return n.sw; };
      const maxH = Math.max(...vis.map(n => (down ? n.h : n.w)));
      const put = (n, from, d) => { const own = down ? n.w : n.h; if (!n.fixed) { if (down) { n.x = from + (n.sw - own) / 2; n.y = d * (maxH + GX); } else { n.y = from + (n.sw - own) / 2; n.x = d * (maxH + GX * 1.5); } } let p = from + (n.sw - (n.ks.reduce((a, k) => a + k.sw, 0) + GY * Math.max(0, n.ks.length - 1))) / 2; n.ks.forEach(k => { put(k, p, d + 1); p += k.sw + GY; }); };
      let start = 0; roots.forEach(r => { widthOf(r); put(r, start, 0); start += r.sw + GX; });
    } else if (L === 'radial') {
      const root = roots[0]; if (root) {
        const kids = id => kidsOf(id).filter(k => !hidden.has(k)), seen = new Set();
        const leaves = id => { seen.add(id); const ks = kids(id).filter(k => !seen.has(k)); return ks.length ? ks.reduce((a, k) => a + leaves(k), 0) : 1; };
        const R = Math.max(...vis.map(n => Math.hypot(n.w, n.h))) * .75 + 60;
        root.x = -root.w / 2; root.y = -root.h / 2;
        const put = (id, a0, a1, d) => { const ks = kids(id); const tot = ks.reduce((a, k) => a + (nodes.get(k).lv = leaves(k)), 0) || 1; let a = a0; seen.clear(); ks.forEach(k => { const n = nodes.get(k), span = (a1 - a0) * n.lv / tot, m = a + span / 2, r = R * d; if (!n.fixed) { n.x = Math.cos(m) * r * 1.25 - n.w / 2; n.y = Math.sin(m) * r - n.h / 2; } put(k, a, a + span, d + 1); a += span; }); };
        seen.clear(); put(root.id, -Math.PI / 2, Math.PI * 1.5, 1);
      }
    } else vis.forEach((n, i) => { if (!n.fixed && !n.placed) { n.x = (i % 4) * 220; n.y = Math.floor(i / 4) * 140; } });
    vis.forEach(n => { n.placed = true; n.el.style.transition = animate ? '' : 'none'; n.el.style.left = `${n.x}px`; n.el.style.top = `${n.y}px`; });
    if (!animate) requestAnimationFrame(() => vis.forEach(n => { n.el.style.transition = ''; }));
    if (el.hasAttribute('data-vb-critical')) pert(vis);
    togglers();
    drawEdges();
  }
  /* PERT: early start / finish forward, late backward, zero slack = critical */
  function pert(vis) {
    const dur = n => +n.el.getAttribute('data-vb-duration') || 0, order = [], seen = new Set();
    const visit = n => { if (seen.has(n.id)) return; seen.add(n.id); edges.filter(e => e.to === n.id).forEach(e => visit(nodes.get(e.from))); order.push(n); };
    vis.forEach(visit);
    order.forEach(n => { n.es = Math.max(0, ...edges.filter(e => e.to === n.id).map(e => nodes.get(e.from).ef)); n.ef = n.es + dur(n); });
    const end = Math.max(...order.map(n => n.ef));
    [...order].reverse().forEach(n => { const out = edges.filter(e => e.from === n.id).map(e => nodes.get(e.to).ls); n.lf = out.length ? Math.min(...out) : end; n.ls = n.lf - dur(n); });
    order.forEach(n => {
      const slack = n.ls - n.es; n.crit = slack === 0;
      n.el.classList.toggle('vb-is-critical', n.crit);
      let t = n.el.querySelector('.vb-node-pert'); if (!t) { n.el.insertAdjacentHTML('beforeend', '<span class="vb-node-pert"></span>'); t = n.el.querySelector('.vb-node-pert'); }
      t.innerHTML = `<i>ES ${n.es}</i><i>${dur(n)}d</i><i>EF ${n.ef}</i><i class="vb-is-slack">slack ${slack}</i>`;
    });
    edges.forEach(e => { e.crit = nodes.get(e.from).crit && nodes.get(e.to).crit && nodes.get(e.to).es === nodes.get(e.from).ef; });
    emit(el, 'pert', { length: end, critical: order.filter(n => n.crit).map(n => n.id) });
  }
  /* collapse toggles on nodes with children (tree, radial) */
  function togglers() {
    nodes.forEach(n => {
      let t = n.el.querySelector(':scope > .vb-node-toggle'); const k = kidsOf(n.id).length;
      if (!/^(tree|radial)$/.test(layout()) || !k) { if (t) t.remove(); return; }
      if (!t) { n.el.insertAdjacentHTML('beforeend', '<button type="button" class="vb-node-toggle"></button>'); t = n.el.querySelector(':scope > .vb-node-toggle'); }
      t.textContent = collapsed.has(n.id) ? `+${k}` : '−'; t.setAttribute('aria-label', collapsed.has(n.id) ? 'Expand' : 'Collapse');
    });
  }
  /* ---- edges ---- */
  const side = (n, toward) => { const cx = n.x + n.w / 2, cy = n.y + n.h / 2; return { cx, cy, r: [n.x + n.w, cy], l: [n.x, cy], b: [cx, n.y + n.h], t: [cx, n.y] }; };
  function edgePath(a, b) {
    const A = side(a), B = side(b), st = edgeStyle(), down = layout() === 'tree' ? dir() !== 'right' : dir() === 'down';
    if (st === 'straight') { const ang = Math.atan2(B.cy - A.cy, B.cx - A.cx); const trim = (n, s) => { const hw = n.w / 2 + 4, hh = n.h / 2 + 4, t = Math.min(hw / Math.abs(Math.cos(ang) || 1e-9), hh / Math.abs(Math.sin(ang) || 1e-9)); return s * t; }; const p0 = [A.cx + Math.cos(ang) * trim(a, 1), A.cy + Math.sin(ang) * trim(a, 1)], p1 = [B.cx - Math.cos(ang) * trim(b, 1), B.cy - Math.sin(ang) * trim(b, 1)]; return [`M${p0}L${p1}`, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; }
    const [p0, p1] = down ? [A.b, B.t] : (B.cx >= A.cx ? [A.r, B.l] : [A.l, B.r]);
    if (st === 'elbow') { if (down) { const ym = (p0[1] + p1[1]) / 2; return [`M${p0}V${ym}H${p1[0]}V${p1[1] - 2}`, (p0[0] + p1[0]) / 2, ym]; } const xm = (p0[0] + p1[0]) / 2; return [`M${p0}H${xm}V${p1[1]}H${p1[0] - 2}`, xm, (p0[1] + p1[1]) / 2]; }
    const d = down ? Math.max(30, (p1[1] - p0[1]) / 2) : Math.max(30, Math.abs(p1[0] - p0[0]) / 2) * Math.sign(p1[0] - p0[0] || 1);
    return [down ? `M${p0}C${p0[0]} ${p0[1] + d} ${p1[0]} ${p1[1] - d} ${p1}` : `M${p0}C${p0[0] + d} ${p0[1]} ${p1[0] - d} ${p1[1]} ${p1}`, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
  }
  function bounds() { const vis = [...nodes.values()].filter(n => !n.el.classList.contains('vb-is-hidden')); if (!vis.length) return null; const x0 = Math.min(...vis.map(n => n.x)), y0 = Math.min(...vis.map(n => n.y)), x1 = Math.max(...vis.map(n => n.x + n.w)), y1 = Math.max(...vis.map(n => n.y + n.h)); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  function drawEdges() {
    const b = bounds() || { x: 0, y: 0, w: 10, h: 10 }, pad = 400;
    Object.assign(svg.style, { left: `${b.x - pad}px`, top: `${b.y - pad}px` }); svg.setAttribute('width', b.w + pad * 2); svg.setAttribute('height', b.h + pad * 2); svg.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`);
    g.innerHTML = edges.filter(e => !nodes.get(e.from).el.classList.contains('vb-is-hidden') && !nodes.get(e.to).el.classList.contains('vb-is-hidden')).map((e, i) => {
      const [d, mx, my] = edgePath(nodes.get(e.from), nodes.get(e.to));
      return `<g class="vb-dg-edge${e.crit ? ' vb-is-critical' : ''}${selected === e ? ' vb-is-selected' : ''}" data-e="${edges.indexOf(e)}" style="--d:${i * 40}ms"><path class="vb-dg-hit" d="${d}"/><path class="vb-dg-line" d="${d}" marker-end="url(#${did}a)"/>${e.label ? `<text x="${mx}" y="${my + 4}" text-anchor="middle">${escH(e.label)}</text>` : ''}</g>`;
    }).join('');
  }
  /* ---- interaction ---- */
  const fit = () => pz.fit(bounds());
  el.querySelector('.vb-dg-tools').addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return; const k = z.getAttribute('data-z'); if (k === 'fit') fit(); else pz.zoomBy(k === 'in' ? 1.25 : .8); });
  pdrag(world, {
    selector: '.vb-node',
    start(e, n) { if (e.target.closest('.vb-node-port, .vb-node-toggle, [contenteditable="true"]') || el.hasAttribute('data-vb-locked')) return false; const m = nodes.get(n.getAttribute('data-vb-id')); return { m, x: m.x, y: m.y }; },
    move(e, s, dx, dy) { s.m.x = s.x + dx / pz.k; s.m.y = s.y + dy / pz.k; s.m.fixed = true; s.m.el.style.transition = 'none'; s.m.el.style.left = `${s.m.x}px`; s.m.el.style.top = `${s.m.y}px`; s.m.el.classList.add('vb-is-moving'); drawEdges(); },
    end(e, s, moved) { s.m.el.classList.remove('vb-is-moving'); s.m.el.style.transition = ''; if (moved) emit(el, 'change', { node: s.m.id, x: s.m.x, y: s.m.y }); }
  });
  world.addEventListener('click', e => {
    const t = e.target.closest('.vb-node-toggle');
    if (t) { const id = t.closest('.vb-node').getAttribute('data-vb-id'); if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id); nodes.forEach(n => { if (!n.el.hasAttribute('data-vb-x')) n.fixed = false; }); place(true); return; }
    const n = e.target.closest('.vb-node'), ed = e.target.closest('.vb-dg-edge');
    world.querySelectorAll('.vb-node.vb-is-selected').forEach(x => x.classList.remove('vb-is-selected'));
    selected = n ? nodes.get(n.getAttribute('data-vb-id')) : ed ? edges[+ed.getAttribute('data-e')] : null;
    if (n) { n.classList.add('vb-is-selected'); emit(el, 'select', { node: n.getAttribute('data-vb-id') }); }
    drawEdges();
  });
  if (edit) {
    /* connect: drag from a port to another node */
    let temp = null;
    pdrag(world, {
      selector: '.vb-node-port', threshold: 2,
      start(e, port) { const n = nodes.get(port.closest('.vb-node').getAttribute('data-vb-id')); temp = document.createElementNS(SVG_NS, 'path'); temp.setAttribute('class', 'vb-dg-temp'); g.appendChild(temp); return { n }; },
      move(e, s) { const [x, y] = pz.toWorld(e.clientX, e.clientY), a = side(s.n).r; temp.setAttribute('d', `M${a}C${a[0] + 60} ${a[1]} ${x - 60} ${y} ${x} ${y}`); const over = document.elementFromPoint(e.clientX, e.clientY); world.querySelectorAll('.vb-is-drop').forEach(x2 => x2.classList.remove('vb-is-drop')); const t = over && over.closest && over.closest('.vb-node'); if (t && t !== s.n.el) t.classList.add('vb-is-drop'); },
      end(e, s) { temp.remove(); const t = world.querySelector('.vb-is-drop'); if (t) { t.classList.remove('vb-is-drop'); const to = t.getAttribute('data-vb-id'); if (!edges.some(x => x.from === s.n.id && x.to === to)) { const cur = s.n.el.getAttribute('data-vb-to'); s.n.el.setAttribute('data-vb-to', cur ? `${cur},${to}` : to); readEdges(); drawEdges(); emit(el, 'connect', { from: s.n.id, to }); } } }
    });
    /* add from the palette: drag a type onto the canvas (or click it) */
    const create = (type, x, y) => { const n = document.createElement('div'); n.className = 'vb-node vb-is-new'; n.setAttribute('data-vb-type', type); n.setAttribute('data-vb-id', uid('nd')); n.innerHTML = `${type[0].toUpperCase()}${type.slice(1)}<small>New step</small>`; n.setAttribute('data-vb-x', Math.round(x)); n.setAttribute('data-vb-y', Math.round(y)); add(n, nodes.size); const m = nodes.get(n.getAttribute('data-vb-id')); m.w = n.offsetWidth; m.h = n.offsetHeight; n.style.left = `${m.x}px`; n.style.top = `${m.y}px`; m.placed = true; drawEdges(); emit(el, 'add', { node: m.id, type }); };
    pdrag(el, {
      selector: '.vb-dg-pal',
      start(e, b) { const gh = b.cloneNode(true); gh.className = 'vb-dg-pal vb-drag-ghost'; layerRoot(el).appendChild(gh); return { type: b.getAttribute('data-type'), gh }; },
      move(e, s) { s.gh.style.transform = `translate(${e.clientX - 20}px, ${e.clientY - 16}px)`; },
      end(e, s, moved) { s.gh.remove(); const r = view.getBoundingClientRect(); if (!moved) { const b = bounds() || { x: 0, y: 0, w: 0 }; create(s.type, b.x + b.w + 60, b.y); fit(); return; } if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { const [x, y] = pz.toWorld(e.clientX, e.clientY); create(s.type, x - 70, y - 24); } }
    });
    world.addEventListener('dblclick', e => { const n = e.target.closest('.vb-node'); if (!n) return; const tn = [...n.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()); if (!tn) return; const sp = document.createElement('span'); sp.contentEditable = 'true'; sp.textContent = tn.textContent; tn.replaceWith(sp); sp.focus(); const done = () => { sp.replaceWith(document.createTextNode(sp.textContent)); emit(el, 'change', { node: n.getAttribute('data-vb-id'), label: n.textContent }); }; sp.addEventListener('blur', done, { once: true }); sp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); sp.blur(); } }); });
    el.addEventListener('keydown', e => {
      if ((e.key !== 'Delete' && e.key !== 'Backspace') || e.target.isContentEditable || !selected) return;
      e.preventDefault();
      if (selected.el) { const id = selected.id; selected.el.remove(); nodes.delete(id); nodes.forEach(n => { const v = (n.el.getAttribute('data-vb-to') || '').split(',').filter(t => t && t.split(':')[0] !== id); n.el.setAttribute('data-vb-to', v.join(',')); }); emit(el, 'remove', { node: id }); }
      else { const n = nodes.get(selected.from); n.el.setAttribute('data-vb-to', (n.el.getAttribute('data-vb-to') || '').split(',').filter(t => t.split(':')[0] !== selected.to).join(',')); emit(el, 'remove', { edge: [selected.from, selected.to] }); }
      selected = null; readEdges(); drawEdges();
    });
  }
  const go = () => { place(false); fit(); };
  if (el.offsetWidth) requestAnimationFrame(go); else { const ro = new ResizeObserver(() => { if (el.offsetWidth) { ro.disconnect(); go(); } }); ro.observe(el); }
  return { el, relayout: () => { nodes.forEach(n => { if (!n.el.hasAttribute('data-vb-x')) n.fixed = false; }); place(true); }, fit, collapse: id => { collapsed.add(id); place(true); }, expand: id => { collapsed.delete(id); place(true); }, get edges() { return edges.map(e => ({ ...e })); }, get nodes() { return [...nodes.values()].map(n => ({ id: n.id, x: n.x, y: n.y })); } };
});

/* ----- infinite canvas: <div class="vb-canvas"><div class="vb-canvas-item" data-vb-x="40" data-vb-y="60">…</div>
   pan (drag the background, or the wheel), zoom (Ctrl / Cmd + wheel, the buttons), drag the items, a dot grid that
   follows the zoom, a minimap you can click and drag. vb:move ----- */
function canvasBase(el, extraTools = '', boxFn = null) {
  const items = [...el.querySelectorAll(':scope > .vb-canvas-item')];
  el.innerHTML = `<div class="vb-dg-view vb-canvas-view"><div class="vb-dg-world"></div></div>${zoomTools(extraTools)}<div class="vb-canvas-map vb-no-pan"><svg></svg></div>`;
  const view = el.querySelector('.vb-dg-view'), world = el.querySelector('.vb-dg-world'), map = el.querySelector('.vb-canvas-map svg');
  items.forEach(it => { world.appendChild(it); it.style.left = `${+it.getAttribute('data-vb-x') || 0}px`; it.style.top = `${+it.getAttribute('data-vb-y') || 0}px`; if (it.getAttribute('data-vb-w')) it.style.width = `${it.getAttribute('data-vb-w')}px`; });
  let mm = null;
  const pz = panZoom(view, world, { wheelPan: true, onChange: s => { view.style.setProperty('--vb-gs', `${24 * s.k}px`); view.style.backgroundPosition = `${s.x}px ${s.y}px`; el.querySelector('.vb-dg-pct').textContent = `${Math.round(s.k * 100)}%`; drawMap(); } });
  const box = () => { if (boxFn) return boxFn(); const its = [...world.querySelectorAll('.vb-canvas-item, .vb-wb-obj, .vb-wb-note')]; if (!its.length) return { x: 0, y: 0, w: 400, h: 300 }; const rs = its.map(i => ({ x: i.offsetLeft || 0, y: i.offsetTop || 0, w: i.offsetWidth || 0, h: i.offsetHeight || 0, i })); const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)); return { x: x0, y: y0, w: Math.max(...rs.map(r => r.x + r.w)) - x0, h: Math.max(...rs.map(r => r.y + r.h)) - y0, rs }; };
  function drawMap() {
    const b = box(), s = pz.st, vw = view.clientWidth / s.k, vh = view.clientHeight / s.k, vx = -s.x / s.k, vy = -s.y / s.k;
    const x0 = Math.min(b.x, vx) - 40, y0 = Math.min(b.y, vy) - 40, x1 = Math.max(b.x + b.w, vx + vw) + 40, y1 = Math.max(b.y + b.h, vy + vh) + 40;
    mm = { x0, y0, w: x1 - x0, h: y1 - y0 };
    map.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    map.innerHTML = (b.rs || []).map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6"/>`).join('') + `<rect class="vb-canvas-vp" x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="4"/>`;
  }
  pdrag(map.parentElement, { threshold: 0, start: () => ({}), move(e) { if (!mm) return; const r = map.getBoundingClientRect(), sc = Math.max(mm.w / r.width, mm.h / r.height), cx = mm.x0 + (e.clientX - r.left) * sc, cy = mm.y0 + (e.clientY - r.top) * sc; pz.st.x = view.clientWidth / 2 - cx * pz.st.k; pz.st.y = view.clientHeight / 2 - cy * pz.st.k; pz.apply(); } });
  el.querySelector('.vb-dg-tools').addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return; const k = z.getAttribute('data-z'); if (k === 'fit') pz.fit(box()); else pz.zoomBy(k === 'in' ? 1.25 : .8); });
  const start = () => { pz.fit(box(), 60); drawMap(); };
  if (el.offsetWidth) requestAnimationFrame(start); else { const ro = new ResizeObserver(() => { if (el.offsetWidth) { ro.disconnect(); start(); } }); ro.observe(el); }
  return { view, world, pz, drawMap, box };
}
VB.register('canvas', '.vb-canvas', el => {
  const c = canvasBase(el);
  pdrag(c.world, {
    selector: '.vb-canvas-item',
    start(e, it) { if (e.target.closest('input, textarea, button, a, [contenteditable="true"]')) return false; c.world.querySelectorAll('.vb-is-selected').forEach(x => x.classList.remove('vb-is-selected')); it.classList.add('vb-is-selected'); it.parentNode.appendChild(it); return { it, x: it.offsetLeft, y: it.offsetTop }; },
    move(e, s, dx, dy) { s.it.classList.add('vb-is-moving'); s.it.style.left = `${s.x + dx / c.pz.k}px`; s.it.style.top = `${s.y + dy / c.pz.k}px`; c.drawMap(); },
    end(e, s, moved) { s.it.classList.remove('vb-is-moving'); if (moved) emit(el, 'move', { item: s.it, x: s.it.offsetLeft, y: s.it.offsetTop }); }
  });
  return { el, fit: () => c.pz.fit(c.box()), zoom: f => c.pz.zoomBy(f) };
});

/* ----- whiteboard: the canvas with tools -- select / move, pen, rectangle, ellipse, arrow, text, sticky note, eraser;
   colours, undo / redo (Ctrl+Z / Ctrl+Y), Delete, clear, export as SVG. .objects gets / .load(objects) sets the
   board; vb:change on every edit ----- */
const WB_COLORS = ['#1f2937', '#4f46e5', '#db2777', '#059669', '#f59e0b', '#0ea5e9'];
const NOTE_COLORS = ['#fef08a', '#bbf7d0', '#fbcfe8', '#bfdbfe', '#fed7aa'];
VB.register('whiteboard', '.vb-whiteboard', el => {
  let init = []; try { init = JSON.parse(el.getAttribute('data-vb-board') || '[]'); } catch (_) { /* empty board */ }
  const tools = [['select', 'move', 'Select (V)'], ['pen', 'pen', 'Pen (P)'], ['rect', 'square', 'Rectangle (R)'], ['ellipse', 'circle', 'Ellipse (O)'], ['arrow', 'arrow', 'Arrow (A)'], ['text', 'type', 'Text (T)'], ['note', 'sticky', 'Sticky note (N)'], ['eraser', 'eraser', 'Eraser (E)']];
  const bar = `<div class="vb-wb-bar vb-no-pan">${tools.map(([t, ic, lab], i) => `<button type="button" data-tool="${t}" title="${lab}" aria-label="${lab}"${i === 1 ? ' class="vb-is-on"' : ''}>${icon(ic)}</button>`).join('')}<span class="vb-wb-sep"></span>${WB_COLORS.map((c, i) => `<button type="button" class="vb-wb-color${i === 1 ? ' vb-is-on' : ''}" data-color="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}<span class="vb-wb-sep"></span><button type="button" data-act="undo" title="Undo">${icon('undo')}</button><button type="button" data-act="redo" title="Redo">${icon('redo')}</button><button type="button" data-act="clear" title="Clear">${icon('trash')}</button><button type="button" data-act="svg" title="Export SVG">${icon('download')}</button></div>`;
  let objs = [];
  const objBox = () => { const pts = []; objs.forEach(o => { if (o.p) pts.push(...o.p); if (o.x !== undefined) pts.push([o.x, o.y]); if (o.x2 !== undefined) pts.push([o.x2, o.y2]); if (/^(note|text)$/.test(o.t)) pts.push([o.x + 170, o.y + (o.t === 'note' ? 130 : 34)]); }); if (!pts.length) return { x: 0, y: 0, w: 600, h: 360, rs: [] }; const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, rs: objs.map(o => { const q = o.p || [[o.x, o.y], [o.x2 ?? o.x + 170, o.y2 ?? o.y + 100]]; const qx = q.map(v => v[0]), qy = q.map(v => v[1]); return { x: Math.min(...qx), y: Math.min(...qy), w: Math.max(...qx) - Math.min(...qx) || 4, h: Math.max(...qy) - Math.min(...qy) || 4 }; }) }; };
  const c = canvasBase(el, '', objBox);
  el.insertAdjacentHTML('afterbegin', bar);
  c.world.insertAdjacentHTML('afterbegin', `<svg class="vb-wb-svg" width="1" height="1"><defs><marker id="${el.id || 'wb'}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs><g></g></svg>`);
  const svg = c.world.querySelector('.vb-wb-svg'), g = svg.querySelector('g'), mid = `${el.id || 'wb'}-ah`;
  objs = init; let tool = 'pen', color = WB_COLORS[1], sel = null, past = [], future = [], nid = 1;
  objs.forEach(o => { o.id = o.id || `o${nid++}`; });
  c.view.__vbTool = true;   /* the pan helper leaves the drawing tools alone */
  const snap = () => { past.push(JSON.stringify(objs)); if (past.length > 80) past.shift(); future = []; };
  const smooth = pts => pts.length < 3 ? `M${pts.map(p => p.join(' ')).join('L')}` : pts.reduce((d, p, i) => (i === 0 ? `M${p[0]} ${p[1]}` : i < pts.length - 1 ? `${d}Q${p[0]} ${p[1]} ${(p[0] + pts[i + 1][0]) / 2} ${(p[1] + pts[i + 1][1]) / 2}` : `${d}L${p[0]} ${p[1]}`), '');
  const shape = o => {
    const common = `class="vb-wb-obj${sel === o.id ? ' vb-is-selected' : ''}" data-id="${o.id}" stroke="${o.c}" stroke-width="${o.w || 3}" fill="none"`;
    if (o.t === 'pen') return `<path ${common} d="${smooth(o.p)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (o.t === 'rect') return `<rect ${common} x="${Math.min(o.x, o.x2)}" y="${Math.min(o.y, o.y2)}" width="${Math.abs(o.x2 - o.x)}" height="${Math.abs(o.y2 - o.y)}" rx="8" fill="${o.c}" fill-opacity=".06"/>`;
    if (o.t === 'ellipse') return `<ellipse ${common} cx="${(o.x + o.x2) / 2}" cy="${(o.y + o.y2) / 2}" rx="${Math.abs(o.x2 - o.x) / 2}" ry="${Math.abs(o.y2 - o.y) / 2}" fill="${o.c}" fill-opacity=".06"/>`;
    if (o.t === 'arrow') return `<path ${common} d="M${o.x} ${o.y}Q${(o.x + o.x2) / 2 + (o.y2 - o.y) * .12} ${(o.y + o.y2) / 2 - (o.x2 - o.x) * .12} ${o.x2} ${o.y2}" marker-end="url(#${mid})" stroke-linecap="round"/>`;
    return '';
  };
  function render() {
    g.innerHTML = objs.filter(o => !/^(note|text)$/.test(o.t)).map(shape).join('');
    c.world.querySelectorAll('.vb-wb-note').forEach(n => { if (!objs.some(o => o.id === n.getAttribute('data-id'))) n.remove(); });
    objs.filter(o => /^(note|text)$/.test(o.t)).forEach(o => {
      let n = c.world.querySelector(`.vb-wb-note[data-id="${o.id}"]`);
      if (!n) { n = document.createElement('div'); n.className = `vb-wb-note vb-is-${o.t}`; n.setAttribute('data-id', o.id); n.innerHTML = '<div class="vb-wb-text" contenteditable="true" spellcheck="false"></div>'; c.world.appendChild(n); const tx = n.firstChild; tx.textContent = o.text || ''; tx.addEventListener('input', () => { o.text = tx.textContent; }); tx.addEventListener('focus', () => snap()); tx.addEventListener('blur', () => emit(el, 'change', { objects: objs })); }
      n.style.left = `${o.x}px`; n.style.top = `${o.y}px`; n.style.setProperty('--note', o.bg || NOTE_COLORS[0]); n.style.color = o.t === 'text' ? o.c : ''; n.classList.toggle('vb-is-selected', sel === o.id);
    });
    const b = c.box(); svg.style.left = `${b.x - 2000}px`; svg.style.top = `${b.y - 2000}px`; svg.setAttribute('width', b.w + 4000); svg.setAttribute('height', b.h + 4000); svg.setAttribute('viewBox', `${b.x - 2000} ${b.y - 2000} ${b.w + 4000} ${b.h + 4000}`);
    c.drawMap();
  }
  const changed = () => { render(); emit(el, 'change', { objects: objs }); };
  const setTool = t => { tool = t; el.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-tool') === t)); el.setAttribute('data-vb-tool', t); c.view.__vbTool = t !== 'select'; };
  el.querySelector('.vb-wb-bar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-tool')) setTool(b.getAttribute('data-tool'));
    else if (b.hasAttribute('data-color')) { color = b.getAttribute('data-color'); el.querySelectorAll('.vb-wb-color').forEach(x => x.classList.toggle('vb-is-on', x === b)); const o = objs.find(x => x.id === sel); if (o) { snap(); o.c = color; changed(); } }
    else act(b.getAttribute('data-act'));
  });
  function act(a) {
    if (a === 'undo' && past.length) { future.push(JSON.stringify(objs)); objs = JSON.parse(past.pop()); sel = null; changed(); }
    else if (a === 'redo' && future.length) { past.push(JSON.stringify(objs)); objs = JSON.parse(future.pop()); changed(); }
    else if (a === 'clear' && objs.length) { snap(); objs = []; sel = null; changed(); }
    else if (a === 'svg') { const b = c.box(); const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x - 20} ${b.y - 20} ${b.w + 40} ${b.h + 40}"><defs>${svg.querySelector('defs').innerHTML}</defs>${g.innerHTML}${objs.filter(o => /^(note|text)$/.test(o.t)).map(o => `<rect x="${o.x}" y="${o.y}" width="160" height="${o.t === 'note' ? 120 : 30}" fill="${o.t === 'note' ? o.bg || NOTE_COLORS[0] : 'none'}" rx="4"/><text x="${o.x + 10}" y="${o.y + 24}" font-family="sans-serif" font-size="15" fill="${o.t === 'text' ? o.c : '#1f2937'}">${escH(o.text || '')}</text>`).join('')}</svg>`; const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([out], { type: 'image/svg+xml' })); a2.download = 'whiteboard.svg'; a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 1000); }
  }
  /* drawing and moving */
  pdrag(c.view, {
    threshold: 0,
    start(e) {
      if (e.target.closest('.vb-dg-tools, .vb-wb-bar, .vb-canvas-map') || (e.target.closest('.vb-wb-text') && tool !== 'eraser')) return false;
      const [x, y] = c.pz.toWorld(e.clientX, e.clientY), hitId = (e.target.closest('[data-id]') || {}).getAttribute?.('data-id');
      if (tool === 'select') { sel = hitId || null; render(); if (!sel) return false; snap(); const o = objs.find(q => q.id === sel); return { move: o, x, y, o0: JSON.parse(JSON.stringify(o)) }; }
      if (tool === 'eraser') { snap(); if (hitId) { objs = objs.filter(o => o.id !== hitId); changed(); } return { erase: true }; }
      if (tool === 'note' || tool === 'text') { snap(); const o = { id: `o${nid++}`, t: tool, x: x - (tool === 'note' ? 80 : 10), y: y - (tool === 'note' ? 60 : 16), text: '', c: color, bg: NOTE_COLORS[nid % NOTE_COLORS.length] }; objs.push(o); sel = o.id; render(); const tx = c.world.querySelector(`.vb-wb-note[data-id="${o.id}"] .vb-wb-text`); setTimeout(() => tx.focus()); setTool('select'); return false; }
      snap(); const o = { id: `o${nid++}`, t: tool, c: color, w: tool === 'pen' ? 3 : 2.5, x, y, x2: x, y2: y, p: [[x, y]] }; objs.push(o); return { draw: o };
    },
    move(e, s) {
      const [x, y] = c.pz.toWorld(e.clientX, e.clientY);
      if (s.draw) { const o = s.draw; if (o.t === 'pen') { const l = o.p[o.p.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 2) o.p.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]); } else { o.x2 = x; o.y2 = y; if (e.shiftKey && o.t !== 'arrow') { const d = Math.max(Math.abs(x - o.x), Math.abs(y - o.y)); o.x2 = o.x + Math.sign(x - o.x) * d; o.y2 = o.y + Math.sign(y - o.y) * d; } } render(); }
      else if (s.move) { const dx = x - s.x, dy = y - s.y, o = s.move, a = s.o0; ['x', 'x2'].forEach(k => { if (a[k] !== undefined) o[k] = a[k] + dx; }); ['y', 'y2'].forEach(k => { if (a[k] !== undefined) o[k] = a[k] + dy; }); if (a.p) o.p = a.p.map(([px, py]) => [px + dx, py + dy]); render(); }
      else if (s.erase) { const t = document.elementFromPoint(e.clientX, e.clientY), id = t && t.closest && (t.closest('[data-id]') || {}).getAttribute?.('data-id'); if (id) { objs = objs.filter(o => o.id !== id); render(); } }
    },
    end(e, s) { if (s.draw && s.draw.t !== 'pen' && Math.hypot(s.draw.x2 - s.draw.x, s.draw.y2 - s.draw.y) < 4) { objs = objs.filter(o => o !== s.draw); past.pop(); render(); return; } changed(); }
  });
  el.tabIndex = 0;
  el.addEventListener('keydown', e => {
    if (e.target.isContentEditable) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); act(e.shiftKey ? 'redo' : 'undo'); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); act('redo'); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { snap(); objs = objs.filter(o => o.id !== sel); sel = null; changed(); return; }
    const k = { v: 'select', p: 'pen', r: 'rect', o: 'ellipse', a: 'arrow', t: 'text', n: 'note', e: 'eraser' }[e.key.toLowerCase()];
    if (k && !e.ctrlKey && !e.metaKey) setTool(k);
  });
  setTool('pen'); render();
  return { el, get objects() { return JSON.parse(JSON.stringify(objs)); }, load(list) { snap(); objs = list || []; changed(); }, undo: () => act('undo'), redo: () => act('redo'), tool: setTool };
});
