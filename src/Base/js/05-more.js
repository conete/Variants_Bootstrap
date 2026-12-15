/* ==========================================================================
   Round 2: extra behaviour for the round-2 variants, and the new components
   (data table, pagination, navbar, chips). Registered after round 1, so on the
   same element these run second.
   ========================================================================== */

/* ----- buttons: icon, letters, click effects, SVG distortions ----- */
const LETTER_BTNS = ['letters-drop', 'letters-flip'];
let distortSeq = 0;
function distortFilter(el, kind) {
  // one <svg><filter> per button, in the button's own root (filters are looked up there)
  const id = `vb-distort-${++distortSeq}`;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const noise = kind === 'static';
  svg.innerHTML = `<filter id="${id}" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="${noise ? 'fractalNoise' : 'turbulence'}" baseFrequency="0 0" numOctaves="${noise ? 2 : 1}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${noise ? 14 : 22}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  el.appendChild(svg);
  const turb = svg.querySelector('feTurbulence');
  let raf = 0, t0 = 0;
  const run = now => {
    const k = Math.min(1, (now - t0) / 600);
    const f = noise ? (k < 1 ? 0.6 * (1 - k) : 0) : (k < 1 ? 0.04 * Math.sin(k * Math.PI) : 0);
    turb.setAttribute('baseFrequency', noise ? `${f} ${f}` : `${f} ${f * 1.6}`);
    if (k < 1) raf = requestAnimationFrame(run); else { el.style.filter = ''; }
  };
  el.addEventListener('pointerenter', () => { cancelAnimationFrame(raf); el.style.filter = `url(#${id})`; t0 = performance.now(); raf = requestAnimationFrame(run); });
}
VB.register('btn2', '.vb-btn', el => {
  const v = variantOf(el);
  const label = el.querySelector(':scope > .vb-btn-label');
  const iconName = el.getAttribute('data-vb-icon');
  if (iconName && VB.icons[iconName] && !el.querySelector(':scope > .vb-btn-icon')) {
    const ic = document.createElement('span');
    ic.className = 'vb-btn-icon';
    ic.setAttribute('aria-hidden', 'true');
    ic.innerHTML = VB.icon(iconName);
    el.appendChild(ic);
  }
  if (LETTER_BTNS.includes(v) && label && !label.querySelector('.vb-ch')) splitChars(label);
  if (/^click-/.test(v)) el.addEventListener('click', () => { el.classList.remove('vb-is-clicked'); reflow(el); el.classList.add('vb-is-clicked'); setTimeout(() => el.classList.remove('vb-is-clicked'), 900); });
  if (v === 'liquid' || v === 'static') distortFilter(el, v);
  return { el };
});

/* ----- fields: icon, a copy of the label text for the label-swapping variants ----- */
const FIELD_ICON_DEFAULT = { 'icon-panel': 'user', 'icon-divider': 'mail', 'icon-push': 'edit', 'circle-flood': 'search' };
/* a specialised input brings its own icon to those looks (a calendar for a date picker, a lock for a password...) */
function fieldIconOf(el) {
  const i = el.querySelector('input, textarea, select'), t = i ? i.type : '', has = a => el.hasAttribute(a);
  const n = has('data-vb-picker') ? (el.getAttribute('data-vb-picker') === 'time' ? 'clock' : 'calendar') : has('data-vb-colorpicker') ? 'eyedropper'
    : has('data-vb-emoji') ? 'smile' : has('data-vb-scan') ? 'scan' : has('data-vb-strength') || t === 'password' ? 'lock'
    : has('data-vb-email') || t === 'email' ? 'mail' : el.closest('.vb-phone') || t === 'tel' ? 'phone' : has('data-vb-autocomplete') || t === 'search' ? 'search' : '';
  return VB.icons[n] ? n : '';
}
VB.register('field2', '.vb-field', el => {
  const v = variantOf(el);
  const label = el.querySelector('.vb-field-label');
  const text = el.querySelector('.vb-field-text');
  if (label && text) label.setAttribute('data-vb-text', text.textContent.trim());
  const name = el.getAttribute('data-vb-icon') || (FIELD_ICON_DEFAULT[v] && (fieldIconOf(el) || FIELD_ICON_DEFAULT[v]));
  if (name && VB.icons[name] && !el.querySelector('.vb-field-icon')) {
    const ic = document.createElement('span');
    ic.className = 'vb-field-icon';
    ic.setAttribute('aria-hidden', 'true');
    ic.innerHTML = VB.icon(name);
    el.appendChild(ic);
  }
  return { el };
});

/* ----- links: letters for letters-turn ----- */
VB.register('link2', '.vb-link[data-vb-variant="letters-turn"]', el => {
  const t = el.querySelector('.vb-link-text');
  if (t && !t.querySelector('.vb-ch')) splitChars(t);
  return { el };
});

/* ----- animated text: stroke-draw becomes SVG text whose outline is drawn ----- */
VB.register('text2', '.vb-text[data-vb-variant="stroke-draw"]', el => {
  if (el.querySelector('.vb-text-svg')) return { el };
  const txt = el.getAttribute('data-vb-text') || el.textContent.trim();
  const cs = getComputedStyle(el);
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'vb-text-svg');
  svg.setAttribute('aria-hidden', 'true');
  const t = document.createElementNS(SVGNS, 'text');
  t.textContent = txt;
  t.setAttribute('x', '0'); t.setAttribute('y', '0');
  t.setAttribute('dominant-baseline', 'hanging');
  t.style.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  t.style.letterSpacing = cs.letterSpacing;
  svg.appendChild(t);
  el.textContent = '';
  el.appendChild(svg);
  const fit = () => {
    try {
      const b = t.getBBox();
      if (!b.width) return;
      svg.setAttribute('viewBox', `${b.x - 2} ${b.y - 2} ${b.width + 4} ${b.height + 4}`);
      svg.setAttribute('width', b.width + 4);
      svg.setAttribute('height', b.height + 4);
      el.style.setProperty('--vb-len', Math.ceil((b.width + b.height) * 3));
    } catch (_) { /* not rendered yet */ }
  };
  fit();
  requestAnimationFrame(fit);
  return { el };
});

