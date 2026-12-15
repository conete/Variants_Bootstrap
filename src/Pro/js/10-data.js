/* ==========================================================================
   Data: a virtual-scrolling data grid (also a tree grid and a master-detail table), a pivot table, a spreadsheet
   with formulas and collaborators, a multi-currency ledger with reconciliation.
   ========================================================================== */

/* ----- data grid: <div class="vb-grid" data-vb-columns='[{"key":"name","label":"Name","width":200}]' data-vb-rows='[...]'>
   only the rows in view are in the page (100 000 rows scroll smoothly); sort (click a header, Shift for a second key),
   resize (drag a header edge), the first column(s) frozen (frozen: true), select (data-vb-select), quick search
   (data-vb-search); rows with "children" make a tree grid (data-vb-tree); data-vb-detail opens a detail panel under
   a row (master-detail). Column types: text, number, money:EUR, percent, date, badge, progress, avatar, tags, bool.
   VB.get(el, 'grid').setRows(rows) / .rows / .selected; vb:select, vb:sort, vb:open ----- */
const gridCell = (c, v, row) => {
  const t = c.type || 'text';
  if (v === null || v === undefined || v === '') return '<span class="vb-grid-empty">–</span>';
  if (t === 'number' || t === 'percent' || t.startsWith('money')) return escH(P.format(v, t === 'number' ? (c.format || '') : t === 'percent' ? 'percent' : `currency:${t.split(':')[1] || 'USD'}`));
  if (t === 'date') return escH(new Date(v).toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short', year: 'numeric' }));
  if (t === 'badge') return `<span class="vb-badge vb-${(c.colors && c.colors[v]) || 'secondary'}" data-vb-variant="soft">${escH(v)}</span>`;
  if (t === 'progress') return `<span class="vb-grid-bar"><i style="--vb-p:${Math.max(0, Math.min(100, +v))}%"></i></span><span class="vb-grid-num">${escH(Math.round(+v))}%</span>`;
  if (t === 'avatar') return `<span class="vb-avatar vb-xs" data-vb-name="${escH(v)}"></span> ${escH(v)}`;
  if (t === 'tags') return [].concat(v).map(x => `<span class="vb-grid-tag">${escH(x)}</span>`).join('');
  if (t === 'bool') return v ? `<span class="vb-grid-yes">${icon('check')}</span>` : '<span class="vb-grid-empty">–</span>';
  return escH(v);
};
VB.register('grid', '.vb-grid', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  let cols = read('data-vb-columns') || [], data = read('data-vb-rows') || [];
  const RH = +el.getAttribute('data-vb-row-h') || 40, DH = +el.getAttribute('data-vb-detail-h') || 170, select = el.hasAttribute('data-vb-select'), tree = el.hasAttribute('data-vb-tree'), detail = el.hasAttribute('data-vb-detail');
  let sorts = [], q = '', flat = [], offs = [0], openRows = new Set(), shown = new Set(), selected = new Set(), lastSel = null;
  el.innerHTML = `${el.hasAttribute('data-vb-search') ? `<div class="vb-grid-tools"><label class="vb-grid-search">${icon('search')}<input type="search" placeholder="${T('search')}" aria-label="${T('search')}"></label><span class="vb-grid-count"></span></div>` : ''}<div class="vb-grid-view" tabindex="0" role="grid"><div class="vb-grid-head" role="row"></div><div class="vb-grid-spacer"><div class="vb-grid-rows"></div></div></div><div class="vb-grid-foot"></div>`;
  const view = el.querySelector('.vb-grid-view'), head = el.querySelector('.vb-grid-head'), spacer = el.querySelector('.vb-grid-spacer'), body = el.querySelector('.vb-grid-rows'), foot = el.querySelector('.vb-grid-foot');
  const lead = (select ? 1 : 0) + (detail ? 1 : 0);
  const template = () => { el.style.setProperty('--vb-cols', [...(select ? ['2.6em'] : []), ...(detail ? ['2.4em'] : []), ...cols.map(c => `${c.width || 150}px`)].join(' ')); el.style.setProperty('--vb-grid-w', `${cols.reduce((a, c) => a + (c.width || 150), 0) + lead * 40}px`); };
  const id = r => r.__id ?? (r.__id = uid('gr'));
  /* flatten: search keeps the ancestors of matches, sort keeps siblings together, closed tree nodes hide their children */
  const match = r => !q || cols.some(c => String(r[c.key] ?? '').toLowerCase().includes(q)) || (r.children || []).some(match);
  const sorted = list => (sorts.length ? [...list].sort((a, b) => { for (const s of sorts) { const x = a[s.key], y = b[s.key], d = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); if (d) return s.dir * d; } return 0; }) : list);
  function build() {
    flat = [];
    const walk = (list, lvl) => sorted(list.filter(match)).forEach(r => {
      flat.push({ r, lvl, kids: tree && r.children && r.children.length });
      if (detail && openRows.has(id(r))) flat.push({ r, lvl, detail: true });
      if (tree && r.children && (openRows.has(id(r)) || q)) walk(r.children, lvl + 1);
    });
    walk(data, 0);
    offs = [0]; flat.forEach(f => offs.push(offs[offs.length - 1] + (f.detail ? DH : RH)));
    spacer.style.height = `${offs[offs.length - 1]}px`;
    const cnt = el.querySelector('.vb-grid-count'); if (cnt) cnt.textContent = `${flat.filter(f => !f.detail).length.toLocaleString()} ${T('results')}`;
    foot.textContent = select && selected.size ? `${selected.size} selected` : '';
    render(true);
  }
  function header() {
    const sortOf = k => sorts.findIndex(s => s.key === k);
    head.innerHTML = (select ? `<div class="vb-grid-th vb-grid-chk"><input type="checkbox" aria-label="Select all"></div>` : '') + (detail ? '<div class="vb-grid-th"></div>' : '') + cols.map((c, i) => {
      const k = sortOf(c.key), s = sorts[k];
      return `<div class="vb-grid-th${c.frozen ? ' vb-is-frozen' : ''}${['number', 'percent'].includes(c.type) || String(c.type).startsWith('money') ? ' vb-is-num' : ''}${s ? ' vb-is-sorted' : ''}" role="columnheader" data-c="${i}" aria-sort="${s ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}"><span>${escH(c.label || c.key)}</span>${c.sort !== false ? `<i class="vb-grid-sort">${s ? (s.dir > 0 ? '↑' : '↓') : '↕'}${sorts.length > 1 && s ? `<sub>${k + 1}</sub>` : ''}</i>` : ''}<span class="vb-grid-resizer" data-r="${i}"></span></div>`;
    }).join('');
    const all = head.querySelector('.vb-grid-chk input'); if (all) { const n = flat.filter(f => !f.detail).length; all.checked = !!n && selected.size >= n; all.indeterminate = selected.size > 0 && selected.size < n; }
    let left = 0;   /* frozen columns stick at their running offset */
    [...head.children].forEach((th, i) => { if (i < lead || th.classList.contains('vb-is-frozen')) { th.style.left = `${left}px`; th.classList.add('vb-is-sticky'); } left += i < lead ? 40 : (cols[i - lead] || {}).width || 150; });
  }
  let last = [-1, -1];
  function render(force) {
    const top = view.scrollTop - head.offsetHeight, h = view.clientHeight;
    let a = 0, b = offs.length - 1; while (a < b) { const m = (a + b) >> 1; if (offs[m + 1] <= top) a = m + 1; else b = m; }
    const start = Math.max(0, a - 6); let end = start; while (end < flat.length && offs[end] < top + h + RH * 6) end++;
    if (!force && start === last[0] && end === last[1]) return;
    last = [start, end];
    body.style.transform = `translateY(${offs[start]}px)`;
    let lefts = [], x = 0; for (let i = 0; i < lead + cols.length; i++) { lefts.push(x); x += i < lead ? 40 : (cols[i - lead].width || 150); }
    const stick = i => (i < lead || (cols[i - lead] && cols[i - lead].frozen) ? ` vb-is-sticky" style="left:${lefts[i]}px` : '');
    body.innerHTML = flat.slice(start, end).map((f, k) => {
      const rid = id(f.r), n = start + k;
      if (f.detail) return `<div class="vb-grid-detail" style="height:${DH}px" data-id="${rid}"><div class="vb-grid-detail-in">${detailOf(f.r)}</div></div>`;
      const cells = cols.map((c, i) => `<div class="vb-grid-td${['number', 'percent'].includes(c.type) || String(c.type).startsWith('money') ? ' vb-is-num' : ''}${stick(lead + i)}" role="gridcell">${i === 0 && tree ? `<span class="vb-grid-indent" style="--vb-lvl:${f.lvl}"></span>${f.kids ? `<button type="button" class="vb-grid-twist${openRows.has(rid) || q ? ' vb-is-open' : ''}" aria-label="Expand">${icon('chevron-right')}</button>` : '<span class="vb-grid-twist-sp"></span>'}` : ''}${gridCell(c, f.r[c.key], f.r)}</div>`).join('');
      return `<div class="vb-grid-tr${selected.has(rid) ? ' vb-is-selected' : ''}${n % 2 ? ' vb-is-odd' : ''}${shown.has(rid) ? '' : ' vb-is-new'}" role="row" data-id="${rid}" data-n="${n}" style="height:${RH}px">${select ? `<div class="vb-grid-td vb-grid-chk${stick(0)}"><input type="checkbox" aria-label="Select row"${selected.has(rid) ? ' checked' : ''}></div>` : ''}${detail ? `<div class="vb-grid-td${stick(select ? 1 : 0)}"><button type="button" class="vb-grid-twist${openRows.has(rid) ? ' vb-is-open' : ''}" data-detail aria-label="Details">${icon('chevron-right')}</button></div>` : ''}${cells}</div>`;
    }).join('');
    flat.slice(start, end).forEach(f => shown.add(id(f.r)));
    VB.init(body);
  }
  /* the detail panel: a function (VB.get(el,'grid').detail = r => html), else the other fields and the row's "items" as a small table */
  let detailFn = null;
  const detailOf = r => {
    if (detailFn) return detailFn(r);
    const extra = Object.entries(r).filter(([k, v]) => !k.startsWith('__') && k !== 'items' && k !== 'children' && typeof v !== 'object');
    const items = Array.isArray(r.items) ? `<table class="vb-table" data-vb-variant="lines" data-vb-responsive="scroll"><thead><tr>${Object.keys(r.items[0] || {}).map(k => `<th>${escH(k)}</th>`).join('')}</tr></thead><tbody>${r.items.map(it => `<tr>${Object.values(it).map(v => `<td>${escH(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
    return `<dl class="vb-grid-dl">${extra.map(([k, v]) => `<div><dt>${escH(k)}</dt><dd>${escH(v)}</dd></div>`).join('')}</dl>${items}`;
  };
  let raf = 0;
  view.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => render(false)); }, { passive: true });
  view.addEventListener('click', e => {
    const tw = e.target.closest('.vb-grid-twist');
    const tr = e.target.closest('.vb-grid-tr');
    if (tw && tr) { const rid = tr.getAttribute('data-id'); if (openRows.has(rid)) openRows.delete(rid); else openRows.add(rid); build(); emit(el, 'open', { row: flat.find(f => id(f.r) === rid).r, open: openRows.has(rid) }); return; }
    const th = e.target.closest('.vb-grid-th[data-c]');
    if (th && !e.target.closest('.vb-grid-resizer')) {
      const c = cols[+th.getAttribute('data-c')]; if (c.sort === false) return;
      const k = sorts.findIndex(s => s.key === c.key), cur = sorts[k];
      if (!e.shiftKey) sorts = cur ? (cur.dir > 0 ? [{ key: c.key, dir: -1 }] : []) : [{ key: c.key, dir: 1 }];
      else if (cur) { if (cur.dir > 0) cur.dir = -1; else sorts.splice(k, 1); } else sorts.push({ key: c.key, dir: 1 });
      header(); build(); emit(el, 'sort', { sorts: sorts.map(s => ({ ...s })) }); return;
    }
    if (e.target.matches('.vb-grid-th.vb-grid-chk input')) { const on = e.target.checked; selected.clear(); if (on) flat.forEach(f => { if (!f.detail) selected.add(id(f.r)); }); build(); header(); emit(el, 'select', { rows: api.selected }); return; }
    if (tr && select) {
      const rid = tr.getAttribute('data-id'), n = +tr.getAttribute('data-n');
      if (e.shiftKey && lastSel !== null) { const [a, b] = [Math.min(lastSel, n), Math.max(lastSel, n)]; for (let i = a; i <= b; i++) if (!flat[i].detail) selected.add(id(flat[i].r)); }
      else if (e.target.matches('input') || e.ctrlKey || e.metaKey) { if (selected.has(rid)) selected.delete(rid); else selected.add(rid); }
      else { selected.clear(); selected.add(rid); }
      lastSel = n; render(true); header(); foot.textContent = selected.size ? `${selected.size} selected` : ''; emit(el, 'select', { rows: api.selected });
    }
  });
  /* column resize */
  pdrag(head, { selector: '.vb-grid-resizer', start(e, h) { const i = +h.getAttribute('data-r'); return { i, w: cols[i].width || 150 }; }, move(e, s, dx) { cols[s.i].width = Math.max(60, s.w + dx); template(); header(); render(true); }, end() { emit(el, 'resize', { columns: cols.map(c => ({ key: c.key, width: c.width })) }); } });
  const search = el.querySelector('.vb-grid-search input');
  if (search) { let t; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { q = search.value.trim().toLowerCase(); view.scrollTop = 0; build(); }, 120); }); }
  /* keyboard: arrows scroll a row, Page keys a page */
  view.addEventListener('keydown', e => { const d = { ArrowDown: RH, ArrowUp: -RH, PageDown: view.clientHeight - RH, PageUp: -(view.clientHeight - RH) }[e.key]; if (d) { e.preventDefault(); view.scrollTop += d; } });
  const api = {
    el, setRows(r) { data = r || []; shown = new Set(); build(); header(); }, setColumns(c) { cols = c; template(); header(); build(); },
    get rows() { return data; }, get selected() { return flat.filter(f => !f.detail && selected.has(id(f.r))).map(f => f.r); },
    set detail(fn) { detailFn = fn; render(true); }, expandAll() { const all = l => l.forEach(r => { if (r.children) { openRows.add(id(r)); all(r.children); } }); all(data); build(); }, collapseAll() { openRows.clear(); build(); }
  };
  template(); build(); header();
  if (el.hasAttribute('data-vb-expanded')) api.expandAll();
  return api;
});

/* ----- pivot table: <div class="vb-pivot" data-vb-rows='[records]' data-vb-config='{"rows":["region"],"cols":["year"],"values":"sales","agg":"sum"}'>
   drag the field chips between Fields, Rows, Columns and Values (the ranking's drag engine); sum | count | avg | min | max;
   subtotals, grand totals, a heat shade; vb:change ----- */
VB.register('pivot', '.vb-pivot', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const data = read('data-vb-rows') || [], cfg = Object.assign({ rows: [], cols: [], values: '', agg: 'sum' }, read('data-vb-config') || {});
  const fields = Object.keys(data[0] || {}), num = f => data.every(r => typeof r[f] === 'number');
  const fmt = v => P.format(v, el.getAttribute('data-vb-format') || (cfg.agg === 'count' ? '0' : ''));
  el.innerHTML = `<div class="vb-pivot-zones">${[['fields', 'Fields'], ['rows', 'Rows'], ['cols', 'Columns'], ['values', 'Values']].map(([k, l]) => `<div class="vb-pivot-zone" data-zone="${k}"><b>${l}</b><div class="vb-pivot-list" data-zone="${k}"></div>${k === 'values' ? `<select class="vb-pivot-agg" aria-label="Aggregate">${['sum', 'count', 'avg', 'min', 'max'].map(a => `<option${a === cfg.agg ? ' selected' : ''}>${a}</option>`).join('')}</select>` : ''}</div>`).join('')}</div><div class="vb-pivot-out"></div>`;
  const chip = f => `<span class="vb-pivot-chip${num(f) ? ' vb-is-num' : ''}" data-f="${escH(f)}">${icon(num(f) ? 'hash' : 'type')}${escH(f)}</span>`;
  const used = [...cfg.rows, ...cfg.cols, cfg.values].filter(Boolean);
  const list = z => el.querySelector(`.vb-pivot-list[data-zone="${z}"]`);
  list('fields').innerHTML = fields.filter(f => !used.includes(f)).map(chip).join('');
  list('rows').innerHTML = cfg.rows.map(chip).join(''); list('cols').innerHTML = cfg.cols.map(chip).join(''); list('values').innerHTML = cfg.values ? chip(cfg.values) : '';
  const out = el.querySelector('.vb-pivot-out');
  const keyOf = (r, fs) => fs.map(f => r[f]).join('\u0001');
  function agg(rows) { if (!rows.length) return null; const v = rows.map(r => +r[cfg.values] || 0); switch (cfg.agg) { case 'count': return rows.length; case 'avg': return v.reduce((a, b) => a + b, 0) / v.length; case 'min': return Math.min(...v); case 'max': return Math.max(...v); default: return v.reduce((a, b) => a + b, 0); } }
  function draw() {
    const R = cfg.rows, C = cfg.cols;
    if (!cfg.values && cfg.agg !== 'count') { out.innerHTML = '<p class="vb-pivot-hint">Drag a number field into Values.</p>'; return; }
    const uniq = fs => [...new Map(data.map(r => [keyOf(r, fs), fs.map(f => r[f])])).entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
    const rk = R.length ? uniq(R) : [['', []]], ck = C.length ? uniq(C) : [['', []]];
    const cell = (rKey, cKey) => agg(data.filter(r => (!R.length || keyOf(r, R) === rKey) && (!C.length || keyOf(r, C) === cKey)));
    const all = rk.flatMap(([r]) => ck.map(([c]) => cell(r, c))).filter(v => v !== null), hi = Math.max(...all, 1), lo = Math.min(...all, 0);
    const shade = v => (v === null ? '' : ` style="--vb-heat:${Math.round(scaleT(v, lo, hi) * 100)}%"`);
    let h = `<table class="vb-pivot-table"><thead><tr><th>${escH(R.join(' / ') || '')}</th>${ck.map(([, vals]) => `<th class="vb-is-num">${escH(vals.join(' / ') || cfg.agg)}</th>`).join('')}${C.length ? '<th class="vb-is-num vb-is-total">Total</th>' : ''}</tr></thead><tbody>`;
    let prev = [];
    rk.forEach(([rKey, vals], i) => {
      /* a subtotal row when the first row field changes (two or more row fields) */
      if (R.length > 1 && i && vals[0] !== prev[0]) h += subtotal(prev[0]);
      h += `<tr style="--vb-i:${i}"><th>${vals.map((v, k) => (k < vals.length - 1 && prev[k] === v && R.length > 1 ? '<span class="vb-pivot-rep"></span>' : `<span>${escH(v)}</span>`)).join(' · ')}</th>${ck.map(([cKey]) => { const v = cell(rKey, cKey); return `<td class="vb-is-num"${shade(v)}>${v === null ? '' : escH(fmt(v))}</td>`; }).join('')}${C.length ? `<td class="vb-is-num vb-is-total">${escH(fmt(agg(data.filter(r => keyOf(r, R) === rKey))))}</td>` : ''}</tr>`;
      prev = vals;
    });
    if (R.length > 1) h += subtotal(prev[0]);
    function subtotal(v0) { const rows = data.filter(r => r[R[0]] === v0); return `<tr class="vb-pivot-sub"><th>${escH(v0)} total</th>${ck.map(([cKey]) => `<td class="vb-is-num">${escH(fmt(agg(rows.filter(r => !C.length || keyOf(r, C) === cKey))) ?? '')}</td>`).join('')}${C.length ? `<td class="vb-is-num vb-is-total">${escH(fmt(agg(rows)))}</td>` : ''}</tr>`; }
    h += `</tbody><tfoot><tr><th>Grand total</th>${ck.map(([cKey]) => `<td class="vb-is-num">${escH(fmt(agg(data.filter(r => !C.length || keyOf(r, C) === cKey))))}</td>`).join('')}${C.length ? `<td class="vb-is-num vb-is-total">${escH(fmt(agg(data)))}</td>` : ''}</tr></tfoot></table>`;
    out.innerHTML = h;
  }
  const sync = () => {
    const get = z => [...list(z).children].map(c => c.getAttribute('data-f'));
    cfg.rows = get('rows'); cfg.cols = get('cols');
    const v = get('values'); if (v.length > 1) { v.slice(0, -1).forEach(f => list('fields').appendChild(list('values').querySelector(`[data-f="${CSS.escape(f)}"]`))); }
    cfg.values = get('values')[0] || '';
    draw(); emit(el, 'change', { config: { ...cfg } });
  };
  sortable(el, { item: '.vb-pivot-chip', lists: '.vb-pivot-list', axis: 'x', tilt: 0, onDrop: sync });
  el.querySelector('.vb-pivot-agg').addEventListener('change', e => { cfg.agg = e.target.value; draw(); emit(el, 'change', { config: { ...cfg } }); });
  draw();
  return { el, get config() { return { ...cfg }; }, set(c) { Object.assign(cfg, c); draw(); } };
});

/* ----- spreadsheet: <div class="vb-sheet" data-vb-cols="8" data-vb-rows="20" data-vb-cells='{"A1":"Item","B2":"=SUM(B3:B9)"}'>
   formulas (+ - * / ^, ranges, SUM AVERAGE MIN MAX COUNT ROUND ABS IF), a formula bar, select a range with the mouse or
   Shift + arrows, type to edit, Enter / Tab move, Delete clears, copy / paste as tab-separated text; collaborators:
   .presence([{ name, color, cell }]) draws their cursors; .set(ref, value) (a remote edit flashes); vb:change ----- */
const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const parseRef = r => { const m = /^([A-Z]+)(\d+)$/.exec(r); if (!m) return null; let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return [c - 1, +m[2] - 1]; };
function formula(src, get) {
  let i = 0; const s = src.replace(/\s+/g, '');
  const peek = () => s[i], eat = ch => (s[i] === ch ? (i++, true) : false);
  const fn = { SUM: a => a.reduce((x, y) => x + y, 0), AVERAGE: a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), MIN: a => Math.min(...a), MAX: a => Math.max(...a), COUNT: a => a.length, ROUND: (a) => Math.round(a[0] * 10 ** (a[1] || 0)) / 10 ** (a[1] || 0), ABS: a => Math.abs(a[0]), IF: a => (a[0] ? a[1] : a[2]) };
  const range = (a, b) => { const [c0, r0] = parseRef(a), [c1, r1] = parseRef(b), out = []; for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) { const v = get(colName(c) + (r + 1)); if (typeof v === 'number') out.push(v); } return out; };
  function atom() {
    if (eat('(')) { const v = cmp(); eat(')'); return v; }
    if (eat('-')) return -atom();
    let m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (m) { i += m[0].length; return +m[0]; }
    m = /^[A-Z]+\d*/.exec(s.slice(i)); if (!m) throw new Error('syntax');
    i += m[0].length;
    if (fn[m[0]] && eat('(')) { const args = []; if (!eat(')')) { do { const r = /^([A-Z]+\d+):([A-Z]+\d+)/.exec(s.slice(i)); if (r) { i += r[0].length; args.push(...range(r[1], r[2])); } else args.push(cmp()); } while (eat(',')); eat(')'); } return fn[m[0]](args); }
    const v = get(m[0]); if (typeof v === 'string' && v.startsWith('#')) throw new Error(v); return typeof v === 'number' ? v : +v || 0;
  }
  function pow() { let v = atom(); while (eat('^')) v **= atom(); return v; }
  function mul() { let v = pow(); for (;;) { if (eat('*')) v *= pow(); else if (eat('/')) { const d = pow(); if (!d) throw new Error('#DIV/0!'); v /= d; } else return v; } }
  function add() { let v = mul(); for (;;) { if (eat('+')) v += mul(); else if (eat('-')) v -= mul(); else return v; } }
  function cmp() { const v = add(); for (const op of ['>=', '<=', '<>', '>', '<', '=']) if (s.startsWith(op, i)) { i += op.length; const w = add(); return { '>=': v >= w, '<=': v <= w, '<>': v !== w, '>': v > w, '<': v < w, '=': v === w }[op] ? 1 : 0; } return v; }
  const v = cmp(); if (i < s.length) throw new Error('syntax'); return v;
}
VB.register('sheet', '.vb-sheet', el => {
  const NC = +el.getAttribute('data-vb-cols') || 8, NR = +el.getAttribute('data-vb-rows') || 20;
  let raw = {}; try { raw = JSON.parse(el.getAttribute('data-vb-cells') || '{}'); } catch (_) { /* empty sheet */ }
  const fmtOf = {}; Object.keys(raw).forEach(k => { const m = /^(.*)\|(money|percent|0\.0+)$/.exec(String(raw[k])); if (m) { raw[k] = m[1]; fmtOf[k] = m[2]; } });
  el.innerHTML = `<div class="vb-sheet-bar"><span class="vb-sheet-ref">A1</span><span class="vb-sheet-fx">fx</span><input class="vb-sheet-input" aria-label="Formula"></div><div class="vb-sheet-scroll"><table class="vb-sheet-grid" role="grid"><thead><tr><th></th>${Array.from({ length: NC }, (_, c) => `<th>${colName(c)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: NR }, (_, r) => `<tr><th>${r + 1}</th>${Array.from({ length: NC }, (_, c) => `<td data-ref="${colName(c)}${r + 1}"></td>`).join('')}</tr>`).join('')}</tbody></table><div class="vb-sheet-sel" hidden></div><div class="vb-sheet-people"></div></div>`;
  const grid = el.querySelector('.vb-sheet-grid'), bar = el.querySelector('.vb-sheet-input'), refBox = el.querySelector('.vb-sheet-ref'), selBox = el.querySelector('.vb-sheet-sel'), scroll = el.querySelector('.vb-sheet-scroll'), people = el.querySelector('.vb-sheet-people');
  const td = ref => grid.querySelector(`td[data-ref="${ref}"]`);
  const cache = {};
  const value = (ref, seen = new Set()) => {
    if (ref in cache) return cache[ref];
    const r = raw[ref]; if (r === undefined || r === '') return '';
    if (String(r).startsWith('=')) { if (seen.has(ref)) return '#CYCLE!'; seen.add(ref); try { const v = formula(String(r).slice(1).toUpperCase(), x => value(x, seen)); return (cache[ref] = Math.round(v * 1e10) / 1e10); } catch (e) { return (cache[ref] = String(e.message).startsWith('#') ? e.message : '#ERROR!'); } }
    const n = +String(r).replace(/,/g, ''); return (cache[ref] = String(r).trim() !== '' && !isNaN(n) ? n : r);
  };
  const show = v => (typeof v === 'number' ? v : v);
  function paint() {
    Object.keys(cache).forEach(k => delete cache[k]);
    grid.querySelectorAll('td').forEach(c => {
      const ref = c.getAttribute('data-ref'), v = value(ref), f = fmtOf[ref];
      c.textContent = typeof v === 'number' ? (f === 'money' ? P.format(v, `currency:${el.getAttribute('data-vb-currency') || 'EUR'}`) : f === 'percent' ? P.format(v * 100, 'percent') : f ? P.format(v, f) : P.format(v)) : show(v);
      c.classList.toggle('vb-is-num', typeof v === 'number'); c.classList.toggle('vb-is-err', typeof v === 'string' && v.startsWith('#')); c.classList.toggle('vb-is-formula', String(raw[ref] || '').startsWith('='));
    });
  }
  let cur = [0, 0], anchor = [0, 0], editing = null;
  const refOf = ([c, r]) => colName(c) + (r + 1);
  function select(p, extend) {
    cur = [clamp(p[0], 0, NC - 1), clamp(p[1], 0, NR - 1)]; if (!extend) anchor = [...cur];
    const a = td(refOf([Math.min(anchor[0], cur[0]), Math.min(anchor[1], cur[1])])), b = td(refOf([Math.max(anchor[0], cur[0]), Math.max(anchor[1], cur[1])]));
    const sr = scroll.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    Object.assign(selBox.style, { left: `${ra.left - sr.left + scroll.scrollLeft}px`, top: `${ra.top - sr.top + scroll.scrollTop}px`, width: `${rb.right - ra.left}px`, height: `${rb.bottom - ra.top}px` });
    selBox.hidden = false;
    const ref = refOf(cur); refBox.textContent = anchor[0] === cur[0] && anchor[1] === cur[1] ? ref : `${refOf(anchor)}:${ref}`;
    bar.value = raw[ref] ?? '';
    td(ref).scrollIntoView({ block: 'nearest', inline: 'nearest' });
    grid.querySelectorAll('.vb-is-cur').forEach(x => x.classList.remove('vb-is-cur')); td(ref).classList.add('vb-is-cur');
  }
  function commit(ref, v, remote) {
    if ((raw[ref] ?? '') === v) return;
    raw[ref] = v; paint();
    const c = td(ref); c.classList.remove('vb-is-flash'); reflow(c); c.classList.add(remote ? 'vb-is-flash' : 'vb-is-edited');
    if (!remote) emit(el, 'change', { ref, value: v, computed: value(ref) });
  }
  function edit(start) {
    const ref = refOf(cur), c = td(ref);
    editing = ref; c.classList.add('vb-is-editing');
    c.innerHTML = '<input class="vb-sheet-edit">'; const inp = c.firstChild; inp.value = start ?? (raw[ref] ?? ''); inp.focus();
    const done = (move, keep = true) => { if (editing !== ref) return; editing = null; c.classList.remove('vb-is-editing'); if (keep) commit(ref, inp.value); else paint(); if (move) select([cur[0] + move[0], cur[1] + move[1]]); scroll.focus({ preventScroll: true }); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done([0, e.shiftKey ? -1 : 1]); } else if (e.key === 'Tab') { e.preventDefault(); done([e.shiftKey ? -1 : 1, 0]); } else if (e.key === 'Escape') done(null, false); e.stopPropagation(); });
    inp.addEventListener('blur', () => done(null));
  }
  scroll.tabIndex = 0;
  pdrag(grid, { selector: 'td', threshold: 0, start(e, c) { if (editing) return false; const p = parseRef(c.getAttribute('data-ref')); select(p, e.shiftKey); scroll.focus({ preventScroll: true }); return {}; }, move(e) { const c = document.elementFromPoint(e.clientX, e.clientY); const t = c && c.closest && c.closest('td[data-ref]'); if (t && grid.contains(t)) select(parseRef(t.getAttribute('data-ref')), true); } });
  grid.addEventListener('dblclick', e => { if (e.target.closest('td')) edit(); });
  scroll.addEventListener('keydown', e => {
    if (editing) return;
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1], Tab: [1, 0] }[e.key];
    if (mv) { e.preventDefault(); select([cur[0] + mv[0], cur[1] + mv[1]], e.shiftKey && e.key.startsWith('Arrow')); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); for (let r = Math.min(anchor[1], cur[1]); r <= Math.max(anchor[1], cur[1]); r++) for (let c = Math.min(anchor[0], cur[0]); c <= Math.max(anchor[0], cur[0]); c++) commit(refOf([c, r]), ''); return; }
    if (e.key === 'F2') { e.preventDefault(); edit(); return; }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); edit(e.key); }
  });
  scroll.addEventListener('copy', e => { const rows = []; for (let r = Math.min(anchor[1], cur[1]); r <= Math.max(anchor[1], cur[1]); r++) { const cells = []; for (let c = Math.min(anchor[0], cur[0]); c <= Math.max(anchor[0], cur[0]); c++) cells.push(raw[refOf([c, r])] ?? ''); rows.push(cells.join('\t')); } e.clipboardData.setData('text/plain', rows.join('\n')); e.preventDefault(); });
  scroll.addEventListener('paste', e => { const t = e.clipboardData.getData('text/plain'); if (!t) return; e.preventDefault(); t.replace(/\r/g, '').split('\n').filter((l, i, a) => l || i < a.length - 1).forEach((line, dr) => line.split('\t').forEach((v, dc) => { const p = [cur[0] + dc, cur[1] + dr]; if (p[0] < NC && p[1] < NR) commit(refOf(p), v); })); });
  bar.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(refOf(cur), bar.value); select([cur[0], cur[1] + 1]); scroll.focus(); } });
  /* collaborators: coloured cell frames with a name flag */
  function presence(list) {
    people.innerHTML = '';
    const sr = scroll.getBoundingClientRect();
    (list || []).forEach(p => { const c = td(p.cell); if (!c) return; const r = c.getBoundingClientRect(); people.insertAdjacentHTML('beforeend', `<span class="vb-sheet-peer" style="--vb-peer:${p.color || 'var(--vb-accent)'};left:${r.left - sr.left + scroll.scrollLeft}px;top:${r.top - sr.top + scroll.scrollTop}px;width:${r.width}px;height:${r.height}px"><b>${escH(p.name)}</b></span>`); });
  }
  paint(); requestAnimationFrame(() => select([0, 0]));
  return { el, presence, set: (ref, v) => commit(ref, String(v), true), get: ref => value(ref), get cells() { return { ...raw }; } };
});

