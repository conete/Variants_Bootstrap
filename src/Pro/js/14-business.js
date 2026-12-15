/* ==========================================================================
   Business: query / filter builder, faceted search, async multi-select combobox, subscription & usage metering,
   invoice & quote builder, pricing table, file manager
   ========================================================================== */

/* ----- query builder: groups (AND / OR) of rules (field, operator, value), nested groups, drag rules to reorder
   (the drag engine), the result as SQL, JSON and a sentence. data-vb-fields='[{"key":"age","label":"Age","type":"number"}]'
   (text | number | date | select with "options" | bool), data-vb-query (JSON). vb:change { query, sql } ----- */
const QB_OPS = { text: [['contains', 'contains'], ['=', 'is'], ['!=', 'is not'], ['starts', 'starts with'], ['empty', 'is empty']], number: [['=', '='], ['!=', '≠'], ['>', '>'], ['>=', '≥'], ['<', '<'], ['<=', '≤'], ['between', 'between']], date: [['=', 'on'], ['>', 'after'], ['<', 'before'], ['last', 'in the last … days']], select: [['=', 'is'], ['!=', 'is not'], ['in', 'is any of']], bool: [['true', 'is true'], ['false', 'is false']] };
VB.register('querybuilder', '.vb-query', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const fields = read('data-vb-fields') || [], table = el.getAttribute('data-vb-table') || 'records';
  const fOf = k => fields.find(f => f.key === k) || fields[0];
  const newRule = () => ({ field: fields[0].key, op: QB_OPS[fields[0].type || 'text'][0][0], value: '' });
  let q = read('data-vb-query') || { and: true, rules: [newRule()] };
  el.innerHTML = '<div class="vb-qb-root"></div><div class="vb-qb-out"><div class="vb-qb-tabs" role="tablist"><button type="button" data-out="sentence" class="vb-is-on">Sentence</button><button type="button" data-out="sql">SQL</button><button type="button" data-out="json">JSON</button></div><pre class="vb-qb-code"></pre></div>';
  const root = el.querySelector('.vb-qb-root'), code = el.querySelector('.vb-qb-code');
  let out = 'sentence';
  const valIn = (r, path) => {
    const f = fOf(r.field), t = f.type || 'text';
    if (t === 'bool' || r.op === 'empty') return '';
    if (t === 'select') return r.op === 'in' ? `<span class="vb-qb-multi">${f.options.map(o => `<label><input type="checkbox" data-p="${path}" data-k="value" value="${escH(o)}"${[].concat(r.value || []).includes(o) ? ' checked' : ''}>${escH(o)}</label>`).join('')}</span>` : `<select data-p="${path}" data-k="value">${f.options.map(o => `<option${o === r.value ? ' selected' : ''}>${escH(o)}</option>`).join('')}</select>`;
    const type = t === 'number' || r.op === 'last' ? 'number' : t === 'date' ? 'date' : 'text';
    return `<input type="${type}" data-p="${path}" data-k="value" value="${escH(Array.isArray(r.value) ? r.value[0] ?? '' : r.value)}" placeholder="value">${r.op === 'between' ? ` and <input type="number" data-p="${path}" data-k="value2" value="${escH(r.value2 ?? '')}">` : ''}`;
  };
  const groupHtml = (g, path, depth) => `<div class="vb-qb-group" data-path="${path}" style="--vb-depth:${depth}"><div class="vb-qb-ghead"><span class="vb-qb-andor"><button type="button" data-p="${path}" data-andor="1"${g.and ? ' class="vb-is-on"' : ''}>AND</button><button type="button" data-p="${path}" data-andor="0"${g.and ? '' : ' class="vb-is-on"'}>OR</button></span><button type="button" class="vb-qb-btn" data-add-rule="${path}">${icon('plus')} Rule</button>${depth < 3 ? `<button type="button" class="vb-qb-btn" data-add-group="${path}">${icon('plus')} Group</button>` : ''}${depth ? `<button type="button" class="vb-qb-del" data-del="${path}" aria-label="${T('remove')}">${icon('trash')}</button>` : ''}</div><ol class="vb-qb-rules">${g.rules.map((r, i) => (r.rules ? `<li class="vb-qb-item" data-i="${i}">${groupHtml(r, `${path}.${i}`, depth + 1)}</li>` : `<li class="vb-qb-item vb-qb-rule" data-i="${i}"><span class="vb-qb-handle" aria-hidden="true">⋮⋮</span><select data-p="${path}.${i}" data-k="field">${fields.map(f => `<option value="${escH(f.key)}"${f.key === r.field ? ' selected' : ''}>${escH(f.label || f.key)}</option>`).join('')}</select><select data-p="${path}.${i}" data-k="op">${QB_OPS[fOf(r.field).type || 'text'].map(([k, l]) => `<option value="${k}"${k === r.op ? ' selected' : ''}>${l}</option>`).join('')}</select>${valIn(r, `${path}.${i}`)}<button type="button" class="vb-qb-del" data-del="${path}.${i}" aria-label="${T('remove')}">${icon('x')}</button></li>`)).join('')}</ol></div>`;
  const at2 = path => path.split('.').slice(1).reduce((n, i) => n.rules[+i], q);
  const parentOf = path => { const p = path.split('.'); return [at2(p.slice(0, -1).join('.')), +p[p.length - 1]]; };
  const lit = (f, v) => (f.type === 'number' ? (+v || 0) : `'${String(v ?? '').replace(/'/g, "''")}'`);
  const sql = g => `(${g.rules.map(r => { if (r.rules) return sql(r); const f = fOf(r.field), c = `"${f.key}"`; switch (r.op) { case 'contains': return `${c} ILIKE ${lit(f, `%${r.value}%`)}`; case 'starts': return `${c} ILIKE ${lit(f, `${r.value}%`)}`; case 'empty': return `${c} IS NULL`; case 'between': return `${c} BETWEEN ${lit(f, r.value)} AND ${lit(f, r.value2)}`; case 'in': return `${c} IN (${[].concat(r.value || []).map(v => lit(f, v)).join(', ') || 'NULL'})`; case 'last': return `${c} >= CURRENT_DATE - INTERVAL '${+r.value || 0} days'`; case 'true': case 'false': return `${c} IS ${r.op.toUpperCase()}`; default: return `${c} ${r.op === '!=' ? '<>' : r.op} ${lit(f, r.value)}`; } }).join(g.and ? ' AND ' : ' OR ') || 'TRUE'})`;
  const words = g => g.rules.map(r => { if (r.rules) return `(${words(r)})`; const f = fOf(r.field), op = (QB_OPS[f.type || 'text'].find(o => o[0] === r.op) || [, r.op])[1]; const v = r.op === 'between' ? `${r.value} and ${r.value2}` : r.op === 'last' ? `${r.value} days` : Array.isArray(r.value) ? r.value.join(' or ') : r.value; return `<b>${escH(f.label || f.key)}</b> ${escH(op.replace(' …', ''))}${v !== '' && v !== undefined && !/^(empty|true|false)$/.test(r.op) ? ` <em>${escH(v)}</em>` : ''}`; }).join(` <i>${g.and ? 'and' : 'or'}</i> `);
  function draw(keepFocus) {
    const f = keepFocus && document.activeElement && el.contains(document.activeElement) ? [document.activeElement.getAttribute('data-p'), document.activeElement.getAttribute('data-k')] : null;
    root.innerHTML = groupHtml(q, 'q', 0);
    if (f) { const n = root.querySelector(`[data-p="${f[0]}"][data-k="${f[1]}"]`); if (n) { n.focus(); if (n.setSelectionRange && n.type === 'text') n.setSelectionRange(n.value.length, n.value.length); } }
    paint();
  }
  const paint = () => { const s = `SELECT * FROM ${table}\nWHERE ${sql(q).slice(1, -1)};`; code.innerHTML = out === 'sql' ? escH(s) : out === 'json' ? escH(JSON.stringify(q, null, 2)) : `Show ${escH(table)} where ${words(q) || 'anything'}.`; code.classList.toggle('vb-is-prose', out === 'sentence'); emit(el, 'change', { query: JSON.parse(JSON.stringify(q)), sql: s }); };
  el.addEventListener('input', e => { const p = e.target.getAttribute('data-p'), k = e.target.getAttribute('data-k'); if (!p || !k || e.target.type === 'checkbox' || e.target.tagName === 'SELECT') return; at2(p)[k] = e.target.value; paint(); });
  el.addEventListener('change', e => {
    const p = e.target.getAttribute('data-p'), k = e.target.getAttribute('data-k'); if (!p || !k) return; const r = at2(p);
    if (e.target.type === 'checkbox') { const v = new Set([].concat(r.value || []).filter(Boolean)); if (e.target.checked) v.add(e.target.value); else v.delete(e.target.value); r.value = [...v]; paint(); return; }
    r[k] = e.target.value;
    if (k === 'field') { const f = fOf(r.value === undefined ? r.field : r.field); r.op = QB_OPS[f.type || 'text'][0][0]; r.value = f.type === 'select' ? f.options[0] : ''; }
    if (k === 'op') { if (r.op === 'in') r.value = []; else if (Array.isArray(r.value)) r.value = ''; }
    draw();
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-out')) { out = b.getAttribute('data-out'); el.querySelectorAll('[data-out]').forEach(x => x.classList.toggle('vb-is-on', x === b)); paint(); return; }
    if (b.hasAttribute('data-andor')) { at2(b.getAttribute('data-p')).and = b.getAttribute('data-andor') === '1'; draw(); return; }
    if (b.hasAttribute('data-add-rule')) { const g = at2(b.getAttribute('data-add-rule')); g.rules.push(newRule()); draw(); root.querySelector(`[data-path="${b.getAttribute('data-add-rule')}"] > .vb-qb-rules > :last-child`)?.classList.add('vb-is-new'); return; }
    if (b.hasAttribute('data-add-group')) { const g = at2(b.getAttribute('data-add-group')); g.rules.push({ and: !g.and, rules: [newRule()] }); draw(); root.querySelector(`[data-path="${b.getAttribute('data-add-group')}"] > .vb-qb-rules > :last-child`)?.classList.add('vb-is-new'); return; }
    if (b.hasAttribute('data-del')) { const [g, i] = parentOf(b.getAttribute('data-del')); const li = b.closest('.vb-qb-item'); li.classList.add('vb-is-leaving'); setTimeout(() => { g.rules.splice(i, 1); draw(); }, 180); }
  });
  /* reorder (also between groups) with the drag engine; the model follows the DOM */
  sortable(el, { item: '.vb-qb-item', lists: '.vb-qb-rules', handle: '.vb-qb-handle', onDrop() {
    const rebuild = list => [...list.children].map(li => { const g = li.querySelector(':scope > .vb-qb-group'); return g ? { ...snap.get(g.getAttribute('data-path')), rules: rebuild(g.querySelector(':scope > .vb-qb-rules')) } : snap.get(li.querySelector('[data-p]').getAttribute('data-p')); });
    const snap = new Map(); const walk = (g, p) => { snap.set(p, { and: g.and }); g.rules.forEach((r, i) => (r.rules ? walk(r, `${p}.${i}`) : snap.set(`${p}.${i}`, r))); }; walk(q, 'q');
    q = { and: q.and, rules: rebuild(root.querySelector('.vb-qb-group > .vb-qb-rules')) }; draw();
  } });
  draw();
  return { el, get query() { return JSON.parse(JSON.stringify(q)); }, get sql() { return `SELECT * FROM ${table} WHERE ${sql(q).slice(1, -1)};`; }, set(v) { q = v; draw(); } };
});

