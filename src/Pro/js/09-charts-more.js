/* ==========================================================================
   More chart types for VB.chart / .vb-chart, plugged into the same engine (tooltip, legend, looks, entrance):
     heatmap   labels = columns, series = rows                         calendar  data: { "2026-01-04": 3, ... }
     treemap / sunburst / flame   tree: { name, children: [{ name, value }] } (click to zoom in, click the top to go back)
     sankey    nodes: [{ id, name }], links: [{ source, target, value }] funnel   labels + one series
     cohort    cohorts: [{ name, size, values: [100, 61, 48...] }]     candle    series[0].data [[open, high, low, close]...], volume series
     waterfall labels + changes (options.total)                         bullet    series: [{ name, value, target, ranges: [..], max }]
     polar     labels + one series (a rose)
   Each type gets { W, H, series, labels, o, fmt, id, el, legendItems, cfg } and returns { body, hit, H }.
   ========================================================================== */
const CT = P.chartTypes;
const mix = (c, pct, base = 'var(--vb-surface-2)') => `color-mix(in srgb, ${c} ${Math.round(pct)}%, ${base})`;
/* trees: values add up from the leaves; a path of names finds a node */
const normTree = n => { const kids = (n.children || []).map(normTree); const v = kids.length ? kids.reduce((a, k) => a + k.value, 0) : +n.value || 0; return { ...n, children: kids, value: v }; };
const nodeAt = (root, path) => path.reduce((n, name) => (n && n.children.find(c => c.name === name)) || n, root);
const depthOf = n => (n.children.length ? 1 + Math.max(...n.children.map(depthOf)) : 0);
const scaleT = (v, lo, hi) => (hi === lo ? 1 : (v - lo) / (hi - lo));
const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h; };
const zoomState = new WeakMap();   /* el -> path of names (treemap, sunburst, flame) */
const crumbs = (x, y, path, root) => `<g class="vb-chart-crumbs" data-up="1"><text class="vb-chart-label" x="${x}" y="${y}">${[root, ...path].map((n, i) => `<tspan class="${i < path.length ? 'vb-chart-crumb' : ''}" data-depth="${i}">${escH(n)}</tspan>`).join('<tspan class="vb-chart-tick"> › </tspan>')}</text></g>`;
function zoomClicks(ctx, onPath) {
  if (ctx.el.__vbZoomWired) return;
  ctx.el.__vbZoomWired = true;
  ctx.el.addEventListener('click', e => {
    const c = e.target.closest('[data-path], [data-depth]'); if (!c || !ctx.el.contains(c)) return;
    const cur = zoomState.get(ctx.el) || [];
    const next = c.hasAttribute('data-depth') ? cur.slice(0, +c.getAttribute('data-depth')) : JSON.parse(c.getAttribute('data-path'));
    if (JSON.stringify(next) === JSON.stringify(cur)) return;
    zoomState.set(ctx.el, next); onPath(next);
    const api = VB.get(ctx.el, 'chart'); if (api) api.update({});
    emit(ctx.el, 'drill', { path: next });
  });
}

/* ----- heatmap: rows x columns, the colour from the value ----- */
CT.heatmap = ({ W, series, labels, o, fmt, esc }) => {
  const rows = series.filter(s => !s.off), vals = rows.flatMap(s => s.data.map(Number)), lo = o.min ?? Math.min(...vals), hi = o.max ?? Math.max(...vals);
  const ml = 12 + Math.max(...rows.map(s => String(s.name).length)) * 6.5, mt = 22, gap = o.gap ?? 3, n = labels.length || 1;
  const cw = (W - ml - 8) / n, ch = o.cell || Math.min(34, Math.max(18, cw * .8)), H = mt + rows.length * ch + 30;
  const c = o.color || 'var(--vb-c)';
  let body = labels.map((l, k) => `<text class="vb-chart-tick" x="${ml + cw * (k + .5)}" y="14" text-anchor="middle">${esc(l)}</text>`).join('');
  rows.forEach((s, r) => {
    body += `<text class="vb-chart-tick" x="${ml - 8}" y="${mt + ch * (r + .5) + 4}" text-anchor="end">${esc(s.name)}</text>`;
    s.data.forEach((v, k) => {
      const f = scaleT(+v, lo, hi), x = ml + cw * k + gap / 2, y = mt + ch * r + gap / 2;
      body += `<rect class="vb-chart-cell" style="--s:${c};fill:${mix(c, 8 + f * 92)};--d:${(r + k) * 18}ms" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, cw - gap).toFixed(1)}" height="${Math.max(1, ch - gap).toFixed(1)}" rx="3"/>`;
      if (o.values && cw > 26) body += `<text class="vb-chart-cell-text${f > .55 ? ' vb-is-on' : ''}" x="${x + (cw - gap) / 2}" y="${y + (ch - gap) / 2 + 4}" text-anchor="middle">${esc(fmt(v))}</text>`;
    });
  });
  /* the colour scale */
  const lw = Math.min(180, W * .4), lx = W - lw - 8, ly = H - 16;
  body += `<defs><linearGradient id="hm${lx | 0}"><stop offset="0" style="stop-color:${mix(c, 8)}"/><stop offset="1" style="stop-color:${c}"/></linearGradient></defs><rect x="${lx}" y="${ly}" width="${lw}" height="8" rx="4" fill="url(#hm${lx | 0})"/><text class="vb-chart-tick" x="${lx - 6}" y="${ly + 8}" text-anchor="end">${esc(fmt(lo))}</text><text class="vb-chart-tick" x="${W - 4}" y="${ly - 4}" text-anchor="end">${esc(fmt(hi))}</text>`;
  const hit = (x, y) => { const k = Math.floor((x - ml) / cw), r = Math.floor((y - mt) / ch); if (k < 0 || k >= n || r < 0 || r >= rows.length) return null; return { title: `${rows[r].name} · ${labels[k]}`, rows: [[mix(c, 8 + scaleT(+rows[r].data[k], lo, hi) * 92), '', fmt(rows[r].data[k])]], extra: `<rect class="vb-chart-cell-hot" x="${ml + cw * k}" y="${mt + ch * r}" width="${cw}" height="${ch}" rx="4"/>` }; };
  return { body, hit, H };
};