/* ----- dropdowns: inline height (the scatter positions are the pop engine's, 02-navigation.js) ----- */
VB.register('dropdown2', '.vb-dropdown', el => {
  if (variantOf(el) === 'inline') el.style.setProperty('--vb-n', $$(':scope > .vb-dropdown-menu > li', el).length || 1);
  return { el };
});

/* ----- pagination ----- */
function pageList(total, cur) {
  const set = [1, total, cur - 1, cur, cur + 1].filter((p, i, a) => p >= 1 && p <= total && a.indexOf(p) === i).sort((a, b) => a - b);
  const out = [];
  set.forEach((p, i) => { if (i && p - set[i - 1] > 1) out.push(0); out.push(p); });
  return out;
}
VB.register('pagination', '.vb-pagination', el => {
  const ink = document.createElement('span');
  ink.className = 'vb-pagination-ink';
  let total = parseInt(el.getAttribute('data-vb-pages') || '0', 10);
  let cur = parseInt(el.getAttribute('data-vb-current') || '1', 10);
  const moveInk = () => {
    const a = el.querySelector('.vb-page-link.vb-is-active');
    if (!a) return;
    ink.style.width = `${a.offsetWidth}px`; ink.style.height = `${a.offsetHeight}px`;
    ink.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  };
  const draw = () => {
    const b = (label, p, cls = '', aria = '') => `<button type="button" class="vb-page-link ${cls}" data-vb-p="${p}" ${aria}>${label}</button>`;
    el.innerHTML = b('&lsaquo;', cur - 1, `vb-page-nav${cur <= 1 ? ' vb-is-disabled' : ''}`, 'aria-label="Previous page"')
      + pageList(total, cur).map(p => (p ? b(String(p), p, p === cur ? 'vb-is-active' : '', p === cur ? 'aria-current="page"' : '') : '<span class="vb-page-link vb-page-gap">&hellip;</span>')).join('')
      + b('&rsaquo;', cur + 1, `vb-page-nav${cur >= total ? ' vb-is-disabled' : ''}`, 'aria-label="Next page"');
    el.appendChild(ink);
    requestAnimationFrame(moveInk);
  };
  const go = p => {
    p = Math.max(1, Math.min(total || p, p));
    if (p === cur && total) return;
    cur = p;
    if (total) draw();
    else { el.querySelectorAll('.vb-page-link').forEach(a => a.classList.toggle('vb-is-active', +a.getAttribute('data-vb-p') === p || a.textContent.trim() === String(p))); moveInk(); }
    emit(el, 'page', { page: cur });
  };
  el.setAttribute('role', 'navigation');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Pages');
  if (total) draw(); else { el.appendChild(ink); requestAnimationFrame(moveInk); }
  el.addEventListener('click', e => {
    const a = e.target.closest('.vb-page-link');
    if (!a || a.classList.contains('vb-page-gap') || a.classList.contains('vb-is-disabled')) return;
    if (a.getAttribute('href') === '#' || a.tagName === 'BUTTON') e.preventDefault();
    const p = parseInt(a.getAttribute('data-vb-p') || a.textContent, 10);
    if (Number.isFinite(p)) go(p);
  });
  return {
    el, go, get page() { return cur; },
    /* redraw for a new page count / current page, without firing vb:page (the data table drives it this way) */
    update(n, c = cur) { total = Math.max(1, n | 0); cur = Math.max(1, Math.min(total, c | 0)); el.setAttribute('data-vb-pages', total); draw(); }
  };
});