/* ----- faceted search: a sidebar of facets -- checkboxes with live counts (what you would get if you ticked it), a
   price range, a search -- the active filters as chips, and the results re-flowing with a glide. data-vb-items
   (records), data-vb-facets='[{"key":"brand","label":"Brand"},{"key":"price","label":"Price","type":"range"}]',
   data-vb-title / data-vb-sub / data-vb-image name the card fields. vb:filter { filters, results } ----- */
VB.register('facets', '.vb-facets', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const items = read('data-vb-items') || [], facets = read('data-vb-facets') || [];
  const tk = el.getAttribute('data-vb-title') || 'name', sk = el.getAttribute('data-vb-sub') || '', pk = el.getAttribute('data-vb-price') || 'price', ik = el.getAttribute('data-vb-image') || '';
  const sel = {}, ranges = {}; let q = '', sort = 'relevance';
  facets.forEach(f => { if (f.type === 'range') { const v = items.map(x => +x[f.key]); ranges[f.key] = [Math.min(...v), Math.max(...v)]; f.lo = ranges[f.key][0]; f.hi = ranges[f.key][1]; } else sel[f.key] = new Set(); });
  el.innerHTML = `<aside class="vb-fc-side"><label class="vb-fc-search">${icon('search')}<input type="search" placeholder="${T('search')}" aria-label="${T('search')}"></label><div class="vb-fc-groups"></div></aside><section class="vb-fc-main"><div class="vb-fc-bar"><b class="vb-fc-count"></b><div class="vb-fc-chips"></div><select class="vb-fc-sort" aria-label="Sort"><option value="relevance">Best match</option><option value="asc">Price: low to high</option><option value="desc">Price: high to low</option></select></div><div class="vb-fc-results"></div></section>`;
  const groups = el.querySelector('.vb-fc-groups'), results = el.querySelector('.vb-fc-results'), chips = el.querySelector('.vb-fc-chips');
  const pass = (x, skip) => (!q || Object.values(x).some(v => String(v).toLowerCase().includes(q))) && facets.every(f => f.key === skip || (f.type === 'range' ? +x[f.key] >= f.lo && +x[f.key] <= f.hi : !sel[f.key].size || sel[f.key].has(String(x[f.key]))));
  const money = v => P.format(v, el.getAttribute('data-vb-format') || 'currency:EUR');
  function drawGroups() {
    groups.innerHTML = facets.map(f => {
      if (f.type === 'range') { const [a, b] = ranges[f.key]; return `<details class="vb-fc-group" open><summary>${escH(f.label || f.key)}</summary><div class="vb-fc-range"><div class="vb-range" data-vb-variant="bubble" data-k="${escH(f.key)}"><input type="range" min="${a}" max="${b}" value="${f.lo}" aria-label="From"><input type="range" min="${a}" max="${b}" value="${f.hi}" aria-label="To"></div><span class="vb-fc-rv">${escH(money(f.lo))} – ${escH(money(f.hi))}</span></div></details>`; }
      const vals = [...new Set(items.map(x => String(x[f.key])))].sort();
      return `<details class="vb-fc-group" open><summary>${escH(f.label || f.key)}${sel[f.key].size ? ` <b>${sel[f.key].size}</b>` : ''}</summary><div class="vb-fc-opts${vals.length > 6 ? ' vb-is-long' : ''}">${vals.map((v, i) => `<label class="vb-check vb-sm" data-vb-variant="check"${i >= 6 ? ' data-more' : ''}><input type="checkbox" data-k="${escH(f.key)}" value="${escH(v)}"${sel[f.key].has(v) ? ' checked' : ''}> <span class="vb-check-label">${escH(v)}<em class="vb-fc-n" data-k="${escH(f.key)}" data-v="${escH(v)}"></em></span></label>`).join('')}${vals.length > 6 ? '<button type="button" class="vb-fc-more">Show all</button>' : ''}</div></details>`;
    }).join('');
    VB.init(groups);
    groups.querySelectorAll('.vb-range').forEach(r => r.addEventListener('input', () => { const f = facets.find(x => x.key === r.getAttribute('data-k')), [a, b] = r.querySelectorAll('input'); f.lo = Math.min(+a.value, +b.value); f.hi = Math.max(+a.value, +b.value); r.parentElement.querySelector('.vb-fc-rv').textContent = `${money(f.lo)} – ${money(f.hi)}`; apply(); }));
  }
  function apply() {
    /* counts: for each value, how many results there would be with it ticked (the other facets as they are) */
    el.querySelectorAll('.vb-fc-n').forEach(n => { const k = n.getAttribute('data-k'), v = n.getAttribute('data-v'), c = items.filter(x => pass(x, k) && String(x[k]) === v).length; n.textContent = c; n.closest('label').classList.toggle('vb-is-zero', !c); });
    let res = items.filter(x => pass(x));
    if (sort !== 'relevance') res = [...res].sort((a, b) => (sort === 'asc' ? 1 : -1) * (+a[pk] - +b[pk]));
    el.querySelector('.vb-fc-count').textContent = `${res.length} ${T('results')}`;
    chips.innerHTML = facets.flatMap(f => (f.type === 'range' ? (f.lo > ranges[f.key][0] || f.hi < ranges[f.key][1] ? [`<button type="button" class="vb-fc-chip" data-clear="${escH(f.key)}">${escH(f.label)}: ${escH(money(f.lo))}–${escH(money(f.hi))} ×</button>`] : []) : [...sel[f.key]].map(v => `<button type="button" class="vb-fc-chip" data-clear="${escH(f.key)}" data-v="${escH(v)}">${escH(v)} ×</button>`))).join('') + (Object.values(sel).some(s => s.size) || q ? `<button type="button" class="vb-fc-clear" data-clear-all>${T('clearAll')}</button>` : '');
    const before = new Map([...results.children].map(c => [c.getAttribute('data-i'), c.getBoundingClientRect()]));
    results.innerHTML = res.map(x => { const i = items.indexOf(x); return `<article class="vb-fc-card" data-i="${i}">${ik && x[ik] ? `<img src="${escH(x[ik])}" alt="" loading="lazy">` : `<span class="vb-fc-ph" style="--vb-h:${hue(x[tk]) % 360}">${escH(String(x[tk]).slice(0, 1))}</span>`}<h5>${escH(x[tk])}</h5>${sk ? `<p>${escH(x[sk])}</p>` : ''}${x[pk] !== undefined ? `<b>${escH(money(+x[pk]))}</b>` : ''}</article>`; }).join('') || `<p class="vb-fc-none">${T('noMatch')}</p>`;
    [...results.children].forEach(c => { const a = before.get(c.getAttribute('data-i')); if (!a) { c.classList.add('vb-is-new'); return; } const b = c.getBoundingClientRect(); if (a.left !== b.left || a.top !== b.top) c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    emit(el, 'filter', { filters: { q, ...Object.fromEntries(Object.entries(sel).map(([k, s]) => [k, [...s]])), ...Object.fromEntries(facets.filter(f => f.type === 'range').map(f => [f.key, [f.lo, f.hi]])) }, results: res });
  }
  el.addEventListener('change', e => { const k = e.target.getAttribute('data-k'); if (!k || e.target.type !== 'checkbox') return; if (e.target.checked) sel[k].add(e.target.value); else sel[k].delete(e.target.value); apply(); el.querySelector(`.vb-fc-group summary b`); });
  el.querySelector('.vb-fc-sort').addEventListener('change', e => { sort = e.target.value; apply(); });
  let t; el.querySelector('.vb-fc-search input').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim().toLowerCase(); apply(); }, 150); });
  el.addEventListener('click', e => {
    const m = e.target.closest('.vb-fc-more'); if (m) { m.parentElement.classList.toggle('vb-is-all'); m.textContent = m.parentElement.classList.contains('vb-is-all') ? 'Show less' : 'Show all'; return; }
    if (e.target.closest('[data-clear-all]')) { Object.values(sel).forEach(s => s.clear()); facets.forEach(f => { if (f.type === 'range') [f.lo, f.hi] = ranges[f.key]; }); q = ''; el.querySelector('.vb-fc-search input').value = ''; drawGroups(); apply(); return; }
    const c = e.target.closest('[data-clear]'); if (c) { const k = c.getAttribute('data-clear'), f = facets.find(x => x.key === k); if (f.type === 'range') [f.lo, f.hi] = ranges[k]; else sel[k].delete(c.getAttribute('data-v')); drawGroups(); apply(); }
  });
  drawGroups(); apply();
  return { el, get results() { return items.filter(x => pass(x)); } };
});