/* ----- calendar heatmap: one square per day, weeks across (a year of activity) ----- */
CT.calendar = ({ W, cfg, o, fmt, esc }) => {
  const data = cfg.data || (cfg.series && cfg.series[0] && cfg.series[0].data) || {};
  const days = Object.keys(data).sort();
  const end = new Date(`${o.to || days[days.length - 1] || new Date().toISOString().slice(0, 10)}T12:00`);
  const start = new Date(`${o.from || days[0] || new Date(end - 364 * 864e5).toISOString().slice(0, 10)}T12:00`);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   /* weeks start on Monday */
  const weeks = Math.ceil((end - start) / 864e5 / 7) + 1, ml = 28, mt = 18, gap = 3;
  const cs = Math.max(6, Math.min(16, (W - ml - 4) / weeks)), H = mt + cs * 7 + 26;
  const vals = days.map(d => +data[d]), hi = o.max ?? Math.max(1, ...vals), c = o.color || 'var(--vb-c)';
  const levels = o.levels || 5, loc = document.documentElement.lang || undefined;
  let body = '', lastMonth = -1;
  const cells = [];
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const day = new Date(start.getTime() + (w * 7 + d) * 864e5); if (day > end) continue;
    const iso = day.toISOString().slice(0, 10), v = +data[iso] || 0, lv = v ? Math.min(levels, Math.ceil(v / hi * levels)) : 0;
    const x = ml + w * cs, y = mt + d * cs;
    cells.push({ x, y, iso, v });
    body += `<rect class="vb-chart-cell" style="fill:${lv ? mix(c, 20 + 80 * lv / levels) : 'color-mix(in srgb, var(--vb-text) 7%, transparent)'};--d:${w * 12}ms" x="${x}" y="${y}" width="${cs - gap}" height="${cs - gap}" rx="${Math.min(3, cs / 4)}"/>`;
    if (d === 0 && day.getMonth() !== lastMonth && day.getDate() <= 7) { lastMonth = day.getMonth(); body += `<text class="vb-chart-tick" x="${x}" y="12">${esc(day.toLocaleDateString(loc, { month: 'short' }))}</text>`; }
  }
  [1, 3, 5].forEach(d => { body += `<text class="vb-chart-tick" x="${ml - 6}" y="${mt + d * cs + cs * .6}" text-anchor="end">${esc(new Date(2024, 0, d).toLocaleDateString(loc, { weekday: 'short' }).slice(0, 3))}</text>`; });
  /* less ... more */
  let lx = W - (levels + 1) * (cs + 1) - 34;
  body += `<text class="vb-chart-tick" x="${lx - 4}" y="${H - 6}" text-anchor="end">Less</text>`;
  for (let i = 0; i <= levels; i++) body += `<rect x="${lx + i * (cs + 1)}" y="${H - 6 - cs + 2}" width="${cs - gap}" height="${cs - gap}" rx="2" style="fill:${i ? mix(c, 20 + 80 * i / levels) : 'color-mix(in srgb, var(--vb-text) 7%, transparent)'}"/>`;
  body += `<text class="vb-chart-tick" x="${lx + (levels + 1) * (cs + 1) + 2}" y="${H - 6}">More</text>`;
  const total = vals.reduce((a, b) => a + b, 0);
  const hit = (x, y) => { const z = cells.find(q => x >= q.x && x < q.x + cs && y >= q.y && y < q.y + cs); if (!z) return null; return { title: new Date(`${z.iso}T12:00`).toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), rows: [[c, o.unit || '', fmt(z.v)], ['transparent', 'year', fmt(total)]], extra: `<rect class="vb-chart-cell-hot" x="${z.x - 1}" y="${z.y - 1}" width="${cs - gap + 2}" height="${cs - gap + 2}" rx="3"/>` }; };
  return { body, hit, H };
};