/* ----- data table ----- */
const cellText = td => (td ? (td.getAttribute('data-vb-value') ?? td.textContent).trim() : '');
const asNumber = s => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return /\d/.test(s) && Number.isFinite(n) ? n : null; };
VB.register('datatable', 'table.vb-table[data-vb-datatable]', table => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-dt';
  table.classList.forEach(c => { if (/^vb-(primary|secondary|success|danger|warning|info|light|dark|accent|teal|xs|sm|lg|xl)$/.test(c)) wrap.classList.add(c); });
  const bar = document.createElement('div');
  bar.className = 'vb-dt-bar';
  const box = document.createElement('div');
  box.className = 'vb-dt-wrap';
  const foot = document.createElement('div');
  foot.className = 'vb-dt-foot';
  table.before(wrap);
  box.appendChild(table);
  wrap.append(bar, box, foot);
  const searchable = table.getAttribute('data-vb-search') !== 'false';
  const sizes = [5, 10, 25, 50];
  let size = parseInt(table.getAttribute('data-vb-page-size') || '10', 10) || 10;
  let page = 1, q = '', sortCol = -1, sortDir = 1;
  const tbody = table.tBodies[0] || table.appendChild(document.createElement('tbody'));
  let rows = Array.from(tbody.rows);
  const heads = Array.from(table.tHead ? table.tHead.rows[0].cells : []);
  const selectable = table.hasAttribute('data-vb-select');
  let search = null;
  if (searchable) {
    const s = document.createElement('label');
    s.className = 'vb-dt-search';
    s.innerHTML = `<span class="vb-i">${VB.icon('search')}</span><input type="search" placeholder="${table.getAttribute('data-vb-search-placeholder') || 'Search...'}" aria-label="Search the table">`;
    search = s.querySelector('input');
    search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); page = 1; render(); });
    bar.appendChild(s);
  }
  const grow = document.createElement('span'); grow.className = 'vb-dt-grow';
  const sizeSel = document.createElement('select');
  sizeSel.className = 'vb-dt-size';
  sizeSel.setAttribute('aria-label', 'Rows per page');
  sizes.concat(sizes.includes(size) ? [] : [size]).sort((a, b) => a - b).forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = `${n} / page`; if (n === size) o.selected = true; sizeSel.appendChild(o); });
  sizeSel.addEventListener('change', () => { size = +sizeSel.value; page = 1; render(); });
  bar.append(grow, sizeSel);
  const info = document.createElement('span'); info.className = 'vb-dt-info';
  const pager = document.createElement('nav');
  pager.className = 'vb-pagination';
  pager.setAttribute('data-vb-variant', table.getAttribute('data-vb-pager') || 'pills');
  pager.setAttribute('data-vb-pages', '1');
  foot.append(info, pager);
  if (selectable && table.tHead) {
    const th = document.createElement('th'); th.className = 'vb-dt-tick';
    th.innerHTML = '<label class="vb-check vb-sm"><input class="vb-check-input" type="checkbox" aria-label="Select all"></label>';
    table.tHead.rows[0].prepend(th);
    th.querySelector('input').addEventListener('change', e => { visible().forEach(r => setSel(r, e.target.checked)); emitSel(); });
  }
  const setSel = (r, on) => { r.classList.toggle('vb-is-selected', on); const cb = r.querySelector('.vb-dt-tick input'); if (cb) cb.checked = on; };
  const emitSel = () => emit(table, 'select', { rows: rows.filter(r => r.classList.contains('vb-is-selected')) });
  const prepRow = r => {
    if (selectable && !r.querySelector('.vb-dt-tick')) {
      const td = document.createElement('td'); td.className = 'vb-dt-tick';
      td.innerHTML = '<label class="vb-check vb-sm"><input class="vb-check-input" type="checkbox" aria-label="Select row"></label>';
      r.prepend(td);
      td.querySelector('input').addEventListener('change', e => { setSel(r, e.target.checked); emitSel(); });
    }
  };
  rows.forEach(prepRow);
  heads.forEach((th, i) => {
    if (th.hasAttribute('data-vb-nosort')) return;
    th.setAttribute('data-vb-sort', '');
    th.tabIndex = 0;
    const sort = () => { sortDir = sortCol === i ? -sortDir : 1; sortCol = i; render(); };
    th.addEventListener('click', sort);
    th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sort(); } });
  });
  const offset = selectable ? 1 : 0;
  const visible = () => {
    let list = rows.filter(r => !q || r.textContent.toLowerCase().includes(q));
    if (sortCol >= 0) {
      list = list.slice().sort((a, b) => {
        const x = cellText(a.cells[sortCol + offset]), y = cellText(b.cells[sortCol + offset]);
        const nx = asNumber(x), ny = asNumber(y);
        return (nx !== null && ny !== null ? nx - ny : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' })) * sortDir;
      });
    }
    return list;
  };
  const cols = () => (table.tHead ? table.tHead.rows[0].cells.length : (rows[0] ? rows[0].cells.length : 1));
  function render() {
    const list = visible();
    const pages = Math.max(1, Math.ceil(list.length / size));
    page = Math.min(page, pages);
    const shown = list.slice((page - 1) * size, page * size);
    tbody.textContent = '';
    if (!shown.length) {
      const tr = document.createElement('tr'); tr.className = 'vb-dt-empty';
      const td = document.createElement('td'); td.colSpan = cols(); td.textContent = table.getAttribute('data-vb-empty') || 'No matching rows';
      tr.appendChild(td); tbody.appendChild(tr);
    }
    shown.forEach((r, i) => { r.classList.remove('vb-dt-row-in'); reflow(r); r.style.setProperty('--vb-i', i); r.classList.add('vb-dt-row-in'); tbody.appendChild(r); });
    heads.forEach((th, i) => { if (th.hasAttribute('data-vb-sort')) th.setAttribute('aria-sort', i === sortCol ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'); });
    const from = list.length ? (page - 1) * size + 1 : 0;
    info.textContent = `${from}-${Math.min(page * size, list.length)} of ${list.length}${q ? ` (filtered from ${rows.length})` : ''}`;
    VB.get(pager, 'pagination').update(pages, page);
    emit(table, 'render', { page, pages, total: list.length });
  }
  pager.addEventListener('vb:page', e => { e.stopPropagation(); page = e.detail.page; render(); });
  const api = {
    el: table,
    refresh() { rows = Array.from(tbody.rows).filter(r => !r.classList.contains('vb-dt-empty')).concat(rows.filter(r => !r.isConnected)); render(); },
    /* rows: arrays of cell values (or {html}); columns: header labels (optional) */
    setRows(data, columns) {
      if (columns && table.tHead) { /* headers are fixed after init: only the cell data is replaced */ }
      rows = data.map(cells => { const tr = document.createElement('tr'); cells.forEach(c => { const td = document.createElement('td'); if (c && typeof c === 'object' && 'html' in c) td.innerHTML = c.html; else td.textContent = c ?? ''; tr.appendChild(td); }); prepRow(tr); return tr; });
      page = 1; render();
    },
    go(p) { page = p; render(); },
    get selected() { return rows.filter(r => r.classList.contains('vb-is-selected')); }
  };
  render();
  return api;
});
VB.datatable = (t, opts) => { const el = resolve(t); if (!el) return null; el.setAttribute('data-vb-datatable', ''); const api = VB.get(el, 'datatable'); if (opts && opts.rows) api.setRows(opts.rows); return api; };

/* ----- navbar: the burger folds the menu on small screens ----- */
VB.register('navbar', '.vb-navbar', el => {
  const t = el.querySelector('.vb-navbar-toggle');
  if (t) t.addEventListener('click', () => { const o = el.classList.toggle('vb-is-open'); t.classList.toggle('vb-is-active', o); t.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  return { el };
});

/* ----- chips ----- */
VB.register('chip', '.vb-chip', el => {
  const x = el.querySelector('.vb-chip-close');
  if (x) x.addEventListener('click', e => {
    e.stopPropagation();
    if (!emit(el, 'remove')) return;
    el.classList.add('vb-is-out');
    setTimeout(() => el.remove(), 260);
  });
  return { el };
});
