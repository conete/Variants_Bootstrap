/* ==========================================================================
   Display: avatar, avatar group, keyboard keys (kbd), QR code, barcodes (Code 128, EAN-13, UPC-A, Code 39, ITF-14)
   ========================================================================== */

/* ----- avatar: a picture, else initials on a colour taken from the name. data-vb-name, data-vb-status
   online | away | busy | offline, data-vb-shape circle | rounded | square | hex | squircle,
   data-vb-variant solid | soft | outline | ring | story | glass ----- */
const AVATAR_TONES = ['#4f46e5', '#0ea5e9', '#14b8a6', '#22c55e', '#84cc16', '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#0891b2'];
const initialsOf = n => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : (p[0] || '')[1] || '')).toUpperCase(); };
const toneOf = n => { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0; return AVATAR_TONES[h % AVATAR_TONES.length]; };
VB.register('avatar', '.vb-avatar', el => {
  const name = el.getAttribute('data-vb-name') || (el.querySelector('img') && el.querySelector('img').alt) || el.getAttribute('aria-label') || '';
  if (!COLORS.some(c => el.classList.contains(`vb-${c}`)) && !el.style.getPropertyValue('--vb-c')) el.style.setProperty('--vb-c', toneOf(name));
  const img = el.querySelector('img');
  const fallback = () => { if (el.querySelector('.vb-avatar-text')) return; const s = document.createElement('span'); s.className = 'vb-avatar-text'; s.textContent = initialsOf(name); el.prepend(s); el.classList.add('vb-is-initials'); };
  if (img) { img.addEventListener('error', () => { img.remove(); fallback(); }); if (img.complete && !img.naturalWidth && img.src) { img.remove(); fallback(); } }
  else if (!el.querySelector('.vb-i, svg') && !el.textContent.trim()) fallback();
  if (name && !el.hasAttribute('aria-label') && !img) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); }
  if (name && !el.title) el.title = name;
  const st = el.getAttribute('data-vb-status');
  if (st && !el.querySelector('.vb-avatar-status')) { const d = document.createElement('span'); d.className = 'vb-avatar-status'; d.setAttribute('aria-label', st); el.appendChild(d); }
  return { el };
});
/* .vb-avatar-group: overlapping avatars; data-vb-max="4" folds the rest into "+N" (its title lists them).
   data-vb-variant stack | spread | grid */
VB.register('avatar-group', '.vb-avatar-group', el => {
  const max = +el.getAttribute('data-vb-max') || 0;
  const all = [...el.querySelectorAll(':scope > .vb-avatar')];
  all.forEach((a, i) => a.style.setProperty('--vb-i', i));
  if (max && all.length > max) {
    const extra = all.slice(max);
    extra.forEach(a => { a.hidden = true; });
    const more = document.createElement('span');
    more.className = 'vb-avatar vb-avatar-more';
    more.textContent = `+${extra.length}`;
    more.title = extra.map(a => a.getAttribute('data-vb-name') || a.title || '').filter(Boolean).join(', ');
    more.setAttribute('aria-label', `${extra.length} more`);
    more.style.setProperty('--vb-i', max);
    ['data-vb-shape', 'data-vb-variant'].forEach(k => { const v = all[0].getAttribute(k); if (v) more.setAttribute(k, v); });
    el.appendChild(more);
  }
  el.setAttribute('role', 'group');
  return { el };
});

/* ----- kbd: <kbd class="vb-kbd" data-vb-keys="mod+shift+p"></kbd> draws the key caps (⌘ on Apple, Ctrl elsewhere);
   data-vb-listen presses them when the user does (vb:press). data-vb-variant classic | flat | outline | dark | glass | soft ----- */