/* ----- treemap: squarified rectangles; groups take a colour, click a group to zoom into it ----- */
function squarify(items, x, y, w, h) {
  const out = [], total = items.reduce((a, b) => a + b.value, 0);
  if (!total || w <= 0 || h <= 0) return out;
  let rest = items.filter(it => it.value > 0).sort((a, b) => b.value - a.value).map(it => ({ it, a: it.value * w * h / total }));
  while (rest.length) {
    const short = Math.min(w, h); let row = [], best = Infinity;
    for (const z of rest) {
      const r = [...row, z], sum = r.reduce((a, b) => a + b.a, 0), mx = Math.max(...r.map(q => q.a)), mn = Math.min(...r.map(q => q.a));
      const worst = Math.max(short * short * mx / (sum * sum), (sum * sum) / (short * short * mn));
      if (worst > best) break; best = worst; row = r;
    }
    const sum = row.reduce((a, b) => a + b.a, 0), thick = sum / short;
    let off = 0;
    row.forEach(z => { const len = z.a / thick; out.push(w >= h ? { it: z.it, x, y: y + off, w: thick, h: len } : { it: z.it, x: x + off, y, w: len, h: thick }); off += len; });
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    rest = rest.slice(row.length);
  }
  return out;
}
CT.treemap = ctx => {
  const { W, cfg, o, fmt, el, esc, series, labels } = ctx;
  const tree = normTree(cfg.tree || { name: cfg.title || 'All', children: labels.map((l, i) => ({ name: l, value: +(series[0] || { data: [] }).data[i] || 0 })) });
  const path = zoomState.get(el) || [], node = nodeAt(tree, path), H = o.height || 300, top = path.length ? 22 : 0;
  zoomClicks(ctx, () => {});
  let body = path.length ? crumbs(4, 14, path, tree.name) : '';
  const rects = [];
  const groups = squarify(node.children, 0, top, W, H - top);
  groups.forEach((g, gi) => {
    const col = g.it.color || PALETTE[node.children.indexOf(g.it) % PALETTE.length], pad = g.it.children.length ? 3 : 0;
    const sub = g.it.children.length ? squarify(g.it.children, g.x + pad, g.y + pad + (g.h > 46 ? 16 : 0), g.w - pad * 2, g.h - pad * 2 - (g.h > 46 ? 16 : 0)) : [{ it: g.it, x: g.x, y: g.y, w: g.w, h: g.h }];
    if (g.it.children.length) body += `<rect class="vb-chart-tile vb-is-group" style="--s:${col}" data-path='${esc(JSON.stringify([...path, g.it.name]))}' x="${g.x + .5}" y="${g.y + .5}" width="${Math.max(0, g.w - 1)}" height="${Math.max(0, g.h - 1)}" rx="4"/>${g.h > 46 && g.w > 60 ? `<text class="vb-chart-tile-head" x="${g.x + 7}" y="${g.y + 14}">${esc(g.it.name)}</text>` : ''}`;
    sub.forEach((r, k) => {
      const shade = g.it.children.length ? 55 + 45 * (1 - k / Math.max(1, sub.length)) : 100;
      rects.push({ r, g: g.it, col });
      body += `<rect class="vb-chart-tile" style="--s:${col};fill:${mix(col, shade, 'var(--vb-surface)')};--d:${(gi * 4 + k) * 25}ms"${g.it.children.length ? ` data-path='${esc(JSON.stringify([...path, g.it.name]))}'` : ''} x="${(r.x + 1).toFixed(1)}" y="${(r.y + 1).toFixed(1)}" width="${Math.max(0, r.w - 2).toFixed(1)}" height="${Math.max(0, r.h - 2).toFixed(1)}" rx="3"/>`;
      if (r.w > 54 && r.h > 30) body += `<text class="vb-chart-tile-text" x="${r.x + 7}" y="${r.y + 17}">${esc(r.it.name.length * 6.5 > r.w - 10 ? `${r.it.name.slice(0, Math.max(2, Math.floor((r.w - 14) / 6.5)))}…` : r.it.name)}<tspan x="${r.x + 7}" dy="14" class="vb-chart-tile-sub">${esc(fmt(r.it.value))}</tspan></text>`;
    });
  });
  const hit = (x, y) => { const z = rects.find(q => x >= q.r.x && x <= q.r.x + q.r.w && y >= q.r.y && y <= q.r.y + q.r.h); if (!z) return null; return { title: z.g === z.r.it ? z.r.it.name : `${z.g.name} › ${z.r.it.name}`, rows: [[z.col, `${Math.round(z.r.it.value / node.value * 1000) / 10}%`, fmt(z.r.it.value)]], extra: `<rect class="vb-chart-cell-hot" x="${z.r.x + 1}" y="${z.r.y + 1}" width="${Math.max(0, z.r.w - 2)}" height="${Math.max(0, z.r.h - 2)}" rx="3"/>` }; };
  ctx.legendItems(node.children.map((c, i) => [c.name, c.color || PALETTE[i % PALETTE.length], -1]));
  return { body, hit, H };
};

