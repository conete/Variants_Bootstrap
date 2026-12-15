/* ==========================================================================
   Charts: area, bar (vertical / horizontal, grouped / stacked), line, composed (bars + lines + areas, a right axis),
   scatter, pie / donut / semi-donut, radar, radial bars, sparkline. SVG, sized to the box, a shared tooltip,
   a legend that hides series, entrance animations, dark mode through the --vb-* tokens.
     <div class="vb-chart" data-vb-type="area" data-vb-data='{"labels":["Jan","Feb"],"series":[{"name":"Sales","data":[3,5]}]}'
          data-vb-options='{"stacked":true,"curve":"smooth","format":"compact"}'></div>
     VB.chart('#c', { type: 'bar', labels, series, options }).update({ series })
   1.2: plug-in types (P.chartTypes -- heatmap, calendar, treemap, sunburst, sankey, funnel, cohort, candlestick,
   waterfall, bullet, flame, polar in 09-charts-more.js), options.markers (none | auto | all | last), hover markers,
   reference lines / bands (options.lines, options.bands, options.xlines), drag to zoom (options.zoom), live data
   (chart.push), stream stacking (stacked: "stream"), range bands (a series with band: true and [low, high] values),
   data-vb-anim draw (default) | grow | fade | wave | none.
   ========================================================================== */