const isApple = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY_GLYPH = { mod: isApple ? '⌘' : 'Ctrl', cmd: '⌘', meta: isApple ? '⌘' : 'Win', ctrl: isApple ? '⌃' : 'Ctrl', control: isApple ? '⌃' : 'Ctrl', alt: isApple ? '⌥' : 'Alt', option: '⌥', shift: isApple ? '⇧' : 'Shift',
  enter: '↵', return: '↵', esc: 'Esc', escape: 'Esc', tab: '⇥', backspace: '⌫', delete: 'Del', space: 'Space', up: '↑', down: '↓', left: '←', right: '→', pageup: 'PgUp', pagedown: 'PgDn', home: 'Home', end: 'End', caps: '⇪' };
const KEY_EVT = { mod: isApple ? 'Meta' : 'Control', cmd: 'Meta', meta: 'Meta', ctrl: 'Control', control: 'Control', alt: 'Alt', option: 'Alt', shift: 'Shift', enter: 'Enter', return: 'Enter', esc: 'Escape', escape: 'Escape', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
VB.register('kbd', '.vb-kbd[data-vb-keys]', el => {
  const combo = el.getAttribute('data-vb-keys').toLowerCase().split(/\s*\+\s*/).filter(Boolean);
  const look = variantOf(el);
  el.setAttribute('aria-label', combo.map(k => (KEY_EVT[k] || k).replace(' ', 'Space').replace('Control', 'Ctrl').replace('Meta', isApple ? 'Command' : 'Windows')).join(' + '));
  el.innerHTML = combo.map((k, i) => `${i && el.hasAttribute('data-vb-plus') ? '<span class="vb-kbd-plus" aria-hidden="true">+</span>' : ''}<kbd class="vb-kbd-key"${look ? ` data-vb-variant="${look}"` : ''} aria-hidden="true">${(KEY_GLYPH[k] || (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1))).replace(/</g, '&lt;')}</kbd>`).join('');
  el.classList.add('vb-is-combo');
  if (el.hasAttribute('data-vb-listen')) {
    const want = combo.map(k => KEY_EVT[k] || k);
    const keys = [...el.querySelectorAll('.vb-kbd-key')];
    const down = new Set();
    const paint = () => keys.forEach((kc, i) => kc.classList.toggle('vb-is-down', down.has(want[i].toLowerCase())));
    window.addEventListener('keydown', e => {
      down.add(e.key.toLowerCase()); paint();
      const mods = { Control: e.ctrlKey, Meta: e.metaKey, Alt: e.altKey, Shift: e.shiftKey };
      const ok = want.every(w => (w in mods ? mods[w] : e.key.toLowerCase() === w.toLowerCase())) && Object.entries(mods).every(([m, on]) => !on || want.includes(m));
      if (ok) { el.classList.remove('vb-is-hit'); reflow(el); el.classList.add('vb-is-hit'); emit(el, 'press', { keys: want }); }
    });
    window.addEventListener('keyup', e => { down.delete(e.key.toLowerCase()); if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && down.size > 3) down.clear(); paint(); });
    window.addEventListener('blur', () => { down.clear(); paint(); });
  }
  return { el };
});