/* ----- async combobox: several choices as chips inside the box; typing searches a source (a function returning a
   Promise, a URL answering ?q=, or data-vb-options) with a spinner while it waits, debounced; groups, the match
   marked, keyboard, "Create …", data-vb-max. Its list opens with the pop animations (data-vb-anim). vb:change ----- */
VB.register('combobox', '.vb-combobox', el => {
  const name = el.getAttribute('data-vb-name'), max = +el.getAttribute('data-vb-max') || 0, url = el.getAttribute('data-vb-source'), canCreate = el.hasAttribute('data-vb-create');
  let opts = []; try { opts = JSON.parse(el.getAttribute('data-vb-options') || '[]').map(o => (typeof o === 'string' ? { value: o, label: o } : o)); } catch (_) { opts = []; }
  let picked = []; try { picked = JSON.parse(el.getAttribute('data-vb-value') || '[]').map(o => (typeof o === 'string' ? { value: o, label: o } : o)); } catch (_) { picked = []; }
  let source = url ? q => fetch(`${url}${url.includes('?') ? '&' : '?'}q=${encodeURIComponent(q)}`).then(r => r.json()) : q => Promise.resolve(opts.filter(o => o.label.toLowerCase().includes(q.toLowerCase())));
  el.innerHTML = `<div class="vb-cb-box"><span class="vb-cb-chips"></span><input class="vb-cb-input" placeholder="${escH(el.getAttribute('data-vb-placeholder') || T('search'))}" role="combobox" aria-expanded="false" autocomplete="off"><span class="vb-cb-spin" hidden></span></div><ul class="vb-ac-panel vb-cb-panel" role="listbox"></ul>${name ? `<input type="hidden" name="${escH(name)}">` : ''}`;
  const box = el.querySelector('.vb-cb-box'), input = el.querySelector('.vb-cb-input'), panel = el.querySelector('.vb-cb-panel'), spin = el.querySelector('.vb-cb-spin'), chips = el.querySelector('.vb-cb-chips'), hidden = el.querySelector('input[type="hidden"]');
  const anim = el.getAttribute('data-vb-anim') || 'cascade';
  let shown = [], focus = -1, seq = 0, timer = 0;
  function drawChips() {
    chips.innerHTML = picked.map((o, i) => `<span class="vb-cb-chip" data-i="${i}">${o.avatar ? `<span class="vb-avatar vb-xs" data-vb-name="${escH(o.label)}"></span>` : ''}${escH(o.label)}<button type="button" aria-label="${T('remove')} ${escH(o.label)}">×</button></span>`).join('');
    VB.init(chips); if (hidden) hidden.value = picked.map(o => o.value).join(',');
    el.classList.toggle('vb-is-full', !!max && picked.length >= max); input.placeholder = picked.length ? '' : el.getAttribute('data-vb-placeholder') || T('search');
  }
  const open = on => { el.classList.toggle('vb-is-suggesting', on); input.setAttribute('aria-expanded', String(on)); };
  function drawList(q) {
    const avail = shown.filter(o => !picked.some(p => p.value === o.value));
    let html = '', lastGroup = null, k = 0;
    avail.forEach(o => { if (o.group && o.group !== lastGroup) { html += `<li class="vb-cb-group">${escH(o.group)}</li>`; lastGroup = o.group; } html += `<li class="vb-ac-item${k === focus ? ' vb-is-focus' : ''}" role="option" data-k="${k}" style="--vb-i:${k}">${o.avatar ? `<span class="vb-avatar vb-xs" data-vb-name="${escH(o.label)}"></span>` : ''}<span>${markMatch(o.label, q)}${o.sub ? `<small>${escH(o.sub)}</small>` : ''}</span></li>`; k++; });
    if (canCreate && q && !avail.some(o => o.label.toLowerCase() === q.toLowerCase())) html += `<li class="vb-ac-item vb-cb-create${focus === k ? ' vb-is-focus' : ''}" data-k="${k}" data-create style="--vb-i:${k}">${icon('plus')} Create “${escH(q)}”</li>`;
    panel.innerHTML = html || `<li class="vb-ac-empty">${T('noResults')}</li>`;
    panel._list = avail; VB.init(panel); popSetup(panel, anim, []);
  }
  function search() {
    const q = input.value.trim(), my = ++seq;
    if (max && picked.length >= max) { open(false); return; }
    spin.hidden = false; el.classList.add('vb-is-loading');
    Promise.resolve(source(q)).then(list => { if (my !== seq) return; shown = (list || []).map(o => (typeof o === 'string' ? { value: o, label: o } : o)); focus = -1; drawList(q); open(true); }).catch(() => { if (my === seq) { panel.innerHTML = '<li class="vb-ac-empty">Could not load results</li>'; open(true); } }).finally(() => { if (my === seq) { spin.hidden = true; el.classList.remove('vb-is-loading'); } });
  }
  const pick = k => { const li = panel.querySelector(`[data-k="${k}"]`); if (!li) return; const o = li.hasAttribute('data-create') ? { value: input.value.trim(), label: input.value.trim(), created: true } : panel._list[k]; picked.push(o); input.value = ''; drawChips(); chips.lastElementChild?.classList.add('vb-is-new'); emit(el, 'change', { value: picked.map(x => x.value), items: picked.slice() }); search(); };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, +el.getAttribute('data-vb-delay') || 220); });
  input.addEventListener('focus', search);
  input.addEventListener('blur', () => setTimeout(() => open(false), 150));
  input.addEventListener('keydown', e => {
    const n = panel.querySelectorAll('[data-k]').length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!el.classList.contains('vb-is-suggesting')) { search(); return; } focus = (focus + (e.key === 'ArrowDown' ? 1 : -1) + n) % Math.max(1, n); panel.querySelectorAll('[data-k]').forEach(li => li.classList.toggle('vb-is-focus', +li.getAttribute('data-k') === focus)); panel.querySelector('.vb-is-focus')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && focus >= 0) { e.preventDefault(); pick(focus); }
    else if (e.key === 'Backspace' && !input.value && picked.length) { picked.pop(); drawChips(); emit(el, 'change', { value: picked.map(x => x.value), items: picked.slice() }); }
    else if (e.key === 'Escape') open(false);
  });
  panel.addEventListener('pointerdown', e => { const li = e.target.closest('[data-k]'); if (li) { e.preventDefault(); pick(+li.getAttribute('data-k')); } });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = b.closest('.vb-cb-chip'); c.classList.add('vb-is-leaving'); setTimeout(() => { picked.splice(+c.getAttribute('data-i'), 1); drawChips(); emit(el, 'change', { value: picked.map(x => x.value), items: picked.slice() }); }, 160); });
  box.addEventListener('click', e => { if (!e.target.closest('button')) input.focus(); });
  drawChips();
  return { el, set source(fn) { source = fn; }, get value() { return picked.map(o => o.value); }, set(list) { picked = list.map(o => (typeof o === 'string' ? { value: o, label: o } : o)); drawChips(); } };
});