P.chartTypes = {};
const PALETTE = ['var(--vb-c)', 'var(--vb-accent)', 'var(--vb-teal)', 'var(--vb-warning)', 'var(--vb-info)', 'var(--vb-danger)', 'var(--vb-success)', 'var(--vb-secondary)'];
const SVG_NS = 'http://www.w3.org/2000/svg';
let chartSeq = 0;
function niceTicks(lo, hi, n = 5) {
  if (lo === hi) { hi = lo + 1; lo = Math.min(0, lo); }
  const span = hi - lo, step0 = span / Math.max(1, n - 1), mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => span / s <= n) || 10 * mag;
  const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  const out = []; for (let v = a; v <= b + step / 2; v += step) out.push(+v.toPrecision(12));
  return out;
}
/* monotone cubic path through points (no overshoot) */
function smoothPath(pts) {
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${pts[i][0] + h} ${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h} ${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]} ${pts[i + 1][1]}`; }
  return d;
}
const linePath = (pts, curve) => (curve === 'smooth' ? smoothPath(pts) : curve === 'step' ? pts.map((p, i) => (i ? `H${(pts[i - 1][0] + p[0]) / 2}V${p[1]}H${p[0]}` : `M${p[0]} ${p[1]}`)).join('') : pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(''));
const arcPath = (cx, cy, r0, r1, a0, a1) => {
  const large = a1 - a0 > Math.PI ? 1 : 0, p = (r, a) => `${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`;
  if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
  return r0 > 0 ? `M${p(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)}Z` : `M${cx} ${cy}L${p(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)}Z`;
};
function readJSON(el, attr) { try { return JSON.parse(el.getAttribute(attr) || 'null'); } catch (err) { console.warn(`[Variants Bootstrap Pro] ${attr} is not valid JSON`, err); return null; } }

VB.register('chart', '.vb-chart', el => {
  const id = `vbc${++chartSeq}`;
  let cfg = el.__vbCfg || { type: el.getAttribute('data-vb-type') || 'line', ...(readJSON(el, 'data-vb-data') || {}), options: readJSON(el, 'data-vb-options') || {} };
  const hidden = new Set();
  el.setAttribute('role', 'figure');
  const tip = document.createElement('div'); tip.className = 'vb-chart-tip'; tip.hidden = true;
  const legend = document.createElement('div'); legend.className = 'vb-chart-legend';
  let svg = null, drawn = false, zoom = null;
  const o = () => cfg.options || {};
  const fmt = v => P.format(v, o().format || el.getAttribute('data-vb-format') || '');
  const color = (s, i) => s.color || PALETTE[i % PALETTE.length];
  const type = () => cfg.type || 'line';
  function draw(animate) {
    const W = Math.max(160, el.clientWidth || 400);
    let H = +(o().height || el.getAttribute('data-vb-height') || (/^(pie|donut|semi|radar|radial|gauge|polar|sunburst)$/.test(type()) ? 260 : 240));
    let series = (cfg.series || []).map((s, i) => ({ ...s, i, color: color(s, i), off: hidden.has(i) }));
    let labels = cfg.labels || (series[0] && Array.isArray(series[0].data) ? series[0].data.map((_, i) => String(i + 1)) : []);
    /* drag-to-zoom keeps a window of the categories */
    if (zoom && /^(line|area|bar|composed)$/.test(type())) { labels = labels.slice(zoom[0], zoom[1] + 1); series = series.map(s => ({ ...s, data: s.data.slice(zoom[0], zoom[1] + 1) })); }
    let body = '';
    const defs = series.map(s => `<linearGradient id="${id}g${s.i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${s.color};stop-opacity:.42"/><stop offset="1" style="stop-color:${s.color};stop-opacity:0"/></linearGradient><linearGradient id="${id}b${s.i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${s.color}"/><stop offset="1" style="stop-color:${s.color};stop-opacity:.55"/></linearGradient>`).join('');
    const t = type();
    el.setAttribute('data-vb-kind', t);
    let hit = null;   /* (x, y) -> tooltip content */
    let plot = null;  /* the cartesian plot box, for drag-to-zoom */
    const plug = P.chartTypes[t];
    if (plug) {
      const r = plug({ W, H, series, labels, o: o(), fmt, id, el, hidden, legendItems, PALETTE, esc: escH, cfg });
      body = r.body || ''; hit = r.hit || null; if (r.H) H = r.H; if (r.defs) body = `<defs>${r.defs}</defs>${body}`;
    } else if (/^(pie|donut|semi)$/.test(t)) {
      const s = series[0] || { data: [] };
      const vals = s.data.map((v, i) => (hidden.has(i) ? 0 : +v || 0)), total = vals.reduce((a, b) => a + b, 0) || 1;
      const cx = W / 2, semi = t === 'semi', cy = semi ? H * .78 : H / 2, R = Math.min(W / 2, semi ? H * .72 : H / 2) - 8, r0 = t === 'pie' ? 0 : R * (o().hole || .62);
      const span = semi ? Math.PI : Math.PI * 2, start = semi ? -Math.PI / 2 : 0;
      let a = start;
      const slices = vals.map((v, i) => { const a0 = a, a1 = a + span * v / total; a = a1; return { i, v, a0, a1, c: (s.colors && s.colors[i]) || PALETTE[i % PALETTE.length] }; });
      body += slices.filter(x => x.v > 0).map(x => { const mid = (x.a0 + x.a1) / 2; return `<path class="vb-chart-slice" data-i="${x.i}" style="--s:${x.c};--dx:${(Math.sin(mid) * 6).toFixed(1)}px;--dy:${(-Math.cos(mid) * 6).toFixed(1)}px" d="${arcPath(cx, cy, r0, R, x.a0, x.a1)}"/>`; }).join('');
      if (r0 && o().center !== false) body += `<text class="vb-chart-center" x="${cx}" y="${cy - (semi ? 14 : 4)}" text-anchor="middle">${escH(o().centerValue ?? fmt(vals.reduce((p, q) => p + q, 0)))}</text><text class="vb-chart-center-sub" x="${cx}" y="${cy + (semi ? 6 : 16)}" text-anchor="middle">${escH(o().centerLabel || s.name || '')}</text>`;
      hit = (x, y) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > R || d < r0) return null; let ang = Math.atan2(dx, -dy); if (semi && ang < -Math.PI / 2) return null; if (!semi && ang < 0) ang += Math.PI * 2; const sl = slices.find(z => z.v > 0 && ang >= z.a0 && ang < z.a1); return sl && { title: labels[sl.i], rows: [[sl.c, s.name || '', `${fmt(sl.v)} · ${Math.round(sl.v / total * 100)}%`]], focus: sl.i }; };
      legendItems(labels.map((l, i) => [l, (s.colors && s.colors[i]) || PALETTE[i % PALETTE.length], i]));
    } else if (t === 'radar') {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 28, n = labels.length || 1;
      const max = o().max || Math.max(1, ...series.filter(s => !s.off).flatMap(s => s.data.map(Number)));
      const pt = (k, v) => { const ang = Math.PI * 2 * k / n; return [cx + R * v / max * Math.sin(ang), cy - R * v / max * Math.cos(ang)]; };
      for (let l = 1; l <= 4; l++) body += o().grid === 'circle' ? `<circle class="vb-chart-grid" cx="${cx}" cy="${cy}" r="${R * l / 4}"/>` : `<polygon class="vb-chart-grid" points="${labels.map((_, k) => pt(k, max * l / 4).join(',')).join(' ')}"/>`;
      labels.forEach((lab, k) => { const [x, y] = pt(k, max), [lx, ly] = pt(k, max * 1.13); body += `<line class="vb-chart-grid" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/><text class="vb-chart-label" x="${lx}" y="${ly + 4}" text-anchor="${Math.abs(lx - cx) < 4 ? 'middle' : lx > cx ? 'start' : 'end'}">${escH(lab)}</text>`; });
      series.filter(s => !s.off).forEach(s => { const pts = s.data.map((v, k) => pt(k, +v || 0)); body += `<polygon class="vb-chart-radar" style="--s:${s.color}" points="${pts.map(p => p.join(',')).join(' ')}"/>${pts.map(p => `<circle class="vb-chart-dot" style="--s:${s.color}" cx="${p[0]}" cy="${p[1]}" r="3"/>`).join('')}`; });
      hit = (x, y) => { const ang = (Math.atan2(x - cx, cy - y) + Math.PI * 2) % (Math.PI * 2); const k = Math.round(ang / (Math.PI * 2) * n) % n; return { title: labels[k], rows: series.filter(s => !s.off).map(s => [s.color, s.name, fmt(s.data[k])]) }; };
      legendItems(series.map(s => [s.name, s.color, s.i]));
    } else if (t === 'radial' || t === 'gauge') {
      const s = series[0] || { data: [] }, max = o().max || 100, gauge = t === 'gauge';
      const cx = W / 2, cy = gauge ? H * .8 : H / 2, R = Math.min(W / 2, gauge ? H * .75 : H / 2) - 10;
      const span = gauge ? Math.PI : Math.PI * 1.5, a0 = gauge ? -Math.PI / 2 : -Math.PI * .75;
      const n = gauge ? 1 : s.data.length, w = gauge ? R * .22 : Math.max(6, (R * .7) / n - 4);
      s.data.slice(0, n).forEach((v, k) => {
        const r1 = R - k * (w + 4), r0 = r1 - w, c = (s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], f = Math.max(0, Math.min(1, (+v || 0) / max));
        body += `<path class="vb-chart-track" d="${arcPath(cx, cy, r0, r1, a0, a0 + span)}"/><path class="vb-chart-arc" data-i="${k}" style="--s:${c}" d="${arcPath(cx, cy, r0, r1, a0, a0 + span * Math.max(.0001, f))}"/>`;
        if (!gauge) body += `<text class="vb-chart-label" x="${cx - 6}" y="${cy - (r0 + r1) / 2 + 4}" text-anchor="end">${escH(labels[k] || '')}</text>`;
      });
      if (gauge) body += `<text class="vb-chart-center" x="${cx}" y="${cy - 8}" text-anchor="middle">${escH(fmt(s.data[0]))}</text><text class="vb-chart-center-sub" x="${cx}" y="${cy + 12}" text-anchor="middle">${escH(labels[0] || s.name || '')}</text>`;
      hit = (x, y) => { const d = Math.hypot(x - cx, y - cy); const k = gauge ? 0 : Math.floor((R - d) / (w + 4)); if (k < 0 || k >= n || d > R) return null; return { title: labels[k], rows: [[(s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], s.name || '', `${fmt(s.data[k])} / ${fmt(max)}`]] }; };
      legendItems(gauge ? [] : labels.slice(0, n).map((l, k) => [l, (s.colors && s.colors[k]) || PALETTE[k % PALETTE.length], -1]));
    } else {
      /* cartesian */
      const horiz = !!o().horizontal && t === 'bar';
      const live = series.filter(s => !s.off);
      const kindOf = s => (t === 'composed' ? s.type || 'bar' : t === 'scatter' ? 'scatter' : t);
      const stacked = !!o().stacked, stream = o().stacked === 'stream' && t === 'area';
      const right = live.filter(s => s.axis === 'right');
      const left = live.filter(s => s.axis !== 'right');
      const extent = list => {
        if (!list.length) return [0, 1];
        let lo = Infinity, hi = -Infinity;
        if (stacked) labels.forEach((_, k) => { let pos = 0, neg = 0; list.filter(s => !s.band).forEach(s => { const v = +s.data[k] || 0; if (v >= 0) pos += v; else neg += v; }); hi = Math.max(hi, pos); lo = Math.min(lo, neg); });
        if (!stacked || list.some(s => s.band)) list.filter(s => !stacked || s.band).forEach(s => s.data.forEach(v => { (Array.isArray(v) ? (s.band ? v : [v[1]]) : [v]).forEach(x => { x = +x || 0; hi = Math.max(hi, x); lo = Math.min(lo, x); }); }));
        if (stream) { const m = Math.max(...labels.map((_, k) => list.reduce((a, s) => a + Math.abs(+s.data[k] || 0), 0))) / 2; return [-m, m]; }
        if (o().min !== undefined) lo = o().min; else if (o().nice !== false || lo >= 0) lo = Math.min(0, lo);
        if (o().max !== undefined) hi = o().max;
        return [lo, hi];
      };
      const ticksL = niceTicks(...extent(left)), ticksR = right.length ? niceTicks(...extent(right)) : null;
      const maxLab = Math.max(...ticksL.map(v => fmt(v).length), 2);
      const m = { l: horiz ? Math.min(W * .35, 8 + Math.max(...labels.map(s => String(s).length)) * 6.6) : 10 + maxLab * 6.8, r: ticksR ? 12 + Math.max(...ticksR.map(v => fmt(v).length)) * 6.8 : 14, t: 12, b: 26 };
      const iw = W - m.l - m.r, ih = H - m.t - m.b, n = labels.length || 1;
      const yL = v => m.t + ih - (v - ticksL[0]) / (ticksL[ticksL.length - 1] - ticksL[0]) * ih;
      const yR = ticksR ? v => m.t + ih - (v - ticksR[0]) / (ticksR[ticksR.length - 1] - ticksR[0]) * ih : yL;
      const band = (horiz ? ih : iw) / n;
      const anyBar = live.some(s => kindOf(s) === 'bar');
      const xAt = k => (anyBar || horiz ? m.l + band * (k + .5) : m.l + (n > 1 ? iw * k / (n - 1) : iw / 2));
      if (horiz) {
        const xv = v => m.l + (v - ticksL[0]) / (ticksL[ticksL.length - 1] - ticksL[0]) * iw;
        ticksL.forEach(v => { body += `<line class="vb-chart-grid" x1="${xv(v)}" x2="${xv(v)}" y1="${m.t}" y2="${m.t + ih}"/><text class="vb-chart-tick" x="${xv(v)}" y="${H - 8}" text-anchor="middle">${escH(fmt(v))}</text>`; });
        labels.forEach((lab, k) => { body += `<text class="vb-chart-tick" x="${m.l - 8}" y="${m.t + band * (k + .5) + 4}" text-anchor="end">${escH(lab)}</text>`; });
        const bars = live.filter(s => kindOf(s) === 'bar'), gw = band * .7, bw = stacked ? gw : gw / Math.max(1, bars.length);
        labels.forEach((_, k) => { let accP = 0, accN = 0; bars.forEach((s, j) => { const v = +s.data[k] || 0; let x0, x1; if (stacked) { if (v >= 0) { x0 = xv(accP); accP += v; x1 = xv(accP); } else { x1 = xv(accN); accN += v; x0 = xv(accN); } } else { x0 = xv(Math.min(0, v)); x1 = xv(Math.max(0, v)); } const y = m.t + band * k + (band - gw) / 2 + (stacked ? 0 : j * bw); body += `<rect class="vb-chart-bar vb-is-h" style="--s:${s.color};--fill:url(#${id}b${s.i})" x="${x0}" y="${y}" width="${Math.max(0, x1 - x0)}" height="${Math.max(1, bw - 2)}" rx="${o().radius ?? 4}"/>`; }); });
        hit = (x, y) => { const k = Math.floor((y - m.t) / band); if (k < 0 || k >= n || x < m.l) return null; return { title: labels[k], rows: bars.map(s => [s.color, s.name, fmt(s.data[k])]), band: [m.t + band * k, band], horiz: true }; };
      } else {
        ticksL.forEach(v => { body += `<line class="vb-chart-grid${v === 0 ? ' vb-is-zero' : ''}" x1="${m.l}" x2="${m.l + iw}" y1="${yL(v)}" y2="${yL(v)}"/><text class="vb-chart-tick" x="${m.l - 8}" y="${yL(v) + 4}" text-anchor="end">${escH(fmt(v))}</text>`; });
        if (ticksR) ticksR.forEach(v => { body += `<text class="vb-chart-tick" x="${m.l + iw + 8}" y="${yR(v) + 4}" text-anchor="start">${escH(fmt(v))}</text>`; });
        plot = { l: m.l, t: m.t, w: iw, h: ih, n, band, anyBar: live.some(s => kindOf(s) === 'bar') };
        /* thresholds: bands and reference lines on the value axis, markers on the category axis */
        const clampY = v => Math.max(m.t, Math.min(m.t + ih, v));
        (o().bands || []).forEach(b => { const y1 = clampY(yL(b.to ?? ticksL[ticksL.length - 1])), y0 = clampY(yL(b.from ?? ticksL[0])); body += `<rect class="vb-chart-band" style="--s:${b.color || 'var(--vb-danger)'}" x="${m.l}" width="${iw}" y="${y1}" height="${Math.max(0, y0 - y1)}"/>${b.label ? `<text class="vb-chart-ref-label" style="--s:${b.color || 'var(--vb-danger)'}" x="${m.l + 6}" y="${y1 + 12}">${escH(b.label)}</text>` : ''}`; });
        (o().lines || []).forEach(r => { const y = (r.axis === 'right' ? yR : yL)(r.value); body += `<line class="vb-chart-ref" style="--s:${r.color || 'var(--vb-danger)'}" x1="${m.l}" x2="${m.l + iw}" y1="${y}" y2="${y}"/>${r.label ? `<text class="vb-chart-ref-label" style="--s:${r.color || 'var(--vb-danger)'}" x="${m.l + iw - 4}" y="${y - 5}" text-anchor="end">${escH(r.label)}</text>` : ''}`; });
        const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 56))));
        labels.forEach((lab, k) => { if (k % every === 0 || k === n - 1) body += `<text class="vb-chart-tick" x="${xAt(k)}" y="${H - 8}" text-anchor="middle">${escH(lab)}</text>`; });
        (o().xlines || []).forEach(r => { const k = typeof r.at === 'number' ? r.at : labels.indexOf(r.at); if (k < 0) return; const x = xAt(k); body += `<line class="vb-chart-ref vb-is-x" style="--s:${r.color || 'var(--vb-c)'}" x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t + ih}"/>${r.label ? `<text class="vb-chart-ref-label" style="--s:${r.color || 'var(--vb-c)'}" x="${x + 4}" y="${m.t + 10}">${escH(r.label)}</text>` : ''}`; });
        const bars = live.filter(s => kindOf(s) === 'bar');
        const gw = band * (o().barWidth || .68), bw = stacked ? gw : gw / Math.max(1, bars.length);
        const stackP = labels.map(() => 0), stackN = labels.map(() => 0);
        bars.forEach((s, j) => {
          const y = s.axis === 'right' ? yR : yL;
          s.data.forEach((v, k) => {
            v = +v || 0; let top, bot;
            if (stacked) { if (v >= 0) { bot = y(stackP[k]); stackP[k] += v; top = y(stackP[k]); } else { top = y(stackN[k]); stackN[k] += v; bot = y(stackN[k]); } } else { top = y(Math.max(0, v)); bot = y(Math.min(0, v)); }
            const x = m.l + band * k + (band - gw) / 2 + (stacked ? 0 : j * bw);
            body += `<rect class="vb-chart-bar" style="--s:${s.color};--fill:url(#${id}b${s.i});--d:${k * 30}ms" x="${x.toFixed(2)}" y="${top.toFixed(2)}" width="${Math.max(1, bw - (stacked ? 0 : 3)).toFixed(2)}" height="${Math.max(0, bot - top).toFixed(2)}" rx="${stacked ? 2 : (o().radius ?? 4)}"/>`;
          });
        });
        /* areas (stacked: on top of each other), then lines, then scatter */
        const base = labels.map((_, k) => (stream ? -live.filter(s => kindOf(s) === 'area').reduce((a, s) => a + (+s.data[k] || 0), 0) / 2 : 0));
        const mk = o().markers || (o().dots === false ? 'none' : 'auto');
        const markers = (s, pts) => {
          if (mk === 'all' || (mk === 'auto' && kindOf(s) === 'line' && pts.length <= 40)) return pts.map((p, k) => `<circle class="vb-chart-dot" style="--s:${s.color};--d:${k * 40}ms" cx="${p[0]}" cy="${p[1]}" r="3"/>`).join('');
          if (mk === 'last' && pts.length) { const p = pts[pts.length - 1]; return `<circle class="vb-chart-pulse" style="--s:${s.color}" cx="${p[0]}" cy="${p[1]}" r="4"/><circle class="vb-chart-dot vb-is-last" style="--s:${s.color}" cx="${p[0]}" cy="${p[1]}" r="3.5"/>`; }
          return '';
        };
        /* range bands: a series with band: true and [low, high] values */
        live.filter(s => s.band).forEach(s => {
          const y = s.axis === 'right' ? yR : yL;
          const hiP = s.data.map((v, k) => [xAt(k), y(+(v || [])[1] || 0)]), loP = s.data.map((v, k) => [xAt(k), y(+(v || [])[0] || 0)]);
          const curve = o().curve || 'smooth';
          body += `<path class="vb-chart-range" style="--s:${s.color}" d="${linePath(hiP, curve)}${linePath(loP.slice().reverse(), curve).replace(/^M/, 'L')}Z"/>`;
        });
        live.filter(s => kindOf(s) === 'area' && !s.band).forEach(s => {
          const y = s.axis === 'right' ? yR : yL;
          const top = s.data.map((v, k) => [xAt(k), y((stacked ? base[k] : 0) + (+v || 0))]);
          const bot = s.data.map((v, k) => [xAt(k), y(stacked ? base[k] : Math.max(ticksL[0], 0))]);
          s.pts = top;
          if (stacked) s.data.forEach((v, k) => { base[k] += +v || 0; });
          const curve = o().curve || 'smooth';
          const lineD = linePath(top, curve);
          const fillD = `${lineD}L${bot[bot.length - 1][0]} ${bot[bot.length - 1][1]}${stacked ? linePath(bot.slice().reverse(), curve).replace(/^M/, 'L') : `L${bot[0][0]} ${bot[0][1]}`}Z`;
          body += `<path class="vb-chart-area" style="--s:${s.color};--fill:url(#${id}g${s.i})" d="${fillD}"/><path class="vb-chart-line" pathLength="1" style="--s:${s.color}" d="${lineD}"/>${markers(s, top)}`;
        });
        live.filter(s => kindOf(s) === 'line' && !s.band).forEach(s => {
          const y = s.axis === 'right' ? yR : yL;
          const all = s.data.map((v, k) => (v === null || v === undefined || v === '' ? null : [xAt(k), y(+v || 0)])), pts = all.filter(Boolean);   /* null = no value: the line stops */
          s.pts = all;
          if (pts.length) body += `<path class="vb-chart-line${s.dashed ? ' vb-is-dashed' : ''}" pathLength="1" style="--s:${s.color}" d="${linePath(pts, o().curve || (t === 'composed' ? 'smooth' : 'straight'))}"/>${markers(s, pts)}`;
        });
        live.filter(s => kindOf(s) === 'scatter').forEach(s => {
          const xs = s.data.map(p => (Array.isArray(p) ? +p[0] : 0)), xt = niceTicks(Math.min(...xs), Math.max(...xs));
          const xv = v => m.l + (v - xt[0]) / (xt[xt.length - 1] - xt[0]) * iw;
          body += s.data.map(p => `<circle class="vb-chart-point" style="--s:${s.color}" cx="${xv(+p[0])}" cy="${yL(+p[1])}" r="${p[2] ? Math.max(3, Math.sqrt(+p[2]) * 2) : 4.5}"/>`).join('');
        });
        hit = (x, y) => {
          if (x < m.l - 4 || x > m.l + iw + 4) return null;
          const k = anyBar ? Math.min(n - 1, Math.max(0, Math.floor((x - m.l) / band))) : Math.round((x - m.l) / (iw / Math.max(1, n - 1)));
          if (k < 0 || k >= n) return null;
          return { title: labels[k], rows: live.filter(s => kindOf(s) !== 'scatter').map(s => [s.color, s.name, s.band ? `${fmt((s.data[k] || [])[0])} – ${fmt((s.data[k] || [])[1])}` : fmt(s.data[k])]), x: xAt(k), top: m.t, bottom: m.t + ih, band: anyBar ? [m.l + band * k, band] : null,
            pts: live.filter(s => s.pts && s.pts[k]).map(s => [s.pts[k][0], s.pts[k][1], s.color]) };
        };
      }
      legendItems(series.map(s => [s.name, s.color, s.i]));
    }
    el.innerHTML = '';
    el.insertAdjacentHTML('afterbegin', `<svg class="vb-chart-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escH(el.getAttribute('aria-label') || cfg.title || `${t} chart`)}"><defs>${defs}</defs><g class="vb-chart-body${animate ? ' vb-is-entering' : ''}">${body}</g><g class="vb-chart-hover"></g><rect class="vb-chart-sel" hidden/></svg>`);
    if (zoom) el.insertAdjacentHTML('beforeend', `<button type="button" class="vb-chart-reset">${icon('zoom-out')} Reset zoom</button>`);
    svg = el.querySelector('svg');
    el.append(tip, legend);
    legend.hidden = o().legend === false || !legend.children.length;
    /* tooltip */
    const hov = svg.querySelector('.vb-chart-hover');
    const move = e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      const h = hit && hit(x, y);
      svg.querySelectorAll('.vb-is-focus').forEach(n => n.classList.remove('vb-is-focus'));
      if (!h || !h.rows.length) { tip.hidden = true; hov.innerHTML = ''; return; }
      if (h.focus !== undefined) { const f = svg.querySelector(`[data-i="${h.focus}"]`); if (f) f.classList.add('vb-is-focus'); }
      hov.innerHTML = (h.pts || []).map(([px, py, c]) => `<circle class="vb-chart-hot" style="--s:${c}" cx="${px}" cy="${py}" r="5"/>`).join('') + (h.band ? (h.horiz ? `<rect class="vb-chart-cursor" x="0" width="${W}" y="${h.band[0]}" height="${h.band[1]}"/>` : `<rect class="vb-chart-cursor" x="${h.band[0]}" width="${h.band[1]}" y="${h.top}" height="${h.bottom - h.top}"/>`) : h.x !== undefined ? `<line class="vb-chart-crosshair" x1="${h.x}" x2="${h.x}" y1="${h.top}" y2="${h.bottom}"/>` : '') + (h.extra || '');
      tip.innerHTML = `${h.title !== undefined ? `<b>${escH(h.title)}</b>` : ''}${h.rows.map(([c, nm, v]) => `<div><i style="background:${c}"></i><span>${escH(nm || '')}</span><em>${escH(v)}</em></div>`).join('')}`;
      tip.hidden = false;
      const er = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      let tx = e.clientX - er.left + 14, ty = e.clientY - er.top - th - 10;
      if (tx + tw > er.width) tx = e.clientX - er.left - tw - 14;
      if (ty < 0) ty = e.clientY - er.top + 16;
      tip.style.transform = `translate(${Math.round(tx)}px, ${Math.round(ty)}px)`;
    };
    svg.addEventListener('pointermove', e => { if (!selecting) move(e); });
    /* drag across the plot to zoom into a range of categories (options.zoom); double-click or the button resets */
    if (o().zoom && plot) {
      const sel = svg.querySelector('.vb-chart-sel'), toX = e => { const r = svg.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
      const idx = x => { const n = plot.n; return clamp(plot.anyBar ? Math.floor((x - plot.l) / plot.band) : Math.round((x - plot.l) / (plot.w / Math.max(1, n - 1))), 0, n - 1); };
      pdrag(svg, {
        start(e) { const x = toX(e); if (x < plot.l || x > plot.l + plot.w) return false; return { x0: x }; },
        move(e, st) { selecting = true; tip.hidden = true; const x = clamp(toX(e), plot.l, plot.l + plot.w); sel.hidden = false; sel.setAttribute('x', Math.min(st.x0, x)); sel.setAttribute('width', Math.abs(x - st.x0)); sel.setAttribute('y', plot.t); sel.setAttribute('height', plot.h); st.x1 = x; },
        end(e, st, moved) {
          selecting = false; sel.hidden = true;
          if (!moved || st.x1 === undefined) return;
          const a = idx(Math.min(st.x0, st.x1)), b = idx(Math.max(st.x0, st.x1));
          if (b - a < 1) return;
          const off = zoom ? zoom[0] : 0;
          zoom = [off + a, off + b]; draw(true); emit(el, 'zoom', { from: zoom[0], to: zoom[1] });
        }
      });
      svg.addEventListener('dblclick', () => { if (zoom) { zoom = null; draw(true); emit(el, 'zoom', { from: null, to: null }); } });
    }
    svg.addEventListener('pointerleave', () => { tip.hidden = true; hov.innerHTML = ''; svg.querySelectorAll('.vb-is-focus').forEach(n => n.classList.remove('vb-is-focus')); });
    const rb = el.querySelector('.vb-chart-reset'); if (rb) rb.addEventListener('click', () => { zoom = null; draw(true); emit(el, 'zoom', { from: null, to: null }); });
    drawn = true;
  }
  let selecting = false;
  function legendItems(items) {
    legend.innerHTML = items.filter(([n]) => n).map(([n, c, i]) => `<button type="button" class="vb-chart-key${i >= 0 && hidden.has(i) ? ' vb-is-off' : ''}" data-i="${i}"${i < 0 ? ' disabled' : ''}><i style="background:${c}"></i>${escH(n)}</button>`).join('');
  }
  legend.addEventListener('click', e => {
    const b = e.target.closest('.vb-chart-key'); if (!b) return;
    const i = +b.getAttribute('data-i'); if (i < 0) return;
    if (hidden.has(i)) hidden.delete(i); else hidden.add(i);
    draw(false);
    emit(el, 'legend', { index: i, hidden: hidden.has(i) });
  });
  let lastW = 0;
  const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = el.clientWidth; if (drawn && Math.abs(w - lastW) > 2) { lastW = w; draw(false); } }) : null;
  const start = () => { lastW = el.clientWidth; draw(!reducedMotion()); if (ro) ro.observe(el); };
  if (window.IntersectionObserver) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); start(); } }, { threshold: .15 }); io.observe(el); draw(false); el.querySelector('.vb-chart-body').classList.add('vb-is-waiting'); }
  else start();
  return {
    el, update(next) { cfg = { ...cfg, ...next, options: { ...cfg.options, ...(next.options || {}) } }; draw(true); }, get config() { return cfg; }, redraw: () => draw(false),
    /* live data: add one point to every series (values in series order), keep the last `max` */
    push(label, values, max = 0) {
      cfg.labels = [...(cfg.labels || []), label];
      (cfg.series || []).forEach((s, i) => { s.data = [...s.data, Array.isArray(values) ? values[i] : values]; });
      if (max && cfg.labels.length > max) { const cut = cfg.labels.length - max; cfg.labels = cfg.labels.slice(cut); cfg.series.forEach(s => { s.data = s.data.slice(cut); }); }
      draw(false); el.classList.remove('vb-is-ticking'); reflow(el); el.classList.add('vb-is-ticking');
    },
    zoom(a, b) { zoom = a === null || a === undefined ? null : [a, b]; draw(true); }
  };
});
VB.chart = (t, cfg) => { const el = resolve(t); if (!el) return null; const cur = (store.get(el) || {}).chart; if (cur && cur.update) { cur.update(cfg || {}); return cur; } el.__vbCfg = cfg; el.classList.add('vb-chart'); return VB.get(el, 'chart'); };