/* ----- sunburst: rings of a tree; hover lights the path, click zooms into a slice, the centre goes back ----- */
CT.sunburst = ctx => {
  const { W, H, cfg, o, fmt, el, esc } = ctx;
  const tree = normTree(cfg.tree || { name: 'All', children: [] }), path = zoomState.get(el) || [], root = nodeAt(tree, path);
  zoomClicks(ctx, () => {});
  const cx = W / 2, cy = H / 2, depth = Math.max(1, depthOf(root)), R = Math.min(W, H) / 2 - 6, ring = R / (depth + .7), hole = ring * .7;
  const arcs = [];
  const walk = (n, a0, a1, d, col, trail) => n.children.forEach((c, i) => {
    const span = (a1 - a0) * c.value / (n.value || 1), b0 = a0 + (a1 - a0) * n.children.slice(0, i).reduce((s, q) => s + q.value, 0) / (n.value || 1), b1 = b0 + span;
    const color = d === 1 ? c.color || PALETTE[i % PALETTE.length] : col, t = [...trail, c.name];
    arcs.push({ c, a0: b0, a1: b1, r0: hole + ring * (d - 1), r1: hole + ring * d - 1.5, color, d, t });
    walk(c, b0, b1, d + 1, color, t);
  });
  walk(root, 0, Math.PI * 2, 1, 'var(--vb-c)', path);
  let body = arcs.map((a, i) => `<path class="vb-chart-slice vb-chart-sun" data-t="${esc(a.t.join('/'))}"${a.c.children.length ? ` data-path='${esc(JSON.stringify(a.t))}'` : ''} style="--s:${a.color};fill:${mix(a.color, 100 - (a.d - 1) * 22, 'var(--vb-surface)')};--d:${a.d * 120 + i * 6}ms" d="${arcPath(cx, cy, a.r0, a.r1, a.a0, a.a1)}"/>`).join('');
  body += `<circle class="vb-chart-sun-hole${path.length ? ' vb-is-up' : ''}"${path.length ? ` data-depth="${path.length - 1}"` : ''} cx="${cx}" cy="${cy}" r="${hole - 2}"/><text class="vb-chart-center" x="${cx}" y="${cy - 2}" text-anchor="middle">${esc(fmt(root.value))}</text><text class="vb-chart-center-sub" x="${cx}" y="${cy + 16}" text-anchor="middle">${esc(path.length ? `‹ ${root.name}` : root.name)}</text>`;
  const hit = (x, y) => {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); let a = Math.atan2(dx, -dy); if (a < 0) a += Math.PI * 2;
    const z = arcs.find(q => r >= q.r0 && r <= q.r1 && a >= q.a0 && a < q.a1); if (!z) return null;
    el.querySelectorAll('.vb-chart-sun').forEach(p => p.classList.toggle('vb-is-dim', !z.t.join('/').startsWith(p.getAttribute('data-t'))));
    return { title: z.t.join(' › '), rows: [[z.color, `${Math.round(z.c.value / root.value * 1000) / 10}% of ${root.name}`, fmt(z.c.value)]] };
  };
  el.addEventListener('pointerleave', () => el.querySelectorAll('.vb-is-dim').forEach(p => p.classList.remove('vb-is-dim')), { once: true });
  ctx.legendItems(root.children.map((c, i) => [c.name, c.color || PALETTE[i % PALETTE.length], -1]));
  return { body, hit };
};

/* ----- sankey: flows between nodes in columns; hover a node or a flow to light its paths ----- */
CT.sankey = ({ W, cfg, o, fmt, el, esc }) => {
  const nodes = (cfg.nodes || []).map((n, i) => ({ ...(typeof n === 'string' ? { id: n, name: n } : n), i, ins: [], outs: [] }));
  const byId = new Map(nodes.map(n => [n.id ?? n.name, n]));
  const links = (cfg.links || []).map((l, i) => ({ ...l, i, s: byId.get(l.source), t: byId.get(l.target), v: +l.value || 0 })).filter(l => l.s && l.t);
  links.forEach(l => { l.s.outs.push(l); l.t.ins.push(l); });
  nodes.forEach(n => { n.v = Math.max(n.ins.reduce((a, l) => a + l.v, 0), n.outs.reduce((a, l) => a + l.v, 0)); });
  const colOf = n => (n.col !== undefined ? n.col : (n.col = n.ins.length ? 1 + Math.max(...n.ins.map(l => colOf(l.s))) : 0));
  nodes.forEach(colOf);
  const nCols = Math.max(...nodes.map(n => n.col)) + 1, H = o.height || 320, nw = o.nodeWidth || 12, pad = o.nodePadding || 14, ml = 4;
  const mr = 14 + Math.max(0, ...nodes.filter(n => n.col === nCols - 1).map(n => (String(n.name).length + fmt(n.v).length + 1) * 6.4));   /* the last column's labels go on its right */
  const cols = Array.from({ length: nCols }, (_, c) => nodes.filter(n => n.col === c));
  const ky = Math.min(...cols.map(c => (H - pad * (c.length - 1) - 8) / Math.max(1, c.reduce((a, n) => a + n.v, 0))));
  cols.forEach((c, ci) => { let y = 0; c.forEach(n => { n.h = Math.max(2, n.v * ky); n.y = y; y += n.h + pad; n.x = ml + (W - ml - mr - nw) * (nCols > 1 ? ci / (nCols - 1) : 0); }); const off = (H - (y - pad)) / 2; c.forEach(n => { n.y += off; }); });
  nodes.forEach((n, i) => { n.color = n.color || PALETTE[i % PALETTE.length]; let so = 0, to = 0; n.outs.sort((a, b) => a.t.y - b.t.y).forEach(l => { l.sy = n.y + so + l.v * ky / 2; so += l.v * ky; }); n.ins.sort((a, b) => a.s.y - b.s.y).forEach(l => { l.ty = n.y + to + l.v * ky / 2; to += l.v * ky; }); });
  let body = links.map(l => { const x0 = l.s.x + nw, x1 = l.t.x, xm = (x0 + x1) / 2; return `<path class="vb-chart-flow" data-s="${l.s.i}" data-t="${l.t.i}" data-l="${l.i}" style="--s:${l.color || l.s.color};stroke-width:${Math.max(1, l.v * ky).toFixed(1)}px;--d:${l.s.col * 160}ms" d="M${x0} ${l.sy.toFixed(1)}C${xm} ${l.sy.toFixed(1)} ${xm} ${l.ty.toFixed(1)} ${x1} ${l.ty.toFixed(1)}" pathLength="1"/>`; }).join('');
  body += nodes.map(n => `<rect class="vb-chart-node" data-n="${n.i}" style="--s:${n.color};--d:${n.col * 160}ms" x="${n.x}" y="${n.y.toFixed(1)}" width="${nw}" height="${n.h.toFixed(1)}" rx="2"/><text class="vb-chart-label" x="${n.x + nw + 6}" y="${(n.y + n.h / 2 + 4).toFixed(1)}">${esc(n.name)} <tspan class="vb-chart-tick">${esc(fmt(n.v))}</tspan></text>`).join('');
  const light = (pred) => el.querySelectorAll('.vb-chart-flow').forEach(p => p.classList.toggle('vb-is-dim', !pred(p)));
  const hit = (x, y) => {
    const n = nodes.find(q => x >= q.x - 3 && x <= q.x + nw + 3 && y >= q.y && y <= q.y + q.h);
    if (n) { light(p => +p.getAttribute('data-s') === n.i || +p.getAttribute('data-t') === n.i); return { title: n.name, rows: [[n.color, 'in', fmt(n.ins.reduce((a, l) => a + l.v, 0))], [n.color, 'out', fmt(n.outs.reduce((a, l) => a + l.v, 0))]] }; }
    const p = document.elementFromPoint(...(() => { const r = el.querySelector('svg').getBoundingClientRect(); return [r.left + x * r.width / W, r.top + y * r.height / H]; })());
    const l = p && p.classList && p.classList.contains('vb-chart-flow') ? links[+p.getAttribute('data-l')] : null;
    if (l) { light(q => q === p); return { title: `${l.s.name} → ${l.t.name}`, rows: [[l.s.color, `${Math.round(l.v / l.s.v * 100)}% of ${l.s.name}`, fmt(l.v)]] }; }
    light(() => true); return null;
  };
  return { body, hit, H };
};