/* ----- usage metering: the plan (price, renewal, the cycle so far) and one meter per resource -- used of the limit, a
   tick where the cycle's pace will end, a daily sparkline, the overage price -- amber from 80%, red over 100%.
   <div class="vb-usage" data-vb-plan="Team" data-vb-price="49" data-vb-renews="2026-12-31" data-vb-cycle="0.6">
   <div class="vb-meter" data-vb-label="API calls" data-vb-used="72000" data-vb-limit="100000" data-vb-overage="0.002"
   data-vb-daily="2,3,...">  vb:upgrade ----- */
VB.register('usage', '.vb-usage', el => {
  const cur = el.getAttribute('data-vb-currency') || 'EUR', cycle = +el.getAttribute('data-vb-cycle') || .5, money = v => P.format(v, `currency:${cur}`);
  const meters = [...el.querySelectorAll(':scope > .vb-meter')].map(m => ({ label: m.getAttribute('data-vb-label'), used: +m.getAttribute('data-vb-used') || 0, limit: +m.getAttribute('data-vb-limit') || 0, unit: m.getAttribute('data-vb-unit') || '', over: +m.getAttribute('data-vb-overage') || 0, daily: m.getAttribute('data-vb-daily') || '', icon: m.getAttribute('data-vb-icon') || 'activity', fmt: m.getAttribute('data-vb-format') || 'compact' }));
  const renew = el.getAttribute('data-vb-renews');
  const overTot = meters.reduce((a, m) => a + Math.max(0, m.used / cycle - m.limit) * m.over, 0);
  el.innerHTML = `<header class="vb-us-plan"><span class="vb-us-badge">${icon('award')}</span><div><small>Current plan</small><h4>${escH(el.getAttribute('data-vb-plan') || 'Plan')} <b>${escH(money(+el.getAttribute('data-vb-price') || 0))}</b><span>/ month</span></h4>${renew ? `<p>Renews ${escH(new Date(renew).toLocaleDateString(locOf(el), { day: 'numeric', month: 'long' }))} · ${Math.round(cycle * 100)}% of the cycle gone</p>` : ''}<i class="vb-us-cycle" style="--vb-p:${cycle}"></i></div><button type="button" class="vb-btn vb-sm" data-vb-variant="orbit" data-vb-shape="pill" data-up>${icon('rocket')} Upgrade</button></header>${overTot > 0 ? `<div class="vb-us-alert">${icon('alert')} At this pace you will pay about <b>${escH(money(overTot))}</b> in overage this month.</div>` : ''}<div class="vb-us-meters">${meters.map((m, i) => {
    const pct = m.limit ? m.used / m.limit : 0, proj = m.limit ? m.used / cycle / m.limit : 0, level = pct > 1 ? 'over' : pct > .8 ? 'high' : 'ok';
    return `<section class="vb-us-meter vb-is-${level}" style="--vb-i:${i};--vb-p:${Math.min(1, pct)};--vb-proj:${Math.min(1.25, proj)}"><div class="vb-us-top">${icon(m.icon)}<b>${escH(m.label)}</b>${m.daily ? `<span class="vb-spark" data-vb-values="${escH(m.daily)}" data-vb-variant="area"></span>` : ''}</div><div class="vb-us-num"><strong>${escH(P.format(m.used, m.fmt))}</strong> / ${escH(P.format(m.limit, m.fmt))} ${escH(m.unit)}<em>${Math.round(pct * 100)}%</em></div><div class="vb-us-bar"><i></i><span class="vb-us-proj" title="Projected by the end of the cycle"></span></div><small>${proj > 1 ? `Projected ${Math.round(proj * 100)}%${m.over ? ` · overage ${escH(money(Math.max(0, m.used / cycle - m.limit) * m.over))}` : ''}` : `Projected ${Math.round(proj * 100)}% by renewal`}</small></section>`;
  }).join('')}</div>`;
  VB.init(el);
  el.querySelector('[data-up]').addEventListener('click', () => emit(el, 'upgrade', { plan: el.getAttribute('data-vb-plan') }));
  return { el };
});