/* ----- ledger & reconciliation: two lists (the bank statement and the books) in any currencies, converted to the base
   currency with data-vb-rates; "Auto-match" pairs equal amounts a few days apart (the pairs line up and tick), click
   one line on each side to match them by hand; the difference left to explain is at the bottom. vb:match ----- */
VB.register('ledger', '.vb-ledger', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const base = el.getAttribute('data-vb-base') || 'EUR', rates = Object.assign({ [base]: 1 }, read('data-vb-rates') || {});
  const sides = { bank: (read('data-vb-bank') || []).map((x, i) => ({ ...x, id: `b${i}` })), book: (read('data-vb-book') || []).map((x, i) => ({ ...x, id: `k${i}` })) };
  const pairs = new Map(); let pick = { bank: null, book: null }, seq = 0;
  const inBase = x => (+x.amount || 0) * (rates[x.currency || base] ?? 1);
  const money = (v, c = base) => P.format(v, `currency:${c}`);
  el.innerHTML = `<div class="vb-ledger-tools"><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-auto>${icon('sparkles')} Auto-match</button><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-reset>${icon('undo')} Unmatch all</button><span class="vb-ledger-rates">${Object.entries(rates).filter(([c]) => c !== base).map(([c, r]) => `<span>1 ${escH(c)} = ${escH(P.format(r, '0.0000'))} ${escH(base)}</span>`).join('')}</span></div><div class="vb-ledger-cols"><section data-side="bank"><h4>${icon('building')} Bank statement</h4><ol></ol></section><section data-side="book"><h4>${icon('book')} Books</h4><ol></ol></section></div><div class="vb-ledger-foot"></div>`;
  const draw = () => {
    ['bank', 'book'].forEach(side => {
      const ol = el.querySelector(`[data-side="${side}"] ol`);
      /* matched pairs first, in the order they were matched, so the two sides line up */
      const order = [...sides[side]].sort((a, b) => (pairs.get(a.id)?.n ?? 1e9) - (pairs.get(b.id)?.n ?? 1e9) || String(a.date).localeCompare(String(b.date)));
      ol.innerHTML = order.map(x => { const pr = pairs.get(x.id); const cur = x.currency || base; return `<li class="vb-ledger-line${pr ? ' vb-is-matched' : ''}${pick[side] === x.id ? ' vb-is-picked' : ''}" data-id="${x.id}"${pr ? ` style="--vb-pair:${PALETTE[pr.n % PALETTE.length]}"` : ''}><time>${escH(x.date || '')}</time><span class="vb-ledger-desc">${escH(x.desc || '')}${x.ref ? `<small>${escH(x.ref)}</small>` : ''}</span><span class="vb-ledger-amt${x.amount < 0 ? ' vb-is-neg' : ''}">${escH(money(+x.amount, cur))}${cur !== base ? `<small>${escH(money(inBase(x)))}</small>` : ''}</span><span class="vb-ledger-mark">${pr ? icon('link') : ''}</span></li>`; }).join('');
    });
    const tot = side => sides[side].reduce((a, x) => a + inBase(x), 0), open = side => sides[side].filter(x => !pairs.has(x.id)).reduce((a, x) => a + inBase(x), 0);
    const diff = tot('bank') - tot('book'), n = sides.bank.filter(x => pairs.has(x.id)).length;
    el.querySelector('.vb-ledger-foot').innerHTML = `<div><span>Bank</span><b>${escH(money(tot('bank')))}</b></div><div><span>Books</span><b>${escH(money(tot('book')))}</b></div><div><span>Matched</span><b>${n} / ${sides.bank.length}</b><i class="vb-ledger-prog" style="--vb-p:${sides.bank.length ? n / sides.bank.length : 0}"></i></div><div class="${Math.abs(diff) < .005 ? 'vb-is-ok' : 'vb-is-off'}"><span>Difference</span><b>${escH(money(diff))}</b><small>unmatched: bank ${escH(money(open('bank')))} · books ${escH(money(open('book')))}</small></div>`;
  };
  const match = (a, b) => { const n = seq++; pairs.set(a.id, { other: b.id, n }); pairs.set(b.id, { other: a.id, n }); emit(el, 'match', { bank: a, book: b }); };
  el.addEventListener('click', e => {
    if (e.target.closest('[data-auto]')) {
      const days = d => new Date(d).getTime() / 864e5;
      sides.bank.filter(a => !pairs.has(a.id)).forEach((a, i) => { const b = sides.book.find(x => !pairs.has(x.id) && Math.abs(inBase(x) - inBase(a)) < .01 && Math.abs(days(x.date) - days(a.date)) <= 5); if (b) setTimeout(() => { match(a, b); draw(); }, i * 140); });
      return;
    }
    if (e.target.closest('[data-reset]')) { pairs.clear(); pick = { bank: null, book: null }; draw(); return; }
    const li = e.target.closest('.vb-ledger-line'); if (!li) return;
    const side = li.closest('[data-side]').getAttribute('data-side'), id = li.getAttribute('data-id');
    if (pairs.has(id)) { const o = pairs.get(id).other; pairs.delete(id); pairs.delete(o); draw(); return; }
    pick[side] = pick[side] === id ? null : id;
    if (pick.bank && pick.book) { match(sides.bank.find(x => x.id === pick.bank), sides.book.find(x => x.id === pick.book)); pick = { bank: null, book: null }; }
    draw();
  });
  draw();
  return { el, get pairs() { return [...pairs.entries()].filter(([k]) => k.startsWith('b')).map(([k, v]) => [k, v.other]); } };
});