/* ----- funnel: stages narrowing down, with the conversion from the stage before and from the top ----- */
CT.funnel = ({ W, series, labels, o, fmt, esc }) => {
  const s = series[0] || { data: [] }, v = s.data.map(Number), max = Math.max(1, ...v), n = v.length, gap = 6, rh = o.row || 46, H = n * (rh + gap) + 6;
  const shape = o.shape || 'funnel', cx = W * .5, wmax = W * .62, lab = W * .19;
  const wOf = k => Math.max(8, wmax * (shape === 'pyramid' ? (k + 1) / n : v[k] / max));
  let body = '';
  v.forEach((val, k) => {
    const y = 3 + k * (rh + gap), w = wOf(k), w2 = shape === 'bars' ? w : k < n - 1 ? wOf(k + 1) : w * .82, col = (s.colors && s.colors[k]) || PALETTE[k % PALETTE.length];
    const d = shape === 'bars' ? `M${cx - w / 2} ${y}h${w}v${rh}h${-w}Z` : `M${cx - w / 2} ${y}L${cx + w / 2} ${y}L${cx + w2 / 2} ${y + rh}L${cx - w2 / 2} ${y + rh}Z`;
    const inside = Math.min(w, w2) > 48;
    body += `<path class="vb-chart-stage" data-i="${k}" style="--s:${col};--d:${k * 110}ms" d="${d}"/><text class="vb-chart-stage-val${inside ? '' : ' vb-is-out'}" x="${inside ? cx : cx + Math.max(w, w2) / 2 + 8}" y="${y + rh / 2 + 5}" text-anchor="${inside ? 'middle' : 'start'}">${esc(fmt(val))}</text>`;
    body += `<text class="vb-chart-label" x="${lab}" y="${y + rh / 2 - 2}" text-anchor="end">${esc(labels[k] || '')}</text><text class="vb-chart-tick" x="${lab}" y="${y + rh / 2 + 12}" text-anchor="end">${Math.round(val / (v[0] || 1) * 100)}% of the top</text>`;
    if (k) body += `<text class="vb-chart-conv${val / v[k - 1] < .4 ? ' vb-is-low' : ''}" x="${W - lab}" y="${y + 4}" text-anchor="start">↓ ${Math.round(val / (v[k - 1] || 1) * 100)}%</text>`;
  });
  const hit = (x, y) => { const k = Math.floor((y - 3) / (rh + gap)); if (k < 0 || k >= n) return null; return { title: labels[k], rows: [[(s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], s.name || '', fmt(v[k])], ['transparent', 'from the stage before', k ? `${Math.round(v[k] / v[k - 1] * 100)}%` : '–'], ['transparent', 'drop-off', k ? fmt(v[k - 1] - v[k]) : '–']], focus: k }; };
  return { body, hit, H };
};