/* ----- invoice & quote builder: an editable document -- numbers and dates, who it is for, line items (add, remove, drag
   to reorder), quantity x price, a discount and a tax rate per line, the currency, subtotal / discount / tax by rate /
   total, notes; switch quote <-> invoice, set the status, print. vb:change { lines, totals } ----- */
VB.register('invoice', '.vb-invoice', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  let lines = read('data-vb-lines') || [{ desc: '', qty: 1, price: 0, tax: 20, disc: 0 }];
  let kind = el.getAttribute('data-vb-kind') || 'invoice', cur = el.getAttribute('data-vb-currency') || 'EUR', status = el.getAttribute('data-vb-status') || 'draft';
  const from = el.getAttribute('data-vb-from') || 'Your company\nStreet 1\nCity', to = el.getAttribute('data-vb-to') || 'Customer\nAddress', today = new Date().toISOString().slice(0, 10), due = new Date(Date.now() + 30 * dayMs).toISOString().slice(0, 10);
  el.innerHTML = `<div class="vb-iv-tools"><span class="vb-iv-kind" role="tablist"><button type="button" data-kind="quote">Quote</button><button type="button" data-kind="invoice">Invoice</button></span><select class="vb-iv-cur" aria-label="Currency">${['EUR', 'USD', 'GBP', 'CHF', 'JPY'].map(c => `<option${c === cur ? ' selected' : ''}>${c}</option>`).join('')}</select><select class="vb-iv-status" aria-label="Status">${['draft', 'sent', 'paid', 'overdue'].map(s => `<option${s === status ? ' selected' : ''}>${s}</option>`).join('')}</select><button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-print>${icon('download')} Print / PDF</button></div>
    <div class="vb-iv-doc"><header><div class="vb-iv-logo">${icon('receipt')}</div><div class="vb-iv-title"><h3 class="vb-iv-h"></h3><span class="vb-iv-stamp"></span><label>No. <input class="vb-iv-no" value="${escH(el.getAttribute('data-vb-number') || 'INV-2026-0042')}"></label><label>Date <input type="date" value="${today}"></label><label class="vb-iv-due">Due <input type="date" value="${due}"></label></div></header>
    <div class="vb-iv-parties"><div><small>From</small><div class="vb-iv-text" contenteditable="true">${escH(from).replace(/\n/g, '<br>')}</div></div><div><small>Bill to</small><div class="vb-iv-text" contenteditable="true">${escH(to).replace(/\n/g, '<br>')}</div></div></div>
    <table class="vb-iv-table"><thead><tr><th></th><th>Description</th><th class="vb-is-num">Qty</th><th class="vb-is-num">Price</th><th class="vb-is-num">Disc. %</th><th class="vb-is-num">Tax %</th><th class="vb-is-num">Amount</th><th></th></tr></thead><tbody></tbody></table>
    <button type="button" class="vb-iv-add" data-add>${icon('plus')} Add a line</button>
    <div class="vb-iv-foot"><div class="vb-iv-notes"><small>Notes</small><div class="vb-iv-text" contenteditable="true">${escH(el.getAttribute('data-vb-notes') || 'Thank you for your business. Payment by bank transfer within 30 days.')}</div></div><dl class="vb-iv-totals"></dl></div></div>`;
  const body = el.querySelector('tbody'), totals = el.querySelector('.vb-iv-totals');
  const money = v => P.format(v, `currency:${cur}`), amount = l => (+l.qty || 0) * (+l.price || 0) * (1 - (+l.disc || 0) / 100);
  function drawLines() { body.innerHTML = lines.map((l, i) => `<tr class="vb-iv-line" data-i="${i}"><td class="vb-iv-handle" aria-hidden="true">⋮⋮</td><td><input data-k="desc" value="${escH(l.desc)}" placeholder="Item or service"></td><td><input data-k="qty" inputmode="decimal" value="${escH(l.qty)}"></td><td><input data-k="price" inputmode="decimal" value="${escH(l.price)}"></td><td><input data-k="disc" inputmode="decimal" value="${escH(l.disc || 0)}"></td><td><input data-k="tax" inputmode="decimal" value="${escH(l.tax)}"></td><td class="vb-is-num vb-iv-amt">${escH(money(amount(l)))}</td><td><button type="button" class="vb-iv-del" data-del="${i}" aria-label="${T('remove')}">${icon('x')}</button></td></tr>`).join(''); sums(); }
  function sums() {
    const sub = lines.reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0), 0), disc = lines.reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0) * (+l.disc || 0) / 100, 0), by = {};
    lines.forEach(l => { const t = +l.tax || 0; by[t] = (by[t] || 0) + amount(l) * t / 100; });
    const tax = Object.values(by).reduce((a, b) => a + b, 0), total = sub - disc + tax;
    totals.innerHTML = `<dt>Subtotal</dt><dd>${escH(money(sub))}</dd>${disc ? `<dt>Discount</dt><dd>−${escH(money(disc))}</dd>` : ''}${Object.entries(by).filter(([t]) => +t).map(([t, v]) => `<dt>Tax ${t}%</dt><dd>${escH(money(v))}</dd>`).join('')}<dt class="vb-iv-total">Total ${escH(cur)}</dt><dd class="vb-iv-total"><span class="vb-iv-big">${escH(money(total))}</span></dd>`;
    el.querySelector('.vb-iv-h').textContent = kind === 'quote' ? 'Quote' : 'Invoice';
    el.querySelectorAll('[data-kind]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-kind') === kind));
    el.querySelector('.vb-iv-due').firstChild.textContent = kind === 'quote' ? 'Valid until ' : 'Due ';
    const st = el.querySelector('.vb-iv-stamp'); st.textContent = status; st.className = `vb-iv-stamp vb-is-${status}`;
    emit(el, 'change', { kind, currency: cur, lines: lines.map(l => ({ ...l })), totals: { subtotal: sub, discount: disc, tax, total, byRate: by } });
  }
  el.addEventListener('input', e => { const k = e.target.getAttribute('data-k'), tr = e.target.closest('.vb-iv-line'); if (!k || !tr) return; const l = lines[+tr.getAttribute('data-i')]; l[k] = k === 'desc' ? e.target.value : String(e.target.value).replace(',', '.'); tr.querySelector('.vb-iv-amt').textContent = money(amount(l)); sums(); });
  el.addEventListener('change', e => { if (e.target.matches('.vb-iv-cur')) { cur = e.target.value; drawLines(); } if (e.target.matches('.vb-iv-status')) { status = e.target.value; sums(); el.querySelector('.vb-iv-stamp').classList.add('vb-is-pop'); } });
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-kind]'); if (k) { kind = k.getAttribute('data-kind'); sums(); el.querySelector('.vb-iv-doc').classList.remove('vb-is-flip'); reflow(el); el.querySelector('.vb-iv-doc').classList.add('vb-is-flip'); return; }
    if (e.target.closest('[data-add]')) { lines.push({ desc: '', qty: 1, price: 0, tax: lines.length ? lines[lines.length - 1].tax : 20, disc: 0 }); drawLines(); const tr = body.lastElementChild; tr.classList.add('vb-is-new'); tr.querySelector('input').focus(); return; }
    const d = e.target.closest('[data-del]'); if (d) { const tr = d.closest('tr'); tr.classList.add('vb-is-leaving'); setTimeout(() => { lines.splice(+d.getAttribute('data-del'), 1); drawLines(); }, 200); return; }
    if (e.target.closest('[data-print]')) { el.classList.add('vb-is-printing'); window.print(); setTimeout(() => el.classList.remove('vb-is-printing'), 500); }
  });
  sortable(el, { item: '.vb-iv-line', lists: 'tbody', handle: '.vb-iv-handle', tilt: 0, onDrop() { lines = [...body.children].map(tr => lines[+tr.getAttribute('data-i')]); drawLines(); } });
  drawLines();
  return { el, get lines() { return lines.map(l => ({ ...l })); }, add(l) { lines.push({ qty: 1, tax: 20, disc: 0, ...l }); drawLines(); } };
});