/* ----- sparkline: <span class="vb-spark" data-vb-values="3,5,4,8,6" data-vb-variant="line | area | bars"></span> ----- */
VB.register('spark', '.vb-spark', el => {
  const vals = (el.getAttribute('data-vb-values') || '').split(',').map(Number).filter(v => !isNaN(v));
  const look = variantOf(el) || 'area';
  const W = 100, H = 30, lo = Math.min(...vals), hi = Math.max(...vals), n = vals.length;
  const y = v => H - 2 - (hi === lo ? .5 : (v - lo) / (hi - lo)) * (H - 4);
  const pts = vals.map((v, i) => [n > 1 ? i * W / (n - 1) : W / 2, y(v)]);
  const sid = `vbs${++chartSeq}`;
  let inner = '';
  if (look === 'bars') inner = vals.map((v, i) => `<rect x="${i * W / n + .8}" y="${y(v)}" width="${W / n - 1.6}" height="${H - y(v)}" rx="1"/>`).join('');
  else inner = `${look === 'area' ? `<path class="vb-spark-fill" fill="url(#${sid})" d="${smoothPath(pts)}L${W} ${H}L0 ${H}Z"/>` : ''}<path class="vb-spark-line" d="${smoothPath(pts)}" pathLength="1"/><circle cx="${pts[n - 1][0]}" cy="${pts[n - 1][1]}" r="2.2"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${sid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>${inner}</svg>`;
  el.classList.toggle('vb-is-down', vals.length > 1 && vals[n - 1] < vals[0]);
  return { el };
});