/* ----- cohort retention: one row per cohort, one column per period, coloured by the share kept ----- */
CT.cohort = ({ W, cfg, o, fmt, esc }) => {
  const rows = cfg.cohorts || [], n = Math.max(1, ...rows.map(r => r.values.length)), ml = 120, mt = 24, rh = o.row || 28;
  const cw = (W - ml - 4) / n, H = mt + rows.length * rh + 6, c = o.color || 'var(--vb-c)', unit = o.unit || 'Month';
  let body = Array.from({ length: n }, (_, k) => `<text class="vb-chart-tick" x="${ml + cw * (k + .5)}" y="14" text-anchor="middle">${esc(`${unit.slice(0, 1)}${k}`)}</text>`).join('');
  rows.forEach((r, i) => {
    const y = mt + i * rh;
    body += `<text class="vb-chart-label" x="6" y="${y + rh / 2 + 4}">${esc(r.name)}</text><text class="vb-chart-tick" x="${ml - 8}" y="${y + rh / 2 + 4}" text-anchor="end">${esc(fmt(r.size))}</text>`;
    r.values.forEach((v, k) => { const x = ml + cw * k; body += `<rect class="vb-chart-cell" style="fill:${mix(c, 10 + v * .9, 'var(--vb-surface-2)')};--d:${(i + k) * 22}ms" x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${rh - 2}" rx="3"/>${cw > 30 ? `<text class="vb-chart-cell-text${v > 55 ? ' vb-is-on' : ''}" x="${x + cw / 2}" y="${y + rh / 2 + 4}" text-anchor="middle">${Math.round(v)}%</text>` : ''}`; });
  });
  const hit = (x, y) => { const k = Math.floor((x - ml) / cw), i = Math.floor((y - mt) / rh), r = rows[i]; if (!r || k < 0 || k >= r.values.length) return null; return { title: `${r.name} · ${unit} ${k}`, rows: [[c, 'kept', `${r.values[k]}%`], ['transparent', 'people', fmt(Math.round(r.size * r.values[k] / 100))]], extra: `<rect class="vb-chart-cell-hot" x="${ml + cw * k}" y="${mt + i * rh}" width="${cw}" height="${rh}" rx="4"/>` }; };
  return { body, hit, H };
};