/* ----- pricing table: plan cards, a monthly / yearly switch (the prices count to their new value, "save n%" on the
   yearly side), seats that change per-seat prices, the popular plan raised, features with ticks. <div class="vb-pricing"
   data-vb-plans='[{"name":"Team","month":12,"year":120,"perSeat":true,"features":["..."],"popular":true}]'> vb:select ----- */
VB.register('pricing', '.vb-pricing', el => {
  let plans = []; try { plans = JSON.parse(el.getAttribute('data-vb-plans') || '[]'); } catch (_) { plans = []; }
  const cur = el.getAttribute('data-vb-currency') || 'EUR', seatsOn = plans.some(p => p.perSeat);
  let yearly = el.getAttribute('data-vb-period') === 'year', seats = +el.getAttribute('data-vb-seats') || 5;
  const save = Math.round(Math.max(...plans.filter(p => p.month && p.year).map(p => 1 - p.year / (p.month * 12)), 0) * 100);
  el.innerHTML = `<div class="vb-pr-head"><div class="vb-pr-switch" role="tablist"><button type="button" data-per="month">Monthly</button><button type="button" data-per="year">Yearly${save ? ` <em>save ${save}%</em>` : ''}</button><i></i></div>${seatsOn ? `<label class="vb-pr-seats">${icon('users')} <input type="range" min="1" max="100" value="${seats}" aria-label="Seats"><b></b> seats</label>` : ''}</div><div class="vb-pr-cards">${plans.map((p, i) => `<article class="vb-pr-card${p.popular ? ' vb-is-popular' : ''}" style="--vb-i:${i}">${p.popular ? '<span class="vb-pr-ribbon">Most popular</span>' : ''}<h4>${escH(p.name)}</h4><p class="vb-pr-desc">${escH(p.desc || '')}</p><div class="vb-pr-price"><b data-plan="${i}">–</b><span class="vb-pr-per"></span></div><button type="button" class="vb-btn vb-w-100" data-vb-variant="${p.popular ? 'swap-up' : 'lift'}"${p.popular ? '' : ' data-vb-fill="outline"'} data-pick="${i}">${escH(p.cta || (p.month ? 'Start free trial' : 'Get started'))}</button><ul>${(p.features || []).map(f => `<li${f.startsWith('-') ? ' class="vb-is-no"' : ''}>${icon(f.startsWith('-') ? 'x' : 'check')}${escH(f.replace(/^-/, ''))}</li>`).join('')}</ul></article>`).join('')}</div>`;
  const last = {};
  function draw() {
    el.querySelectorAll('[data-per]').forEach(b => b.classList.toggle('vb-is-on', (b.getAttribute('data-per') === 'year') === yearly));
    el.querySelector('.vb-pr-switch').classList.toggle('vb-is-year', yearly);
    if (seatsOn) el.querySelector('.vb-pr-seats b').textContent = seats;
    plans.forEach((p, i) => {
      const per = yearly ? (p.year ?? (p.month || 0) * 12) / 12 : p.month || 0, v = per * (p.perSeat ? seats : 1), node = el.querySelector(`[data-plan="${i}"]`);
      const card = node.closest('.vb-pr-card');
      card.querySelector('.vb-pr-per').textContent = p.custom ? '' : v ? `/ month${p.perSeat ? ` · ${seats} seats` : ''}${yearly ? ', billed yearly' : ''}` : 'free forever';
      if (p.custom) { node.textContent = p.custom; return; }
      const from = last[i] ?? v; last[i] = v;
      const t0 = performance.now(), run = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); node.textContent = P.format(from + (v - from) * e, `currency:${cur}`); if (k < 1) requestAnimationFrame(run); };
      if (from !== v && !reducedMotion()) { requestAnimationFrame(run); card.classList.remove('vb-is-bump'); reflow(card); card.classList.add('vb-is-bump'); } else node.textContent = P.format(v, `currency:${cur}`);
    });
  }
  el.addEventListener('click', e => { const b = e.target.closest('[data-per]'); if (b) { yearly = b.getAttribute('data-per') === 'year'; draw(); return; } const k = e.target.closest('[data-pick]'); if (k) emit(el, 'select', { plan: plans[+k.getAttribute('data-pick')], period: yearly ? 'year' : 'month', seats }); });
  const r = el.querySelector('.vb-pr-seats input'); if (r) r.addEventListener('input', () => { seats = +r.value; draw(); });
  draw();
  return { el, set period(p) { yearly = p === 'year'; draw(); } };
});