/* ----- QR code (ISO/IEC 18004, byte mode, versions 1-40, error correction L / M / Q / H) ----- */
const QR_ECC_CW = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
const QR_BLOCKS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
const QR_ECL = { L: 0, M: 1, Q: 2, H: 3 };
const QR_FMT = [1, 0, 3, 2];
const gfMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; };
function qrRawModules(v) { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
const qrDataCw = (v, e) => Math.floor(qrRawModules(v) / 8) - QR_ECC_CW[e][v] * QR_BLOCKS[e][v];
function qrEncode(text, eclName = 'M', minVer = 1) {
  const bytes = [...new TextEncoder().encode(String(text))];
  const e = QR_ECL[eclName] ?? 1;
  let ver = Math.max(1, minVer), cap;
  for (; ver <= 40; ver++) { cap = qrDataCw(ver, e) * 8; if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap) break; }
  if (ver > 40) throw new Error('Text too long for a QR code');
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; data.push(b); }
  /* Reed-Solomon per block, then interleave */
  const nb = QR_BLOCKS[e][ver], eccLen = QR_ECC_CW[e][ver], raw = Math.floor(qrRawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
  const div = new Array(eccLen).fill(0); div[eccLen - 1] = 1;
  for (let i = 0, root = 1; i < eccLen; i++) { for (let j = 0; j < eccLen; j++) { div[j] = gfMul(div[j], root); if (j + 1 < eccLen) div[j] ^= div[j + 1]; } root = gfMul(root, 2); }
  const blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1)); k += dat.length;
    const rem = new Array(eccLen).fill(0);
    for (const b of dat) { const f = b ^ rem.shift(); rem.push(0); div.forEach((c, j) => { rem[j] ^= gfMul(c, f); }); }
    if (i < nShort) dat.push(0);
    blocks.push(dat.concat(rem));
  }
  const all = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) all.push(b[i]); });
  /* the matrix */
  const size = ver * 4 + 17;
  const mod = [...Array(size)].map(() => new Array(size).fill(false)), fn = [...Array(size)].map(() => new Array(size).fill(false));
  const setF = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const align = [];
  if (ver > 1) { const n = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2; align.push(6); for (let p = size - 7; align.length < n; p -= step) align.splice(1, 0, p); }
  align.forEach((ay, i) => align.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const formatBits = mask => {
    const d = (QR_FMT[e] << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
    setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
    setF(8, size - 8, true);
  };
  formatBits(0);
  if (ver >= 7) {
    let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); setF(a, c, bit); setF(c, a, bit); }
  }
  for (let right = size - 1, i = 0; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
      if (!fn[y][x] && i < all.length * 8) { mod[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
  const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
  const penalty = () => {
    let s = 0, dark = 0;
    const line = get => {
      let run = 0, col = false; const hist = [0, 0, 0, 0, 0, 0, 0];
      const add = len => { if (hist[0] === 0) len += size; hist.pop(); hist.unshift(len); };
      const count = () => { const n = hist[1], core = n > 0 && hist[2] === n && hist[3] === n * 3 && hist[4] === n && hist[5] === n; return (core && hist[0] >= n * 4 && hist[6] >= n ? 1 : 0) + (core && hist[6] >= n * 4 && hist[0] >= n ? 1 : 0); };
      for (let i = 0; i < size; i++) {
        if (get(i) === col) { run++; if (run === 5) s += 3; else if (run > 5) s++; }
        else { add(run); if (!col) s += count() * 40; col = get(i); run = 1; }
      }
      if (col) { add(run); run = 0; } run += size; add(run); s += count() * 40;
    };
    for (let y = 0; y < size; y++) line(x => mod[y][x]);
    for (let x = 0; x < size; x++) line(y => mod[y][x]);
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) s += 3; }
    mod.forEach(r => r.forEach(c => { if (c) dark++; }));
    s += (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
    return s;
  };
  let best = 0, bestP = Infinity;
  for (let m = 0; m < 8; m++) { applyMask(m); formatBits(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } applyMask(m); }
  applyMask(best); formatBits(best);
  return { size, version: ver, modules: mod, isFinder: (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7) };
}
VB.qr = qrEncode;
function qrSvg(q, look = 'square', margin = 4, logo = '') {
  const n = q.size, W = n + margin * 2, m = q.modules;
  const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && m[y][x];
  let body = '';
  const eye = (x, y) => {
    x += margin; y += margin;
    if (look === 'dots') return `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="3" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="${x + 3.5}" cy="${y + 3.5}" r="1.5"/>`;
    const r1 = look === 'rounded' || look === 'fluid' ? 2 : 0, r2 = look === 'rounded' || look === 'fluid' ? 1 : 0;
    if (look === 'leaf') {
      const leaf = (x0, y0, sz, r) => `M${x0 + r} ${y0}H${x0 + sz}V${y0 + sz - r}A${r} ${r} 0 0 1 ${x0 + sz - r} ${y0 + sz}H${x0}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
      return `<path d="${leaf(x + .5, y + .5, 6, 2.5)}" fill="none" stroke="currentColor" stroke-width="1"/><path d="${leaf(x + 2, y + 2, 3, 1.2)}"/>`;
    }
    return `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="${r1}" fill="none" stroke="currentColor" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r2}"/>`;
  };
  const cells = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] && !q.isFinder(x, y)) cells.push([x, y]);
  if (look === 'dots') body = cells.map(([x, y]) => `M${x + margin + .5} ${y + margin + .08}a.42 .42 0 100 .84a.42 .42 0 100-.84z`).join('');
  else if (look === 'rounded') body = cells.map(([x, y]) => `M${x + margin + .3} ${y + margin + .05}h.4a.25 .25 0 01.25.25v.4a.25 .25 0 01-.25.25h-.4a.25 .25 0 01-.25-.25v-.4a.25 .25 0 01.25-.25z`).join('');
  else if (look === 'fluid') {
    body = cells.map(([x, y]) => {
      const X = x + margin, Y = y + margin;
      let p = `M${X + .5} ${Y}a.5 .5 0 110 1a.5 .5 0 110-1z`;
      if (on(x + 1, y) && !q.isFinder(x + 1, y)) p += `M${X + .5} ${Y}h1v1h-1z`;
      if (on(x, y + 1) && !q.isFinder(x, y + 1)) p += `M${X} ${Y + .5}h1v1h-1z`;
      return p;
    }).join('');
  } else body = cells.map(([x, y]) => `M${x + margin} ${y + margin}h1v1h-1z`).join('');
  const eyes = eye(0, 0) + eye(n - 7, 0) + eye(0, n - 7);
  const lg = logo ? (() => { const s = Math.round(n * .22) + (Math.round(n * .22) % 2 === n % 2 ? 0 : 1), o = (W - s) / 2; return `<rect x="${o - .6}" y="${o - .6}" width="${s + 1.2}" height="${s + 1.2}" rx="1.2" class="vb-qr-bg"/><image href="${logo.replace(/"/g, '&quot;')}" x="${o}" y="${o}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`; })() : '';
  return `<svg class="vb-qr-svg" viewBox="0 0 ${W} ${W}" shape-rendering="${look === 'square' ? 'crispEdges' : 'geometricPrecision'}" role="img"><rect width="${W}" height="${W}" class="vb-qr-bg"/><path d="${body}"/>${eyes}${lg}</svg>`;
}
/* <div class="vb-qr" data-vb-value="https://..." data-vb-variant="square | dots | rounded | fluid | leaf" data-vb-ecc="M" data-vb-logo="logo.svg" data-vb-download></div> */
VB.register('qr', '.vb-qr', el => {
  const draw = () => {
    const value = el.getAttribute('data-vb-value') || el.textContent.trim();
    const logo = el.getAttribute('data-vb-logo') || '';
    try {
      const q = qrEncode(value, (el.getAttribute('data-vb-ecc') || (logo ? 'H' : 'M')).toUpperCase());
      el.innerHTML = qrSvg(q, variantOf(el) || 'square', +(el.getAttribute('data-vb-margin') ?? 4), logo);
      el.querySelector('svg').setAttribute('aria-label', el.getAttribute('aria-label') || `QR code: ${value}`);
      el.setAttribute('data-vb-version', q.version);
      if (el.hasAttribute('data-vb-download')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-qr-download'; b.setAttribute('aria-label', 'Download PNG'); b.innerHTML = `<i class="vb-i">${VB.icon('download')}</i>`;
        b.addEventListener('click', () => api.toPNG().then(url => { const a = document.createElement('a'); a.href = url; a.download = 'qr-code.png'; a.click(); }));
        el.appendChild(b);
      }
    } catch (err) { el.innerHTML = `<span class="vb-qr-error">${err.message}</span>`; }
  };
  const api = {
    el, draw,
    set(v) { el.setAttribute('data-vb-value', v); draw(); },
    toSVG() { const s = el.querySelector('svg').cloneNode(true); const cs = getComputedStyle(el); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('fill', cs.color); s.setAttribute('color', cs.color); s.querySelectorAll('.vb-qr-bg').forEach(r => r.setAttribute('fill', cs.getPropertyValue('--vb-qr-bg').trim() || '#fff')); return new XMLSerializer().serializeToString(s); },
    toPNG(px = 1024) { return new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(img, 0, 0, px, px); res(c.toDataURL('image/png')); }; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(api.toSVG())}`; }); }
  };
  draw();
  return api;
});

/* ----- barcodes ----- */
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const widthsToBits = (w, startBar = true) => { let s = '', bar = startBar; for (const d of w) { s += (bar ? '1' : '0').repeat(+d); bar = !bar; } return s; };
function code128(text) {
  const codes = [];
  const digitRun = i => { let k = i; while (k < text.length && /\d/.test(text[k])) k++; return k - i; };
  let set = digitRun(0) >= 4 && (digitRun(0) === text.length || digitRun(0) >= 6) ? 'C' : 'B';
  codes.push(set === 'C' ? 105 : 104);
  for (let i = 0; i < text.length;) {
    if (set === 'B' && digitRun(i) >= (i + digitRun(i) === text.length ? 4 : 6)) { if (digitRun(i) % 2) { codes.push(text.charCodeAt(i) - 32); i++; } codes.push(99); set = 'C'; continue; }
    if (set === 'C') {
      if (digitRun(i) >= 2) { codes.push(+text.slice(i, i + 2)); i += 2; continue; }
      codes.push(100); set = 'B'; continue;
    }
    const c = text.charCodeAt(i);
    if (c < 32 || c > 126) throw new Error('Code 128 takes printable ASCII only');
    codes.push(c - 32); i++;
  }
  codes.push(codes.reduce((s, c, i) => s + (i ? c * i : c), 0) % 103);
  codes.push(106);
  return { bits: codes.map(c => widthsToBits(C128[c])).join(''), text, guards: [] };
}
const EAN_L = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' ');
const EAN_G = '0100111 0110011 0011011 0100001 0011101 0111001 0000101 0010001 0001001 0010111'.split(' ');
const EAN_R = EAN_L.map(p => [...p].map(b => (b === '1' ? '0' : '1')).join(''));
const EAN_PAR = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' ');
const gtinCheck = d => { const s = [...d].reverse().reduce((t, c, i) => t + +c * (i % 2 ? 1 : 3), 0); return String((10 - s % 10) % 10); };
function ean13(text) {
  let d = text.replace(/\D/g, '');
  if (d.length === 12) d += gtinCheck(d);
  if (d.length !== 13) throw new Error('EAN-13 needs 12 or 13 digits');
  if (gtinCheck(d.slice(0, 12)) !== d[12]) throw new Error('EAN-13 check digit does not match');
  const par = EAN_PAR[+d[0]];
  const left = [...d.slice(1, 7)].map((c, i) => (par[i] === 'L' ? EAN_L : EAN_G)[+c]).join('');
  const right = [...d.slice(7)].map(c => EAN_R[+c]).join('');
  return { bits: `101${left}01010${right}101`, text: d, ean: true };
}
function code39(text) {
  const T39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100', $: '010101000', '/': '010100010', '+': '010001010', '%': '000101010' };
  const t = text.toUpperCase();
  if (/[^0-9A-Z\-. $/+%]/.test(t)) throw new Error('Code 39 takes 0-9, A-Z and - . space $ / + %');
  return { bits: [...`*${t}*`].map(c => widthsToBits([...T39[c]].map(b => (b === '1' ? '3' : '1')).join('')) + '0').join('').slice(0, -1), text: t };
}
function itf14(text) {
  let d = text.replace(/\D/g, '');
  if (d.length === 13) d += gtinCheck(d);
  if (d.length !== 14) throw new Error('ITF-14 needs 13 or 14 digits');
  const P = '00110 10001 01001 11000 00101 10100 01100 00011 10010 01010'.split(' ');
  let s = '1010';
  for (let i = 0; i < 14; i += 2) { const a = P[+d[i]], b = P[+d[i + 1]]; for (let k = 0; k < 5; k++) { s += '1'.repeat(a[k] === '1' ? 3 : 1); s += '0'.repeat(b[k] === '1' ? 3 : 1); } }
  return { bits: `${s}11101`, text: d, bearer: true };
}
const BARCODES = { code128, ean13, ean: ean13, upc: t => { const d = t.replace(/\D/g, ''); const r = ean13(`0${d.length === 11 ? d + gtinCheck(d) : d}`); r.text = r.text.slice(1); r.upc = true; return r; }, code39, itf14 };
VB.barcode = (text, format = 'code128') => (BARCODES[String(format).toLowerCase().replace(/[^a-z0-9]/g, '')] || code128)(String(text));
function barcodeSvg(r, look, h) {
  const q = 10, mod = r.bits.length, W = mod + q * 2;
  const tall = look === 'tall' ? 1.6 : 1;
  const H = Math.round((h || 56) * tall);
  const text = look !== 'minimal';
  let rects = '';
  for (let i = 0, run = 0; i <= mod; i++) {
    if (r.bits[i] === '1') run++;
    else if (run) {
      const x = i - run;
      const guard = r.ean && (x < 3 || (x >= 45 && x < 50) || x >= mod - 3);
      rects += `M${x + q} 0h${run}v${H + (guard && text ? 6 : 0)}h${-run}z`;
      run = 0;
    }
  }
  const fh = text ? 14 : 0;
  let label = '';
  if (text) {
    if (r.ean) {
      const d = r.upc ? `0${r.text}` : r.text;
      label = `<text x="${q - 3}" y="${H + 12}" text-anchor="end">${r.upc ? d[1] : d[0]}</text><text x="${q + 3 + 21}" y="${H + 12}" text-anchor="middle" textLength="38">${d.slice(1, 7)}</text><text x="${q + 50 + 21}" y="${H + 12}" text-anchor="middle" textLength="38">${d.slice(7)}</text>`;
    } else label = `<text x="${W / 2}" y="${H + 12}" text-anchor="middle">${r.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  }
  const bearer = r.bearer && look !== 'minimal' ? `<path d="M0 -6h${W}v4H0zM0 ${H + 2}h${W}v4H0z"/>` : '';
  return `<svg class="vb-barcode-svg" viewBox="${r.bearer ? -2 : 0} ${r.bearer ? -6 : 0} ${W + (r.bearer ? 4 : 0)} ${H + fh + (r.bearer ? 12 : 4)}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" role="img"><rect class="vb-barcode-bg" x="${r.bearer ? -2 : 0}" y="${r.bearer ? -6 : 0}" width="${W + (r.bearer ? 4 : 0)}" height="${H + fh + (r.bearer ? 12 : 4)}"/><path d="${rects}"/>${bearer}${label}</svg>`;
}
/* <div class="vb-barcode" data-vb-value="4006381333931" data-vb-format="ean13 | upc | code128 | code39 | itf14" data-vb-variant="classic | tall | minimal | label"></div> */
VB.register('barcode', '.vb-barcode', el => {
  const draw = () => {
    const v = el.getAttribute('data-vb-value') || el.textContent.trim();
    const f = el.getAttribute('data-vb-format') || 'code128';
    try { el.innerHTML = barcodeSvg(VB.barcode(v, f), variantOf(el) || 'classic', +el.getAttribute('data-vb-height') || 0); el.querySelector('svg').setAttribute('aria-label', `${f.toUpperCase()} barcode: ${v}`); el.classList.remove('vb-is-invalid'); }
    catch (err) { el.innerHTML = `<span class="vb-barcode-error">${err.message}</span>`; el.classList.add('vb-is-invalid'); }
  };
  draw();
  return { el, set(v) { el.setAttribute('data-vb-value', v); draw(); }, draw };
});