/* ----- candlestick: open / high / low / close, a volume strip, optional moving average (options.ma) ----- */
CT.candle = ({ W, H, series, labels, o, fmt, esc }) => {
  const s = series.find(q => !q.volume) || { data: [] }, vol = series.find(q => q.volume), n = s.data.length || 1;
  const vh = vol ? H * .2 : 0, ml = 52, mt = 10, mb = 24, ih = H - mt - mb - vh, iw = W - ml - 8, band = iw / n;
  const lo = Math.min(...s.data.map(d => +d[2])), hi = Math.max(...s.data.map(d => +d[1])), ticks = niceTicks(lo, hi);
  const y = v => mt + ih - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]) * ih;
  let body = ticks.map(v => `<line class="vb-chart-grid" x1="${ml}" x2="${ml + iw}" y1="${y(v)}" y2="${y(v)}"/><text class="vb-chart-tick" x="${ml - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmt(v))}</text>`).join('');
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))));
  labels.forEach((l, k) => { if (k % every === 0) body += `<text class="vb-chart-tick" x="${ml + band * (k + .5)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  const vmax = vol ? Math.max(...vol.data.map(Number)) : 1;
  s.data.forEach((d, k) => {
    const [op, h, l, c] = d.map(Number), up = c >= op, x = ml + band * (k + .5), bw = Math.max(1.5, band * .62), col = up ? 'var(--vb-success)' : 'var(--vb-danger)';
    body += `<g class="vb-chart-candle${up ? ' vb-is-up' : ''}" style="--s:${col};--d:${k * 14}ms"><line x1="${x}" x2="${x}" y1="${y(h)}" y2="${y(l)}"/><rect x="${x - bw / 2}" y="${y(Math.max(op, c))}" width="${bw}" height="${Math.max(1, Math.abs(y(op) - y(c)))}" rx="1"/></g>`;
    if (vol) { const vh2 = (+vol.data[k] || 0) / vmax * (vh - 6); body += `<rect class="vb-chart-vol" style="--s:${col}" x="${x - bw / 2}" y="${H - mb - vh2}" width="${bw}" height="${vh2}"/>`; }
  });
  if (o.ma) { const pts = s.data.map((_, k) => (k + 1 >= o.ma ? [ml + band * (k + .5), y(s.data.slice(k + 1 - o.ma, k + 1).reduce((a, d) => a + +d[3], 0) / o.ma)] : null)).filter(Boolean); body += `<path class="vb-chart-line" pathLength="1" style="--s:var(--vb-c)" d="${smoothPath(pts)}"/>`; }
  const hit = (x) => { const k = Math.floor((x - ml) / band); if (k < 0 || k >= n) return null; const [op, h, l, c] = s.data[k].map(Number); const col = c >= op ? 'var(--vb-success)' : 'var(--vb-danger)'; return { title: labels[k], rows: [[col, 'open', fmt(op)], [col, 'high', fmt(h)], [col, 'low', fmt(l)], [col, 'close', `${fmt(c)} (${c >= op ? '+' : ''}${(Math.round((c - op) / op * 1000) / 10)}%)`], ...(vol ? [['var(--vb-muted)', 'volume', P.format(vol.data[k], 'compact')]] : [])], x: ml + band * (k + .5), top: mt, bottom: H - mb, band: [ml + band * k, band] }; };
  return { body, hit };
};

/* ----- waterfall: each bar starts where the one before ended; options.total adds the end total ----- */
CT.waterfall = ({ W, H, series, labels, o, fmt, esc }) => {
  const s = series[0] || { data: [] }, d = s.data.map(Number), labs = [...labels];
  const steps = []; let acc = +(o.start || 0);
  d.forEach((v, k) => { if (k === 0 && o.first === 'total') { steps.push({ a: 0, b: v, v, l: labs[k], total: true }); acc = v; return; } steps.push({ a: acc, b: acc + v, v, l: labs[k] }); acc += v; });
  if (o.total !== false) steps.push({ a: 0, b: acc, v: acc, l: o.totalLabel || 'Total', total: true });
  const lo = Math.min(0, ...steps.flatMap(q => [q.a, q.b])), hi = Math.max(...steps.flatMap(q => [q.a, q.b])), ticks = niceTicks(lo, hi);
  const ml = 12 + Math.max(...ticks.map(v => fmt(v).length)) * 6.8, mt = 12, mb = 26, ih = H - mt - mb, iw = W - ml - 10, band = iw / steps.length;
  const y = v => mt + ih - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]) * ih;
  let body = ticks.map(v => `<line class="vb-chart-grid${v === 0 ? ' vb-is-zero' : ''}" x1="${ml}" x2="${ml + iw}" y1="${y(v)}" y2="${y(v)}"/><text class="vb-chart-tick" x="${ml - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmt(v))}</text>`).join('');
  steps.forEach((q, k) => {
    const x = ml + band * k + band * .18, w = band * .64, col = q.total ? 'var(--vb-c)' : q.v >= 0 ? 'var(--vb-success)' : 'var(--vb-danger)';
    body += `<rect class="vb-chart-bar" style="--s:${col};--d:${k * 90}ms" x="${x}" y="${y(Math.max(q.a, q.b))}" width="${w}" height="${Math.max(1, Math.abs(y(q.a) - y(q.b)))}" rx="3"/><text class="vb-chart-tick" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${esc(q.l)}</text><text class="vb-chart-bar-val" x="${x + w / 2}" y="${y(Math.max(q.a, q.b)) - 5}" text-anchor="middle">${q.total ? '' : q.v >= 0 ? '+' : ''}${esc(fmt(q.v))}</text>`;
    if (k < steps.length - 1 && !steps[k + 1].total) body += `<line class="vb-chart-connector" x1="${x + w}" x2="${x + band}" y1="${y(q.b)}" y2="${y(q.b)}"/>`;
  });
  const hit = x => { const k = Math.floor((x - ml) / band); const q = steps[k]; if (!q) return null; return { title: q.l, rows: [[q.total ? 'var(--vb-c)' : q.v >= 0 ? 'var(--vb-success)' : 'var(--vb-danger)', q.total ? 'total' : 'change', `${q.v >= 0 && !q.total ? '+' : ''}${fmt(q.v)}`], ['transparent', 'running total', fmt(q.b)]], band: [ml + band * k, band], top: mt, bottom: mt + ih }; };
  return { body, hit };
};

/* ----- bullet: a measure against its target over qualitative ranges (poor / ok / good) ----- */
CT.bullet = ({ W, series, o, fmt, esc }) => {
  const rows = series.filter(s => !s.off), ml = Math.min(W * .3, 12 + Math.max(...rows.map(s => String(s.name).length)) * 7), rh = o.row || 40, H = rows.length * rh + 4, iw = W - ml - 16;
  let body = '';
  rows.forEach((s, i) => {
    const max = s.max || Math.max(s.target || 0, s.value || 0, ...(s.ranges || [])) * 1.05 || 1, x = v => ml + iw * Math.min(1, v / max), y = i * rh + 6, h = rh - 16;
    body += `<text class="vb-chart-label" x="${ml - 10}" y="${y + h / 2 + 1}" text-anchor="end">${esc(s.name)}</text>${s.sub ? `<text class="vb-chart-tick" x="${ml - 10}" y="${y + h / 2 + 13}" text-anchor="end">${esc(s.sub)}</text>` : ''}`;
    (s.ranges || [max * .5, max * .8, max]).slice().sort((a, b) => b - a).forEach((r, k, arr) => { body += `<rect class="vb-chart-range-bar" style="opacity:${.1 + k * .1}" x="${ml}" y="${y}" width="${x(r) - ml}" height="${h}" rx="2"/>`; });
    body += `<rect class="vb-chart-bar vb-is-h" style="--s:${s.color};--d:${i * 120}ms" x="${ml}" y="${y + h * .3}" width="${Math.max(1, x(s.value) - ml)}" height="${h * .4}" rx="2"/>`;
    if (s.target !== undefined) body += `<line class="vb-chart-target" x1="${x(s.target)}" x2="${x(s.target)}" y1="${y + 2}" y2="${y + h - 2}"/>`;
    body += `<text class="vb-chart-tick" x="${W - 2}" y="${y + h / 2 + 4}" text-anchor="end">${esc(fmt(s.value))}</text>`;
  });
  const hit = (x, y) => { const i = Math.floor((y - 6) / rh), s = rows[i]; if (!s) return null; return { title: s.name, rows: [[s.color, 'value', fmt(s.value)], ['var(--vb-text)', 'target', s.target !== undefined ? fmt(s.target) : '–'], ['transparent', 'of target', s.target ? `${Math.round(s.value / s.target * 100)}%` : '–']] }; };
  return { body, hit, H };
};

/* ----- flame graph (or icicle, options.flame false): spans by their total time; click to zoom into one ----- */
CT.flame = ctx => {
  const { W, cfg, o, fmt, el, esc } = ctx;
  const tree = normTree(cfg.tree || { name: 'root', children: [] }), path = zoomState.get(el) || [], focus = nodeAt(tree, path);
  zoomClicks(ctx, () => {});
  const rh = o.row || 20, depth = depthOf(tree) + 1, H = depth * rh + 26, up = o.flame !== false;
  const total = focus.value || 1, rects = [];
  const yOf = d => (up ? H - 22 - (d + 1) * rh : 22 + d * rh);
  /* the ancestors of the focus span the whole width, the focus subtree is laid out under / above them */
  let anc = tree, d = 0;
  for (const name of path) { rects.push({ n: anc, x: 0, w: W, d, t: path.slice(0, d), dim: true }); anc = anc.children.find(c => c.name === name) || anc; d++; }
  const lay = (n, x, w, dd, trail) => { rects.push({ n, x, w, d: dd, t: trail }); let cx = x; n.children.forEach(c => { const cw = w * c.value / (n.value || 1); if (cw >= .5) lay(c, cx, cw, dd + 1, [...trail, c.name]); cx += cw; }); };
  lay(focus, 0, W, d, path);
  let body = `<text class="vb-chart-tick" x="4" y="${up ? H - 6 : 12}">${esc(path.length ? `${tree.name} › ${path.join(' › ')}` : tree.name)} · ${esc(fmt(focus.value))}${o.unit ? ` ${esc(o.unit)}` : ''}${path.length ? ' · double-click to reset' : ''}</text>`;
  rects.forEach((r, i) => {
    const h0 = up ? 18 + hue(r.n.name) % 34 : 210 + hue(r.n.name) % 40, fill = up ? `hsl(${h0} 88% ${58 + (hue(r.n.name) % 14)}%)` : `hsl(${h0} 70% ${62 + (hue(r.n.name) % 12)}%)`;
    body += `<rect class="vb-chart-span${r.dim ? ' vb-is-anc' : ''}" data-path='${esc(JSON.stringify(r.t))}' style="fill:${fill};--d:${r.d * 60}ms" x="${r.x + .5}" y="${yOf(r.d) + .5}" width="${Math.max(.5, r.w - 1)}" height="${rh - 1}" rx="2"/>`;
    if (r.w > 36) body += `<text class="vb-chart-span-text" x="${r.x + 4}" y="${yOf(r.d) + rh / 2 + 4}">${esc(r.n.name.slice(0, Math.floor((r.w - 8) / 6.4)))}</text>`;
  });
  el.ondblclick = () => { if ((zoomState.get(el) || []).length) { zoomState.set(el, []); VB.get(el, 'chart').update({}); } };
  const hit = (x, y) => { const r = rects.find(q => x >= q.x && x <= q.x + q.w && y >= yOf(q.d) && y <= yOf(q.d) + rh); if (!r) return null; const self = r.n.value - r.n.children.reduce((a, c) => a + c.value, 0); return { title: r.n.name, rows: [['hsl(30 90% 60%)', 'total', `${fmt(r.n.value)}${o.unit ? ` ${o.unit}` : ''} · ${Math.round(r.n.value / tree.value * 1000) / 10}%`], ['transparent', 'self', fmt(self)]], extra: `<rect class="vb-chart-cell-hot" x="${r.x}" y="${yOf(r.d)}" width="${r.w}" height="${rh}" rx="2"/>` }; };
  return { body, hit, H };
};

/* ----- polar area (a rose): equal angles, the radius from the value ----- */
CT.polar = ({ W, H, series, labels, o, fmt, esc, legendItems }) => {
  const s = series[0] || { data: [] }, v = s.data.map(Number), max = o.max || Math.max(1, ...v), n = v.length || 1, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 22;
  let body = [.25, .5, .75, 1].map(f => `<circle class="vb-chart-grid" cx="${cx}" cy="${cy}" r="${R * Math.sqrt(f)}"/>`).join('');
  v.forEach((val, k) => { const a0 = Math.PI * 2 * k / n, a1 = a0 + Math.PI * 2 / n - .02, r = R * Math.sqrt(val / max), col = (s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], mid = (a0 + a1) / 2; body += `<path class="vb-chart-slice" data-i="${k}" style="--s:${col};fill-opacity:.82;--dx:${(Math.sin(mid) * 5).toFixed(1)}px;--dy:${(-Math.cos(mid) * 5).toFixed(1)}px;--d:${k * 60}ms" d="${arcPath(cx, cy, 0, Math.max(2, r), a0, a1)}"/><text class="vb-chart-tick" x="${cx + (R + 12) * Math.sin(mid)}" y="${cy - (R + 12) * Math.cos(mid) + 4}" text-anchor="middle">${esc(labels[k] || '')}</text>`; });
  const hit = (x, y) => { let a = Math.atan2(x - cx, cy - y); if (a < 0) a += Math.PI * 2; const k = Math.floor(a / (Math.PI * 2 / n)); if (Math.hypot(x - cx, y - cy) > R + 4 || k >= n) return null; return { title: labels[k], rows: [[(s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], s.name || '', fmt(v[k])]], focus: k }; };
  legendItems(labels.map((l, i) => [l, (s.colors && s.colors[i]) || PALETTE[i % PALETTE.length], -1]));
  return { body, hit };
};