/* ----- file manager: folders and files in a grid or a list, a breadcrumb, sort, search; select with click, Ctrl / Cmd,
   Shift or by drawing a box; drag files onto a folder (or the breadcrumb) to move them; double-click a folder to open
   it; drop files from your computer to upload (with progress); rename, star, delete; a details pane.
   data-vb-tree='{"name":"Drive","children":[{"name":"Docs","children":[...]},{"name":"a.pdf","size":120400,"date":"2026-11-02"}]}'
   vb:open, vb:move, vb:upload, vb:delete ----- */
const FILE_ICON = n => { const e = (/\.(\w+)$/.exec(n) || [])[1] || ''; return /^(png|jpe?g|gif|webp|svg)$/i.test(e) ? ['image', '#0ea5e9'] : /^(pdf)$/i.test(e) ? ['file', '#ef4444'] : /^(xlsx?|csv)$/i.test(e) ? ['table', '#16a34a'] : /^(docx?|txt|md)$/i.test(e) ? ['file', '#2563eb'] : /^(mp4|mov|webm)$/i.test(e) ? ['video', '#a855f7'] : /^(zip|rar|7z)$/i.test(e) ? ['archive', '#f59e0b'] : /^(js|ts|py|html|css|json)$/i.test(e) ? ['code', '#64748b'] : ['file', '#64748b']; };
VB.register('files', '.vb-files', el => {
  let root; try { root = JSON.parse(el.getAttribute('data-vb-tree') || '{}'); } catch (_) { root = {}; }
  root.name = root.name || 'Files'; root.children = root.children || [];
  const walkInit = (n, p) => { n.id = n.id || uid('f'); n.parent = p; if (n.children) n.children.forEach(c => walkInit(c, n)); }; walkInit(root, null);
  let dir = root, view = el.getAttribute('data-vb-view') || 'grid', sort = 'name', q = '', sel = new Set(), last = null;
  el.innerHTML = `<div class="vb-fm-bar"><nav class="vb-fm-crumbs"></nav><label class="vb-fm-search">${icon('search')}<input type="search" placeholder="${T('search')}" aria-label="${T('search')}"></label><select class="vb-fm-sort" aria-label="Sort"><option value="name">Name</option><option value="date">Date</option><option value="size">Size</option></select><span class="vb-fm-views"><button type="button" data-view="grid" aria-label="Grid">${icon('grid')}</button><button type="button" data-view="list" aria-label="List">${icon('list')}</button></span><button type="button" class="vb-btn vb-sm" data-new-folder>${icon('folder')} New folder</button></div><div class="vb-fm-main"><div class="vb-fm-area" tabindex="0"><div class="vb-fm-items"></div><div class="vb-fm-rubber" hidden></div><div class="vb-fm-drop">${icon('upload')}<b>Drop files to upload</b></div></div><aside class="vb-fm-info"></aside></div><div class="vb-fm-status"></div>`;
  const area = el.querySelector('.vb-fm-area'), itemsEl = el.querySelector('.vb-fm-items'), crumbs = el.querySelector('.vb-fm-crumbs'), info = el.querySelector('.vb-fm-info'), status = el.querySelector('.vb-fm-status'), rubber = el.querySelector('.vb-fm-rubber');
  const byId = id => { const f = n => (n.id === id ? n : (n.children || []).map(f).find(Boolean)); return f(root); };
  const sizeOf = n => (n.children ? n.children.reduce((a, c) => a + sizeOf(c), 0) : n.size || 0);
  const pathOf = n => { const p = []; for (let x = n; x; x = x.parent) p.unshift(x); return p; };
  const list = () => { const l = (dir.children || []).filter(c => !q || c.name.toLowerCase().includes(q)); return l.sort((a, b) => (b.children ? 1 : 0) - (a.children ? 1 : 0) || (sort === 'size' ? sizeOf(b) - sizeOf(a) : sort === 'date' ? String(b.date || '').localeCompare(String(a.date || '')) : a.name.localeCompare(b.name, undefined, { numeric: true }))); };
  function draw(dirIn) {
    crumbs.innerHTML = pathOf(dir).map((n, i, a) => `<button type="button" data-dir="${n.id}"${i === a.length - 1 ? ' aria-current="page"' : ''}>${i === 0 ? icon('home') : ''}${escH(n.name)}</button>`).join(`<span>${icon('chevron-right')}</span>`);
    el.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-view') === view));
    itemsEl.className = `vb-fm-items vb-is-${view}${dirIn ? ` vb-is-${dirIn}` : ''}`;
    const l = list();
    itemsEl.innerHTML = l.map((n, i) => { const [ic, col] = n.children ? ['folder', '#f59e0b'] : FILE_ICON(n.name); return `<div class="vb-fm-item${sel.has(n.id) ? ' vb-is-selected' : ''}${n.children ? ' vb-is-folder' : ''}" data-id="${n.id}" style="--vb-i:${i};--vb-fc:${col}" tabindex="0" draggable="false">${n.thumb ? `<img src="${escH(n.thumb)}" alt="" loading="lazy">` : `<span class="vb-fm-icon">${icon(ic)}</span>`}<span class="vb-fm-name">${escH(n.name)}</span>${n.star ? `<span class="vb-fm-star">${icon('star2')}</span>` : ''}<small>${n.children ? `${n.children.length} items` : escH(fmtSize(n.size || 0))}</small><small class="vb-fm-date">${escH(n.date || '')}</small>${n.progress !== undefined ? `<i class="vb-fm-prog" style="--vb-p:${n.progress}"></i>` : ''}</div>`; }).join('') || `<p class="vb-fm-empty">${q ? T('noMatch') : 'This folder is empty -- drop files here.'}</p>`;
    drawInfo();
  }
  function drawInfo() {
    const s = [...sel].map(byId).filter(Boolean);
    status.textContent = `${list().length} items${s.length ? ` · ${s.length} selected (${fmtSize(s.reduce((a, n) => a + sizeOf(n), 0))})` : ''}`;
    itemsEl.querySelectorAll('.vb-fm-item').forEach(n => n.classList.toggle('vb-is-selected', sel.has(n.getAttribute('data-id'))));
    if (s.length !== 1) { info.innerHTML = `<div class="vb-fm-none">${icon('folder-open')}<p>${s.length ? `${s.length} items selected` : 'Select a file to see its details'}</p>${s.length ? `<button type="button" class="vb-btn vb-sm vb-danger" data-vb-fill="soft" data-del>${icon('trash')} Delete</button>` : ''}</div>`; return; }
    const n = s[0], [ic, col] = n.children ? ['folder', '#f59e0b'] : FILE_ICON(n.name);
    info.innerHTML = `<div class="vb-fm-preview" style="--vb-fc:${col}">${n.thumb ? `<img src="${escH(n.thumb)}" alt="">` : icon(ic)}</div><h5 class="vb-fm-title" contenteditable="true" spellcheck="false">${escH(n.name)}</h5><dl><dt>Type</dt><dd>${n.children ? 'Folder' : escH((/\.(\w+)$/.exec(n.name) || [, 'file'])[1].toUpperCase())}</dd><dt>Size</dt><dd>${escH(fmtSize(sizeOf(n)))}</dd>${n.date ? `<dt>Modified</dt><dd>${escH(n.date)}</dd>` : ''}<dt>Where</dt><dd>${escH(pathOf(n.parent).map(x => x.name).join(' / '))}</dd></dl><div class="vb-fm-acts"><button type="button" class="vb-btn vb-sm" data-vb-fill="soft" data-star>${icon('star2')} ${n.star ? 'Unstar' : 'Star'}</button><button type="button" class="vb-btn vb-sm vb-danger" data-vb-fill="soft" data-del>${icon('trash')}</button></div>`;
    const t = info.querySelector('.vb-fm-title'); t.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } }); t.addEventListener('blur', () => { const v = t.textContent.trim(); if (v && v !== n.name) { n.name = v; draw(); emit(el, 'rename', { item: n }); } });
  }
  const open = n => { if (!n.children) { emit(el, 'open', { item: n }); return; } const deeper = pathOf(n).length > pathOf(dir).length; dir = n; sel.clear(); draw(deeper ? 'in' : 'out'); emit(el, 'open', { item: n }); };
  el.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'); if (v) { view = v.getAttribute('data-view'); draw(); return; }
    const d = e.target.closest('[data-dir]'); if (d) { open(byId(d.getAttribute('data-dir'))); return; }
    if (e.target.closest('[data-new-folder]')) { const f = { id: uid('f'), name: 'New folder', children: [], parent: dir, date: new Date().toISOString().slice(0, 10) }; dir.children.push(f); sel = new Set([f.id]); draw(); const t = info.querySelector('.vb-fm-title'); if (t) { t.focus(); document.getSelection().selectAllChildren(t); } return; }
    if (e.target.closest('[data-star]')) { const n = byId([...sel][0]); n.star = !n.star; draw(); return; }
    if (e.target.closest('[data-del]')) { const gone = [...sel].map(byId); gone.forEach(n => { itemsEl.querySelector(`[data-id="${n.id}"]`)?.classList.add('vb-is-leaving'); }); setTimeout(() => { gone.forEach(n => { n.parent.children = n.parent.children.filter(c => c !== n); }); sel.clear(); draw(); emit(el, 'delete', { items: gone }); }, 220); return; }
  });
  el.addEventListener('dblclick', e => { const it = e.target.closest('.vb-fm-item'); if (it) open(byId(it.getAttribute('data-id'))); });
  el.addEventListener('keydown', e => { const it = e.target.closest('.vb-fm-item'); if (e.key === 'Enter' && it) open(byId(it.getAttribute('data-id'))); if (e.key === 'Delete' && sel.size && !e.target.isContentEditable) el.querySelector('[data-del]')?.click(); if (e.key === 'Backspace' && !e.target.closest('input, [contenteditable="true"]') && dir.parent) open(dir.parent); });
  el.querySelector('.vb-fm-sort').addEventListener('change', e => { sort = e.target.value; draw(); });
  el.querySelector('.vb-fm-search input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  /* select (click / Ctrl / Shift), drag selected items onto a folder or a crumb, or draw a box to select */
  pdrag(area, {
    threshold: 4,
    start(e) {
      const it = e.target.closest('.vb-fm-item'), ar = area.getBoundingClientRect();
      if (!it) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) sel.clear(); drawInfo(); return { box: true, x0: e.clientX - ar.left + area.scrollLeft, y0: e.clientY - ar.top + area.scrollTop, base: new Set(sel) }; }
      const id = it.getAttribute('data-id'), order = list().map(n => n.id);
      if (e.shiftKey && last) { const [a, b] = [order.indexOf(last), order.indexOf(id)].sort((x, y) => x - y); order.slice(a, b + 1).forEach(x => sel.add(x)); }
      else if (e.ctrlKey || e.metaKey) { if (sel.has(id)) sel.delete(id); else sel.add(id); }
      else if (!sel.has(id)) sel = new Set([id]);
      last = id; drawInfo();
      return { drag: [...sel] };
    },
    move(e, s, dx, dy) {
      if (s.box) {
        const ar = area.getBoundingClientRect(), x1 = e.clientX - ar.left + area.scrollLeft, y1 = e.clientY - ar.top + area.scrollTop, x = Math.min(s.x0, x1), y = Math.min(s.y0, y1), w = Math.abs(x1 - s.x0), h = Math.abs(y1 - s.y0);
        Object.assign(rubber.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); rubber.hidden = false;
        sel = new Set(s.base);
        itemsEl.querySelectorAll('.vb-fm-item').forEach(n => { const r = n.getBoundingClientRect(), nx = r.left - ar.left + area.scrollLeft, ny = r.top - ar.top + area.scrollTop; if (nx < x + w && nx + r.width > x && ny < y + h && ny + r.height > y) sel.add(n.getAttribute('data-id')); });
        drawInfo(); return;
      }
      if (!s.ghost) { s.ghost = document.createElement('div'); s.ghost.className = 'vb-fm-ghost'; s.ghost.innerHTML = `${icon(s.drag.length > 1 ? 'layers' : 'file')}<b>${s.drag.length > 1 ? `${s.drag.length} items` : escH(byId(s.drag[0]).name)}</b>`; layerRoot(el).appendChild(s.ghost); el.classList.add('vb-is-moving'); }
      s.ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 8}px)`;
      const over = document.elementFromPoint(e.clientX, e.clientY), t = over && over.closest && over.closest('.vb-fm-item.vb-is-folder, [data-dir]');
      el.querySelectorAll('.vb-is-drop').forEach(x => x.classList.remove('vb-is-drop'));
      if (t && !s.drag.includes(t.getAttribute('data-id'))) { t.classList.add('vb-is-drop'); s.to = byId(t.getAttribute('data-id') || t.getAttribute('data-dir')); } else s.to = null;
    },
    end(e, s) {
      rubber.hidden = true; el.classList.remove('vb-is-moving'); if (s.ghost) s.ghost.remove(); el.querySelectorAll('.vb-is-drop').forEach(x => x.classList.remove('vb-is-drop'));
      if (s.to && s.to !== dir) { const moved = s.drag.map(byId).filter(n => !pathOf(s.to).includes(n)); moved.forEach(n => { n.parent.children = n.parent.children.filter(c => c !== n); n.parent = s.to; s.to.children.push(n); }); sel.clear(); draw(); emit(el, 'move', { items: moved, to: s.to }); }
    }
  });
  /* upload: drop files from the computer */
  let depth = 0;
  area.addEventListener('dragenter', e => { if ([...e.dataTransfer.types].includes('Files')) { depth++; area.classList.add('vb-is-over'); } });
  area.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; area.classList.remove('vb-is-over'); } });
  area.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  area.addEventListener('drop', e => {
    e.preventDefault(); depth = 0; area.classList.remove('vb-is-over');
    [...e.dataTransfer.files].forEach(f => {
      const n = { id: uid('f'), name: f.name, size: f.size, date: new Date().toISOString().slice(0, 10), parent: dir, progress: 0, file: f };
      if (/^image\//.test(f.type)) n.thumb = URL.createObjectURL(f);
      dir.children.push(n); draw(); emit(el, 'upload', { item: n, file: f });
      const t = setInterval(() => { n.progress = Math.min(1, n.progress + .08 + Math.random() * .12); const bar = itemsEl.querySelector(`[data-id="${n.id}"] .vb-fm-prog`); if (bar) bar.style.setProperty('--vb-p', n.progress); if (n.progress >= 1) { clearInterval(t); delete n.progress; draw(); } }, 160);
    });
  });
  draw();
  return { el, open: id => open(byId(id) || root), get selected() { return [...sel].map(byId); }, get tree() { return root; } };
});
