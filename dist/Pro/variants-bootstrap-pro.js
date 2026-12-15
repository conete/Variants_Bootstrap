/*! Variants Bootstrap Pro v0.1.0 | MIT License | https://github.com/conete/Variants_Bootstrap
 *  Advanced components for Variants Bootstrap (needs Variants Bootstrap >= 1.2.0, loaded first). Prefixes: .vb-*  data-vb-*  --vb-* */
(function () {
'use strict';
const VB = window.VB;
if (!VB || !VB._) { console.error('[Variants Bootstrap Pro] load Variants Bootstrap 1.2.0+ (variants-bootstrap.js) before variants-bootstrap-pro.js'); return; }
const { $, $$, uid, emit, resolve, realTarget, layerRoot, findIn, reflow, nextFrame, variantOf, store, toggles, outside, escapes, COLORS, T, floatPanel, fieldAction, setInputValue, dragArea, localeOf, fmtSize, dParse, dIso, dFormat, dNames, pad2, calendarUI, reducedMotion, trapFocus, COUNTRIES, flagOf, regionNames, sortable, popSetup, suggester, markMatch, escT } = VB._;
// ---- 00-pro-core.js ----
/* ==========================================================================
   Variants Bootstrap Pro -- shared helpers: a safe Markdown renderer, number / time formatting, count-up
   ========================================================================== */
VB.pro = { version: '0.1.0', needs: '1.2.0' };
(() => {   /* warn once when the base library is older than Pro needs */
  const v = s => String(s || '0').split('.').map(n => parseInt(n, 10) || 0);
  const [a, b] = [v(VB.version), v('1.2.0')];
  if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))) console.warn(`[Variants Bootstrap Pro] needs Variants Bootstrap 1.2.0 or newer, found ${VB.version}`);
})();
Object.assign(VB.i18n, { send: 'Send', stopGen: 'Stop', attach: 'Attach files', thinking: 'Thinking', thoughtFor: 'Thought for', scrollDown: 'Scroll to the latest message', regenerate: 'Regenerate', good: 'Good answer', bad: 'Bad answer', edit: 'Edit',
  approve: 'Approve', deny: 'Deny', approved: 'Approved', denied: 'Denied', sources: 'sources', used: 'Used', play: 'Play', pause: 'Pause', next: 'Next', previous: 'Previous', shuffle: 'Shuffle', repeat: 'Repeat', volume: 'Volume',
  addCard: 'Add a card', addTask: 'Add a task', all: 'All', active: 'Active', completed: 'Done', clearDone: 'Clear done', filters: 'Filters', clearAll: 'Clear all', results: 'results', noMatch: 'Nothing matches',
  subtotal: 'Subtotal', shipping: 'Shipping', tax: 'Tax', total: 'Total', checkout: 'Checkout', promo: 'Promo code', apply: 'Apply', free: 'Free', addToCart: 'Add to cart', added: 'Added', onThisPage: 'On this page', today: VB.i18n.today || 'Today', yesterday: VB.i18n.yesterday || 'Yesterday', earlier: 'Earlier' });
const P = VB.pro;
const escH = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
P.esc = escH;
const safeHref = u => (/^\s*(javascript|vbscript|data):/i.test(u) ? '#' : u);
/* Markdown, the safe subset chat answers use: headings, **bold**, *italic*, ~~strike~~, `code`, fenced code (-> .vb-code),
   lists (- * 1.), > quotes, [links](url), tables (| a | b |), --- rules. HTML in the text is shown as text, never run. */
function markdown(src) {
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  const inline = t => escH(t)
    .replace(/`([^`]+)`/g, (m, c) => `<code>${c}</code>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, url) => `<a href="${safeHref(url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`)
    .replace(/\[(\d+)\]/g, '<sup class="vb-cite" data-vb-cite="$1">$1</sup>');
  let out = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if ((m = /^```\s*([\w+-]*)\s*$/.exec(l))) {
      const buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out += `<pre class="vb-code" data-vb-variant="dark" data-vb-lang="${escH(m[1] || '')}"${m[1] ? ` data-vb-title="${escH(m[1])}"` : ''}><code>${escH(buf.join('\n'))}</code></pre>`;
      continue;
    }
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { out += `<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`; i++; continue; }
    if (/^\s*(---|\*\*\*)\s*$/.test(l)) { out += '<hr>'; i++; continue; }
    if (/^\s*>/.test(l)) { const buf = []; while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, '')); out += `<blockquote>${markdown(buf.join('\n'))}</blockquote>`; continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(l); i += 2;
      const rows = []; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out += `<div class="vb-md-table"><table class="vb-table" data-vb-variant="lines"><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l); const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        let item = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        const task = /^\[([ xX])\]\s+/.exec(item);
        if (task) item = `<input type="checkbox" disabled${task[1] !== ' ' ? ' checked' : ''}> ${item.slice(task[0].length)}`;
        items.push(task ? item.replace(/^(<input[^>]+>) (.*)$/, (mm, a, b) => `${a} ${inline(b)}`) : inline(item));
      }
      out += `<${ordered ? 'ol' : 'ul'}>${items.map(x => `<li>${x}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`;
      continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*>|\s*([-*+]|\d+[.)])\s+|\s*\|.*\|\s*$)/.test(lines[i])) buf.push(lines[i++]);
    if (!buf.length) buf.push(lines[i++]);
    out += `<p>${buf.map(inline).join('<br>')}</p>`;
  }
  return out;
}
P.markdown = markdown;
VB.markdown = markdown;
/* numbers: data-vb-format="compact | currency:EUR | percent | 0.0" */
function fmtNum(v, f, loc) {
  if (v === null || v === undefined || v === '' || isNaN(v)) return '–';
  loc = loc || document.documentElement.lang || navigator.language || 'en';
  f = f || '';
  try {
    if (f === 'compact') return new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(v);
    if (f.startsWith('currency')) return new Intl.NumberFormat(loc, { style: 'currency', currency: f.split(':')[1] || 'USD', maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2 }).format(v);
    if (f === 'percent') return new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 1 }).format(v / 100);
    if (/^0(\.0+)?$/.test(f)) { const d = (f.split('.')[1] || '').length; return new Intl.NumberFormat(loc, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v); }
    return new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }).format(v);
  } catch (_) { return String(v); }
}
P.format = fmtNum;
/* count a number up when it scrolls into view */
const countIO = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countIO.unobserve(e.target); e.target.__vbCount && e.target.__vbCount(); } }), { threshold: .3 }) : null;
function countUp(el, to, fmt, dur = 1100) {
  const run = () => {
    if (reducedMotion()) { el.textContent = fmtNum(to, fmt); return; }
    const t0 = performance.now(), from = 0, dec = String(to).includes('.') ? 1 : 0;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); const v = from + (to - from) * e; el.textContent = fmtNum(dec ? Math.round(v * 10) / 10 : Math.round(v), fmt); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (countIO) { el.__vbCount = run; countIO.observe(el); } else run();
}
P.countUp = countUp;
const relTime = (d, loc) => {
  const s = (Date.now() - d.getTime()) / 1000;
  try {
    const rtf = new Intl.RelativeTimeFormat(loc || document.documentElement.lang || 'en', { numeric: 'auto' });
    if (Math.abs(s) < 60) return rtf.format(-Math.round(s), 'second');
    if (Math.abs(s) < 3600) return rtf.format(-Math.round(s / 60), 'minute');
    if (Math.abs(s) < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
    return rtf.format(-Math.round(s / 86400), 'day');
  } catch (_) { return d.toLocaleString(); }
};
P.relTime = relTime;
const icon = n => `<i class="vb-i">${VB.icon(n)}</i>`;
Object.assign(VB.icons, {
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  brain: '<path d="M9 4.5a3 3 0 00-3 3 3 3 0 00-2 5.2A3.5 3.5 0 008.5 19H9V4.5zM15 4.5a3 3 0 013 3 3 3 0 012 5.2A3.5 3.5 0 0115.5 19H15V4.5z"/><path d="M9 4.5h6M9 19h6"/>',
  paperclip: '<path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.6 17.3a1.7 1.7 0 01-2.4-2.4L15 7"/>',
  'arrow-up': '<path d="M12 20V4M6 10l6-6 6 6"/>', 'arrow-down': '<path d="M12 4v16M6 14l6 6 6-6"/>',
  'thumb-up': '<path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 012 2.3L12.5 10H18a2 2 0 012 2.3l-1.2 6A2 2 0 0116.8 20H7"/>',
  'thumb-down': '<path d="M7 13V4H4v9zM7 13l4 7a2 2 0 002-2.3L12.5 14H18a2 2 0 002-2.3l-1.2-6A2 2 0 0016.8 4H7"/>',
  refresh: '<path d="M20 12a8 8 0 01-14.3 4.9M4 12a8 8 0 0114.3-4.9"/><path d="M18.5 3v4.5H14M5.5 21v-4.5H10"/>',
  tool: '<path d="M14.5 6.5a4 4 0 005 5l-8.5 8.5a2.1 2.1 0 01-3-3z"/>', globe2: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>',
  folder: '<path d="M3.5 6.5a1.5 1.5 0 011.5-1.5h4l2 2.5h8a1.5 1.5 0 011.5 1.5v8.5a1.5 1.5 0 01-1.5 1.5H5a1.5 1.5 0 01-1.5-1.5z"/>',
  'folder-open': '<path d="M3.5 18V6.5A1.5 1.5 0 015 5h4l2 2.5h7a1.5 1.5 0 011.5 1.5V10"/><path d="M3.5 18l2.3-7a1.5 1.5 0 011.4-1h13.3a1 1 0 011 1.3L19.2 17a1.5 1.5 0 01-1.4 1z"/>',
  file: '<path d="M6.5 3h7l4.5 4.5V20a1 1 0 01-1 1h-10.5a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M13.5 3v4.5H18"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>', 'chevron-up': '<path d="M6 15l6-6 6 6"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  skip: '<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>', back: '<path d="M18 5l-9 7 9 7z"/><path d="M6 5v14"/>', shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>', repeat: '<path d="M4 11V9a3 3 0 013-3h12l-3-3M20 13v2a3 3 0 01-3 3H5l3 3"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>', inbox: '<path d="M3.5 13.5l2.5-8h12l2.5 8V19a1 1 0 01-1 1h-15a1 1 0 01-1-1z"/><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/>',
  archive: '<rect x="3.5" y="4" width="17" height="4.5" rx="1"/><path d="M5 8.5V19a1 1 0 001 1h12a1 1 0 001-1V8.5M10 12.5h4"/>', star2: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15"/>', panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>', cmd: '<path d="M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3z"/>',
  check2: '<path d="M4.5 12.5l5 5 10-11"/>', clock2: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', dot: '<circle cx="12" cy="12" r="4"/>'
});
P.icon = icon;
/* icons named before Pro added them (the base library may have drawn the page first): draw them now */
const fillIcons = (root = document) => root.querySelectorAll('.vb-i[data-vb-i]').forEach(i => { if (!i.querySelector('svg')) { const svg = VB.icon(i.getAttribute('data-vb-i')); if (svg) i.innerHTML = svg; } });
fillIcons();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => fillIcons());
/* pointer drag on an element (or on its children matching selector): start(e, target) -> state (false cancels),
   move(e, state, dx, dy) after a few pixels, end(e, state, moved). Shared by the agenda, gantt-like timelines,
   diagrams, the canvas, split panes... */
function pdrag(el, { start, move, end, threshold = 3, selector }) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const target = selector ? e.target.closest(selector) : el;
    if (!target || !el.contains(target)) return;
    const st = start ? start(e, target) : {};
    if (st === false) return;
    const x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = ev => { if (ev.pointerId !== e.pointerId) return; const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!moved && Math.hypot(dx, dy) < threshold) return; moved = true; ev.preventDefault(); if (move) move(ev, st, dx, dy); };
    const up = ev => { if (ev.pointerId !== e.pointerId) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (end) end(ev, st, moved); };
    window.addEventListener('pointermove', mv, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}
P.drag = pdrag;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* icons for the 1.2 Pro components */
Object.assign(VB.icons, {
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', reply: '<path d="M10 7L4 12l6 5M4 12h10a6 6 0 016 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', 'mic-off': '<path d="M9 9v2a3 3 0 005 2.2M15 10V6a3 3 0 00-5.8-1M5 11a7 7 0 0011.5 5.4M19 11a7 7 0 01-.7 3M12 18v3M3 3l18 18"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', 'video-off': '<path d="M16 16v1a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1h2M10 6h5a1 1 0 011 1v3l5-3v10M3 3l18 18"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>', hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10V4.5a1.5 1.5 0 013 0V11M14 10.5V6a1.5 1.5 0 013 0v7c0 4-2.5 7-6.5 7S5 17 4.5 15l-1-3.5a1.5 1.5 0 012.6-1.4L8 13"/>',
  'phone-off': '<path d="M5 15c-1-1-1.5-2-1.5-3 0-1 2-2 4-2l1 3-2 1c1 2 2.5 3.5 4.5 4.5l1-2 3 1c0 2-1 4-2 4-1 0-2-.5-3-1.5M3 3l18 18"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M3 15h18M9 4v16"/>', database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 5-12 3-12 7"/>', dollar: '<path d="M12 3v18M16.5 7.5c-.5-1.5-2.3-2.5-4.5-2.5-2.5 0-4.5 1.3-4.5 3.3 0 4.7 9 2.2 9 7 0 2-2 3.2-4.5 3.2-2.3 0-4.2-1-4.7-2.7"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>', receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  maximize: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', minimize: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', 'zoom-in': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>', 'zoom-out': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.5 10.5h6"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-4"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h4"/>', square: '<rect x="4" y="4" width="16" height="16" rx="2"/>', circle: '<circle cx="12" cy="12" r="8"/>',
  type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', sticky: '<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>', move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  hash: '<path d="M5 9h15M4 15h15M10 3L8 21M16 3l-2 18"/>', at: '<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 005 0V12a8.5 8.5 0 10-3.3 6.7"/>', smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 007 0M9 9.5h.01M15 9.5h.01"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>', record: '<circle cx="12" cy="12" r="6"/>', history: '<path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>', shield: '<path d="M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6z"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', 'bar-chart': '<path d="M4 20V10M10 20V4M16 20v-7M3 20h18"/>', pie: '<path d="M12 3v9h9a9 9 0 11-9-9z"/><path d="M15 3.5A9 9 0 0120.5 9H15z"/>', trending: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>', cpu: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', flame: '<path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5 3.5-6.5.5 2 1.5 3 2.5 3 0-3 1-6 4-8 0 3 1.5 4.5 3 6.5 1 1.3 1 3 1 5 0 3.8-3 6.5-7 6.5z"/>',
  rocket: '<path d="M14 4c3-1 6-1 6-1s0 3-1 6l-6 6-4-4z"/><path d="M9 11l-4 1-2 3h5M13 15l-1 4-3 2v-5M6 18c-1 0-2 1-2 2 1 0 2-1 2-2z"/>', package: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9M8 5.3l8 4.4"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>', book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
  'log-out': '<path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M16 16l4-4-4-4M20 12H9"/>', 'user-plus': '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/>', columns: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16M15 4v16"/>',
  sort: '<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/>', gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',
  building: '<path d="M4 21V4h10v17M14 9h6v12M2 21h20M7 8h1M10 8h1M7 12h1M10 12h1M7 16h1M10 16h1M17 13h1M17 17h1"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>', award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-3 5 3-1.5-7"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', eraser: '<path d="M8 20h12M5 15l9-9 5 5-8 8H8z"/>', arrow: '<path d="M5 19L19 5M10 5h9v9"/>', diamond: '<path d="M12 3l9 9-9 9-9-9z"/>', play2: '<path d="M7 5l12 7-12 7z"/>', hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 7 10 18M17 3c0 5-10 7-10 18"/>', split: '<path d="M6 3v6a6 6 0 006 6h0a6 6 0 006 6M18 3v6a6 6 0 01-3 5.2"/>'
});
fillIcons();

// ---- 01-ai.js ----
/* ==========================================================================
   AI interfaces: conversation (stick to bottom), messages (Markdown, actions, streaming), reasoning, chain of
   thought, text shimmer, tool call, approval card, sources + citations, typing loader, attachments, prompt input
   (autosize, attachments, / and @ menus, send / stop), prompt suggestions, model selector, chat list
   ========================================================================== */

/* ----- conversation ----- */
VB.register('chat', '.vb-chat', el => {
  el.setAttribute('role', 'log');
  if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
  let body = el.querySelector(':scope > .vb-chat-body');
  if (!body) { body = document.createElement('div'); body.className = 'vb-chat-body'; while (el.firstChild) body.appendChild(el.firstChild); el.appendChild(body); }
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'vb-chat-down'; btn.setAttribute('aria-label', T('scrollDown'));
  btn.innerHTML = icon('arrow-down');
  el.appendChild(btn);
  let stick = true;
  const atBottom = () => body.scrollHeight - body.scrollTop - body.clientHeight < 24;
  const toBottom = (smooth = true) => { body.scrollTo({ top: body.scrollHeight, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' }); stick = true; };
  body.addEventListener('scroll', () => { stick = atBottom(); el.classList.toggle('vb-is-scrolled-up', !stick); }, { passive: true });
  btn.addEventListener('click', () => toBottom());
  const follow = () => { if (stick) body.scrollTop = body.scrollHeight; el.classList.toggle('vb-is-scrolled-up', !atBottom()); };
  if (window.ResizeObserver) { const ro = new ResizeObserver(follow); ro.observe(body); [...body.children].forEach(c => ro.observe(c)); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) ro.observe(n); }))).observe(body, { childList: true }); }
  new MutationObserver(follow).observe(body, { childList: true, subtree: true, characterData: true });
  requestAnimationFrame(() => toBottom(false));
  const api = {
    el, body, toBottom,
    /* add a message: { role: 'user' | 'assistant' | 'system', text | html | markdown, name, actions: 'copy,retry,like,dislike' } */
    add(m = {}) {
      const msg = document.createElement('div');
      msg.className = 'vb-msg';
      msg.setAttribute('data-vb-role', m.role || 'assistant');
      if (m.name) msg.setAttribute('data-vb-name', m.name);
      if (m.avatar) msg.setAttribute('data-vb-avatar', m.avatar);
      if (m.actions) msg.setAttribute('data-vb-actions', m.actions);
      const c = document.createElement('div');
      c.className = 'vb-msg-content';
      if (m.markdown !== undefined) { msg.setAttribute('data-vb-markdown', ''); c.textContent = m.markdown; }
      else if (m.html !== undefined) c.innerHTML = VB.cleanHtml ? VB.cleanHtml(m.html) : escH(m.html);
      else c.textContent = m.text || '';
      msg.appendChild(c);
      body.appendChild(msg);
      if (m.role === 'user') toBottom();
      VB.init(msg);
      return msg;
    },
    /* stream an answer: const w = chat.stream({ name: 'Assistant' }); w.write('Hel'); w.write('lo'); w.done(); */
    stream(m = {}) {
      const msg = api.add({ role: 'assistant', ...m, markdown: '' });
      const c = msg.querySelector('.vb-msg-content');
      let text = '', raf = 0;
      msg.classList.add('vb-is-streaming'); el.setAttribute('aria-busy', 'true');
      const paint = () => { raf = 0; c.innerHTML = markdown(text); VB.init(c); };
      return {
        el: msg,
        write(t) { text += t; if (!raf) raf = requestAnimationFrame(paint); },
        set(t) { text = t; if (!raf) raf = requestAnimationFrame(paint); },
        done() { if (raf) cancelAnimationFrame(raf); paint(); msg.classList.remove('vb-is-streaming'); el.removeAttribute('aria-busy'); emit(msg, 'done', { text }); return msg; }
      };
    }
  };
  return api;
});
VB.chat = t => VB.get(t, 'chat');

/* ----- message: role, avatar, name, time, Markdown body, actions ----- */
/* Markdown written inside indented HTML: drop the indentation every line shares */
const dedent = t => { const ls = String(t).replace(/^\n+|\s+$/g, '').split('\n'); const n = Math.min(...ls.filter(l => l.trim()).map(l => /^[ \t]*/.exec(l)[0].length)); return ls.map(l => l.slice(isFinite(n) ? n : 0)).join('\n'); };
const MSG_ACTIONS = { copy: ['copy', 'copy'], retry: ['refresh', 'regenerate'], like: ['thumb-up', 'good'], dislike: ['thumb-down', 'bad'], edit: ['edit', 'edit'] };
VB.register('msg', '.vb-msg', el => {
  const role = el.getAttribute('data-vb-role') || 'assistant';
  let content = el.querySelector(':scope > .vb-msg-content');
  if (!content) { content = document.createElement('div'); content.className = 'vb-msg-content'; while (el.firstChild) content.appendChild(el.firstChild); el.appendChild(content); }
  if (el.hasAttribute('data-vb-markdown')) {
    /* the text is Markdown; elements written inside (sources, attachments, an approval card) stay as they are, after it */
    const keep = [...content.children];
    keep.forEach(k => k.remove());
    const src = dedent(content.textContent);
    content.innerHTML = markdown(src);
    keep.forEach(k => content.appendChild(k));
    el.__vbSrc = src;
  }
  const name = el.getAttribute('data-vb-name');
  if (role !== 'system' && !el.querySelector(':scope > .vb-msg-avatar') && (name || el.getAttribute('data-vb-avatar'))) {
    const av = document.createElement('span');
    av.className = 'vb-avatar vb-sm vb-msg-avatar';
    av.setAttribute('data-vb-name', name || role);
    const pic = el.getAttribute('data-vb-avatar');
    if (pic === 'ai') { av.innerHTML = icon('sparkles'); av.classList.add('vb-is-ai'); } else if (pic) av.innerHTML = `<img src="${escH(pic)}" alt="">`;
    el.prepend(av);
  }
  if ((name || el.getAttribute('data-vb-time')) && !el.querySelector('.vb-msg-meta')) {
    const meta = document.createElement('div');
    meta.className = 'vb-msg-meta';
    meta.innerHTML = `${name ? `<b>${escH(name)}</b>` : ''}${el.getAttribute('data-vb-time') ? `<time>${escH(el.getAttribute('data-vb-time'))}</time>` : ''}`;
    content.before(meta);
  }
  const acts = (el.getAttribute('data-vb-actions') || '').split(',').map(s => s.trim()).filter(k => MSG_ACTIONS[k]);
  if (acts.length && !el.querySelector('.vb-msg-actions')) {
    const bar = document.createElement('div');
    bar.className = 'vb-msg-actions';
    bar.innerHTML = acts.map(k => `<button type="button" data-vb-act="${k}" aria-label="${T(MSG_ACTIONS[k][1])}" data-vb-tooltip="${T(MSG_ACTIONS[k][1])}" data-vb-tooltip-placement="bottom">${icon(MSG_ACTIONS[k][0])}</button>`).join('');
    el.appendChild(bar);
    bar.addEventListener('click', async e => {
      const b = e.target.closest('[data-vb-act]'); if (!b) return;
      const k = b.getAttribute('data-vb-act');
      if (k === 'copy') { try { await navigator.clipboard.writeText(el.__vbSrc || content.innerText); b.classList.add('vb-is-done'); b.innerHTML = icon('check'); setTimeout(() => { b.classList.remove('vb-is-done'); b.innerHTML = icon('copy'); }, 1300); } catch (_) { /* no clipboard */ } }
      if (k === 'like' || k === 'dislike') { const on = !b.classList.contains('vb-is-on'); bar.querySelectorAll('[data-vb-act="like"], [data-vb-act="dislike"]').forEach(x => x.classList.remove('vb-is-on')); b.classList.toggle('vb-is-on', on); b.classList.remove('vb-is-pop'); reflow(b); b.classList.add('vb-is-pop'); }
      emit(el, 'action', { action: k, on: b.classList.contains('vb-is-on'), text: el.__vbSrc || content.innerText });
    });
  }
  return { el, content };
});

/* ----- reasoning: "Thinking…" (shimmer + timer) while data-vb-state="streaming", then "Thought for 12s", collapsible ----- */
VB.register('reasoning', '.vb-reasoning', el => {
  let head = el.querySelector(':scope > .vb-reasoning-head');
  let body = el.querySelector(':scope > .vb-reasoning-body');
  if (!body) { body = document.createElement('div'); body.className = 'vb-reasoning-body'; while (el.firstChild) body.appendChild(el.firstChild); el.appendChild(body); }
  if (!head) { head = document.createElement('button'); head.type = 'button'; head.className = 'vb-reasoning-head'; el.prepend(head); }
  const inner = document.createElement('div'); inner.className = 'vb-reasoning-inner';
  while (body.firstChild) inner.appendChild(body.firstChild);
  body.appendChild(inner);
  let t0 = Date.now(), timer = 0, secs = +el.getAttribute('data-vb-duration') || 0;
  const paint = () => {
    const live = el.getAttribute('data-vb-state') === 'streaming';
    const s = live ? Math.round((Date.now() - t0) / 1000) : secs;
    head.innerHTML = `${icon('brain')}<span class="${live ? 'vb-shimmer' : ''}">${live ? `${T('thinking')}…` : `${T('thoughtFor')} ${s}s`}</span>${live ? `<small>${s}s</small>` : ''}<i class="vb-i vb-reasoning-caret">${VB.icon('chevron-down')}</i>`;
    head.setAttribute('aria-expanded', el.classList.contains('vb-is-open'));
  };
  const setState = st => {
    el.setAttribute('data-vb-state', st);
    clearInterval(timer);
    if (st === 'streaming') { t0 = Date.now(); el.classList.add('vb-is-open'); timer = setInterval(paint, 1000); }
    else { secs = Math.max(1, Math.round((Date.now() - t0) / 1000)); if (!el.hasAttribute('data-vb-keep-open')) el.classList.remove('vb-is-open'); }
    paint();
  };
  head.addEventListener('click', () => { el.classList.toggle('vb-is-open'); paint(); });
  if (el.getAttribute('data-vb-state') === 'streaming') setState('streaming'); else { if (el.hasAttribute('data-vb-open')) el.classList.add('vb-is-open'); paint(); }
  return { el, start: () => setState('streaming'), stop: () => setState('done'), write(t) { inner.append(document.createTextNode(t)); }, toggle() { el.classList.toggle('vb-is-open'); paint(); } };
});

/* ----- chain of thought: <ol class="vb-cot"><li data-vb-status="done | active | pending | error" data-vb-icon="search">Step</li> ----- */
VB.register('cot', '.vb-cot', el => {
  const paint = () => [...el.children].forEach((li, i) => {
    li.classList.add('vb-cot-step');
    li.style.setProperty('--vb-i', i);
    let mark = li.querySelector(':scope > .vb-cot-mark');
    if (!mark) { mark = document.createElement('span'); mark.className = 'vb-cot-mark'; mark.setAttribute('aria-hidden', 'true'); li.prepend(mark); }
    const st = li.getAttribute('data-vb-status') || 'done';
    if (li.__vbSt === st) return;   /* nothing changed: never touch the DOM (the observer would call us again) */
    li.__vbSt = st;
    mark.innerHTML = st === 'active' ? '<span class="vb-spinner-mini"></span>' : st === 'error' ? icon('x') : st === 'pending' ? '' : li.getAttribute('data-vb-icon') ? icon(li.getAttribute('data-vb-icon')) : icon('check');
  });
  paint();
  /* new steps (direct children) and status changes only -- the marks this paints are not watched */
  /* paint() writes only when a step's status changed, so its own writes don't call it again */
  new MutationObserver(paint).observe(el, { childList: true, attributes: true, subtree: true, attributeFilter: ['data-vb-status'] });
  return { el, set(i, status) { const li = el.children[i]; if (li) li.setAttribute('data-vb-status', status); } };
});

/* ----- tool call: <div class="vb-tool" data-vb-name="search_web" data-vb-status="running | done | error | pending" data-vb-args='{..}' data-vb-result='..'> ----- */
VB.register('tool', '.vb-tool', el => {
  const name = el.getAttribute('data-vb-name') || 'tool';
  const extra = [...el.childNodes];
  el.innerHTML = `<button type="button" class="vb-tool-head" aria-expanded="false"><span class="vb-tool-icon">${icon(el.getAttribute('data-vb-icon') || 'tool')}</span><code class="vb-tool-name"></code><span class="vb-tool-status"></span><small class="vb-tool-time"></small><i class="vb-i vb-tool-caret">${VB.icon('chevron-down')}</i></button><div class="vb-tool-body"><div class="vb-tool-inner"></div></div>`;
  el.querySelector('.vb-tool-name').textContent = name;
  const inner = el.querySelector('.vb-tool-inner');
  const head = el.querySelector('.vb-tool-head');
  const block = (title, txt) => { if (!txt) return ''; let pretty = txt; try { pretty = JSON.stringify(JSON.parse(txt), null, 2); } catch (_) { /* not JSON */ } return `<div class="vb-tool-sec"><h6>${title}</h6><pre class="vb-code" data-vb-variant="minimal" data-vb-lang="json"><code>${escH(pretty)}</code></pre></div>`; };
  const paint = () => {
    const st = el.getAttribute('data-vb-status') || 'done';
    el.querySelector('.vb-tool-status').innerHTML = `${st === 'running' ? '<span class="vb-spinner-mini"></span>' : ''}${{ running: 'Running', done: 'Done', error: 'Error', pending: 'Waiting' }[st] || st}`;
    el.querySelector('.vb-tool-time').textContent = el.getAttribute('data-vb-time') || '';
    inner.innerHTML = block('Parameters', el.getAttribute('data-vb-args')) + block(st === 'error' ? 'Error' : 'Result', el.getAttribute('data-vb-result'));
    extra.forEach(n => inner.appendChild(n));
    VB.init(inner);
  };
  head.addEventListener('click', () => { const on = !el.classList.contains('vb-is-open'); el.classList.toggle('vb-is-open', on); head.setAttribute('aria-expanded', on); });
  paint();
  return { el, set(status, result) { el.setAttribute('data-vb-status', status); if (result !== undefined) el.setAttribute('data-vb-result', typeof result === 'string' ? result : JSON.stringify(result)); paint(); } };
});

/* ----- approval card (a person confirms what an agent wants to do) ----- */
VB.register('approval', '.vb-approval', el => {
  if (!el.querySelector('.vb-approval-actions')) {
    const a = document.createElement('div');
    a.className = 'vb-approval-actions';
    a.innerHTML = `${el.hasAttribute('data-vb-reason') ? `<textarea class="vb-approval-reason" rows="2" placeholder="Reason (optional)" aria-label="Reason"></textarea>` : ''}<button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-vb-act="deny">${el.getAttribute('data-vb-deny') || T('deny')}</button><button type="button" class="vb-btn vb-sm" data-vb-act="approve" data-vb-variant="lift">${el.getAttribute('data-vb-approve') || T('approve')}</button>`;
    el.appendChild(a);
  }
  const done = (ok, reason) => {
    el.setAttribute('data-vb-state', ok ? 'approved' : 'denied');
    const stamp = document.createElement('div');
    stamp.className = 'vb-approval-stamp';
    stamp.innerHTML = `${icon(ok ? 'check' : 'x')}<span>${ok ? T('approved') : T('denied')}</span><time>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>`;
    el.querySelector('.vb-approval-actions').replaceWith(stamp);
    emit(el, ok ? 'approve' : 'deny', { reason });
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-vb-act]'); if (!b || el.hasAttribute('data-vb-state')) return;
    const r = el.querySelector('.vb-approval-reason');
    done(b.getAttribute('data-vb-act') === 'approve', r ? r.value : '');
  });
  return { el, approve: () => done(true, ''), deny: reason => done(false, reason || '') };
});

/* ----- sources: "Used 4 sources" + favicons; [n] citations in a message open a card with that source ----- */
VB.register('sources', '.vb-sources', el => {
  const items = [...el.querySelectorAll('a')];
  const head = document.createElement('button');
  head.type = 'button'; head.className = 'vb-sources-head';
  const fav = a => { try { return `https://icons.duckduckgo.com/ip3/${new URL(a.href).hostname}.ico`; } catch (_) { return ''; } };
  const host = a => { try { return new URL(a.href).hostname.replace(/^www\./, ''); } catch (_) { return a.href; } };
  head.innerHTML = `<span class="vb-sources-favs">${items.slice(0, 4).map(a => `<img alt="" src="${el.hasAttribute('data-vb-no-favicons') ? '' : fav(a)}" loading="lazy">`).join('')}</span><span>${T('used')} ${items.length} ${T('sources')}</span><i class="vb-i">${VB.icon('chevron-down')}</i>`;
  head.querySelectorAll('img').forEach(i => i.addEventListener('error', () => i.remove()));
  const list = document.createElement('ol');
  list.className = 'vb-sources-list';
  items.forEach((a, i) => { const li = document.createElement('li'); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.classList.add('vb-source'); if (!a.querySelector('small')) a.insertAdjacentHTML('beforeend', `<small>${escH(host(a))}</small>`); a.setAttribute('data-vb-n', i + 1); li.appendChild(a); list.appendChild(li); });
  el.innerHTML = ''; el.append(head, list);
  head.addEventListener('click', () => el.classList.toggle('vb-is-open'));
  /* citations in the message this list belongs to */
  const scope = el.closest('.vb-msg') || el.parentElement;
  if (scope) scope.addEventListener('pointerover', e => {
    const c = e.target.closest('.vb-cite'); if (!c || c.__vbCard) return;
    const a = items[(+c.getAttribute('data-vb-cite') || 1) - 1]; if (!a) return;
    c.__vbCard = true; c.tabIndex = 0;
    c.setAttribute('data-vb-toggle', 'popover'); c.setAttribute('data-vb-placement', 'top'); c.setAttribute('data-vb-variant', 'scale');
    c.setAttribute('data-vb-title', a.childNodes[0] ? a.childNodes[0].textContent.trim() : host(a));
    c.setAttribute('data-vb-content', host(a));
  });
  return { el };
});

/* ----- attachments: <div class="vb-attachments"><span class="vb-attachment" data-vb-name="report.pdf" data-vb-size="120000"></span> ----- */
const FILE_TONE = { pdf: '#ef4444', doc: '#2563eb', docx: '#2563eb', xls: '#16a34a', xlsx: '#16a34a', csv: '#16a34a', ppt: '#f97316', pptx: '#f97316', zip: '#a855f7', js: '#eab308', ts: '#3b82f6', py: '#0ea5e9', md: '#64748b', txt: '#64748b', json: '#a16207', mp3: '#db2777', wav: '#db2777', mp4: '#7c3aed' };
function attachmentChip(name, size, src, removable) {
  const ext = (String(name).split('.').pop() || '').toLowerCase();
  const s = document.createElement('span');
  s.className = 'vb-attachment';
  s.setAttribute('data-vb-name', name);
  s.style.setProperty('--vb-ft', FILE_TONE[ext] || 'var(--vb-c)');
  s.innerHTML = `${src ? `<img class="vb-attachment-thumb" alt="" src="${escH(src)}">` : `<span class="vb-attachment-ext">${escH(ext.slice(0, 4) || 'file')}</span>`}<span class="vb-attachment-text"><b></b><small>${size ? fmtSize(+size) : escH(ext.toUpperCase())}</small></span>${removable ? `<button type="button" class="vb-attachment-x" aria-label="${T('remove')}">${icon('x')}</button>` : ''}`;
  s.querySelector('b').textContent = name;
  return s;
}
P.attachmentChip = attachmentChip;
VB.register('attachment', '.vb-attachment:not(:has(.vb-attachment-text))', el => {
  const n = attachmentChip(el.getAttribute('data-vb-name') || 'file', el.getAttribute('data-vb-size'), el.getAttribute('data-vb-src'), el.hasAttribute('data-vb-removable'));
  el.replaceWith(n);
  const x = n.querySelector('.vb-attachment-x');
  if (x) x.addEventListener('click', () => { n.classList.add('vb-is-leaving'); setTimeout(() => n.remove(), 220); emit(n, 'remove', {}); });
  return { el: n };
});

/* ----- prompt input -----
   <form class="vb-prompt" data-vb-variant="stacked | compact | floating | inline">
     <textarea name="prompt" placeholder="Ask anything"></textarea>
     <select class="vb-model-select" ...> (optional, goes in the toolbar)   <input type="file" multiple> (optional: the attach button)
   </form>  vb:submit { text, files } (cancel it to keep the text), vb:stop; .status('streaming' | 'ready' | 'error') */
VB.register('prompt', '.vb-prompt', el => {
  const ta = el.querySelector('textarea');
  if (!ta) return { el };
  const file = el.querySelector('input[type="file"]');
  const look = variantOf(el) || 'stacked';
  ta.rows = 1; ta.classList.add('vb-prompt-input');
  if (!ta.getAttribute('aria-label')) ta.setAttribute('aria-label', ta.placeholder || 'Message');
  const files = [];
  const atts = document.createElement('div'); atts.className = 'vb-prompt-attachments';
  const bar = document.createElement('div'); bar.className = 'vb-prompt-bar';
  const left = document.createElement('div'); left.className = 'vb-prompt-tools';
  const right = document.createElement('div'); right.className = 'vb-prompt-end';
  if (file) {
    file.hidden = true; file.tabIndex = -1;
    const a = document.createElement('button'); a.type = 'button'; a.className = 'vb-prompt-btn'; a.setAttribute('aria-label', T('attach')); a.setAttribute('data-vb-tooltip', T('attach')); a.innerHTML = icon('paperclip');
    a.addEventListener('click', () => file.click());
    left.appendChild(a);
  }
  el.querySelectorAll(':scope > .vb-prompt-tool, :scope > select.vb-model-select, :scope > .vb-model-select').forEach(t => left.appendChild(t));
  const send = document.createElement('button');
  send.type = 'submit'; send.className = 'vb-prompt-send'; send.setAttribute('aria-label', T('send'));
  send.innerHTML = `<i class="vb-i vb-prompt-send-go">${VB.icon('arrow-up')}</i><i class="vb-i vb-prompt-send-stop">${VB.icon('stop')}</i>`;
  if (el.hasAttribute('data-vb-counter')) { const c = document.createElement('small'); c.className = 'vb-prompt-count'; right.appendChild(c); }
  right.appendChild(send);
  bar.append(left, right);
  ta.before(atts);
  el.appendChild(bar);
  if (look === 'compact' || look === 'inline') { el.insertBefore(left, ta); el.appendChild(right); bar.remove(); }
  const fit = () => { ta.style.height = 'auto'; const max = +el.getAttribute('data-vb-max-height') || 240; ta.style.height = `${Math.min(max, ta.scrollHeight)}px`; ta.style.overflowY = ta.scrollHeight > max ? 'auto' : 'hidden'; el.classList.toggle('vb-is-multiline', ta.scrollHeight > 44); };
  let status = 'ready';
  const sync = () => {
    const empty = !ta.value.trim() && !files.length;
    send.disabled = status === 'ready' && empty;
    const c = el.querySelector('.vb-prompt-count'); if (c) c.textContent = ta.value.length ? `${ta.value.length}` : '';
  };
  const setStatus = s => { status = s; el.setAttribute('data-vb-status', s); send.setAttribute('aria-label', s === 'streaming' || s === 'submitted' ? T('stopGen') : T('send')); ta.readOnly = (s === 'streaming' || s === 'submitted') && el.hasAttribute('data-vb-lock'); sync(); };
  const addFiles = list => {
    [...list].forEach(f => {
      files.push(f);
      const chip = attachmentChip(f.name, f.size, /^image\//.test(f.type) ? URL.createObjectURL(f) : '', true);
      chip.querySelector('.vb-attachment-x').addEventListener('click', () => { const k = files.indexOf(f); if (k >= 0) files.splice(k, 1); chip.classList.add('vb-is-leaving'); setTimeout(() => { chip.remove(); el.classList.toggle('vb-has-files', !!files.length); sync(); }, 200); });
      atts.appendChild(chip);
    });
    el.classList.toggle('vb-has-files', !!files.length); sync();
  };
  if (file) file.addEventListener('change', () => { addFiles(file.files); file.value = ''; });
  const submit = () => {
    if (status === 'streaming' || status === 'submitted') { emit(el, 'stop', {}); setStatus('ready'); return; }
    const text = ta.value.trim();
    if (!text && !files.length) return;
    const ev = emit(el, 'submit', { text, files: files.slice() });
    if (!ev) return;   /* cancelled: keep everything */
    ta.value = ''; files.length = 0; atts.innerHTML = ''; el.classList.remove('vb-has-files'); fit();
    if (el.hasAttribute('data-vb-auto-status')) setStatus('submitted');
    sync();
  };
  el.addEventListener('submit', e => { e.preventDefault(); submit(); });
  send.addEventListener('click', e => { if (el.tagName !== 'FORM') { e.preventDefault(); submit(); } });
  /* / commands and @ mentions */
  const menus = { '/': (el.getAttribute('data-vb-commands') || '').split(',').map(s => s.trim()).filter(Boolean), '@': (el.getAttribute('data-vb-mentions') || '').split(',').map(s => s.trim()).filter(Boolean) };
  const pop = document.createElement('div'); pop.className = 'vb-prompt-menu'; pop.setAttribute('role', 'listbox'); pop.hidden = true;
  el.appendChild(pop);
  let trig = null, sel = 0;
  const closeMenu = () => { pop.hidden = true; trig = null; };
  const openMenu = () => {
    const pos = ta.selectionStart, before = ta.value.slice(0, pos);
    const m = /(^|\s)([/@])([\w.-]*)$/.exec(before);
    if (!m || !menus[m[2]].length) return closeMenu();
    const q = m[3].toLowerCase();
    const opts = menus[m[2]].filter(o => o.toLowerCase().includes(q)).slice(0, 8);
    if (!opts.length) return closeMenu();
    trig = { ch: m[2], start: pos - m[3].length - 1, pos, opts };
    sel = Math.min(sel, opts.length - 1);
    pop.innerHTML = opts.map((o, i) => `<button type="button" role="option" class="vb-prompt-opt${i === sel ? ' vb-is-active' : ''}" data-vb-i="${i}"><span>${m[2]}</span>${escH(o)}</button>`).join('');
    pop.hidden = false;
  };
  const pick = i => {
    if (!trig) return;
    const o = trig.opts[i]; const ins = `${trig.ch}${o} `;
    ta.setRangeText(ins, trig.start, trig.pos, 'end');
    closeMenu(); fit(); sync(); ta.focus();
    emit(el, trig ? 'token' : 'token', { trigger: ins[0], value: o });
  };
  pop.addEventListener('mousedown', e => e.preventDefault());
  pop.addEventListener('click', e => { const b = e.target.closest('[data-vb-i]'); if (b) pick(+b.getAttribute('data-vb-i')); });
  ta.addEventListener('input', () => { fit(); sync(); sel = 0; openMenu(); });
  ta.addEventListener('keydown', e => {
    if (!pop.hidden && trig) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + trig.opts.length) % trig.opts.length; openMenu(); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(sel); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !el.hasAttribute('data-vb-enter-newline')) { e.preventDefault(); submit(); }
  });
  ta.addEventListener('blur', () => setTimeout(closeMenu, 150));
  ta.addEventListener('paste', e => { const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.length && file) { e.preventDefault(); addFiles(fs); } });
  el.addEventListener('dragover', e => { if (file && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('vb-is-over'); } });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('vb-is-over'); });
  el.addEventListener('drop', e => { el.classList.remove('vb-is-over'); if (file && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
  setStatus(el.getAttribute('data-vb-status') || 'ready'); fit();
  return { el, textarea: ta, get files() { return files.slice(); }, status: setStatus, set value(v) { ta.value = v; fit(); sync(); }, get value() { return ta.value; }, focus: () => ta.focus(), addFiles };
});

/* ----- prompt suggestions: buttons that fill (or send, data-vb-send) the prompt named in data-vb-target ----- */
VB.register('suggestions', '.vb-suggestions', el => {
  [...el.children].forEach((c, i) => { c.style.setProperty('--vb-i', i); if (c.tagName === 'BUTTON') c.type = 'button'; c.classList.add('vb-suggestion'); });
  el.addEventListener('click', e => {
    const b = e.target.closest('.vb-suggestion'); if (!b) return;
    const text = b.getAttribute('data-vb-prompt') || (b.querySelector('b') || b).textContent.trim();
    const t = el.getAttribute('data-vb-target') && findIn(el, el.getAttribute('data-vb-target'));
    const p = t && VB.get(t, 'prompt');
    if (p) { p.value = text; p.focus(); if (el.hasAttribute('data-vb-send')) t.requestSubmit ? t.requestSubmit() : t.dispatchEvent(new Event('submit', { cancelable: true })); }
    emit(el, 'select', { text });
  });
  return { el };
});

/* ----- model selector: a native <select class="vb-model-select"> whose options carry data-vb-desc / data-vb-badges /
   data-vb-icon / data-vb-context, grouped by <optgroup> (provider). A searchable panel; the select stays the value. ----- */
VB.register('model-select', 'select.vb-model-select', sel => {
  const wrap = document.createElement('span');
  wrap.className = 'vb-model'; COLORS.forEach(c => { if (sel.classList.contains(`vb-${c}`)) wrap.classList.add(`vb-${c}`); });
  sel.before(wrap); wrap.appendChild(sel); sel.hidden = true; sel.tabIndex = -1;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'vb-model-btn'; btn.setAttribute('aria-haspopup', 'listbox');
  wrap.appendChild(btn);
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-model-panel';
  panel.innerHTML = `<input class="vb-model-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}"><div class="vb-model-list" role="listbox"></div>`;
  const list = panel.querySelector('.vb-model-list'), search = panel.querySelector('input');
  const theme = sel.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  const optHtml = (o, compact) => {
    const badges = (o.getAttribute('data-vb-badges') || '').split(',').map(s => s.trim()).filter(Boolean);
    return `<span class="vb-model-icon">${o.getAttribute('data-vb-icon') ? `<img alt="" src="${escH(o.getAttribute('data-vb-icon'))}">` : icon('sparkles')}</span><span class="vb-model-text"><b>${escH(o.textContent)}</b>${compact ? '' : `${o.getAttribute('data-vb-desc') ? `<small>${escH(o.getAttribute('data-vb-desc'))}</small>` : ''}`}</span>${compact ? '' : `<span class="vb-model-badges">${badges.map(b => `<em>${escH(b)}</em>`).join('')}${o.getAttribute('data-vb-context') ? `<em class="vb-is-ctx">${escH(o.getAttribute('data-vb-context'))}</em>` : ''}</span>`}`;
  };
  const paintBtn = () => { const o = sel.selectedOptions[0]; btn.innerHTML = `${o ? optHtml(o, true) : ''}<i class="vb-i vb-model-caret">${VB.icon('chevron-down')}</i>`; };
  const fill = q => {
    q = q.trim().toLowerCase(); list.innerHTML = '';
    [...sel.children].forEach(node => {
      const opts = node.tagName === 'OPTGROUP' ? [...node.children] : [node];
      const hits = opts.filter(o => !q || o.textContent.toLowerCase().includes(q) || (o.getAttribute('data-vb-desc') || '').toLowerCase().includes(q));
      if (!hits.length) return;
      if (node.tagName === 'OPTGROUP') list.insertAdjacentHTML('beforeend', `<h6>${escH(node.label)}</h6>`);
      hits.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vb-model-opt'; b.setAttribute('role', 'option'); b.disabled = o.disabled; b.setAttribute('aria-selected', o.selected); b.__opt = o; b.innerHTML = optHtml(o) + (o.selected ? `<i class="vb-i vb-model-tick">${VB.icon('check')}</i>` : ''); list.appendChild(b); });
    });
    if (!list.children.length) list.innerHTML = `<p class="vb-model-none">${T('noResults')}</p>`;
  };
  const fp = floatPanel(wrap, panel, { focus: () => btn.focus(), onOpen() { search.value = ''; fill(''); requestAnimationFrame(() => { search.focus(); const s = list.querySelector('[aria-selected="true"]'); if (s) s.scrollIntoView({ block: 'nearest' }); }); } });
  btn.addEventListener('click', () => fp.toggle());
  search.addEventListener('input', () => fill(search.value));
  search.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); const f = list.querySelector('.vb-model-opt:not(:disabled)'); if (f) f.focus(); } });
  list.addEventListener('keydown', e => { const all = [...list.querySelectorAll('.vb-model-opt:not(:disabled)')], i = all.indexOf(document.activeElement); const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || i < 0) return; e.preventDefault(); (all[i + d] || (d < 0 ? search : all[i])).focus(); });
  list.addEventListener('click', e => { const b = e.target.closest('.vb-model-opt'); if (!b) return; sel.value = b.__opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); paintBtn(); fp.close(true); emit(wrap, 'model', { value: sel.value }); });
  sel.addEventListener('change', paintBtn);
  paintBtn();
  return { el: wrap, select: sel, open: () => fp.open(), close: () => fp.close() };
});

/* ----- typing loader ----- */
VB.register('typing', '.vb-typing:empty', el => { el.innerHTML = '<i></i><i></i><i></i>'; el.setAttribute('role', 'status'); if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', `${T('thinking')}…`); return { el }; });

/* ----- chat list: conversations grouped by day, search, rename / delete actions -----
   <nav class="vb-chatlist"><a href="#" data-vb-time="2026-12-07T10:00" class="vb-is-active">Trip to Lisbon</a>... */
VB.register('chatlist', '.vb-chatlist', el => {
  const items = [...el.querySelectorAll(':scope > a, :scope > button')];
  const day = d => { const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); const n = Math.round((t - x) / 864e5); return n <= 0 ? T('today') : n === 1 ? T('yesterday') : n < 7 ? 'Previous 7 days' : n < 30 ? 'Previous 30 days' : T('earlier'); };
  const search = el.hasAttribute('data-vb-search') ? `<input class="vb-chatlist-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}">` : '';
  const groups = new Map();
  items.forEach(a => { a.classList.add('vb-chatlist-item'); const t = a.getAttribute('data-vb-time'); const g = t ? day(t) : ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(a); if (!a.querySelector('.vb-chatlist-more')) a.insertAdjacentHTML('beforeend', `<span class="vb-chatlist-more" role="button" tabindex="-1" aria-label="More">${icon('more')}</span>`); });
  el.innerHTML = search;
  groups.forEach((list, g) => { const sec = document.createElement('div'); sec.className = 'vb-chatlist-group'; if (g) sec.innerHTML = `<h6>${escH(g)}</h6>`; list.forEach(a => sec.appendChild(a)); el.appendChild(sec); });
  const s = el.querySelector('.vb-chatlist-search');
  if (s) s.addEventListener('input', () => { const q = s.value.trim().toLowerCase(); el.querySelectorAll('.vb-chatlist-item').forEach(a => { a.hidden = q && !a.textContent.toLowerCase().includes(q); }); el.querySelectorAll('.vb-chatlist-group').forEach(g => { g.hidden = ![...g.querySelectorAll('.vb-chatlist-item')].some(a => !a.hidden); }); });
  el.addEventListener('click', e => {
    const more = e.target.closest('.vb-chatlist-more');
    const a = e.target.closest('.vb-chatlist-item'); if (!a) return;
    if (more) { e.preventDefault(); emit(a, 'more', { title: a.textContent.trim() }); return; }
    el.querySelectorAll('.vb-chatlist-item.vb-is-active').forEach(x => x.classList.remove('vb-is-active'));
    a.classList.add('vb-is-active');
    emit(a, 'select', { title: a.textContent.trim() });
  });
  return { el };
});

// ---- 02-charts.js ----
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

// ---- 03-layout.js ----
/* ==========================================================================
   App structure: app layout, sidebar (collapse to icons, nested groups, phone drawer), table of contents (scrollspy),
   file tree, carousel, command palette (Ctrl / Cmd + K), context menu, hover card
   ========================================================================== */

/* ----- app layout: <div class="vb-app"><aside class="vb-sidebar">…</aside><header class="vb-app-bar">…</header>
   <main class="vb-app-main">…</main><aside class="vb-app-aside">…</aside></div>
   [data-vb-toggle="sidebar"] / [data-vb-toggle="aside"] buttons; Ctrl/Cmd+B folds the sidebar; data-vb-persist keeps it ----- */
VB.register('app', '.vb-app', el => {
  const key = el.getAttribute('data-vb-persist');
  const side = el.querySelector(':scope > .vb-sidebar');
  const mobile = () => window.matchMedia('(max-width: 767.98px)').matches;
  let shade = el.querySelector(':scope > .vb-app-shade');
  if (!shade) { shade = document.createElement('div'); shade.className = 'vb-app-shade'; el.appendChild(shade); }
  if (key) { try { const s = JSON.parse(localStorage.getItem(`vb-app-${key}`) || '{}'); if (s.folded) el.classList.add('vb-is-folded'); if (s.aside === false) el.classList.add('vb-no-aside'); } catch (_) { /* private mode */ } }
  const save = () => { if (key) try { localStorage.setItem(`vb-app-${key}`, JSON.stringify({ folded: el.classList.contains('vb-is-folded'), aside: !el.classList.contains('vb-no-aside') })); } catch (_) { /* private mode */ } };
  const api = {
    el,
    toggleSidebar(on) { if (mobile()) { const open = on ?? !el.classList.contains('vb-is-drawer'); el.classList.toggle('vb-is-drawer', open); if (open && side) { const f = side.querySelector('a, button'); if (f) f.focus({ preventScroll: true }); } } else { el.classList.toggle('vb-is-folded', on === undefined ? undefined : !on); save(); } emit(el, 'sidebar', { folded: el.classList.contains('vb-is-folded'), drawer: el.classList.contains('vb-is-drawer') }); },
    toggleAside(on) { el.classList.toggle('vb-no-aside', on === undefined ? undefined : !on); el.classList.toggle('vb-is-aside', mobile() && !el.classList.contains('vb-no-aside')); save(); emit(el, 'aside', { open: !el.classList.contains('vb-no-aside') }); }
  };
  if (mobile()) el.classList.add('vb-no-aside');
  shade.addEventListener('click', () => { el.classList.remove('vb-is-drawer', 'vb-is-aside'); if (mobile()) el.classList.add('vb-no-aside'); });
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-vb-toggle="sidebar"], [data-vb-toggle="aside"]');
    if (t && el.contains(t)) { e.preventDefault(); if (t.getAttribute('data-vb-toggle') === 'sidebar') api.toggleSidebar(); else api.toggleAside(); }
    else if (mobile() && el.classList.contains('vb-is-drawer') && e.target.closest('.vb-sidebar a[href]')) el.classList.remove('vb-is-drawer');
  });
  if (!el.hasAttribute('data-vb-no-shortcut')) window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'b' && !e.target.closest('input, textarea, [contenteditable]') && el.isConnected) { e.preventDefault(); api.toggleSidebar(); } });
  escapes.push(() => { if (el.classList.contains('vb-is-drawer') || el.classList.contains('vb-is-aside')) { el.classList.remove('vb-is-drawer', 'vb-is-aside'); if (mobile()) el.classList.add('vb-no-aside'); return true; } return false; });
  return api;
});

/* ----- sidebar: groups (<h6>), links with icons and badges, nested lists that open, the current page.
   On its own, data-vb-toggle="sidebar" folds it; inside .vb-app the layout does. data-vb-variant default | floating | inset | dark | glass ----- */
VB.register('sidebar', '.vb-sidebar', el => {
  el.querySelectorAll('li:has(> ul)').forEach(li => {
    li.classList.add('vb-has-sub');
    const a = li.querySelector(':scope > a, :scope > button');
    const sub = li.querySelector(':scope > ul');
    if (!a || !sub) return;
    a.setAttribute('aria-expanded', li.classList.contains('vb-is-open') || !!sub.querySelector('.vb-is-active'));
    if (sub.querySelector('.vb-is-active')) li.classList.add('vb-is-open');
    if (!a.querySelector('.vb-sidebar-caret')) a.insertAdjacentHTML('beforeend', `<i class="vb-i vb-sidebar-caret">${VB.icon('chevron-down')}</i>`);
    a.addEventListener('click', e => { if (el.closest('.vb-is-folded') && !e.detail) return; e.preventDefault(); const on = !li.classList.contains('vb-is-open'); li.classList.toggle('vb-is-open', on); a.setAttribute('aria-expanded', on); });
  });
  /* a label for every link, used as the tooltip when the sidebar is folded to icons */
  el.querySelectorAll('a, button').forEach(a => { const txt = (a.querySelector('span') || a).textContent.trim(); if (txt && !a.hasAttribute('data-vb-tip')) a.setAttribute('data-vb-tip', txt); });
  el.addEventListener('click', e => {
    const a = e.target.closest('a[href]:not([href="#"]), a[data-vb-page]'); if (!a || a.closest('.vb-has-sub > a') === a) return;
    el.querySelectorAll('.vb-is-active').forEach(x => x.classList.remove('vb-is-active'));
    a.classList.add('vb-is-active');
  });
  if (!el.closest('.vb-app')) el.addEventListener('click', e => { if (e.target.closest('[data-vb-toggle="sidebar"]')) { e.preventDefault(); el.classList.toggle('vb-is-folded'); } });
  return { el };
});

/* ----- table of contents: <nav class="vb-toc" data-vb-target="#article" data-vb-levels="h2,h3" data-vb-variant="list | line | dots | numbered"> ----- */
VB.register('toc', '.vb-toc', el => {
  const target = el.getAttribute('data-vb-target') ? findIn(el, el.getAttribute('data-vb-target')) : document.querySelector('main') || document.body;
  if (!target) return { el };
  const heads = [...target.querySelectorAll(el.getAttribute('data-vb-levels') || 'h2, h3')].filter(h => h.textContent.trim());
  heads.forEach((h, i) => { if (!h.id) h.id = (h.textContent.trim().toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'section') + (document.getElementById(h.textContent.trim().toLowerCase()) ? `-${i}` : ''); });
  const title = el.getAttribute('data-vb-title') ?? T('onThisPage');
  el.innerHTML = `${title ? `<p class="vb-toc-title">${escH(title)}</p>` : ''}<span class="vb-toc-ink" aria-hidden="true"></span><ol class="vb-toc-list">${heads.map(h => `<li data-vb-level="${h.tagName[1]}"><a href="#${h.id}">${escH(h.textContent.trim())}</a></li>`).join('')}</ol>${el.hasAttribute('data-vb-progress') ? '<span class="vb-toc-progress"><i></i></span>' : ''}`;
  const links = [...el.querySelectorAll('a')], ink = el.querySelector('.vb-toc-ink');
  const scroller = (() => { let p = target; while (p && p !== document.body) { const o = getComputedStyle(p).overflowY; if (/(auto|scroll)/.test(o) && p.scrollHeight > p.clientHeight) return p; p = p.parentElement; } return window; })();
  let cur = -1;
  const mark = () => {
    const top = scroller === window ? 0 : scroller.getBoundingClientRect().top;
    let k = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top - top < 90) k = i; });
    const max = scroller === window ? document.documentElement.scrollHeight - innerHeight : scroller.scrollHeight - scroller.clientHeight;
    const y = scroller === window ? scrollY : scroller.scrollTop;
    if (max > 0 && y >= max - 4) k = heads.length - 1;
    el.style.setProperty('--vb-read', max > 0 ? Math.min(1, y / max) : 0);
    if (k === cur) return;
    cur = k;
    links.forEach((a, i) => { a.classList.toggle('vb-is-active', i === k); a.classList.toggle('vb-is-read', i < k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const a = links[k];
    if (a && ink) { ink.style.transform = `translateY(${a.offsetTop}px)`; ink.style.height = `${a.offsetHeight}px`; }
  };
  (scroller === window ? window : scroller).addEventListener('scroll', mark, { passive: true });
  el.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const h = document.getElementById(a.getAttribute('href').slice(1)); if (!h) return; e.preventDefault(); h.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); history.replaceState(null, '', a.getAttribute('href')); });
  requestAnimationFrame(mark);
  return { el, refresh: mark };
});

/* ----- file tree: nested <ul> of <li> (a <ul> inside = a folder). Arrow keys like a tree, Enter selects,
   data-vb-variant default | lines | compact | ide; vb:select { path } ----- */
const EXT_ICON = { js: '#eab308', ts: '#3178c6', jsx: '#06b6d4', tsx: '#06b6d4', json: '#a16207', css: '#a855f7', scss: '#db2777', html: '#ea580c', md: '#64748b', py: '#3b82f6', svg: '#f59e0b', png: '#22c55e', jpg: '#22c55e', lock: '#94a3b8', yml: '#ef4444', yaml: '#ef4444', env: '#ca8a04', txt: '#64748b', sql: '#0ea5e9', go: '#06b6d4', rs: '#ea580c' };
VB.register('filetree', '.vb-filetree', el => {
  el.setAttribute('role', 'tree');
  const items = [];
  const prep = (ul, depth) => {
    ul.setAttribute('role', depth ? 'group' : 'tree');
    [...ul.children].forEach(li => {
      const sub = li.querySelector(':scope > ul');
      let label = li.querySelector(':scope > .vb-ft-item');
      if (!label) {
        label = document.createElement('span'); label.className = 'vb-ft-item';
        [...li.childNodes].filter(n => n !== sub).forEach(n => label.appendChild(n));
        li.prepend(label);
      }
      const name = label.textContent.trim();
      const ext = sub ? '' : (name.split('.').pop() || '').toLowerCase();
      li.setAttribute('role', 'treeitem');
      li.style.setProperty('--vb-depth', depth);
      if (sub) { li.classList.add('vb-ft-folder'); li.setAttribute('aria-expanded', li.hasAttribute('data-vb-open')); }
      label.innerHTML = `${sub ? `<i class="vb-i vb-ft-caret">${VB.icon('chevron-right')}</i>` : '<span class="vb-ft-pad"></span>'}<span class="vb-ft-icon" style="--vb-ft:${EXT_ICON[ext] || 'var(--vb-muted)'}">${sub ? `<i class="vb-i vb-ft-closed">${VB.icon('folder')}</i><i class="vb-i vb-ft-open">${VB.icon('folder-open')}</i>` : icon('file')}</span><span class="vb-ft-name"></span>${li.getAttribute('data-vb-badge') ? `<em class="vb-ft-badge">${escH(li.getAttribute('data-vb-badge'))}</em>` : ''}`;
      label.querySelector('.vb-ft-name').textContent = name;
      label.tabIndex = -1;
      items.push(li);
      if (sub) prep(sub, depth + 1);
    });
  };
  const root = el.matches('ul') ? el : el.querySelector('ul');
  if (!root) return { el };
  prep(root, 0);
  const visible = () => items.filter(li => !li.parentElement.closest('[aria-expanded="false"]') || li.parentElement === root);
  const pathOf = li => { const p = []; let x = li; while (x && x !== el && x.matches('li')) { p.unshift(x.querySelector(':scope > .vb-ft-item .vb-ft-name').textContent); x = x.parentElement.closest('li'); } return p.join('/'); };
  let focusLi = items.find(li => li.classList.contains('vb-is-active')) || items[0];
  if (focusLi) focusLi.querySelector('.vb-ft-item').tabIndex = 0;
  const focus = li => { items.forEach(x => { x.querySelector('.vb-ft-item').tabIndex = -1; }); li.querySelector('.vb-ft-item').tabIndex = 0; li.querySelector('.vb-ft-item').focus(); focusLi = li; };
  const toggle = (li, on) => { if (!li.classList.contains('vb-ft-folder')) return; const open = on ?? li.getAttribute('aria-expanded') !== 'true'; li.setAttribute('aria-expanded', open); emit(li, open ? 'expand' : 'collapse', { path: pathOf(li) }); };
  const select = li => { items.forEach(x => { x.classList.remove('vb-is-active'); x.removeAttribute('aria-selected'); }); li.classList.add('vb-is-active'); li.setAttribute('aria-selected', 'true'); emit(li, 'select', { path: pathOf(li), folder: li.classList.contains('vb-ft-folder') }); };
  el.addEventListener('click', e => { const lab = e.target.closest('.vb-ft-item'); if (!lab) return; const li = lab.parentElement; toggle(li); if (!li.classList.contains('vb-ft-folder')) select(li); focus(li); });
  el.addEventListener('keydown', e => {
    const li = e.target.closest('li'); if (!li) return;
    const vis = visible(), i = vis.indexOf(li);
    const open = li.getAttribute('aria-expanded') === 'true';
    if (e.key === 'ArrowDown' && vis[i + 1]) focus(vis[i + 1]);
    else if (e.key === 'ArrowUp' && vis[i - 1]) focus(vis[i - 1]);
    else if (e.key === 'ArrowRight') { if (li.classList.contains('vb-ft-folder') && !open) toggle(li, true); else if (open) focus(li.querySelector(':scope > ul > li')); }
    else if (e.key === 'ArrowLeft') { if (open) toggle(li, false); else { const p = li.parentElement.closest('li'); if (p && el.contains(p)) focus(p); } }
    else if (e.key === 'Enter' || e.key === ' ') { toggle(li); if (!li.classList.contains('vb-ft-folder')) select(li); }
    else if (e.key === 'Home') focus(vis[0]); else if (e.key === 'End') focus(vis[vis.length - 1]);
    else return;
    e.preventDefault();
  });
  return { el, expandAll() { items.forEach(li => toggle(li, true)); }, collapseAll() { items.forEach(li => toggle(li, false)); } };
});

/* ----- carousel: <div class="vb-carousel" data-vb-variant="slide | fade | cards | coverflow | multi | peek"
   data-vb-autoplay="5000" data-vb-per-view="3"> <div class="vb-slide">…</div> … </div>  dots / thumbs / arrows / swipe / keys ----- */
VB.register('carousel', '.vb-carousel', el => {
  const look = variantOf(el) || 'slide';
  const slides = [...el.querySelectorAll(':scope > .vb-slide, :scope > .vb-carousel-track > .vb-slide')];
  if (!slides.length) return { el };
  let track = el.querySelector(':scope > .vb-carousel-track');
  if (!track) { track = document.createElement('div'); track.className = 'vb-carousel-track'; slides.forEach(s => track.appendChild(s)); el.prepend(track); }
  el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel'); el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
  const n = slides.length;
  const perView = () => (look === 'multi' ? Math.max(1, Math.round(+getComputedStyle(el).getPropertyValue('--vb-per-view') || +el.getAttribute('data-vb-per-view') || 3)) : 1);
  slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', `${i + 1} / ${n}`); s.style.setProperty('--vb-i', i); });
  const ui = document.createElement('div');
  ui.className = 'vb-carousel-ui';
  const thumbs = el.hasAttribute('data-vb-thumbs');
  ui.innerHTML = `<button type="button" class="vb-carousel-arrow" data-vb-dir="-1" aria-label="${T('prev')}">${icon('chevron-left')}</button><button type="button" class="vb-carousel-arrow" data-vb-dir="1" aria-label="${T('next')}">${icon('chevron-right')}</button><div class="vb-carousel-dots${thumbs ? ' vb-is-thumbs' : ''}" role="tablist">${slides.map((s, i) => { const img = thumbs && s.querySelector('img'); return `<button type="button" role="tab" data-vb-to="${i}" aria-label="${i + 1}">${img ? `<img src="${escH(img.currentSrc || img.src)}" alt="">` : '<i></i>'}</button>`; }).join('')}</div>${el.hasAttribute('data-vb-autoplay') ? '<span class="vb-carousel-bar"><i></i></span>' : ''}`;
  el.appendChild(ui);
  let cur = Math.max(0, slides.findIndex(s => s.classList.contains('vb-is-active'))), timer = 0, paused = false;
  const loop = !el.hasAttribute('data-vb-no-loop');
  const go = (k, user) => {
    const pv = perView(), last = look === 'multi' ? Math.max(0, n - pv) : n - 1;
    k = loop ? ((k % (last + 1)) + last + 1) % (last + 1) : Math.max(0, Math.min(last, k));
    const dir = k > cur ? 1 : -1;
    cur = k;
    el.style.setProperty('--vb-cur', k);
    el.setAttribute('data-vb-dir', dir);
    slides.forEach((s, i) => {
      const d = i - k;
      s.style.setProperty('--vb-d', look === 'multi' ? d : (loop && Math.abs(d) > n / 2 ? d - Math.sign(d) * n : d));
      s.classList.toggle('vb-is-active', look === 'multi' ? i >= k && i < k + pv : i === k);
      s.setAttribute('aria-hidden', !s.classList.contains('vb-is-active'));
      s.inert = !s.classList.contains('vb-is-active') && look !== 'cards';
    });
    ui.querySelectorAll('[data-vb-to]').forEach((b, i) => { b.classList.toggle('vb-is-active', i === k); b.setAttribute('aria-selected', i === k); });
    const bar = ui.querySelector('.vb-carousel-bar i'); if (bar) { bar.style.animation = 'none'; reflow(bar); bar.style.animation = ''; }
    if (user) restart();
    emit(el, 'slide', { index: k });
  };
  const restart = () => { clearInterval(timer); const ms = +el.getAttribute('data-vb-autoplay'); if (ms && !reducedMotion()) { el.style.setProperty('--vb-auto', `${ms}ms`); timer = setInterval(() => { if (!paused && !document.hidden) go(cur + 1); }, ms); } };
  ui.addEventListener('click', e => { const a = e.target.closest('[data-vb-dir]'), d = e.target.closest('[data-vb-to]'); if (a) go(cur + +a.getAttribute('data-vb-dir'), true); if (d) go(+d.getAttribute('data-vb-to'), true); });
  el.addEventListener('keydown', e => { if (e.target !== el && !e.target.closest('.vb-carousel-ui')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(cur + d, true); } });
  el.addEventListener('pointerenter', () => { paused = true; el.classList.add('vb-is-paused'); });
  el.addEventListener('pointerleave', () => { paused = false; el.classList.remove('vb-is-paused'); });
  /* swipe */
  let sx = null, sy = 0, dx = 0;
  track.addEventListener('pointerdown', e => { if (e.button !== 0) return; sx = e.clientX; sy = e.clientY; dx = 0; track.classList.add('vb-is-dragging'); });
  window.addEventListener('pointermove', e => { if (sx === null) return; dx = e.clientX - sx; if (Math.abs(dx) > Math.abs(e.clientY - sy)) el.style.setProperty('--vb-drag', `${dx}px`); });
  window.addEventListener('pointerup', () => { if (sx === null) return; track.classList.remove('vb-is-dragging'); el.style.setProperty('--vb-drag', '0px'); if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1), true); sx = null; });
  track.addEventListener('click', e => { if (Math.abs(dx) > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', e => e.preventDefault());
  go(cur); restart();
  return { el, go: k => go(k, true), next: () => go(cur + 1, true), prev: () => go(cur - 1, true), get index() { return cur; } };
});

/* ----- command palette: <dialog class="vb-command" id="cmdk"> <section data-vb-label="Pages"><a href="#" data-vb-keys="g d">Dashboard</a> …
   data-vb-hotkey="mod+k" opens it from anywhere; [data-vb-toggle="command"] buttons too. vb:select { value, el } ----- */
VB.register('command', '.vb-command', el => {
  const groups = [...el.querySelectorAll(':scope > section')];
  const box = document.createElement('div'); box.className = 'vb-command-box';
  box.innerHTML = `<div class="vb-command-search">${icon('search')}<input type="search" placeholder="${escH(el.getAttribute('data-vb-placeholder') || 'Type a command or search…')}" aria-label="${T('search')}"><kbd class="vb-kbd">Esc</kbd></div><div class="vb-command-list" role="listbox"></div><div class="vb-command-foot"><span><kbd class="vb-kbd">↑</kbd><kbd class="vb-kbd">↓</kbd> to move</span><span><kbd class="vb-kbd">↵</kbd> to choose</span></div>`;
  const list = box.querySelector('.vb-command-list'), input = box.querySelector('input');
  groups.forEach(g => {
    const sec = document.createElement('div'); sec.className = 'vb-command-group';
    if (g.getAttribute('data-vb-label')) sec.innerHTML = `<h6>${escH(g.getAttribute('data-vb-label'))}</h6>`;
    [...g.children].forEach(it => { it.classList.add('vb-command-item'); it.setAttribute('role', 'option'); it.tabIndex = -1; if (it.getAttribute('data-vb-icon') && !it.querySelector('.vb-i')) it.insertAdjacentHTML('afterbegin', icon(it.getAttribute('data-vb-icon'))); if (it.getAttribute('data-vb-keys') && !it.querySelector('.vb-kbd')) it.insertAdjacentHTML('beforeend', `<kbd class="vb-kbd" data-vb-keys="${escH(it.getAttribute('data-vb-keys').replace(/ /g, '+'))}"></kbd>`); sec.appendChild(it); });
    list.appendChild(sec); g.remove();
  });
  list.insertAdjacentHTML('beforeend', `<p class="vb-command-none" hidden>${T('noResults')}</p>`);
  el.appendChild(box);
  el.setAttribute('aria-label', el.getAttribute('aria-label') || 'Command palette');
  const isDialog = el.tagName === 'DIALOG';
  let sel = 0;
  const visible = () => [...list.querySelectorAll('.vb-command-item')].filter(x => !x.hidden);
  const paint = () => { const v = visible(); v.forEach((x, i) => x.classList.toggle('vb-is-active', i === sel)); const a = v[sel]; if (a) a.scrollIntoView({ block: 'nearest' }); };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.querySelectorAll('.vb-command-item').forEach(x => { const txt = (x.textContent + ' ' + (x.getAttribute('data-vb-keywords') || '')).toLowerCase(); x.hidden = !!q && !q.split(/\s+/).every(w => txt.includes(w)); });
    list.querySelectorAll('.vb-command-group').forEach(g => { g.hidden = !g.querySelector('.vb-command-item:not([hidden])'); });
    list.querySelector('.vb-command-none').hidden = !!visible().length;
    sel = 0; paint();
  };
  const api = {
    el,
    open() { if (isDialog) { if (!el.open) el.showModal(); } else el.classList.add('vb-is-open'); input.value = ''; filter(); requestAnimationFrame(() => input.focus()); emit(el, 'show'); },
    close() { if (isDialog) { if (el.open) el.close(); } else el.classList.remove('vb-is-open'); emit(el, 'hide'); },
    get isOpen() { return isDialog ? el.open : el.classList.contains('vb-is-open'); }
  };
  const choose = it => { if (!it) return; emit(el, 'select', { value: it.getAttribute('data-vb-value') || it.textContent.trim(), el: it }); if (it.tagName === 'A' && it.getAttribute('href') && it.getAttribute('href') !== '#') location.href = it.href; api.close(); };
  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    const v = visible();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, v.length); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + v.length) % Math.max(1, v.length); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(v[sel]); }
  });
  list.addEventListener('click', e => { const it = e.target.closest('.vb-command-item'); if (it) { e.preventDefault(); choose(it); } });
  list.addEventListener('pointermove', e => { const it = e.target.closest('.vb-command-item'); if (!it) return; const i = visible().indexOf(it); if (i !== sel) { sel = i; paint(); } });
  el.addEventListener('click', e => { if (e.target === el) api.close(); });
  if (isDialog) el.addEventListener('cancel', () => emit(el, 'hide'));
  else escapes.push(() => { if (api.isOpen) { api.close(); return true; } return false; });
  const hk = (el.getAttribute('data-vb-hotkey') || 'mod+k').toLowerCase().split('+');
  window.addEventListener('keydown', e => {
    const want = k => (k === 'mod' ? (e.metaKey || e.ctrlKey) : k === 'shift' ? e.shiftKey : k === 'alt' ? e.altKey : e.key.toLowerCase() === k);
    if (hk.every(want) && el.isConnected) { e.preventDefault(); api.isOpen ? api.close() : api.open(); }
  });
  return api;
});
toggles.command = (trigger, target) => { const t = target || document.querySelector('.vb-command'); const a = t && VB.get(t, 'command'); if (a) a.open(); };
VB.command = t => VB.get(resolve(t) || document.querySelector('.vb-command'), 'command');

/* ----- context menu: data-vb-contextmenu="#menu" on any area; the menu is a .vb-menu list (submenus: nested <ul>) ----- */
VB.register('contextmenu', '[data-vb-contextmenu]', area => {
  const menu = findIn(area, area.getAttribute('data-vb-contextmenu'));
  if (!menu) return { el: area };
  menu.classList.add('vb-menu', 'vb-context');
  menu.setAttribute('role', 'menu');
  menu.querySelectorAll('li').forEach(li => { li.setAttribute('role', li.querySelector(':scope > ul') ? 'none' : 'none'); const a = li.querySelector(':scope > a, :scope > button'); if (a) { a.setAttribute('role', 'menuitem'); a.tabIndex = -1; } if (li.querySelector(':scope > ul')) li.classList.add('vb-has-sub'); });
  const panel = menu;
  const close = () => { panel.classList.remove('vb-is-open'); panel.hidden = true; };
  close();
  area.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (panel.parentElement !== layerRoot(area)) layerRoot(area).appendChild(panel);
    panel.hidden = false;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    panel.style.left = `${Math.min(e.clientX, innerWidth - w - 6)}px`; panel.style.top = `${Math.min(e.clientY, innerHeight - h - 6)}px`;
    reflow(panel); panel.classList.add('vb-is-open');
    panel.__vbFrom = e.target;
    const f = panel.querySelector('[role="menuitem"]'); if (f) f.focus({ preventScroll: true });
    emit(area, 'contextmenu', { target: e.target });
  });
  panel.addEventListener('click', e => { const a = e.target.closest('[role="menuitem"]'); if (!a || a.parentElement.classList.contains('vb-has-sub')) return; emit(area, 'command', { value: a.getAttribute('data-vb-value') || a.textContent.trim(), target: panel.__vbFrom }); close(); });
  panel.addEventListener('keydown', e => { const all = [...panel.querySelectorAll(':scope > li > [role="menuitem"]')], i = all.indexOf(document.activeElement); const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); (all[(i + d + all.length) % all.length] || all[0]).focus(); } else if (e.key === 'Enter') { e.preventDefault(); document.activeElement.click(); } });
  outside.push((e, t) => { if (!panel.hidden && !panel.contains(t)) close(); });
  escapes.push(() => { if (panel.hidden) return false; close(); return true; });
  window.addEventListener('scroll', close, { passive: true, capture: true });
  return { el: area, menu: panel, close };
});

/* ----- hover card: data-vb-hovercard="#template" (or data-vb-hovercard-html) shows a rich card after a short hover ----- */
VB.register('hovercard', '[data-vb-hovercard]', el => {
  let card = null, t = 0;
  const open = () => {
    if (!card) {
      card = document.createElement('div'); card.className = 'vb-hovercard';
      const src = findIn(el, el.getAttribute('data-vb-hovercard'));
      if (src) card.appendChild(src.content ? src.content.cloneNode(true) : src.cloneNode(true));
      card.addEventListener('pointerenter', () => clearTimeout(t)); card.addEventListener('pointerleave', hide);
      layerRoot(el).appendChild(card); VB.init(card);
    }
    const r = el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const below = r.bottom + h + 10 < innerHeight;
    card.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`;
    card.style.top = `${below ? r.bottom + 8 : r.top - h - 8}px`;
    card.setAttribute('data-vb-side', below ? 'bottom' : 'top');
    card.classList.add('vb-is-open');
  };
  const hide = () => { clearTimeout(t); t = setTimeout(() => card && card.classList.remove('vb-is-open'), 180); };
  el.addEventListener('pointerenter', () => { clearTimeout(t); t = setTimeout(open, +el.getAttribute('data-vb-delay') || 350); });
  el.addEventListener('pointerleave', hide);
  el.addEventListener('focus', open); el.addEventListener('blur', hide);
  return { el, open, close: hide };
});

// ---- 04-work.js ----
/* ==========================================================================
   Work: kanban board, tasks, timeline, agenda (day), gantt, filter bar, inbox, KPI + trend, empty state
   ========================================================================== */

/* drag and drop: the base library's engine (VB._.sortable) */

/* ----- kanban board: <div class="vb-board"><section class="vb-board-col" data-vb-title="To do" data-vb-limit="4"><article class="vb-board-card">…
   drag cards between columns (or Space + arrows); vb:move { card, from, to, index }.
   data-vb-variant default | compact | colored | glass | notion | swimlane     data-vb-size sm | md | lg
   data-vb-move    both (default) | forward (left to right only) | backward | within (own column only) | none
   cards: data-vb-due, data-vb-priority (low | medium | high | urgent), data-vb-progress="3/5", data-vb-comments, data-vb-files,
          data-vb-amount (+ column data-vb-probability: weighted forecast, the deal pipeline); columns fold (vb:collapse) ----- */
const PRIO = { urgent: 'danger', high: 'warning', medium: 'info', low: 'secondary' };
VB.register('board', '.vb-board', el => {
  const cols = [...el.querySelectorAll(':scope > .vb-board-col')];
  const live = document.createElement('span'); live.className = 'vb-visually-hidden'; live.setAttribute('aria-live', 'assertive'); el.appendChild(live);
  const fmtAmt = v => P.format(v, el.getAttribute('data-vb-format') || 'compact');
  const mode = () => el.getAttribute('data-vb-move') || 'both';
  const allowed = (fromCol, toCol) => { const m = mode(), a = cols.indexOf(fromCol), b = cols.indexOf(toCol); return a === b ? m !== 'none' : m === 'both' || (m === 'forward' && b > a) || (m === 'backward' && b < a); };
  cols.forEach((col, ci) => {
    const title = col.getAttribute('data-vb-title') || `Column ${ci + 1}`;
    let list = col.querySelector(':scope > .vb-board-list');
    if (!list) { list = document.createElement('div'); list.className = 'vb-board-list'; col.querySelectorAll(':scope > .vb-board-card').forEach(c => list.appendChild(c)); col.appendChild(list); }
    if (!col.querySelector('.vb-board-head')) col.insertAdjacentHTML('afterbegin', `<header class="vb-board-head"><span class="vb-board-dot"></span><b></b><span class="vb-board-count"></span><span class="vb-board-sum"></span><span class="vb-board-actions"><button type="button" class="vb-board-fold" aria-label="Fold column" aria-expanded="true">${icon('chevron-left')}</button><button type="button" class="vb-board-add" aria-label="${T('addCard')}">${icon('plus')}</button></span></header>`);
    col.querySelector('.vb-board-head b').textContent = title;
    col.style.setProperty('--vb-col', col.getAttribute('data-vb-color') || PALETTE[ci % PALETTE.length]);
    col.style.setProperty('--vb-ci', ci);
    list.setAttribute('role', 'list'); list.setAttribute('aria-label', title);
    col.querySelector('.vb-board-fold').addEventListener('click', e => { const on = col.classList.toggle('vb-is-folded'); e.currentTarget.setAttribute('aria-expanded', String(!on)); emit(el, 'collapse', { column: title, folded: on }); });
    col.querySelector('.vb-board-head').addEventListener('click', e => { if (col.classList.contains('vb-is-folded') && !e.target.closest('button')) col.querySelector('.vb-board-fold').click(); });
    col.querySelector('.vb-board-add').addEventListener('click', () => {
      const card = document.createElement('article'); card.className = 'vb-board-card vb-is-new'; card.innerHTML = '<div class="vb-board-edit" contenteditable="true" role="textbox" aria-label="Card title"></div>';
      list.prepend(card); const ed = card.firstChild; ed.focus();
      const done = () => { const t = ed.textContent.trim(); if (!t) { card.remove(); count(); return; } card.innerHTML = '<h5></h5>'; card.querySelector('h5').textContent = t; prep(card); count(); emit(el, 'add', { card, column: title }); };
      ed.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.blur(); } if (e.key === 'Escape') { ed.textContent = ''; ed.blur(); } });
      ed.addEventListener('blur', done, { once: true });
      count();
    });
  });
  /* card chrome from data attributes: a meta row (due date, checklist, comments, files), a priority flag, the amount */
  const prep = (c, i) => {
    c.tabIndex = 0; c.setAttribute('role', 'listitem');
    if (i !== undefined) c.style.setProperty('--vb-i', i);
    if (c.querySelector(':scope > .vb-board-meta')) return;
    const due = c.getAttribute('data-vb-due'), pr = c.getAttribute('data-vb-priority'), prog = c.getAttribute('data-vb-progress'), com = c.getAttribute('data-vb-comments'), files = c.getAttribute('data-vb-files'), amt = c.getAttribute('data-vb-amount');
    if (pr) c.insertAdjacentHTML('afterbegin', `<span class="vb-board-prio vb-${PRIO[pr] || 'secondary'}" title="${escH(pr)}">${icon('flag')}</span>`);
    let meta = '';
    if (amt) meta += `<b class="vb-board-amt">${escH(fmtAmt(+amt))}</b>`;
    if (due) { const d = new Date(`${due}T23:59`), late = d < new Date(), soon = !late && d - new Date() < 2 * 864e5; meta += `<span class="vb-board-due${late ? ' vb-is-late' : soon ? ' vb-is-soon' : ''}">${icon('calendar')}${escH(d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short' }))}</span>`; }
    if (prog) { const [x, y] = prog.split('/').map(Number); meta += `<span class="vb-board-check${x >= y ? ' vb-is-done' : ''}">${icon('check-circle')}${x}/${y}<i style="--vb-p:${y ? x / y : 0}"></i></span>`; }
    if (com) meta += `<span>${icon('chat')}${escH(com)}</span>`;
    if (files) meta += `<span>${icon('paperclip')}${escH(files)}</span>`;
    if (meta) { const foot = c.querySelector(':scope > footer'); (foot || c).insertAdjacentHTML(foot ? 'afterbegin' : 'beforeend', `<div class="vb-board-meta">${meta}</div>`); }
  };
  el.querySelectorAll('.vb-board-card').forEach((c, i) => prep(c, i));
  const count = () => cols.forEach(col => {
    const cards = [...col.querySelectorAll('.vb-board-card')], n = cards.length, lim = +col.getAttribute('data-vb-limit') || 0;
    const cnt = col.querySelector('.vb-board-count'), was = cnt.textContent;
    cnt.textContent = lim ? `${n} / ${lim}` : n;
    if (was && was !== cnt.textContent) { cnt.classList.remove('vb-is-bump'); reflow(cnt); cnt.classList.add('vb-is-bump'); }
    col.classList.toggle('vb-is-over-limit', !!lim && n > lim);
    col.classList.toggle('vb-is-empty', !n);
    const amts = cards.map(c => +c.getAttribute('data-vb-amount') || 0), sum = amts.reduce((a, b) => a + b, 0), prob = col.getAttribute('data-vb-probability');
    col.querySelector('.vb-board-sum').innerHTML = sum ? `${escH(fmtAmt(sum))}${prob !== null ? ` <small title="weighted">≈ ${escH(fmtAmt(sum * (+prob || 0) / 100))} · ${escH(prob)}%</small>` : ''}` : '';
    if (sum && prob === null) col.querySelector('.vb-board-sum').innerHTML = escH(fmtAmt(sum));
  });
  /* the weighted forecast of the whole pipeline */
  const forecast = () => cols.reduce((t, col) => t + [...col.querySelectorAll('.vb-board-card')].reduce((a, c) => a + (+c.getAttribute('data-vb-amount') || 0), 0) * (+(col.getAttribute('data-vb-probability') ?? 100)) / 100, 0);
  const titleOf = list => list.closest('.vb-board-col').getAttribute('data-vb-title');
  const colOf = n => n.closest('.vb-board-col');
  sortable(el, {
    item: '.vb-board-card', lists: '.vb-board-list', tilt: 2.5,
    enabled: () => mode() !== 'none',
    canDrop: (card, from, to) => allowed(colOf(from), colOf(to)),
    onMove: () => count(),
    onDrop(card, from, to, index) { count(); emit(el, 'move', { card, from: titleOf(from), to: titleOf(to), index, forecast: forecast() }); }
  });
  /* blocked drop: the column shakes */
  el.addEventListener('pointerup', () => { const b = el.querySelector('.vb-board-list.vb-is-blocked'); if (b) { const c = colOf(b); c.classList.remove('vb-is-refused'); reflow(c); c.classList.add('vb-is-refused'); } }, true);
  /* select: click (Ctrl / Cmd adds) */
  el.addEventListener('click', e => {
    const card = e.target.closest('.vb-board-card'); if (!card || e.target.closest('button, a, [contenteditable]') || !el.hasAttribute('data-vb-select')) return;
    const multi = el.getAttribute('data-vb-select') === 'multiple' && (e.ctrlKey || e.metaKey);
    if (!multi) el.querySelectorAll('.vb-board-card.vb-is-selected').forEach(x => x !== card && x.classList.remove('vb-is-selected'));
    card.classList.toggle('vb-is-selected');
    emit(el, 'select', { cards: [...el.querySelectorAll('.vb-board-card.vb-is-selected')] });
  });
  /* keyboard: Space lifts a card; arrows move it (left / right = column, within the move rule), Space drops */
  el.addEventListener('keydown', e => {
    const card = e.target.closest('.vb-board-card'); if (!card || e.target.isContentEditable) return;
    if (e.key === ' ' || e.key === 'Enter') { if (mode() === 'none') return; e.preventDefault(); const on = !card.classList.contains('vb-is-grabbed'); card.classList.toggle('vb-is-grabbed', on); live.textContent = on ? `${card.textContent.trim()} picked up in ${titleOf(card.parentElement)}` : `dropped in ${titleOf(card.parentElement)}`; if (!on) emit(el, 'move', { card, to: titleOf(card.parentElement), index: [...card.parentElement.children].indexOf(card), forecast: forecast() }); return; }
    const k = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!k) return;
    e.preventDefault();
    const list = card.parentElement, ci = cols.indexOf(colOf(list));
    if (!card.classList.contains('vb-is-grabbed')) { const sib = k[1] > 0 ? card.nextElementSibling : k[1] < 0 ? card.previousElementSibling : (cols[ci + k[0]] && cols[ci + k[0]].querySelector('.vb-board-card')); if (sib) sib.focus(); return; }
    if (k[0]) { const to = cols[ci + k[0]]; if (!to) return; if (!allowed(cols[ci], to)) { live.textContent = `${to.getAttribute('data-vb-title')} is not allowed`; return; } to.querySelector('.vb-board-list').prepend(card); live.textContent = `moved to ${to.getAttribute('data-vb-title')}`; }
    else { const sib = k[1] > 0 ? card.nextElementSibling : card.previousElementSibling; if (sib) list.insertBefore(card, k[1] > 0 ? sib.nextElementSibling : sib); }
    card.focus(); count();
  });
  count();
  return { el, refresh: count, get forecast() { return forecast(); }, get columns() { return cols.map(c => ({ title: c.getAttribute('data-vb-title'), cards: [...c.querySelectorAll('.vb-board-card')] })); } };
});

/* ----- tasks: <ul class="vb-tasks" data-vb-name="todo"><li data-vb-done data-vb-due="2026-12-09" data-vb-priority="high">Text</li>
   add box, tick, double-click to edit, delete, drag to reorder, All / Active / Done filter; data-vb-variant list | cards | minimal | notebook ----- */
VB.register('tasks', '.vb-tasks', el => {
  const wrap = document.createElement('div');
  wrap.className = 'vb-tasks-box'; ['data-vb-variant'].forEach(a => { if (el.hasAttribute(a)) wrap.setAttribute(a, el.getAttribute(a)); });
  COLORS.forEach(c => { if (el.classList.contains(`vb-${c}`)) wrap.classList.add(`vb-${c}`); });
  el.before(wrap);
  wrap.innerHTML = `<form class="vb-tasks-add"><span class="vb-tasks-plus">${icon('plus')}</span><input placeholder="${T('addTask')}" aria-label="${T('addTask')}"><kbd class="vb-kbd">↵</kbd></form><div class="vb-tasks-filter" role="tablist"><button type="button" data-vb-f="all" class="vb-is-active">${T('all')} <span></span></button><button type="button" data-vb-f="active">${T('active')} <span></span></button><button type="button" data-vb-f="done">${T('completed')} <span></span></button><button type="button" class="vb-tasks-clear">${T('clearDone')}</button></div>`;
  wrap.appendChild(el);
  const loc = localeOf(el);
  const prep = li => {
    li.classList.add('vb-task');
    const text = li.querySelector('.vb-task-text') ? li.querySelector('.vb-task-text').textContent : li.textContent.trim();
    const due = li.getAttribute('data-vb-due'), pr = li.getAttribute('data-vb-priority');
    const dd = due ? dParse(due) : null, today = new Date(); today.setHours(0, 0, 0, 0);
    const late = dd && dd < today && !li.hasAttribute('data-vb-done');
    li.innerHTML = `<span class="vb-drag-handle" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="1.4"/><circle cx="15" cy="7" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="17" r="1.4"/><circle cx="15" cy="17" r="1.4"/></svg></span><label class="vb-task-check"><input type="checkbox"${li.hasAttribute('data-vb-done') ? ' checked' : ''}><span></span></label><span class="vb-task-text"></span>${pr ? `<span class="vb-task-pri" data-vb-p="${escH(pr)}" title="${escH(pr)} priority"></span>` : ''}${dd ? `<time class="vb-task-due${late ? ' vb-is-late' : ''}" datetime="${escH(due)}">${icon('calendar')}${escH(dSame(dd, today) ? T('today') : dd.toLocaleDateString(loc, { month: 'short', day: 'numeric' }))}</time>` : ''}<button type="button" class="vb-task-del" aria-label="${T('remove')}">${icon('trash')}</button>`;
    li.querySelector('.vb-task-text').textContent = text;
    li.querySelector('input').setAttribute('aria-label', text);
  };
  const dSame = (a, b) => a && b && a.toDateString() === b.toDateString();
  const items = () => [...el.querySelectorAll(':scope > li')];
  items().forEach(prep);
  let filter = 'all';
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; wrap.appendChild(hidden); }
  const sync = silent => {
    const all = items(), done = all.filter(li => li.hasAttribute('data-vb-done'));
    const n = { all: all.length, active: all.length - done.length, done: done.length };
    wrap.querySelectorAll('[data-vb-f]').forEach(b => { b.querySelector('span').textContent = n[b.getAttribute('data-vb-f')]; b.classList.toggle('vb-is-active', b.getAttribute('data-vb-f') === filter); });
    all.forEach(li => { li.hidden = (filter === 'active' && li.hasAttribute('data-vb-done')) || (filter === 'done' && !li.hasAttribute('data-vb-done')); });
    wrap.querySelector('.vb-tasks-clear').hidden = !done.length;
    const data = all.map(li => ({ text: li.querySelector('.vb-task-text').textContent, done: li.hasAttribute('data-vb-done'), due: li.getAttribute('data-vb-due') || null, priority: li.getAttribute('data-vb-priority') || null }));
    if (hidden) hidden.value = JSON.stringify(data);
    if (!silent) emit(el, 'change', { tasks: data });
  };
  wrap.querySelector('.vb-tasks-add').addEventListener('submit', e => {
    e.preventDefault();
    const inp = e.currentTarget.querySelector('input'), t = inp.value.trim(); if (!t) return;
    const li = document.createElement('li'); li.textContent = t; el.prepend(li); prep(li); li.classList.add('vb-is-new'); inp.value = ''; sync();
  });
  wrap.querySelector('.vb-tasks-filter').addEventListener('click', e => { const b = e.target.closest('[data-vb-f]'); if (b) { filter = b.getAttribute('data-vb-f'); sync(true); } if (e.target.closest('.vb-tasks-clear')) { items().filter(li => li.hasAttribute('data-vb-done')).forEach(li => li.remove()); sync(); } });
  el.addEventListener('change', e => { const li = e.target.closest('.vb-task'); if (!li || e.target.type !== 'checkbox') return; li.toggleAttribute('data-vb-done', e.target.checked); if (e.target.checked) { li.classList.remove('vb-is-ticked'); reflow(li); li.classList.add('vb-is-ticked'); } sync(); });
  el.addEventListener('click', e => { const del = e.target.closest('.vb-task-del'); if (!del) return; const li = del.closest('.vb-task'); li.classList.add('vb-is-leaving'); setTimeout(() => { li.remove(); sync(); }, 220); });
  el.addEventListener('dblclick', e => {
    const t = e.target.closest('.vb-task-text'); if (!t) return;
    t.contentEditable = 'true'; t.focus(); document.getSelection().selectAllChildren(t);
    const done = () => { t.contentEditable = 'false'; if (!t.textContent.trim()) t.closest('.vb-task').remove(); sync(); };
    t.addEventListener('blur', done, { once: true });
    t.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); t.blur(); } }, { once: false });
  });
  sortable(wrap, { item: '.vb-task', lists: '.vb-tasks', handle: '.vb-drag-handle', onDrop() { sync(); } });
  sync(true);
  return { el: wrap, add(t) { const li = document.createElement('li'); li.textContent = t; el.prepend(li); prep(li); sync(); }, get tasks() { return JSON.parse(hidden ? hidden.value : '[]'); } };
});

/* ----- timeline: <ol class="vb-timeline" data-vb-variant="..."><li data-vb-status="success" data-vb-time="09:24" data-vb-icon="check">…
   data-vb-variant default | icons | cards | alternate | compact | split | rail | glow | horizontal | log
   data-vb-anim    rise (default) | slide | pop | none -- items come in as they scroll into view, the rail draws itself down
   data-vb-density comfortable | compact;  <li data-vb-group="Today"> starts a dated group (a sticky header) ----- */
const tlIO = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vb-is-seen'); tlIO.unobserve(e.target); } }), { threshold: .15 }) : null;
VB.register('timeline', '.vb-timeline', el => {
  let k = 0;
  [...el.children].forEach(li => {
    if (li.hasAttribute('data-vb-group') && !li.querySelector('.vb-tl-mark')) { li.classList.add('vb-tl-group'); if (!li.textContent.trim()) li.textContent = li.getAttribute('data-vb-group'); if (tlIO && !reducedMotion()) tlIO.observe(li); else li.classList.add('vb-is-seen'); return; }
    li.classList.add('vb-tl-item');
    li.style.setProperty('--vb-i', k++);
    if (li.getAttribute('data-vb-status') === 'current') li.setAttribute('aria-current', 'true');
    if (!li.querySelector(':scope > .vb-tl-mark')) {
      const ic = li.getAttribute('data-vb-icon');
      li.insertAdjacentHTML('afterbegin', `<span class="vb-tl-mark" aria-hidden="true">${ic ? icon(ic) : ''}</span>`);
      if (li.getAttribute('data-vb-time') && !li.querySelector('.vb-tl-time')) li.insertAdjacentHTML('beforeend', `<time class="vb-tl-time">${escH(li.getAttribute('data-vb-time'))}</time>`);
      const body = document.createElement('div'); body.className = 'vb-tl-body';
      [...li.childNodes].filter(n => !(n.nodeType === 1 && (n.classList.contains('vb-tl-mark') || n.classList.contains('vb-tl-time')))).forEach(n => body.appendChild(n));
      li.querySelector('.vb-tl-mark').after(body);
    }
    if (tlIO && !reducedMotion() && el.getAttribute('data-vb-anim') !== 'none') tlIO.observe(li); else li.classList.add('vb-is-seen');
  });
  /* a horizontal timeline scrolls with the wheel too */
  if (variantOf(el) === 'horizontal') el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  return { el, add(html, status) { const li = document.createElement('li'); if (status) li.setAttribute('data-vb-status', status); li.innerHTML = html; el.prepend(li); VB.get(el, 'timeline'); li.classList.add('vb-tl-item', 'vb-is-new'); return li; } };
});

/* ----- agenda (one day): <div class="vb-agenda" data-vb-start="08:00" data-vb-end="18:00"><div class="vb-event" data-vb-from="09:00" data-vb-to="10:30">…
   overlapping events share the width; a "now" line; data-vb-variant timegrid (default) | list | cards
   data-vb-move: none (default) | time (time grid: drag an event to move it, its lower edge to change the end, in data-vb-step
   minutes, 15 by default) | order (list: drag to reorder and, sideways, to nest an event under the one above -- the
   ranking's drag engine). vb:change { event, from, to } / { order } ----- */
const hm = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
VB.register('agenda', '.vb-agenda', el => {
  const look = variantOf(el) || 'timegrid', moveMode = el.getAttribute('data-vb-move') || 'none';
  const from = hm(el.getAttribute('data-vb-start')) ?? 8 * 60, to = hm(el.getAttribute('data-vb-end')) ?? 18 * 60;
  const step = +el.getAttribute('data-vb-step') || 15;
  const all = () => [...el.querySelectorAll('.vb-event')];
  const stamp = ev => { const t = ev.querySelector(':scope > .vb-event-time'); const txt = `${ev.getAttribute('data-vb-from')} – ${ev.getAttribute('data-vb-to') || ''}`; if (t) t.textContent = txt; else ev.insertAdjacentHTML('afterbegin', `<time class="vb-event-time">${escH(txt)}</time>`); };
  all().forEach((ev, i) => { ev.style.setProperty('--vb-ev', ev.getAttribute('data-vb-color') || PALETTE[i % PALETTE.length]); ev.style.setProperty('--vb-i', i); stamp(ev); ev.tabIndex = 0; });
  el.addEventListener('click', e => { const ev = e.target.closest('.vb-event'); if (ev && !el.classList.contains('vb-is-sorting')) emit(el, 'select', { event: ev }); });
  if (look === 'list' || look === 'cards') {
    el.classList.add('vb-is-list');
    if (moveMode === 'order') {
      el.classList.add('vb-is-movable');
      const order = () => { const walk = list => [...list.children].filter(c => c.matches('.vb-event')).map(ev => ({ event: ev, children: walk(ev.querySelector(':scope > .vb-agenda-sub') || document.createElement('div')) })); return walk(el); };
      sortable(el, { item: '.vb-event', lists: () => [el, ...el.querySelectorAll('.vb-agenda-sub')], nest: 36, childList: 'div', childClass: 'vb-agenda-sub', childSel: '.vb-agenda-sub', onDrop: () => emit(el, 'change', { order: order() }) });
    }
    return { el };
  }
  el.style.setProperty('--vb-hours', (to - from) / 60);
  const grid = document.createElement('div'); grid.className = 'vb-agenda-grid';
  for (let t = Math.ceil(from / 60) * 60; t <= to; t += 60) grid.insertAdjacentHTML('beforeend', `<span class="vb-agenda-hour" style="--vb-t:${(t - from) / (to - from)}"><b>${hhmm(t)}</b></span>`);
  el.prepend(grid);
  /* lay out: columns for overlaps */
  const layout = () => {
    const evs = all().map(ev => ({ ev, a: hm(ev.getAttribute('data-vb-from')), b: hm(ev.getAttribute('data-vb-to')) })).filter(x => x.a !== null).map(x => ({ ...x, b: x.b ?? x.a + 30 })).sort((p, q) => p.a - q.a || q.b - p.b);
    const lanes = [];
    let cluster = [], clusterEnd = -1;
    const flush = () => { const n = Math.max(...cluster.map(c => c.lane)) + 1; cluster.forEach(c => { c.n = n; }); cluster = []; };
    evs.forEach(e => {
      if (e.a >= clusterEnd && cluster.length) { flush(); lanes.length = 0; }
      let lane = lanes.findIndex(end => end <= e.a); if (lane < 0) { lane = lanes.length; lanes.push(e.b); } else lanes[lane] = e.b;
      e.lane = lane; cluster.push(e); clusterEnd = Math.max(clusterEnd, e.b);
    });
    if (cluster.length) flush();
    evs.forEach(e => { const st = e.ev.style; st.setProperty('--vb-top', (e.a - from) / (to - from)); st.setProperty('--vb-h', (Math.max(e.b, e.a + 15) - e.a) / (to - from)); st.setProperty('--vb-lane', e.lane); st.setProperty('--vb-lanes', e.n); e.ev.classList.toggle('vb-is-short', (e.b - e.a) < 45); });
  };
  layout();
  const now = document.createElement('span'); now.className = 'vb-agenda-now'; el.appendChild(now);
  const tick = () => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); now.hidden = m < from || m > to || el.hasAttribute('data-vb-no-now'); now.style.setProperty('--vb-t', (m - from) / (to - from)); };
  tick(); setInterval(tick, 60000);
  /* move / resize in the time grid */
  if (moveMode === 'time') {
    el.classList.add('vb-is-movable');
    all().forEach(ev => { if (!ev.querySelector('.vb-event-grip')) ev.insertAdjacentHTML('beforeend', '<span class="vb-event-grip" aria-hidden="true"></span>'); });
    const perPx = () => (to - from) / el.querySelector('.vb-agenda-grid').getBoundingClientRect().height;
    pdrag(el, {
      selector: '.vb-event',
      start(e, ev) { return { ev, resize: !!e.target.closest('.vb-event-grip'), a: hm(ev.getAttribute('data-vb-from')), b: hm(ev.getAttribute('data-vb-to')) ?? hm(ev.getAttribute('data-vb-from')) + 30 }; },
      move(e, s, dx, dy) {
        const dm = Math.round(dy * perPx() / step) * step;
        let a = s.a, b = s.b;
        if (s.resize) b = clamp(s.b + dm, s.a + step, to); else { a = clamp(s.a + dm, from, to - (s.b - s.a)); b = a + (s.b - s.a); }
        s.ev.setAttribute('data-vb-from', hhmm(a)); s.ev.setAttribute('data-vb-to', hhmm(b)); stamp(s.ev);
        s.ev.classList.add('vb-is-moving'); el.classList.add('vb-is-sorting'); layout();
      },
      end(e, s, moved) { s.ev.classList.remove('vb-is-moving'); setTimeout(() => el.classList.remove('vb-is-sorting')); if (moved) { s.ev.classList.remove('vb-is-dropped'); reflow(s.ev); s.ev.classList.add('vb-is-dropped'); emit(el, 'change', { event: s.ev, from: s.ev.getAttribute('data-vb-from'), to: s.ev.getAttribute('data-vb-to') }); } }
    });
    /* keyboard: arrows move by a step, Shift + arrows change the end */
    el.addEventListener('keydown', e => {
      const ev = e.target.closest('.vb-event'); const d = { ArrowUp: -step, ArrowDown: step }[e.key]; if (!ev || !d) return;
      e.preventDefault();
      let a = hm(ev.getAttribute('data-vb-from')), b = hm(ev.getAttribute('data-vb-to')) ?? a + 30;
      if (e.shiftKey) b = clamp(b + d, a + step, to); else { const len = b - a; a = clamp(a + d, from, to - len); b = a + len; }
      ev.setAttribute('data-vb-from', hhmm(a)); ev.setAttribute('data-vb-to', hhmm(b)); stamp(ev); layout();
      emit(el, 'change', { event: ev, from: hhmm(a), to: hhmm(b) });
    });
  }
  return { el, layout };
});

/* ----- gantt: <div class="vb-gantt" data-vb-scale="day | week | month"><div class="vb-task-row" data-vb-start="2026-12-01" data-vb-end="2026-12-09"
   data-vb-progress="60" data-vb-id="a" data-vb-after="x">Design</div>… drag a bar to move it, its right edge to resize; vb:change ----- */
VB.register('gantt', '.vb-gantt', el => {
  const rows = [...el.querySelectorAll(':scope > .vb-task-row')];
  const scale = el.getAttribute('data-vb-scale') || 'day';
  const loc = localeOf(el);
  const tasks = rows.map((r, i) => ({ r, i, id: r.getAttribute('data-vb-id') || `t${i}`, name: r.textContent.trim(), s: dParse(r.getAttribute('data-vb-start')), e: dParse(r.getAttribute('data-vb-end') || r.getAttribute('data-vb-start')), p: +r.getAttribute('data-vb-progress') || 0, after: (r.getAttribute('data-vb-after') || '').split(',').filter(Boolean), group: r.hasAttribute('data-vb-group'), ms: r.hasAttribute('data-vb-milestone'), color: r.getAttribute('data-vb-color') })).filter(t => t.s);
  if (!tasks.length) return { el };
  const DAY = 864e5;
  let min = new Date(Math.min(...tasks.map(t => t.s))), max = new Date(Math.max(...tasks.map(t => t.e)));
  min = new Date(min.getFullYear(), min.getMonth(), min.getDate() - (scale === 'day' ? 2 : 7)); max = new Date(max.getFullYear(), max.getMonth(), max.getDate() + (scale === 'day' ? 3 : 10));
  const days = Math.round((max - min) / DAY);
  const colW = scale === 'day' ? 2.4 : scale === 'week' ? .8 : .28;   /* em per day */
  el.style.setProperty('--vb-day', `${colW}em`);
  el.style.setProperty('--vb-days', days);
  const head = [];
  if (scale === 'day') for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); head.push(`<span class="vb-gantt-tick${d.getDay() === 0 || d.getDay() === 6 ? ' vb-is-weekend' : ''}" style="--vb-x:${k}"><small>${d.toLocaleDateString(loc, { weekday: 'narrow' })}</small>${d.getDate()}</span>`); }
  else { for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); if (scale === 'week' ? d.getDay() === 1 : d.getDate() === 1) head.push(`<span class="vb-gantt-tick vb-is-wide" style="--vb-x:${k}">${scale === 'week' ? d.toLocaleDateString(loc, { month: 'short', day: 'numeric' }) : d.toLocaleDateString(loc, { month: 'short', year: '2-digit' })}</span>`); } }
  const months = []; for (let k = 0; k < days; k++) { const d = new Date(min.getTime() + k * DAY); if (k === 0 || d.getDate() === 1) months.push(`<span class="vb-gantt-month" style="--vb-x:${k}">${d.toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</span>`); }
  el.innerHTML = `<div class="vb-gantt-names"><div class="vb-gantt-corner">${escH(el.getAttribute('data-vb-label') || 'Task')}</div>${tasks.map(t => `<div class="vb-gantt-name${t.group ? ' vb-is-group' : ''}" data-vb-id="${escH(t.id)}">${escH(t.name)}</div>`).join('')}</div>
    <div class="vb-gantt-scroll"><div class="vb-gantt-chart"><div class="vb-gantt-head">${scale === 'day' ? `<div class="vb-gantt-months">${months.join('')}</div>` : ''}<div class="vb-gantt-ticks">${head.join('')}</div></div>
    <div class="vb-gantt-rows">${tasks.map(t => `<div class="vb-gantt-row"></div>`).join('')}<svg class="vb-gantt-links" aria-hidden="true"></svg><span class="vb-gantt-today"></span></div></div></div>`;
  const rowsBox = el.querySelector('.vb-gantt-rows'), links = el.querySelector('.vb-gantt-links');
  const dayOf = d => Math.round((d - min) / DAY);
  const bars = tasks.map((t, i) => {
    const b = document.createElement('div');
    b.className = `vb-gantt-bar${t.group ? ' vb-is-group' : ''}${t.ms ? ' vb-is-milestone' : ''}`; b.tabIndex = 0;
    b.setAttribute('role', 'img'); b.setAttribute('aria-label', `${t.name}: ${t.s.toLocaleDateString(loc)} – ${t.e.toLocaleDateString(loc)}, ${t.p}%`);
    if (t.color) b.style.setProperty('--vb-bar', t.color);
    b.innerHTML = t.ms ? '' : `<i class="vb-gantt-progress"></i><span>${escH(t.name)}</span>${t.group ? '' : '<b class="vb-gantt-resize" aria-hidden="true"></b>'}`;
    rowsBox.children[i].appendChild(b);
    t.bar = b; return b;
  });
  const place = () => {
    tasks.forEach((t, i) => { const x0 = dayOf(t.s), x1 = dayOf(t.e) + 1; t.bar.style.setProperty('--vb-x', x0); t.bar.style.setProperty('--vb-w', t.ms ? 0 : Math.max(1, x1 - x0)); t.bar.style.setProperty('--vb-p', t.p / 100); t.bar.style.setProperty('--vb-row', i); });
    const em = parseFloat(getComputedStyle(el).fontSize) || 16, dw = colW * em, rh = rowsBox.children[0].offsetHeight || 36;
    links.setAttribute('width', days * dw); links.setAttribute('height', tasks.length * rh);
    links.innerHTML = `<defs><marker id="vbgA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs>` + tasks.flatMap((t, i) => t.after.map(a => { const p = tasks.find(x => x.id === a); if (!p) return ''; const j = tasks.indexOf(p); const x1 = (dayOf(p.e) + 1) * dw, y1 = j * rh + rh / 2, x2 = dayOf(t.s) * dw, y2 = i * rh + rh / 2; const mx = Math.max(x1 + 10, x2 - 10); return `<path d="M${x1} ${y1}H${mx}V${y2}H${x2 - 2}" marker-end="url(#vbgA)"/>`; })).join('');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const td = el.querySelector('.vb-gantt-today'); td.hidden = today < min || today > max; td.style.setProperty('--vb-x', dayOf(today) + .5);
  };
  place();
  if (window.ResizeObserver) new ResizeObserver(() => place()).observe(rowsBox);   /* drawn while hidden (a tab): measure again when shown */
  /* drag to move / resize (snaps to days) */
  rowsBox.addEventListener('pointerdown', e => {
    const b = e.target.closest('.vb-gantt-bar'); if (!b || b.classList.contains('vb-is-group') || el.hasAttribute('data-vb-readonly')) return;
    const t = tasks.find(x => x.bar === b), resize = !!e.target.closest('.vb-gantt-resize');
    const em = parseFloat(getComputedStyle(el).fontSize) || 16, dw = colW * em, x0 = e.clientX, s0 = t.s, e0 = t.e;
    b.setPointerCapture(e.pointerId); b.classList.add('vb-is-dragging');
    const mv = ev => { const dd = Math.round((ev.clientX - x0) / dw); if (resize) t.e = new Date(Math.max(s0.getTime(), e0.getTime() + dd * DAY)); else { t.s = new Date(s0.getTime() + dd * DAY); t.e = new Date(e0.getTime() + dd * DAY); } place(); };
    const up = () => { b.releasePointerCapture(e.pointerId); b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.classList.remove('vb-is-dragging'); if (t.s.getTime() !== s0.getTime() || t.e.getTime() !== e0.getTime()) emit(el, 'change', { id: t.id, name: t.name, start: dIso(t.s), end: dIso(t.e) }); };
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up);
  });
  el.querySelector('.vb-gantt-scroll').scrollLeft = Math.max(0, (dayOf(new Date()) - 3) * colW * 16);
  return { el, get tasks() { return tasks.map(t => ({ id: t.id, name: t.name, start: dIso(t.s), end: dIso(t.e), progress: t.p })); } };
});

/* ----- filter bar: <div class="vb-filters" data-vb-count="128"><div class="vb-filter" data-vb-key="brand" data-vb-label="Brand" data-vb-type="multi | single | range"
   data-vb-options="Audi,BMW,Tesla" data-vb-min="0" data-vb-max="100000"></div>… vb:filter { filters } ----- */
VB.register('filters', '.vb-filters', el => {
  const defs = [...el.querySelectorAll(':scope > .vb-filter')];
  const st = {};
  const bar = document.createElement('div'); bar.className = 'vb-filters-bar';
  const chips = document.createElement('div'); chips.className = 'vb-filters-chips';
  defs.forEach(f => {
    const key = f.getAttribute('data-vb-key'), label = f.getAttribute('data-vb-label') || key, type = f.getAttribute('data-vb-type') || 'multi';
    const opts = (f.getAttribute('data-vb-options') || '').split(',').map(s => s.trim()).filter(Boolean);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'vb-filter-btn';
    btn.innerHTML = `<span>${escH(label)}</span><b class="vb-filter-n"></b><i class="vb-i">${VB.icon('chevron-down')}</i>`;
    const wrap = document.createElement('span'); wrap.className = 'vb-filter-wrap'; wrap.appendChild(btn);
    const panel = document.createElement('div'); panel.className = 'vb-picker-panel vb-filter-panel';
    if (type === 'range') {
      const lo = +f.getAttribute('data-vb-min') || 0, hi = +f.getAttribute('data-vb-max') || 100, step = +f.getAttribute('data-vb-step') || 1, fm = f.getAttribute('data-vb-format') || '';
      panel.innerHTML = `<h6>${escH(label)}</h6><div class="vb-range" data-vb-variant="fill"><input type="range" min="${lo}" max="${hi}" step="${step}" value="${lo}" aria-label="${escH(label)} from"><input type="range" min="${lo}" max="${hi}" step="${step}" value="${hi}" aria-label="${escH(label)} to"></div><p class="vb-filter-range"><span></span><span></span></p>`;
      const ins = panel.querySelectorAll('input');
      const sync = () => { const a = +ins[0].value, b = +ins[1].value; panel.querySelectorAll('.vb-filter-range span')[0].textContent = P.format(a, fm); panel.querySelectorAll('.vb-filter-range span')[1].textContent = P.format(b, fm); if (a === lo && b === hi) delete st[key]; else st[key] = { from: a, to: b, text: `${P.format(a, fm)} – ${P.format(b, fm)}` }; changed(); };
      ins.forEach(i => i.addEventListener('input', sync));
      f.__reset = () => { ins[0].value = lo; ins[1].value = hi; ins.forEach(i => i.dispatchEvent(new Event('input', { bubbles: true }))); };
      setTimeout(() => { panel.querySelectorAll('.vb-filter-range span')[0].textContent = P.format(lo, fm); panel.querySelectorAll('.vb-filter-range span')[1].textContent = P.format(hi, fm); });
    } else {
      panel.innerHTML = `<h6>${escH(label)}</h6>${opts.length > 7 ? `<input class="vb-filter-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}">` : ''}<div class="vb-filter-opts">${opts.map((o, i) => `<label class="vb-check vb-sm" data-vb-variant="${type === 'single' ? 'dot' : 'check'}"><input type="${type === 'single' ? 'radio' : 'checkbox'}" name="${uid('flt')}-${key}" value="${escH(o)}"> <span class="vb-check-label">${escH(o)}</span></label>`).join('')}</div>`;
      panel.querySelectorAll('.vb-filter-opts input[type="radio"]').forEach(r => { r.name = `flt-${key}`; });
      panel.addEventListener('change', () => { const v = [...panel.querySelectorAll('input:checked')].map(i => i.value); if (v.length) st[key] = { values: v, text: v.join(', ') }; else delete st[key]; changed(); });
      const s = panel.querySelector('.vb-filter-search'); if (s) s.addEventListener('input', () => { const q = s.value.toLowerCase(); panel.querySelectorAll('.vb-filter-opts label').forEach(l => { l.hidden = !l.textContent.toLowerCase().includes(q); }); });
      f.__reset = () => { panel.querySelectorAll('input:checked').forEach(i => { i.checked = false; }); delete st[key]; };
    }
    const fp = floatPanel(wrap, panel, { focus: () => btn.focus(), onOpen() { VB.init(panel); } });
    btn.addEventListener('click', () => fp.toggle());
    f.__btn = btn; f.__label = label; f.__key = key;
    bar.appendChild(wrap);
  });
  const countEl = document.createElement('span'); countEl.className = 'vb-filters-count';
  const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'vb-filters-clear'; clear.textContent = T('clearAll');
  clear.addEventListener('click', () => { defs.forEach(f => f.__reset && f.__reset()); Object.keys(st).forEach(k => delete st[k]); changed(); });
  bar.append(countEl, clear);
  el.prepend(bar); el.appendChild(chips);
  function changed() {
    defs.forEach(f => { const v = st[f.__key]; f.__btn.classList.toggle('vb-is-on', !!v); f.__btn.querySelector('.vb-filter-n').textContent = v ? (v.values ? v.values.length : '1') : ''; });
    chips.innerHTML = Object.entries(st).map(([k, v]) => `<span class="vb-chip vb-sm" data-vb-variant="soft" data-vb-key="${escH(k)}"><b>${escH(defs.find(f => f.__key === k).__label)}:</b>&nbsp;${escH(v.text)}<button type="button" class="vb-chip-close" aria-label="${T('remove')}"></button></span>`).join('');
    clear.hidden = !Object.keys(st).length;
    const n = el.getAttribute('data-vb-count'); countEl.textContent = n ? `${n} ${T('results')}` : '';
    emit(el, 'filter', { filters: JSON.parse(JSON.stringify(st)) });
  }
  chips.addEventListener('click', e => { const x = e.target.closest('.vb-chip-close'); if (!x) return; e.stopPropagation(); const k = x.closest('[data-vb-key]').getAttribute('data-vb-key'); const f = defs.find(d => d.__key === k); if (f && f.__reset) f.__reset(); delete st[k]; changed(); }, true);
  changed();
  return { el, get filters() { return JSON.parse(JSON.stringify(st)); }, count(n) { el.setAttribute('data-vb-count', n); countEl.textContent = `${n} ${T('results')}`; } };
});

/* ----- inbox: <div class="vb-inbox" data-vb-variant="split | list | compact"><article class="vb-mail" data-vb-from="Ada" data-vb-time="09:24" data-vb-unread data-vb-starred
   data-vb-labels="Work"><h5>Subject</h5><p>Body…</p></article>… click opens it in the reading pane ----- */
VB.register('inbox', '.vb-inbox', el => {
  const mails = [...el.querySelectorAll(':scope > .vb-mail')];
  const list = document.createElement('div'); list.className = 'vb-inbox-list'; list.setAttribute('role', 'list');
  const pane = document.createElement('div'); pane.className = 'vb-inbox-pane'; pane.innerHTML = `<div class="vb-inbox-empty">${icon('inbox')}<p>Select a message</p></div>`;
  const tools = document.createElement('div'); tools.className = 'vb-inbox-tools';
  tools.innerHTML = `<label class="vb-check vb-sm" data-vb-variant="check"><input type="checkbox" aria-label="Select all"> <span class="vb-check-label"></span></label><button type="button" data-vb-act="archive" aria-label="Archive" data-vb-tooltip="Archive">${icon('archive')}</button><button type="button" data-vb-act="delete" aria-label="Delete" data-vb-tooltip="Delete">${icon('trash')}</button><button type="button" data-vb-act="read" aria-label="Mark read" data-vb-tooltip="Mark as read">${icon('mail')}</button><span class="vb-inbox-count"></span>`;
  mails.forEach((m, i) => {
    const from = m.getAttribute('data-vb-from') || '', subj = (m.querySelector('h5, h4') || {}).textContent || '', body = m.querySelector('p, div');
    const labels = (m.getAttribute('data-vb-labels') || '').split(',').filter(Boolean);
    const row = document.createElement('div');
    row.className = 'vb-inbox-row'; row.tabIndex = 0; row.setAttribute('role', 'listitem');
    row.toggleAttribute('data-vb-unread', m.hasAttribute('data-vb-unread'));
    row.innerHTML = `<label class="vb-check vb-sm" data-vb-variant="check"><input type="checkbox" aria-label="Select"> <span class="vb-check-label"></span></label><button type="button" class="vb-inbox-star${m.hasAttribute('data-vb-starred') ? ' vb-is-on' : ''}" aria-label="Star">${icon('star2')}</button><span class="vb-avatar vb-sm" data-vb-name="${escH(from)}"></span><div class="vb-inbox-sum"><b>${escH(from)}</b><span class="vb-inbox-subj">${escH(subj)}</span><span class="vb-inbox-pre">${escH(body ? body.textContent.trim().slice(0, 140) : '')}</span>${labels.map(l => `<em class="vb-inbox-label">${escH(l)}</em>`).join('')}</div><time>${escH(m.getAttribute('data-vb-time') || '')}</time>`;
    row.__mail = m; row.style.setProperty('--vb-i', i);
    list.appendChild(row);
  });
  const head = document.createElement('div'); head.className = 'vb-inbox-side'; head.append(tools, list);
  el.append(head, pane);
  const open = row => {
    list.querySelectorAll('.vb-is-active').forEach(r => r.classList.remove('vb-is-active'));
    row.classList.add('vb-is-active'); row.removeAttribute('data-vb-unread');
    const m = row.__mail;
    pane.innerHTML = `<button type="button" class="vb-inbox-back" aria-label="Back">${icon('arrow-left')}</button><header><h3></h3><div class="vb-inbox-from"><span class="vb-avatar" data-vb-name="${escH(m.getAttribute('data-vb-from') || '')}"></span><div><b>${escH(m.getAttribute('data-vb-from') || '')}</b><small>${escH(m.getAttribute('data-vb-email') || '')}</small></div><time>${escH(m.getAttribute('data-vb-time') || '')}</time></div></header><div class="vb-inbox-body"></div>`;
    pane.querySelector('h3').textContent = (m.querySelector('h5, h4') || {}).textContent || '';
    const body = pane.querySelector('.vb-inbox-body');
    [...m.children].filter(c => !/^H[45]$/.test(c.tagName)).forEach(c => body.appendChild(c.cloneNode(true)));
    el.classList.add('vb-is-reading');
    VB.init(pane); count();
    emit(el, 'open', { mail: m });
  };
  pane.addEventListener('click', e => { if (e.target.closest('.vb-inbox-back')) el.classList.remove('vb-is-reading'); });
  list.addEventListener('click', e => {
    if (e.target.closest('label, input')) return;
    const star = e.target.closest('.vb-inbox-star'); if (star) { star.classList.toggle('vb-is-on'); star.classList.remove('vb-is-pop'); reflow(star); star.classList.add('vb-is-pop'); emit(el, 'star', { mail: star.closest('.vb-inbox-row').__mail, on: star.classList.contains('vb-is-on') }); return; }
    const row = e.target.closest('.vb-inbox-row'); if (row) open(row);
  });
  list.addEventListener('keydown', e => { const row = e.target.closest('.vb-inbox-row'); if (!row) return; if (e.key === 'Enter') open(row); const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (d && row[d]) { e.preventDefault(); row[d].focus(); } });
  const selected = () => [...list.querySelectorAll('.vb-inbox-row')].filter(r => r.querySelector('input').checked);
  tools.addEventListener('change', e => { if (e.target.closest('.vb-inbox-tools > label')) list.querySelectorAll('.vb-inbox-row input').forEach(i => { i.checked = e.target.checked; }); count(); });
  list.addEventListener('change', count);
  tools.addEventListener('click', e => {
    const b = e.target.closest('[data-vb-act]'); if (!b) return;
    const act = b.getAttribute('data-vb-act'), rows = selected();
    if (act === 'read') rows.forEach(r => r.removeAttribute('data-vb-unread'));
    else rows.forEach(r => { r.classList.add('vb-is-leaving'); setTimeout(() => { r.remove(); count(); }, 260); });
    emit(el, act, { mails: rows.map(r => r.__mail) });
    count();
  });
  function count() { const s = selected().length, u = list.querySelectorAll('[data-vb-unread]').length; tools.querySelector('.vb-inbox-count').textContent = s ? `${s} selected` : `${u} unread`; el.classList.toggle('vb-has-selection', !!s); }
  mails.forEach(m => { m.hidden = true; });
  count();
  if (variantOf(el) !== 'list' && innerWidth > 900 && list.firstElementChild && el.hasAttribute('data-vb-open-first')) open(list.firstElementChild);
  return { el, open: i => open(list.children[i]) };
});

/* ----- KPI: <div class="vb-kpi" data-vb-value="12480" data-vb-format="currency:USD" data-vb-trend="+12.5" data-vb-spark="3,4,6,5,8">Revenue</div>
   data-vb-variant plain | card (default) | bordered | gradient | split; .vb-kpis = a responsive row of them ----- */
VB.register('kpi', '.vb-kpi', el => {
  const label = el.getAttribute('data-vb-label') || el.textContent.trim();
  const v = +el.getAttribute('data-vb-value'), fmt = el.getAttribute('data-vb-format') || '';
  const trend = el.getAttribute('data-vb-trend'), spark = el.getAttribute('data-vb-spark'), ic = el.getAttribute('data-vb-icon');
  const up = trend && !trend.trim().startsWith('-'), good = el.hasAttribute('data-vb-lower-better') ? !up : up;
  el.innerHTML = `<div class="vb-kpi-top">${ic ? `<span class="vb-kpi-icon">${icon(ic)}</span>` : ''}<span class="vb-kpi-label">${escH(label)}</span>${trend ? `<span class="vb-trend ${good ? 'vb-is-good' : 'vb-is-bad'}">${icon(up ? 'arrow-up' : 'arrow-down')}${escH(trend.replace(/^[+-]/, ''))}%</span>` : ''}</div><div class="vb-kpi-value">${isNaN(v) ? escH(el.getAttribute('data-vb-value') || '') : ''}</div>${el.getAttribute('data-vb-sub') ? `<div class="vb-kpi-sub">${escH(el.getAttribute('data-vb-sub'))}</div>` : ''}${spark ? `<span class="vb-spark${good ? '' : ' vb-danger'}" data-vb-variant="area" data-vb-values="${escH(spark)}"></span>` : ''}`;
  if (!isNaN(v)) P.countUp(el.querySelector('.vb-kpi-value'), v, fmt);
  return { el, set(n) { P.countUp(el.querySelector('.vb-kpi-value'), n, fmt, 600); } };
});
/* trend chip: <span class="vb-trend" data-vb-value="-3.2"></span> */
VB.register('trend', '.vb-trend[data-vb-value]', el => {
  const t = el.getAttribute('data-vb-value'), up = !t.trim().startsWith('-');
  el.classList.add(up !== el.hasAttribute('data-vb-lower-better') ? 'vb-is-good' : 'vb-is-bad');
  el.innerHTML = `${icon(up ? 'arrow-up' : 'arrow-down')}${escH(t.replace(/^[+-]/, ''))}%`;
  return { el };
});
/* number that counts up into view: <span class="vb-count" data-vb-value="12500" data-vb-format="compact"></span> */
VB.register('count', '.vb-count[data-vb-value]', el => { P.countUp(el, +el.getAttribute('data-vb-value'), el.getAttribute('data-vb-format') || ''); return { el }; });

/* ----- empty state: <div class="vb-empty" data-vb-icon="inbox" data-vb-variant="simple | illustrated | dashed | card"><h4>…</h4><p>…</p><button…></div> ----- */
VB.register('empty', '.vb-empty', el => {
  if (!el.querySelector('.vb-empty-art')) {
    const ic = el.getAttribute('data-vb-icon') || 'inbox';
    el.insertAdjacentHTML('afterbegin', `<div class="vb-empty-art" aria-hidden="true">${variantOf(el) === 'illustrated' ? `<svg viewBox="0 0 160 110"><ellipse cx="80" cy="100" rx="58" ry="7" class="vb-empty-shadow"/><rect x="34" y="22" width="92" height="66" rx="12" class="vb-empty-card"/><rect x="46" y="36" width="42" height="7" rx="3.5" class="vb-empty-line"/><rect x="46" y="50" width="68" height="6" rx="3" class="vb-empty-line vb-is-light"/><rect x="46" y="62" width="54" height="6" rx="3" class="vb-empty-line vb-is-light"/><circle cx="118" cy="26" r="14" class="vb-empty-badge"/><path d="M112 26h12M118 20v12" class="vb-empty-plus"/></svg>` : icon(ic)}</div>`);
  }
  return { el };
});

// ---- 05-commerce-media.js ----
/* ==========================================================================
   Commerce and media: product card, item card group (selectable cards), shopping cart (+ fly-to-cart, cart badge),
   music player (playlist, equaliser bars), reactions
   ========================================================================== */

/* ----- product card: <article class="vb-product" data-vb-variant="classic | minimal | overlay | horizontal | glass"
   data-vb-price="129" data-vb-old-price="159" data-vb-currency="EUR" data-vb-badge="-20%" data-vb-rating="4.5" data-vb-swatches="#111,#2563eb"
   data-vb-id="sku1"><img src="a.jpg" alt=""><img src="b.jpg" alt=""><h5>Name</h5><p>Text</p></article>  vb:add { id, name, price } ----- */
VB.register('product', '.vb-product', el => {
  const imgs = [...el.querySelectorAll(':scope > img')];
  const name = (el.querySelector('h4, h5, h3') || {}).textContent || '';
  const cur = el.getAttribute('data-vb-currency') || 'USD';
  const price = +el.getAttribute('data-vb-price'), old = +el.getAttribute('data-vb-old-price');
  const media = document.createElement('div'); media.className = 'vb-product-media';
  imgs.forEach((im, i) => { im.classList.add('vb-product-img'); if (i) im.classList.add('vb-is-alt'); im.loading = 'lazy'; media.appendChild(im); });
  if (el.getAttribute('data-vb-badge')) media.insertAdjacentHTML('beforeend', `<span class="vb-product-badge">${escH(el.getAttribute('data-vb-badge'))}</span>`);
  media.insertAdjacentHTML('beforeend', `<button type="button" class="vb-product-like" aria-label="Save" aria-pressed="false">${icon('heart')}</button>`);
  el.prepend(media);
  const info = document.createElement('div'); info.className = 'vb-product-info';
  [...el.children].filter(c => c !== media).forEach(c => info.appendChild(c));
  const sw = (el.getAttribute('data-vb-swatches') || '').split(',').map(s => s.trim()).filter(Boolean);
  if (el.getAttribute('data-vb-rating')) info.insertAdjacentHTML('beforeend', `<div class="vb-product-rating"><span class="vb-rating vb-warning vb-sm" data-vb-variant="stars" data-vb-value="${escH(el.getAttribute('data-vb-rating'))}" data-vb-precision="0.1" data-vb-readonly></span><small>${escH(el.getAttribute('data-vb-reviews') || '')}</small></div>`);
  if (sw.length) info.insertAdjacentHTML('beforeend', `<div class="vb-product-swatches" role="radiogroup" aria-label="Colour">${sw.map((c, i) => `<button type="button" role="radio" aria-checked="${!i}" aria-label="${escH(c)}" style="--vb-sw:${escH(c)}"${i ? '' : ' class="vb-is-active"'}></button>`).join('')}</div>`);
  if (!isNaN(price)) info.insertAdjacentHTML('beforeend', `<div class="vb-product-price"><b>${escH(P.format(price, `currency:${cur}`))}</b>${old ? `<s>${escH(P.format(old, `currency:${cur}`))}</s>` : ''}</div>`);
  if (!el.hasAttribute('data-vb-no-cart')) info.insertAdjacentHTML('beforeend', `<button type="button" class="vb-btn vb-sm vb-product-add" data-vb-variant="slide" data-vb-shape="pill">${icon('cart')}<span>${T('addToCart')}</span></button>`);
  el.appendChild(info);
  el.addEventListener('click', e => {
    const like = e.target.closest('.vb-product-like');
    if (like) { const on = like.getAttribute('aria-pressed') !== 'true'; like.setAttribute('aria-pressed', on); like.classList.remove('vb-is-pop'); reflow(like); like.classList.add('vb-is-pop'); emit(el, 'like', { id: el.getAttribute('data-vb-id'), on }); return; }
    const s = e.target.closest('.vb-product-swatches button');
    if (s) { s.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('vb-is-active', b === s); b.setAttribute('aria-checked', b === s); }); emit(el, 'swatch', { color: s.getAttribute('aria-label') }); return; }
    const add = e.target.closest('.vb-product-add');
    if (add) {
      const item = { id: el.getAttribute('data-vb-id') || name, name, price, currency: cur, image: imgs[0] ? imgs[0].currentSrc || imgs[0].src : '', variant: (el.querySelector('.vb-product-swatches .vb-is-active') || {}).ariaLabel || '' };
      flyToCart(imgs[0] || add);
      add.classList.add('vb-is-done'); add.querySelector('span').textContent = T('added');
      setTimeout(() => { add.classList.remove('vb-is-done'); add.querySelector('span').textContent = T('addToCart'); }, 1400);
      emit(el, 'add', item);
      const target = el.getAttribute('data-vb-cart') ? findIn(el, el.getAttribute('data-vb-cart')) : document.querySelector('.vb-cart');
      const cart = target && VB.get(target, 'cart');
      if (cart) cart.add(item);
    }
  });
  return { el };
});
/* a picture that flies into the cart badge ([data-vb-cart-badge]) */
function flyToCart(from) {
  const to = document.querySelector('[data-vb-cart-badge]');
  if (!to || reducedMotion()) { if (to) bump(to); return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const dot = document.createElement(from.tagName === 'IMG' ? 'img' : 'span');
  dot.className = 'vb-fly'; if (from.tagName === 'IMG') dot.src = from.currentSrc || from.src;
  dot.style.left = `${a.left + a.width / 2 - 24}px`; dot.style.top = `${a.top + a.height / 2 - 24}px`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * .6}px, ${dy - 80}px) scale(.7)`, opacity: 1, offset: .55 }, { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: .4 }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { dot.remove(); bump(to); };
}
function bump(badge) { badge.classList.remove('vb-is-bump'); reflow(badge); badge.classList.add('vb-is-bump'); }
P.flyToCart = flyToCart;

/* ----- item card group: selectable cards (radio = one, checkbox = several) with a title, text and a value.
   <div class="vb-items" data-vb-variant="list | grid | tiles | inline"><label class="vb-item"><input type="radio" name="plan"> <b>…</b><small>…</small><em>$9</em></label> ----- */
VB.register('items', '.vb-items', el => {
  el.querySelectorAll(':scope > .vb-item').forEach((it, i) => {
    it.style.setProperty('--vb-i', i);
    const inp = it.querySelector('input');
    if (inp && !it.querySelector('.vb-item-mark')) { inp.classList.add('vb-item-input'); it.insertAdjacentHTML('beforeend', `<span class="vb-item-mark" aria-hidden="true">${icon('check')}</span>`); }
    if (it.getAttribute('data-vb-icon') && !it.querySelector('.vb-item-icon')) it.insertAdjacentHTML('afterbegin', `<span class="vb-item-icon">${icon(it.getAttribute('data-vb-icon'))}</span>`);
  });
  el.addEventListener('change', () => emit(el, 'change', { values: [...el.querySelectorAll('input:checked')].map(i => i.value) }));
  return { el };
});

/* ----- shopping cart: <div class="vb-cart" data-vb-currency="EUR" data-vb-shipping="4.9" data-vb-free-over="50" data-vb-tax="0.2"
   data-vb-variant="panel | drawer-like | compact"><div class="vb-cart-item" data-vb-id="a" data-vb-price="20" data-vb-qty="2"
   data-vb-image="a.jpg">Name<small>Blue, M</small></div>… vb:change { items, total }, VB.get(cart, 'cart').add({...}) ----- */
VB.register('cart', '.vb-cart', el => {
  const cur = el.getAttribute('data-vb-currency') || 'USD', money = v => P.format(v, `currency:${cur}`);
  const items = [...el.querySelectorAll(':scope > .vb-cart-item')].map(it => ({ id: it.getAttribute('data-vb-id') || it.textContent.trim(), name: it.childNodes[0] ? it.childNodes[0].textContent.trim() : '', sub: (it.querySelector('small') || {}).textContent || '', price: +it.getAttribute('data-vb-price') || 0, qty: +it.getAttribute('data-vb-qty') || 1, image: it.getAttribute('data-vb-image') || '' }));
  let promo = 0;
  el.innerHTML = `<div class="vb-cart-list" role="list"></div><div class="vb-cart-empty"><span class="vb-cart-empty-icon">${icon('cart')}</span><p>Your cart is empty</p></div><div class="vb-cart-sum"><form class="vb-cart-promo"><input placeholder="${T('promo')}" aria-label="${T('promo')}"><button type="submit" class="vb-btn vb-sm" data-vb-fill="soft">${T('apply')}</button></form><dl><dt>${T('subtotal')}</dt><dd data-k="sub"></dd><dt class="vb-cart-disc-row">Discount</dt><dd data-k="disc" class="vb-cart-disc-row"></dd><dt>${T('shipping')}</dt><dd data-k="ship"></dd>${el.getAttribute('data-vb-tax') ? `<dt>${T('tax')}</dt><dd data-k="tax"></dd>` : ''}<dt class="vb-cart-total">${T('total')}</dt><dd data-k="total" class="vb-cart-total"></dd></dl><div class="vb-cart-free"><span><i></i></span><small></small></div><button type="button" class="vb-btn vb-cart-checkout" data-vb-variant="shine" data-vb-shape="pill">${T('checkout')}<span class="vb-btn-part">${icon('arrow-right')}</span></button></div>`;
  const list = el.querySelector('.vb-cart-list');
  const row = it => `<div class="vb-cart-row" role="listitem" data-vb-id="${escH(it.id)}">${it.image ? `<img src="${escH(it.image)}" alt="">` : `<span class="vb-cart-noimg">${icon('shop')}</span>`}<div class="vb-cart-name"><b>${escH(it.name)}</b>${it.sub ? `<small>${escH(it.sub)}</small>` : ''}<span class="vb-cart-unit">${escH(money(it.price))}</span></div><div class="vb-number vb-sm" data-vb-variant="pill"><input class="vb-number-input" type="number" min="0" max="99" value="${it.qty}" aria-label="Quantity of ${escH(it.name)}"></div><b class="vb-cart-line">${escH(money(it.price * it.qty))}</b><button type="button" class="vb-cart-del" aria-label="${T('remove')} ${escH(it.name)}">${icon('trash')}</button></div>`;
  const render = () => { list.innerHTML = items.map(row).join(''); VB.init(list); totals(); };
  const totals = silent => {
    const sub = items.reduce((s, i) => s + i.price * i.qty, 0), n = items.reduce((s, i) => s + i.qty, 0);
    const freeOver = +el.getAttribute('data-vb-free-over') || 0, shipBase = +el.getAttribute('data-vb-shipping') || 0;
    const disc = sub * promo, ship = !n || (freeOver && sub - disc >= freeOver) ? 0 : shipBase, tax = (sub - disc) * (+el.getAttribute('data-vb-tax') || 0);
    const total = sub - disc + ship + tax;
    const set = (k, v) => { const d = el.querySelector(`[data-k="${k}"]`); if (d) d.textContent = v; };
    set('sub', money(sub)); set('disc', `−${money(disc)}`); set('ship', ship ? money(ship) : T('free')); set('tax', money(tax)); set('total', money(total));
    el.querySelectorAll('.vb-cart-disc-row').forEach(x => { x.hidden = !promo; });
    const free = el.querySelector('.vb-cart-free');
    free.hidden = !freeOver || !n;
    if (freeOver) { free.style.setProperty('--vb-p', Math.min(1, (sub - disc) / freeOver)); free.querySelector('small').textContent = sub - disc >= freeOver ? 'Free shipping unlocked' : `${money(freeOver - (sub - disc))} more for free shipping`; }
    el.classList.toggle('vb-is-empty', !n);
    document.querySelectorAll('[data-vb-cart-badge]').forEach(b => { b.setAttribute('data-vb-count', n); b.style.setProperty('--vb-n', `"${n}"`); });
    items.forEach(it => { const r = list.querySelector(`[data-vb-id="${CSS.escape(it.id)}"] .vb-cart-line`); if (r) r.textContent = money(it.price * it.qty); });
    if (!silent) emit(el, 'change', { items: items.map(i => ({ ...i })), count: n, subtotal: sub, total });
  };
  list.addEventListener('input', e => {
    const r = e.target.closest('.vb-cart-row'); if (!r || !e.target.matches('input')) return;
    const it = items.find(i => i.id === r.getAttribute('data-vb-id')); it.qty = Math.max(0, +e.target.value || 0);
    if (!it.qty) { remove(r, it); return; }
    totals();
  });
  const remove = (r, it) => { r.classList.add('vb-is-leaving'); setTimeout(() => { items.splice(items.indexOf(it), 1); r.remove(); totals(); }, 250); };
  list.addEventListener('click', e => { const d = e.target.closest('.vb-cart-del'); if (!d) return; const r = d.closest('.vb-cart-row'); remove(r, items.find(i => i.id === r.getAttribute('data-vb-id'))); });
  el.querySelector('.vb-cart-promo').addEventListener('submit', e => {
    e.preventDefault();
    const inp = e.currentTarget.querySelector('input'), code = inp.value.trim().toUpperCase();
    const codes = Object.fromEntries((el.getAttribute('data-vb-codes') || 'WELCOME10:10').split(',').map(c => c.split(':')).map(([k, v]) => [k.trim().toUpperCase(), +v / 100]));
    if (codes[code] !== undefined) { promo = codes[code]; inp.classList.remove('vb-is-bad'); inp.classList.add('vb-is-good'); emit(el, 'promo', { code, ok: true }); } else { inp.classList.remove('vb-is-good'); inp.classList.remove('vb-is-bad'); reflow(inp); inp.classList.add('vb-is-bad'); emit(el, 'promo', { code, ok: false }); }
    totals();
  });
  el.querySelector('.vb-cart-checkout').addEventListener('click', () => emit(el, 'checkout', { items: items.map(i => ({ ...i })) }));
  render();
  return {
    el,
    add(item) {
      const f = items.find(i => i.id === item.id && (i.sub || '') === (item.variant || item.sub || ''));
      if (f) f.qty += item.qty || 1; else items.push({ id: item.id, name: item.name, sub: item.variant || item.sub || '', price: +item.price || 0, qty: item.qty || 1, image: item.image || '' });
      render();
      const r = list.querySelector(`[data-vb-id="${CSS.escape(item.id)}"]`); if (r) { r.classList.add('vb-is-added'); setTimeout(() => r.classList.remove('vb-is-added'), 900); }
    },
    get items() { return items.map(i => ({ ...i })); }
  };
});

/* ----- music player: <div class="vb-player" data-vb-variant="card | bar | full | vinyl | glass"><div class="vb-track" data-vb-src="a.mp3"
   data-vb-artist="Artist" data-vb-cover="cover.jpg" data-vb-duration="3:12">Title</div>… ----- */
VB.register('player', '.vb-player', el => {
  const tracks = [...el.querySelectorAll(':scope > .vb-track')].map(t => ({ src: t.getAttribute('data-vb-src'), title: t.textContent.trim(), artist: t.getAttribute('data-vb-artist') || '', cover: t.getAttribute('data-vb-cover') || '', dur: t.getAttribute('data-vb-duration') || '' }));
  if (!tracks.length) return { el };
  const look = variantOf(el) || 'card';
  const audio = new Audio(); audio.preload = 'metadata';
  let i = 0, shuffle = false, repeat = false;
  el.innerHTML = `<div class="vb-player-art"><img alt=""><span class="vb-player-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
    <div class="vb-player-main"><div class="vb-player-meta"><b class="vb-player-title"></b><span class="vb-player-artist"></span></div>
    <div class="vb-player-seek"><span class="vb-player-cur">0:00</span><div class="vb-player-bar" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div><span class="vb-player-dur">0:00</span></div>
    <div class="vb-player-ctrls"><button type="button" data-vb-act="shuffle" aria-label="${T('shuffle')}" aria-pressed="false">${icon('shuffle')}</button><button type="button" data-vb-act="prev" aria-label="${T('previous')}">${icon('back')}</button><button type="button" class="vb-player-play" data-vb-act="play" aria-label="${T('play')}">${icon('play')}</button><button type="button" data-vb-act="next" aria-label="${T('next')}">${icon('skip')}</button><button type="button" data-vb-act="repeat" aria-label="${T('repeat')}" aria-pressed="false">${icon('repeat')}</button></div>
    <div class="vb-player-vol">${icon('volume')}<div class="vb-range vb-sm" data-vb-variant="fill"><input type="range" min="0" max="100" value="80" aria-label="${T('volume')}"></div></div></div>
    <ol class="vb-player-list">${tracks.map((t, k) => `<li><button type="button" data-vb-to="${k}"><span class="vb-player-n">${k + 1}</span><span class="vb-player-eq vb-is-mini" aria-hidden="true"><i></i><i></i><i></i></span><span class="vb-player-t"><b>${escH(t.title)}</b><small>${escH(t.artist)}</small></span><time>${escH(t.dur)}</time></button></li>`).join('')}</ol>`;
  const $p = s => el.querySelector(s);
  const bar = $p('.vb-player-bar');
  const load = (k, play) => {
    i = (k + tracks.length) % tracks.length;
    const t = tracks[i];
    audio.src = t.src || ''; $p('.vb-player-title').textContent = t.title; $p('.vb-player-artist').textContent = t.artist;
    const img = $p('.vb-player-art img'); if (t.cover) { img.src = t.cover; img.hidden = false; } else img.hidden = true;
    el.querySelectorAll('[data-vb-to]').forEach((b, k2) => b.classList.toggle('vb-is-active', k2 === i));
    $p('.vb-player-art').classList.remove('vb-is-swap'); reflow($p('.vb-player-art')); $p('.vb-player-art').classList.add('vb-is-swap');
    if (play) audio.play().catch(() => {});
    emit(el, 'track', { index: i, track: t });
  };
  const tsec = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  const sync = () => { const p = audio.duration ? audio.currentTime / audio.duration : 0; el.style.setProperty('--vb-p', p); bar.setAttribute('aria-valuenow', Math.round(p * 100)); $p('.vb-player-cur').textContent = tsec(audio.currentTime); $p('.vb-player-dur').textContent = audio.duration ? tsec(audio.duration) : (tracks[i].dur || '0:00'); };
  audio.addEventListener('timeupdate', sync); audio.addEventListener('loadedmetadata', sync);
  audio.addEventListener('play', () => { el.classList.add('vb-is-playing'); $p('.vb-player-play').innerHTML = icon('pause'); $p('.vb-player-play').setAttribute('aria-label', T('pause')); });
  audio.addEventListener('pause', () => { el.classList.remove('vb-is-playing'); $p('.vb-player-play').innerHTML = icon('play'); $p('.vb-player-play').setAttribute('aria-label', T('play')); });
  audio.addEventListener('ended', () => { if (repeat) { audio.currentTime = 0; audio.play(); } else next(true); });
  const next = auto => load(shuffle ? Math.floor(Math.random() * tracks.length) : i + 1, auto || !audio.paused);
  el.addEventListener('click', e => {
    const to = e.target.closest('[data-vb-to]'); if (to) { load(+to.getAttribute('data-vb-to'), true); return; }
    const b = e.target.closest('[data-vb-act]'); if (!b) return;
    const a = b.getAttribute('data-vb-act');
    if (a === 'play') { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
    if (a === 'next') next(false);
    if (a === 'prev') { if (audio.currentTime > 3) audio.currentTime = 0; else load(i - 1, !audio.paused); }
    if (a === 'shuffle') { shuffle = !shuffle; b.setAttribute('aria-pressed', shuffle); }
    if (a === 'repeat') { repeat = !repeat; b.setAttribute('aria-pressed', repeat); }
  });
  dragArea(bar, (x, y, ev, end) => { if (!end && audio.duration) { audio.currentTime = x * audio.duration; sync(); } });
  bar.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (d && audio.duration) { e.preventDefault(); audio.currentTime += d; } });
  const vol = el.querySelector('.vb-player-vol input');
  vol.addEventListener('input', () => { audio.volume = vol.value / 100; });
  audio.volume = .8;
  load(0, false);
  if (look === 'bar') el.querySelector('.vb-player-list').hidden = true;
  return { el, audio, play: () => audio.play(), pause: () => audio.pause(), next: () => next(false), load: k => load(k, true) };
});

/* ----- reactions: <div class="vb-reactions" data-vb-reactions="👍:12,❤️:4,🎉:2" data-vb-mine="❤️"></div> click to toggle, + to add ----- */
VB.register('reactions', '.vb-reactions', el => {
  const st = new Map((el.getAttribute('data-vb-reactions') || '').split(',').map(s => s.split(':')).filter(p => p[0]).map(([e, n]) => [e.trim(), +n || 0]));
  const mine = new Set((el.getAttribute('data-vb-mine') || '').split(',').map(s => s.trim()).filter(Boolean));
  const paint = () => {
    el.innerHTML = [...st].filter(([, n]) => n > 0).map(([e, n]) => `<button type="button" class="vb-reaction${mine.has(e) ? ' vb-is-mine' : ''}" data-vb-e="${escH(e)}" aria-pressed="${mine.has(e)}"><span>${escH(e)}</span><b>${n}</b></button>`).join('') + `<span class="vb-reaction-add" data-vb-emoji><input aria-label="Add a reaction" readonly tabindex="-1"></span>`;
    VB.init(el);
  };
  const toggle = e => {
    const on = !mine.has(e);
    if (on) mine.add(e); else mine.delete(e);
    st.set(e, Math.max(0, (st.get(e) || 0) + (on ? 1 : -1)));
    paint();
    const b = el.querySelector(`[data-vb-e="${CSS.escape(e)}"]`);
    if (b && on) { b.classList.add('vb-is-burst'); for (let k = 0; k < 6; k++) { const p = document.createElement('i'); p.className = 'vb-reaction-p'; p.textContent = e; p.style.setProperty('--vb-a', `${k * 60 + Math.random() * 30}deg`); b.appendChild(p); setTimeout(() => p.remove(), 700); } }
    emit(el, 'react', { emoji: e, on, counts: Object.fromEntries(st) });
  };
  el.addEventListener('click', e => { const b = e.target.closest('.vb-reaction'); if (b) toggle(b.getAttribute('data-vb-e')); });
  el.addEventListener('vb:select', e => { if (e.target.closest('.vb-reaction-add')) { e.stopPropagation(); toggle(e.detail.emoji); } });
  el.addEventListener('input', e => { if (e.target.closest('.vb-reaction-add')) e.target.value = ''; }, true);
  paint();
  return { el, toggle, get counts() { return Object.fromEntries(st); } };
});

// ---- 06-rich-inputs.js ----
/* ==========================================================================
   Rich inputs: signature pad, image upload, audio (play / upload / record), rich text editor, WYSIWYG editor,
   code block & editor (moved here from the Variants Bootstrap 1.2 extras file)
   ========================================================================== */
/* ----- signature: draw with a finger, a pen or the mouse; the stroke gets thinner when it is fast.
   data-vb-variant line | box | paper | chalk; data-vb-name keeps a PNG data URL; vb:change { empty, dataUrl } ----- */
VB.register('signature', '.vb-signature', el => {
  const name = el.getAttribute('data-vb-name');
  el.innerHTML = `<canvas class="vb-signature-pad" aria-label="${el.getAttribute('aria-label') || 'Signature'}" role="img"></canvas><span class="vb-signature-hint" aria-hidden="true">${el.getAttribute('data-vb-placeholder') || 'Sign here'}</span><span class="vb-signature-tools"><button type="button" data-vb-act="undo" aria-label="${T('undo')}"><i class="vb-i">${VB.icon('undo')}</i></button><button type="button" data-vb-act="clear" aria-label="${T('clear')}"><i class="vb-i">${VB.icon('trash')}</i></button></span>`;
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const strokes = [];             // [[{x, y, w}]] with x / y as 0..1 of the pad, w as a width factor
  let cur = null, last = null;
  const ink = () => getComputedStyle(cv).color;
  const fit = () => {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) return;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    redraw();
  };
  function drawStroke(pts) {
    const W = cv.width, H = cv.height, base = Math.max(1.6, W / 260);
    ctx.strokeStyle = ink(); ctx.fillStyle = ctx.strokeStyle; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0].x * W, pts[0].y * H, base * .6, 0, Math.PI * 2); ctx.fill(); return; }
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], m0 = i > 1 ? { x: (pts[i - 2].x + a.x) / 2, y: (pts[i - 2].y + a.y) / 2 } : a, m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      ctx.lineWidth = base * b.w;
      ctx.beginPath(); ctx.moveTo(m0.x * W, m0.y * H); ctx.quadraticCurveTo(a.x * W, a.y * H, m1.x * W, m1.y * H); ctx.stroke();
    }
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(drawStroke); el.classList.toggle('vb-is-empty', !strokes.length); }
  const changed = () => {
    el.classList.toggle('vb-is-empty', !strokes.length);
    const url = strokes.length ? cv.toDataURL('image/png') : '';
    if (hidden) hidden.value = url;
    emit(el, 'change', { empty: !strokes.length, dataUrl: url });
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, t: e.timeStamp }; };
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0 || el.hasAttribute('data-vb-readonly')) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = pos(e); last = p;
    cur = [{ x: p.x, y: p.y, w: 1 }]; strokes.push(cur);
    el.classList.remove('vb-is-empty');
    redraw();
  });
  cv.addEventListener('pointermove', e => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) {
      const p = pos(ev), r = cv.getBoundingClientRect();
      const dist = Math.hypot((p.x - last.x) * r.width, (p.y - last.y) * r.height);
      if (dist < 1.2) continue;
      const v = dist / Math.max(1, p.t - last.t);              // px per ms
      const press = ev.pointerType === 'pen' && ev.pressure ? .45 + ev.pressure : 1;
      const w = Math.max(.45, Math.min(1.6, (1.45 - Math.min(1.1, v * .55)) * press));
      const prev = cur[cur.length - 1];
      cur.push({ x: p.x, y: p.y, w: prev.w * .6 + w * .4 });
      last = p;
    }
    redraw();
  });
  const end = () => { if (!cur) return; cur = null; changed(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-vb-act]'); if (!b) return;
    if (b.getAttribute('data-vb-act') === 'undo') strokes.pop(); else strokes.length = 0;
    redraw(); changed();
  });
  if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); else fit();
  el.classList.add('vb-is-empty');
  const toSVG = () => {
    const r = cv.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), base = Math.max(1.6, W / 260);
    const paths = strokes.map(s => `<path d="M${s.map(p => `${(p.x * W).toFixed(1)} ${(p.y * H).toFixed(1)}`).join(' L')}" stroke-width="${(base * s.reduce((n, p) => n + p.w, 0) / s.length).toFixed(2)}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" stroke="${ink()}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  };
  return { el, clear() { strokes.length = 0; redraw(); changed(); }, undo() { strokes.pop(); redraw(); changed(); }, get empty() { return !strokes.length; }, toDataURL: (t, q) => cv.toDataURL(t || 'image/png', q), toSVG };
});
VB.icons.undo = '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>';
VB.icons.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>';
VB.icons.pause = '<path d="M8 5v14M16 5v14"/>';
VB.icons.stop = '<rect x="6" y="6" width="12" height="12" rx="2"/>';
VB.icons.image = '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8.5"/>';
VB.icons.link = '<path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1"/>';

/* ----- image upload: thumbnails of the chosen pictures, remove, drag to reorder, an "add" tile.
   <div class="vb-imageupload" data-vb-variant="grid | avatar | banner | gallery | compact" data-vb-max="6">
     <input type="file" accept="image/*" multiple name="photos"></div>   data-vb-value="url,url" = pictures already saved ----- */
VB.register('imageupload', '.vb-imageupload', el => {
  const input = el.querySelector('input[type="file"]');
  if (!input) return { el };
  if (!input.accept) input.accept = 'image/*';
  const look = variantOf(el) || 'grid';
  const single = look === 'avatar' || look === 'banner' || !input.multiple;
  const max = single ? 1 : (+el.getAttribute('data-vb-max') || 12);
  const keepName = el.getAttribute('data-vb-name');
  let kept = (el.getAttribute('data-vb-value') || '').split(/,(?=\s*(?:[a-z][a-z0-9+.-]*:|\/|\.))/i).map(s => s.trim()).filter(Boolean);   // data: URLs keep their own comma
  let hidden = null;
  if (keepName) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = keepName; el.appendChild(hidden); }
  const grid = document.createElement('div');
  grid.className = 'vb-iu-grid';
  el.appendChild(grid);
  const urls = new Map();
  const urlOf = f => { if (!urls.has(f)) urls.set(f, URL.createObjectURL(f)); return urls.get(f); };
  const files = () => Array.from(input.files || []);
  const setFiles = list => { const dt = new DataTransfer(); list.forEach(f => dt.items.add(f)); input.files = dt.files; };
  const total = () => kept.length + files().length;
  function render() {
    grid.innerHTML = '';
    const items = [...kept.map(u => ({ u, kept: true })), ...files().map(f => ({ u: urlOf(f), f }))];
    items.forEach((it, i) => {
      const t = document.createElement('div');
      t.className = 'vb-iu-tile'; t.draggable = !single; t.setAttribute('data-vb-i', i);
      t.innerHTML = `<img alt="" src="${it.u}"><span class="vb-iu-meta"></span><button type="button" class="vb-iu-remove" aria-label="${T('remove')}"><i class="vb-i">${VB.icon('x')}</i></button>`;
      if (it.f) t.querySelector('.vb-iu-meta').textContent = fmtSize(it.f.size);
      const im = t.querySelector('img');
      im.addEventListener('load', () => { const m = t.querySelector('.vb-iu-meta'); m.textContent = `${im.naturalWidth}×${im.naturalHeight}${it.f ? ` · ${fmtSize(it.f.size)}` : ''}`; }, { once: true });
      t.querySelector('.vb-iu-remove').addEventListener('click', () => {
        t.classList.add('vb-is-leaving');
        setTimeout(() => { if (it.kept) kept = kept.filter(u => u !== it.u); else setFiles(files().filter(f => f !== it.f)); changed(); }, 200);
      });
      grid.appendChild(t);
    });
    if (total() < max) {
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'vb-iu-add';
      add.innerHTML = `<i class="vb-i">${VB.icon(look === 'avatar' ? 'camera' : 'plus')}</i><span>${el.getAttribute('data-vb-label') || (look === 'avatar' ? 'Photo' : 'Add photos')}</span>`;
      add.addEventListener('click', () => input.click());
      grid.appendChild(add);
    } else if (single) {
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'vb-iu-change'; edit.setAttribute('aria-label', 'Change');
      edit.innerHTML = `<i class="vb-i">${VB.icon('camera')}</i>`;
      edit.addEventListener('click', () => input.click());
      grid.appendChild(edit);
    }
    el.classList.toggle('vb-is-empty', !total());
    if (hidden) hidden.value = kept.join(',');   /* data: URLs survive: split on a comma followed by a scheme or a path */
  }
  const changed = () => { render(); emit(el, 'change', { files: files(), kept: kept.slice() }); };
  let before = [];
  input.addEventListener('click', () => { before = files(); });
  input.addEventListener('change', e => {
    if (!e.isTrusted) return;
    let next = files().filter(f => /^image\//.test(f.type));
    if (single) { kept = []; next = next.slice(-1); }
    else next = [...before.filter(f => !next.includes(f)), ...next].slice(0, Math.max(0, max - kept.length));
    setFiles(next); before = [];
    changed();
  });
  /* drop pictures on it */
  el.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('vb-is-over'); } });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('vb-is-over'); });
  el.addEventListener('drop', e => {
    el.classList.remove('vb-is-over');
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    const add = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type));
    if (single) { kept = []; setFiles(add.slice(0, 1)); } else setFiles([...files(), ...add].slice(0, Math.max(0, max - kept.length)));
    changed();
  });
  /* reorder by dragging a tile onto another */
  let from = null;
  grid.addEventListener('dragstart', e => { const t = e.target.closest('.vb-iu-tile'); if (!t) return; from = +t.getAttribute('data-vb-i'); t.classList.add('vb-is-dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(from)); });
  grid.addEventListener('dragend', () => { from = null; grid.querySelectorAll('.vb-is-dragging, .vb-is-target').forEach(x => x.classList.remove('vb-is-dragging', 'vb-is-target')); });
  grid.addEventListener('dragover', e => { const t = e.target.closest('.vb-iu-tile'); if (from === null || !t) return; e.preventDefault(); e.stopPropagation(); grid.querySelectorAll('.vb-is-target').forEach(x => x.classList.remove('vb-is-target')); t.classList.add('vb-is-target'); });
  grid.addEventListener('drop', e => {
    const t = e.target.closest('.vb-iu-tile'); if (from === null || !t) return;
    e.preventDefault(); e.stopPropagation();
    const to = +t.getAttribute('data-vb-i');
    const all = [...kept.map(u => ({ u })), ...files().map(f => ({ f }))];
    const [m] = all.splice(from, 1); all.splice(to, 0, m);
    kept = all.filter(x => x.u).map(x => x.u); setFiles(all.filter(x => x.f).map(x => x.f));
    from = null; changed();
  });
  render();
  return { el, input, get files() { return files(); }, get kept() { return kept.slice(); }, clear() { kept = []; setFiles([]); changed(); } };
});

/* ----- audio: play a file with its waveform, pick / drop one, or record one (data-vb-record).
   <div class="vb-audio" data-vb-src="voice.m4a"></div>  or  <div class="vb-audio" data-vb-record><input type="file" accept="audio/*" name="memo"></div>
   data-vb-variant bars | line | pill | minimal | card ----- */
const fmtTime = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
let audioCtx = null;
const getAudioCtx = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!audioCtx) audioCtx = new C(); return audioCtx; };
async function audioPeaks(blobOrUrl, n) {
  try {
    const buf = typeof blobOrUrl === 'string' ? await (await fetch(blobOrUrl)).arrayBuffer() : await blobOrUrl.arrayBuffer();
    const ctx = getAudioCtx(); if (!ctx) return null;
    const data = (await ctx.decodeAudioData(buf)).getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / n)), out = [];
    for (let i = 0; i < n; i++) { let m = 0; for (let k = i * step, e = Math.min(data.length, k + step); k < e; k += 8) m = Math.max(m, Math.abs(data[k])); out.push(m); }
    const top = Math.max(...out) || 1;
    return out.map(v => Math.max(.06, v / top));
  } catch (_) { return null; }
}
VB.register('audio', '.vb-audio', el => {
  const input = el.querySelector('input[type="file"]');
  const canRecord = el.hasAttribute('data-vb-record') && navigator.mediaDevices && window.MediaRecorder;
  const look = variantOf(el) || 'bars';
  const bars = look === 'pill' ? 34 : look === 'minimal' ? 0 : 64;
  const audio = new Audio();
  audio.preload = 'metadata';
  el.insertAdjacentHTML('beforeend', `<div class="vb-audio-player"><button type="button" class="vb-audio-play" aria-label="${T('play')}"><i class="vb-i">${VB.icon('play')}</i></button><div class="vb-audio-wave" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div><span class="vb-audio-time">0:00</span><button type="button" class="vb-audio-speed" aria-label="Speed">1×</button>${input ? `<button type="button" class="vb-audio-remove" aria-label="${T('remove')}"><i class="vb-i">${VB.icon('trash')}</i></button>` : ''}</div>
    ${input || canRecord ? `<div class="vb-audio-empty">${input ? `<button type="button" class="vb-audio-pick"><i class="vb-i">${VB.icon('upload')}</i><span>${el.getAttribute('data-vb-label') || 'Choose or drop an audio file'}</span></button>` : ''}${canRecord ? `<button type="button" class="vb-audio-rec" aria-label="${T('record')}"><i class="vb-i">${VB.icon('mic')}</i><span>${T('record')}</span></button>` : ''}</div>
    <div class="vb-audio-recording" hidden><span class="vb-audio-dot"></span><div class="vb-audio-level"></div><span class="vb-audio-rtime">0:00</span><button type="button" class="vb-audio-stop" aria-label="${T('stop')}"><i class="vb-i">${VB.icon('stop')}</i></button></div>` : ''}`);
  const $a = s => el.querySelector(s);
  const wave = $a('.vb-audio-wave'), play = $a('.vb-audio-play'), time = $a('.vb-audio-time'), speed = $a('.vb-audio-speed');
  const drawWave = peaks => {
    wave.innerHTML = '';
    if (!bars) { wave.innerHTML = '<i class="vb-audio-track"></i>'; return; }
    (peaks || Array.from({ length: bars }, (_, i) => .25 + .2 * Math.abs(Math.sin(i * 1.7)) + .15 * Math.abs(Math.sin(i * .37)))).forEach(v => { const b = document.createElement('i'); b.style.setProperty('--vb-h', v.toFixed(3)); wave.appendChild(b); });
    wave.classList.toggle('vb-is-guess', !peaks);
  };
  const load = async (src, blob) => {
    audio.src = src;
    el.classList.add('vb-has-audio');
    drawWave(null);
    if (bars) { const p = await audioPeaks(blob || src, bars); if (p) drawWave(p); }
  };
  const sync = () => {
    const p = audio.duration ? audio.currentTime / audio.duration : 0;
    el.style.setProperty('--vb-p', p);
    const bs = wave.children, n = bs.length;
    for (let i = 0; i < n; i++) bs[i].classList.toggle('vb-is-played', (i + .5) / n <= p);
    wave.setAttribute('aria-valuenow', Math.round(p * 100));
    time.textContent = audio.currentTime && !audio.paused ? fmtTime(audio.currentTime) : fmtTime(audio.duration || 0);
  };
  audio.addEventListener('timeupdate', sync); audio.addEventListener('loadedmetadata', sync);
  audio.addEventListener('play', () => { el.classList.add('vb-is-playing'); play.innerHTML = `<i class="vb-i">${VB.icon('pause')}</i>`; play.setAttribute('aria-label', T('pause')); });
  audio.addEventListener('pause', () => { el.classList.remove('vb-is-playing'); play.innerHTML = `<i class="vb-i">${VB.icon('play')}</i>`; play.setAttribute('aria-label', T('play')); sync(); });
  audio.addEventListener('ended', () => { audio.currentTime = 0; sync(); });
  play.addEventListener('click', () => { if (audio.paused) { document.querySelectorAll('.vb-audio.vb-is-playing').forEach(o => { if (o !== el) { const a = VB.get(o, 'audio'); if (a && a.pause) a.pause(); } }); audio.play().catch(() => {}); } else audio.pause(); });
  const seek = x => { if (audio.duration) { audio.currentTime = x * audio.duration; sync(); } };
  dragArea(wave, (x, y, e, end) => { if (!end) seek(x); });
  wave.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (d && audio.duration) { e.preventDefault(); audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + d)); sync(); } else if (e.key === ' ') { e.preventDefault(); play.click(); } });
  speed.addEventListener('click', () => { const r = { 1: 1.5, 1.5: 2, 2: 0.75, 0.75: 1 }[audio.playbackRate] || 1; audio.playbackRate = r; speed.textContent = `${r}×`; });
  const setFile = f => { const dt = new DataTransfer(); if (f) dt.items.add(f); input.files = dt.files; };
  if (input) {
    input.addEventListener('change', () => { const f = input.files && input.files[0]; if (f) { load(URL.createObjectURL(f), f); emit(el, 'change', { file: f }); } });
    $a('.vb-audio-pick').addEventListener('click', () => input.click());
    $a('.vb-audio-remove').addEventListener('click', () => { audio.pause(); audio.removeAttribute('src'); setFile(null); el.classList.remove('vb-has-audio'); emit(el, 'change', { file: null }); });
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('vb-is-over'); });
    el.addEventListener('dragleave', () => el.classList.remove('vb-is-over'));
    el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('vb-is-over'); const f = [...(e.dataTransfer ? e.dataTransfer.files : [])].find(x => /^audio\//.test(x.type)); if (f) { setFile(f); input.dispatchEvent(new Event('change', { bubbles: true })); } });
  }
  /* recording */
  let rec = null;
  if (canRecord) {
    const lvl = $a('.vb-audio-level'), rt = $a('.vb-audio-rtime');
    for (let i = 0; i < 28; i++) lvl.appendChild(document.createElement('i'));
    $a('.vb-audio-rec').addEventListener('click', async () => {
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) { emit(el, 'error', { error: err }); return; }
      const chunks = [], mr = new MediaRecorder(stream), ctx = getAudioCtx(), an = ctx && ctx.createAnalyser();
      if (an) { ctx.createMediaStreamSource(stream).connect(an); an.fftSize = 64; }
      const t0 = Date.now(), lv = new Uint8Array(32);
      rec = { mr, stream, raf: 0 };
      const tick = () => { rt.textContent = fmtTime((Date.now() - t0) / 1000); if (an) { an.getByteFrequencyData(lv); [...lvl.children].forEach((b, i) => b.style.setProperty('--vb-h', Math.max(.08, lv[i % 24] / 255).toFixed(2))); } rec.raf = requestAnimationFrame(tick); };
      mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = () => {
        cancelAnimationFrame(rec.raf); stream.getTracks().forEach(t => t.stop());
        el.classList.remove('vb-is-recording'); $a('.vb-audio-recording').hidden = true;
        const type = mr.mimeType || 'audio/webm', ext = /mp4|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
        const file = new File(chunks, `recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`, { type });
        if (input) setFile(file);
        load(URL.createObjectURL(file), file);
        emit(el, 'change', { file, recorded: true });
        rec = null;
      };
      mr.start();
      el.classList.add('vb-is-recording'); $a('.vb-audio-recording').hidden = false;
      tick();
    });
    $a('.vb-audio-stop').addEventListener('click', () => { if (rec) rec.mr.stop(); });
  }
  drawWave(null);
  const src = el.getAttribute('data-vb-src');
  if (src) load(src);
  return { el, audio, play: () => audio.play(), pause: () => audio.pause(), load: (s) => load(s), get file() { return input && input.files[0]; } };
});

/* ----- rich text editor (.vb-editor) and WYSIWYG editor (.vb-wysiwyg): one engine. Toolbar, Markdown shortcuts ("# ", "- ",
   "> ", "1. ", "```"), clean paste, a word count.
   <div class="vb-editor" data-vb-variant="classic | bubble | minimal | paper" data-vb-name="body"><p>Hello</p></div>
   <div class="vb-wysiwyg" data-vb-variant="classic | document | minimal | paper" data-vb-name="body"><p>Hello</p></div>
   The WYSIWYG adds font, size, text and highlight colour, sub / superscript, indent, justify, tables, picture upload,
   the HTML source and full screen.  data-vb-tools="bold,italic,|,ul,ol" picks the buttons ("|" = separator).
   data-vb-editable="false" shows the content read-only (no toolbar); .editable = true / false switches it. ----- */
const RTE_TOOLS = {
  bold: ['B', 'bold', 'Bold (Ctrl+B)'], italic: ['I', 'italic', 'Italic (Ctrl+I)'], underline: ['U', 'underline', 'Underline (Ctrl+U)'], strike: ['S', 'strikeThrough', 'Strikethrough'],
  sub: ['x₂', 'subscript', 'Subscript'], sup: ['x²', 'superscript', 'Superscript'],
  code: ['</>', 'code', 'Inline code'], ul: ['•', 'insertUnorderedList', 'Bulleted list'], ol: ['1.', 'insertOrderedList', 'Numbered list'], quote: ['❝', 'blockquote', 'Quote'], pre: ['{ }', 'pre', 'Code block'],
  indent: ['', 'indent', 'Indent'], outdent: ['', 'outdent', 'Outdent'],
  link: ['', 'createLink', 'Link'], image: ['', 'insertImage', 'Image (address)'], upload: ['', 'upload', 'Insert a picture from your device'], table: ['', 'table', 'Table'], hr: ['—', 'insertHorizontalRule', 'Divider'],
  left: ['', 'justifyLeft', 'Align left'], center: ['', 'justifyCenter', 'Centre'], right: ['', 'justifyRight', 'Align right'], justify: ['', 'justifyFull', 'Justify'],
  color: ['A', 'foreColor', 'Text colour'], highlight: ['', 'hiliteColor', 'Highlight'],
  clear: ['Tx', 'removeFormat', 'Clear formatting'], undo: ['', 'undo', 'Undo (Ctrl+Z)'], redo: ['', 'redo', 'Redo (Ctrl+Y)'],
  source: ['', 'source', 'HTML source'], full: ['', 'full', 'Full screen']
};
const RTE_SVG = {
  link: VB.icons.link, image: VB.icons.image, undo: VB.icons.undo, redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
  left: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', center: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', right: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', justify: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  indent: '<path d="M10 6h10M10 10h10M10 14h10M4 18h16M4 8l3 2-3 2z"/>', outdent: '<path d="M10 6h10M10 10h10M10 14h10M4 18h16M7 8l-3 2 3 2z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>', table: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/>',
  highlight: '<path d="M9 15l-2 4h4l1-2"/><path d="M14.5 4.5l5 5-7.5 7.5-5-5z"/>', source: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
};
const RTE_DEFAULT = 'heading,bold,italic,underline,strike,code,|,ul,ol,quote,pre,|,link,image,hr,|,left,center,right,|,clear,undo,redo';
const WYSIWYG_DEFAULT = 'heading,font,size,|,bold,italic,underline,strike,sub,sup,|,color,highlight,|,ul,ol,outdent,indent,|,left,center,right,justify,|,link,image,upload,table,hr,quote,pre,code,|,clear,undo,redo,|,source,full';
const RTE_FONTS = [['', 'Font'], ['system-ui, sans-serif', 'Sans serif'], ['Georgia, serif', 'Serif'], ['ui-monospace, Consolas, monospace', 'Monospace'], ['"Trebuchet MS", sans-serif', 'Trebuchet'], ['"Comic Sans MS", cursive', 'Casual']];
const RTE_SIZES = [['', 'Size'], ['2', 'Small'], ['3', 'Normal'], ['4', 'Medium'], ['5', 'Large'], ['6', 'X-large'], ['7', 'Huge']];
const RTE_COLORS = '#0f172a,#475569,#94a3b8,#ffffff,#dc2626,#ea580c,#ca8a04,#16a34a,#0891b2,#2563eb,#7c3aed,#db2777,#fecaca,#fed7aa,#fef08a,#bbf7d0,#a5f3fc,#bfdbfe,#ddd6fe,#fbcfe8'.split(',');
const RTE_ALLOWED = new Set('P BR B STRONG I EM U S STRIKE DEL CODE PRE BLOCKQUOTE UL OL LI H1 H2 H3 H4 A IMG HR SPAN DIV SUB SUP MARK TABLE THEAD TBODY TR TH TD FONT'.split(' '));
const RTE_STYLES = /^(color|background-color|font-family|font-size|text-align|margin-left|padding-left)$/;
function cleanHtml(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 8) { n.remove(); return; }
      if (n.nodeType !== 1) return;
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|META|LINK|SVG|MATH|FORM|INPUT|BUTTON|TEXTAREA|SELECT)$/.test(n.tagName)) { n.remove(); return; }
      walk(n);
      if (!RTE_ALLOWED.has(n.tagName)) { n.replaceWith(...n.childNodes); return; }
      /* <font> (old browsers' colour / size / face) becomes a span with the same style */
      if (n.tagName === 'FONT') {
        const s = document.createElement('span');
        if (n.getAttribute('color')) s.style.color = n.getAttribute('color');
        if (n.getAttribute('face')) s.style.fontFamily = n.getAttribute('face');
        const sz = { 1: 'x-small', 2: 'small', 3: 'medium', 4: 'large', 5: 'x-large', 6: 'xx-large', 7: 'xxx-large' }[n.getAttribute('size')];
        if (sz) s.style.fontSize = sz;
        s.append(...n.childNodes); n.replaceWith(s); n = s;
      }
      [...n.attributes].forEach(a => {
        if (a.name === 'style') {
          const keep = [...n.style].filter(p => RTE_STYLES.test(p) && !/url\(|expression/i.test(n.style.getPropertyValue(p))).map(p => `${p}: ${n.style.getPropertyValue(p)}`).join('; ');
          if (keep) n.setAttribute('style', keep); else n.removeAttribute('style');
          return;
        }
        const keep = (n.tagName === 'A' && a.name === 'href') || (n.tagName === 'IMG' && (a.name === 'src' || a.name === 'alt' || a.name === 'width')) || ((n.tagName === 'TD' || n.tagName === 'TH') && /^(colspan|rowspan)$/.test(a.name));
        if (!keep || /^\s*(javascript|vbscript|data:text)/i.test(a.value)) n.removeAttribute(a.name);
      });
      if (n.tagName === 'A') { n.setAttribute('rel', 'noopener noreferrer'); }
      if (n.tagName === 'SPAN' && !n.attributes.length) n.replaceWith(...n.childNodes);
    });
  };
  walk(t.content);
  return t.innerHTML;
}
VB.cleanHtml = cleanHtml;
VB.register('editor', '.vb-editor, .vb-wysiwyg', el => {
  const full = el.classList.contains('vb-wysiwyg');
  if (full) el.classList.add('vb-editor');            // the WYSIWYG wears the editor's looks, plus its own
  const look = variantOf(el) || 'classic';
  const tools = (el.getAttribute('data-vb-tools') || (full ? WYSIWYG_DEFAULT : RTE_DEFAULT)).split(',').map(s => s.trim());
  const name = el.getAttribute('data-vb-name');
  const initial = el.innerHTML.trim();
  el.innerHTML = '';
  const bar = document.createElement('div');
  bar.className = 'vb-editor-toolbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Formatting');
  const area = document.createElement('div');
  area.className = 'vb-editor-content';
  area.setAttribute('role', 'textbox'); area.setAttribute('aria-multiline', 'true');
  area.setAttribute('data-vb-placeholder', el.getAttribute('data-vb-placeholder') || 'Write something…');
  area.innerHTML = cleanHtml(initial) || '<p><br></p>';
  const foot = document.createElement('div'); foot.className = 'vb-editor-foot';
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; }
  const select = (cls, label, opts, onPick) => {
    const s = document.createElement('select'); s.className = `vb-editor-block ${cls}`; s.setAttribute('aria-label', label);
    s.innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    s.addEventListener('change', () => { restore(); onPick(s.value); changed(); });
    bar.appendChild(s); return s;
  };
  tools.forEach(k => {
    if (k === '|') { const s = document.createElement('span'); s.className = 'vb-editor-sep'; bar.appendChild(s); return; }
    if (k === 'heading') { select('vb-editor-heading', 'Text style', [['p', 'Paragraph'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['h4', 'Heading 4']], v => document.execCommand('formatBlock', false, `<${v}>`)); return; }
    if (k === 'font') { select('vb-editor-font', 'Font', RTE_FONTS, v => { if (v) document.execCommand('fontName', false, v); }); return; }
    if (k === 'size') { select('vb-editor-size', 'Size', RTE_SIZES, v => { if (v) document.execCommand('fontSize', false, v); }); return; }
    const t = RTE_TOOLS[k]; if (!t) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vb-editor-btn'; b.setAttribute('data-vb-cmd', k); b.setAttribute('aria-label', t[2]); b.title = t[2];
    b.innerHTML = RTE_SVG[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${RTE_SVG[k]}</svg>` : `<span class="vb-editor-glyph" data-vb-g="${k}">${t[0].replace(/</g, '&lt;')}</span>`;
    if (k === 'color' || k === 'highlight') b.insertAdjacentHTML('beforeend', '<i class="vb-editor-ink"></i>');
    b.addEventListener('mousedown', e => e.preventDefault());
    bar.appendChild(b);
  });
  el.append(bar, area, foot);
  if (hidden) el.appendChild(hidden);
  /* the selection is kept while a menu (colours, table size) is open */
  let saved = null;
  const remember = () => { const s = getSelection(); if (s.rangeCount && area.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); };
  const restore = () => { area.focus(); if (saved) { const s = getSelection(); s.removeAllRanges(); s.addRange(saved); } };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  /* small menus under a toolbar button: colours, table size */
  const menu = (btn, build) => {
    const panel = document.createElement('div');
    panel.className = 'vb-editor-menu';
    const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
    const fp = floatPanel(btn, panel, { focus: () => restore() });
    build(panel, () => fp.close());
    return fp;
  };
  const menus = {};
  const colorMenu = (k, cmd) => menu(bar.querySelector(`[data-vb-cmd="${k}"]`), (panel, close) => {
    panel.innerHTML = `<div class="vb-editor-swatches">${RTE_COLORS.map(c => `<button type="button" style="--vb-sw:${c}" data-vb-c="${c}" aria-label="${c}"></button>`).join('')}</div><button type="button" class="vb-editor-menu-btn" data-vb-c="">${k === 'color' ? 'Automatic' : 'No highlight'}</button>`;
    panel.addEventListener('mousedown', e => e.preventDefault());
    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-vb-c]'); if (!b) return;
      const c = b.getAttribute('data-vb-c');
      restore();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(cmd, false, c || (k === 'color' ? 'inherit' : 'transparent'));
      const ink = bar.querySelector(`[data-vb-cmd="${k}"] .vb-editor-ink`); if (ink && c) ink.style.background = c;
      close(); changed();
    });
  });
  const tableMenu = () => menu(bar.querySelector('[data-vb-cmd="table"]'), (panel, close) => {
    const N = 8;
    panel.innerHTML = `<div class="vb-editor-grid" style="--vb-n:${N}">${Array.from({ length: N * N }, (_, i) => `<button type="button" data-vb-r="${Math.floor(i / N) + 1}" data-vb-c="${(i % N) + 1}" aria-label="${Math.floor(i / N) + 1} x ${(i % N) + 1}"></button>`).join('')}</div><div class="vb-editor-grid-size">1 x 1</div>`;
    const size = panel.querySelector('.vb-editor-grid-size');
    panel.addEventListener('mousedown', e => e.preventDefault());
    panel.addEventListener('pointerover', e => {
      const b = e.target.closest('[data-vb-r]'); if (!b) return;
      const r = +b.getAttribute('data-vb-r'), c = +b.getAttribute('data-vb-c');
      panel.querySelectorAll('[data-vb-r]').forEach(x => x.classList.toggle('vb-is-on', +x.getAttribute('data-vb-r') <= r && +x.getAttribute('data-vb-c') <= c));
      size.textContent = `${r} x ${c}`;
    });
    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-vb-r]'); if (!b) return;
      const r = +b.getAttribute('data-vb-r'), c = +b.getAttribute('data-vb-c');
      const row = tag => `<tr>${Array.from({ length: c }, () => `<${tag}><br></${tag}>`).join('')}</tr>`;
      restore();
      document.execCommand('insertHTML', false, `<table><thead>${row('th')}</thead><tbody>${Array.from({ length: Math.max(1, r - 1) }, () => row('td')).join('')}</tbody></table><p><br></p>`);
      close(); changed();
    });
  });
  let picker = null;
  const upload = () => {
    if (!picker) { picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*'; picker.hidden = true; el.appendChild(picker);
      picker.addEventListener('change', () => { const f = picker.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { restore(); document.execCommand('insertImage', false, r.result); changed(); picker.value = ''; }; r.readAsDataURL(f); }); }
    remember(); picker.click();
  };
  let src = null;
  const source = on => {
    if (on === undefined) on = !src;
    if (on && !src) {
      src = document.createElement('textarea'); src.className = 'vb-editor-source'; src.spellcheck = false; src.setAttribute('aria-label', 'HTML source');
      src.value = cleanHtml(area.innerHTML).replace(/><(p|h[1-4]|ul|ol|li|blockquote|pre|table|thead|tbody|tr|hr)\b/g, '>\n<$1');
      area.after(src); el.classList.add('vb-is-source'); src.focus();
    } else if (!on && src) {
      area.innerHTML = cleanHtml(src.value) || '<p><br></p>'; src.remove(); src = null; el.classList.remove('vb-is-source'); changed();
    }
    const b = bar.querySelector('[data-vb-cmd="source"]'); if (b) b.classList.toggle('vb-is-active', !!src);
  };
  const fullScreen = on => {
    if (on === undefined) on = !el.classList.contains('vb-is-full');
    el.classList.toggle('vb-is-full', on);
    document.documentElement.classList.toggle('vb-scroll-lock', on);
    const b = bar.querySelector('[data-vb-cmd="full"]'); if (b) b.classList.toggle('vb-is-active', on);
  };
  const exec = (k) => {
    if (k === 'source') { source(); return; }
    if (k === 'full') { fullScreen(); return; }
    if (src) source(false);
    area.focus();
    const t = RTE_TOOLS[k];
    if (k === 'code') {
      const sel = getSelection(); if (!sel.rangeCount) return;
      const inCode = sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest('code');
      if (inCode && area.contains(inCode)) inCode.replaceWith(...inCode.childNodes);
      else { const txt = sel.toString() || 'code'; document.execCommand('insertHTML', false, `<code>${txt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code>&#8203;`); }
    } else if (k === 'quote' || k === 'pre') {
      const cur = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
      document.execCommand('formatBlock', false, cur === (k === 'quote' ? 'blockquote' : 'pre') ? '<p>' : `<${k === 'quote' ? 'blockquote' : 'pre'}>`);
    } else if (k === 'link') {
      const u = prompt('Link address', 'https://'); if (!u) return;
      if (/^\s*javascript:/i.test(u)) return;
      if (getSelection().isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}">${esc(u)}</a>`); else document.execCommand('createLink', false, u);
      area.querySelectorAll('a:not([rel])').forEach(a => a.setAttribute('rel', 'noopener noreferrer'));
    } else if (k === 'image') { const u = prompt('Image address', 'https://'); if (u && /^(https?:|\/|data:image\/)/i.test(u)) document.execCommand('insertImage', false, u); }
    else if (k === 'upload') { upload(); return; }
    else if (k === 'color' || k === 'highlight' || k === 'table') { remember(); (menus[k] = menus[k] || (k === 'table' ? tableMenu() : colorMenu(k, t[1]))).toggle(); return; }
    else { if (/^justify|indent|outdent/.test(t[1])) document.execCommand('styleWithCSS', false, true); document.execCommand(t[1], false, null); }
    changed(); state();
  };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-vb-cmd]'); if (b && editable) exec(b.getAttribute('data-vb-cmd')); });
  const state = () => {
    bar.querySelectorAll('[data-vb-cmd]').forEach(b => {
      const k = b.getAttribute('data-vb-cmd'), c = RTE_TOOLS[k][1];
      if (k === 'source' || k === 'full') return;
      let on = false;
      try { if (['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList', 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'].includes(c)) on = document.queryCommandState(c); } catch (_) { /* unsupported */ }
      const blk = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
      if (k === 'quote') on = blk === 'blockquote';
      if (k === 'pre') on = blk === 'pre';
      if (k === 'code') { const s = getSelection(); on = !!(s.anchorNode && s.anchorNode.parentElement && s.anchorNode.parentElement.closest('code')); }
      b.classList.toggle('vb-is-active', !!on); b.setAttribute('aria-pressed', !!on);
    });
    const sel = bar.querySelector('.vb-editor-heading');
    if (sel) { const v = String(document.queryCommandValue('formatBlock') || 'p').toLowerCase(); sel.value = /^h[1-4]$/.test(v) ? v : 'p'; }
  };
  const count = () => { const txt = area.innerText.trim(); const w = txt ? txt.split(/\s+/).length : 0; foot.textContent = `${w} word${w === 1 ? '' : 's'} · ${txt.length} character${txt.length === 1 ? '' : 's'}`; };
  let t0;
  const changed = () => { count(); if (hidden) hidden.value = cleanHtml(area.innerHTML); clearTimeout(t0); t0 = setTimeout(() => emit(el, 'change', { html: cleanHtml(area.innerHTML), text: area.innerText }), 120); };
  area.addEventListener('input', changed);
  area.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = { b: 'bold', i: 'italic', u: 'underline', k: 'link', e: 'center' }[e.key.toLowerCase()];
      if (k && (k !== 'center' || e.shiftKey)) { e.preventDefault(); exec(k); }
    }
    /* Tab moves between table cells */
    if (e.key === 'Tab') {
      const cell = getSelection().anchorNode && getSelection().anchorNode.parentElement && getSelection().anchorNode.parentElement.closest('td, th');
      if (cell && area.contains(cell)) {
        e.preventDefault();
        const cells = [...cell.closest('table').querySelectorAll('td, th')], n = cells[cells.indexOf(cell) + (e.shiftKey ? -1 : 1)];
        if (n) { const r = document.createRange(); r.selectNodeContents(n); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); }
      }
    }
    if (e.key === 'Escape' && el.classList.contains('vb-is-full')) fullScreen(false);
  });
  /* Markdown shortcuts at the start of a line */
  area.addEventListener('keyup', e => {
    if (e.key !== ' ' && e.key !== '`') return;
    const sel = getSelection(); if (!sel.rangeCount) return;
    const node = sel.anchorNode; if (!node || node.nodeType !== 3) return;
    const before = node.textContent.slice(0, sel.anchorOffset);
    const rules = [[/^#\s$/, 'formatBlock', '<h1>'], [/^##\s$/, 'formatBlock', '<h2>'], [/^###\s$/, 'formatBlock', '<h3>'], [/^[-*]\s$/, 'insertUnorderedList'], [/^1[.)]\s$/, 'insertOrderedList'], [/^>\s$/, 'formatBlock', '<blockquote>'], [/^```$/, 'formatBlock', '<pre>']];
    const block = node.parentElement && node.parentElement.closest('p, div, h1, h2, h3, li');
    if (block && block !== area && block.closest('li') && !/^#/.test(before)) return;
    for (const [re, cmd, arg] of rules) {
      if (re.test(before) && node.textContent.length >= before.length) {
        const r = document.createRange(); r.setStart(node, 0); r.setEnd(node, before.length); sel.removeAllRanges(); sel.addRange(r);
        document.execCommand('delete');
        document.execCommand(cmd, false, arg || null);
        changed(); state(); return;
      }
    }
  });
  area.addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd) return;
    e.preventDefault();
    const html = cd.getData('text/html');
    if (html) document.execCommand('insertHTML', false, cleanHtml(html));
    else document.execCommand('insertText', false, cd.getData('text/plain'));
    changed();
  });
  document.addEventListener('selectionchange', () => {
    const s = getSelection();
    if (!s.rangeCount || !area.contains(s.anchorNode)) { if (look === 'bubble') el.classList.remove('vb-is-bubble'); return; }
    remember();
    state();
    if (look === 'bubble' && editable) {
      if (s.isCollapsed) { el.classList.remove('vb-is-bubble'); return; }
      const r = s.getRangeAt(0).getBoundingClientRect(), host = el.getBoundingClientRect();
      bar.style.left = `${Math.max(0, Math.min(host.width - bar.offsetWidth, r.left - host.left + r.width / 2 - bar.offsetWidth / 2))}px`;
      bar.style.top = `${r.top - host.top - bar.offsetHeight - 8}px`;
      el.classList.add('vb-is-bubble');
    }
  });
  area.addEventListener('focus', () => el.classList.add('vb-is-focused'));
  area.addEventListener('blur', () => el.classList.remove('vb-is-focused'));
  /* editable or read-only (data-vb-editable="false"; data-vb-readonly is the older name) */
  let editable = true;
  const setEditable = on => {
    editable = !!on;
    if (!editable && src) source(false);
    if (!editable && el.classList.contains('vb-is-full')) fullScreen(false);
    area.contentEditable = editable ? 'true' : 'false';
    area.setAttribute('aria-readonly', String(!editable));
    el.classList.toggle('vb-is-readonly', !editable);
    el.setAttribute('data-vb-editable', String(editable));
  };
  setEditable(el.getAttribute('data-vb-editable') !== 'false' && !el.hasAttribute('data-vb-readonly'));
  changed();
  return {
    el, area, exec, source, fullScreen,
    get html() { return cleanHtml(src ? src.value : area.innerHTML); }, set html(v) { area.innerHTML = cleanHtml(v) || '<p><br></p>'; if (src) src.value = cleanHtml(v); changed(); },
    get text() { return area.innerText; }, focus: () => area.focus(),
    get editable() { return editable; }, set editable(v) { setEditable(v); }
  };
});

/* ----- code: highlighting for js / ts / json / html / css / python / sql / bash (and a generic C-like default),
   line numbers, highlighted lines, a title bar and a copy button. <pre class="vb-code" data-vb-lang="js"
   data-vb-variant="dark | light | mac | terminal | minimal" data-vb-title="app.js" data-vb-lines data-vb-highlight="2,4-5"><code>…</code></pre>
   data-vb-editable (or ="true"; "false" = read-only, the default) turns it into a code editor (a real <textarea>, so forms submit it: data-vb-name) ----- */
const CODE_KW = {
  js: 'await async break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield true false null undefined NaN interface type enum implements public private protected readonly as',
  py: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self print',
  sql: 'select from where and or not insert into values update set delete create table index view drop alter add join left right inner outer on as group by order having limit offset union all distinct case when then else end is null primary key foreign references default count sum avg min max',
  bash: 'if then else elif fi for while do done case esac in function return export local echo cd ls cat grep sed awk sudo npm pip python git curl',
  c: 'auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while class public private protected new delete this true false null package import interface extends implements final abstract string bool var func fn let mut pub use impl struct trait'
};
const kwRe = {};
function highlight(src, lang) {
  lang = (lang || '').toLowerCase();
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const span = (c, s) => `<span class="vb-tok-${c}">${esc(s)}</span>`;
  if (/^(html|xml|svg|vue)$/.test(lang)) {
    return src.replace(/(<!--[\s\S]*?-->)|(<\/?)([\w:-]+)([^>]*?)(\/?>)|([^<]+)/g, (m, com, open, tag, attrs, close, text) => {
      if (com) return span('com', com);
      if (text !== undefined) return esc(text);
      const a = attrs.replace(/([\w:@.-]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s"'>]+)?|(\s+)/g, (x, n, eq, v, ws) => (ws !== undefined ? ws : `${span('attr', n)}${eq ? esc(eq) : ''}${v ? span('str', v) : ''}`));
      return `${span('punct', open)}${span('tag', tag)}${a}${span('punct', close)}`;
    });
  }
  if (lang === 'css' || lang === 'scss') {
    return src.replace(/(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|([\w-]+)(\s*:)(?=[^{;]*[;}])|(#[0-9a-f]{3,8}\b|-?\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?)|([^\s{};:,()]+)(?=[^{}]*\{)|([\s\S])/gi, (m, com, str, prop, colon, num, sel, other) =>
      com ? span('com', com) : str ? span('str', str) : prop ? span('prop', prop) + esc(colon) : num ? span('num', num) : sel ? span('tag', sel) : esc(other));
  }
  const k = lang === 'python' ? 'py' : /^(js|javascript|ts|typescript|jsx|tsx|json|mjs)$/.test(lang) ? 'js' : lang === 'sh' || lang === 'shell' ? 'bash' : CODE_KW[lang] ? lang : 'c';
  if (!kwRe[k]) kwRe[k] = new RegExp(`^(?:${CODE_KW[k].split(' ').join('|')})$`, k === 'sql' ? 'i' : '');
  const comment = k === 'py' || k === 'bash' ? '#[^\\n]*' : k === 'sql' ? '--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
  const re = new RegExp(`(${comment})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|(\\b\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?\\b|\\b0x[0-9a-f]+\\b)|([A-Za-z_$][\\w$]*)(\\s*\\()?|([\\s\\S])`, 'gi');
  return src.replace(re, (m, com, str, num, word, call, other, off) => {
    if (com) return span('com', com);
    if (str) return span(/^\s*:/.test(src.slice(off + str.length, off + str.length + 40)) && (k === 'js' || lang === 'json') ? 'prop' : 'str', str);
    if (num) return span('num', num);
    if (word) { if (kwRe[k].test(word)) return span('kw', word) + (call ? esc(call) : ''); return call ? span('fn', word) + esc(call) : esc(word); }
    return esc(other);
  });
}
VB.highlight = highlight;
const lineSet = s => { const out = new Set(); (s || '').split(',').forEach(p => { const m = /^(\d+)(?:-(\d+))?$/.exec(p.trim()); if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) out.add(i); }); return out; };
VB.register('code', '.vb-code', el => {
  const lang = el.getAttribute('data-vb-lang') || '';
  const editable = el.hasAttribute('data-vb-editable') && el.getAttribute('data-vb-editable') !== 'false';
  let codeEl = el.querySelector('code');
  if (!codeEl) { codeEl = document.createElement('code'); codeEl.textContent = el.textContent; el.textContent = ''; el.appendChild(codeEl); }
  let src = codeEl.textContent.replace(/^\n/, '').replace(/\s+$/, '');
  const box = document.createElement('div');
  box.className = 'vb-code-box';
  [...el.attributes].forEach(a => { if (a.name !== 'class' && !a.name.startsWith('data-vb-') && a.name !== 'style') return; box.setAttribute(a.name, a.value); });
  box.classList.add('vb-code-box');
  el.replaceWith(box);
  const title = el.getAttribute('data-vb-title');
  const head = document.createElement('div');
  head.className = 'vb-code-head';
  head.innerHTML = `<span class="vb-code-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="vb-code-title"></span><span class="vb-code-lang">${lang}</span><button type="button" class="vb-code-copy" aria-label="${T('copy')}"><i class="vb-i">${VB.icon('copy')}</i><span>${T('copy')}</span></button>`;
  head.querySelector('.vb-code-title').textContent = title || '';
  const body = document.createElement('div');
  body.className = 'vb-code-body';
  const gutter = document.createElement('div'); gutter.className = 'vb-code-gutter'; gutter.setAttribute('aria-hidden', 'true');
  const pre = document.createElement('pre'); pre.className = 'vb-code-pre';
  const code = document.createElement('code');
  pre.appendChild(code);
  body.append(gutter, pre);
  box.append(head, body);
  if (!title && !box.matches('[data-vb-variant="mac"], [data-vb-variant="terminal"]')) box.classList.add('vb-no-title');
  const marks = lineSet(el.getAttribute('data-vb-highlight'));
  const showLines = el.hasAttribute('data-vb-lines') || editable;
  let ta = null;
  const paint = () => {
    const lines = highlight(src, lang).split('\n');
    const term = box.getAttribute('data-vb-variant') === 'terminal';
    code.innerHTML = lines.map((l, i) => `<span class="vb-code-line${marks.has(i + 1) ? ' vb-is-marked' : ''}${term && /^(\$|&gt;|#) /.test(l.replace(/<[^>]+>/g, '')) ? ' vb-is-prompt' : ''}">${l || ' '}</span>`).join('\n') + (editable ? '\n' : '');
    gutter.innerHTML = showLines ? lines.map((_, i) => `<span${marks.has(i + 1) ? ' class="vb-is-marked"' : ''}>${i + 1}</span>`).join('') : '';
    box.classList.toggle('vb-has-lines', showLines);
  };
  if (editable) {
    ta = document.createElement('textarea');
    ta.className = 'vb-code-input'; ta.spellcheck = false; ta.value = src;
    ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off');
    if (el.getAttribute('data-vb-name')) ta.name = el.getAttribute('data-vb-name');
    ta.setAttribute('aria-label', title || `${lang || 'Code'} editor`);
    pre.appendChild(ta);
    box.classList.add('vb-is-editable');
    ta.addEventListener('input', () => { src = ta.value; paint(); emit(box, 'change', { value: src }); });
    ta.addEventListener('scroll', () => { code.style.transform = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`; gutter.style.transform = `translateY(${-ta.scrollTop}px)`; });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart, en = ta.selectionEnd; if (e.shiftKey) { const ls = ta.value.lastIndexOf('\n', s - 1) + 1; if (ta.value.slice(ls, ls + 2) === '  ') { ta.setRangeText('', ls, ls + 2, 'preserve'); } } else ta.setRangeText('  ', s, en, 'end'); ta.dispatchEvent(new Event('input')); }
      else if (e.key === 'Enter') { const s = ta.selectionStart, ls = ta.value.lastIndexOf('\n', s - 1) + 1, ind = /^\s*/.exec(ta.value.slice(ls, s))[0], extra = /[{[(:]\s*$/.test(ta.value.slice(ls, s)) ? '  ' : ''; e.preventDefault(); ta.setRangeText(`\n${ind}${extra}`, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    });
  }
  head.querySelector('.vb-code-copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(src); } catch (_) { const t = document.createElement('textarea'); t.value = src; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.classList.add('vb-is-done'); b.lastChild.textContent = T('copied'); setTimeout(() => { b.classList.remove('vb-is-done'); b.lastChild.textContent = T('copy'); }, 1400);
  });
  paint();
  const api = { el: box, get value() { return src; }, set value(v) { src = String(v); if (ta) ta.value = src; paint(); }, textarea: ta };
  store.set(box, { code: api });
  return api;
});

// ---- 07-inputs.js ----
/* ==========================================================================
   Inputs: location (coordinates in several projections), postal address, camera scan (data-vb-scan),
   Likert scale, step form
   ========================================================================== */
/* ----- location: coordinates as decimal degrees, degrees-minutes-seconds, degrees-decimal-minutes, UTM (WGS84) or
   Web Mercator metres (EPSG:3857); converts as you switch, reads any of them pasted in, "use my location".
   data-vb-value="lat,lon", data-vb-format dd | dms | ddm | utm | mercator, data-vb-name -> "lat,lon" ----- */
const WGS = { a: 6378137, f: 1 / 298.257223563 };
function toUTM(lat, lon) {
  const { a, f } = WGS, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  let zone = Math.floor((lon + 180) / 6) + 1;
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32;
  if (lat >= 72 && lat < 84) { if (lon >= 0 && lon < 9) zone = 31; else if (lon >= 9 && lon < 21) zone = 33; else if (lon >= 21 && lon < 33) zone = 35; else if (lon >= 33 && lon < 42) zone = 37; }
  const l0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180, phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2), T2 = Math.tan(phi) ** 2, C = ep2 * Math.cos(phi) ** 2, A = Math.cos(phi) * (lam - l0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * phi - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi) - (35 * e2 ** 3 / 3072) * Math.sin(6 * phi));
  const x = k0 * N * (A + (1 - T2 + C) * A ** 3 / 6 + (5 - 18 * T2 + T2 ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let y = k0 * (M + N * Math.tan(phi) * (A ** 2 / 2 + (5 - T2 + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T2 + T2 ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720));
  if (lat < 0) y += 10000000;
  const band = 'CDEFGHJKLMNPQRSTUVWXX'[Math.max(0, Math.min(20, Math.floor((lat + 80) / 8)))];
  return { zone, band, hemi: lat < 0 ? 'S' : 'N', easting: x, northing: y };
}
function fromUTM(zone, hemi, x, y) {
  const { a, f } = WGS, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  x -= 500000; if (/^s/i.test(hemi)) y -= 10000000;
  const M = y / k0, mu = M / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), T1 = Math.tan(p1) ** 2, C1 = ep2 * Math.cos(p1) ** 2, R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / (N1 * k0);
  const lat = p1 - (N1 * Math.tan(p1) / R1) * (D ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * D ** 6 / 720);
  const lon = (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * D ** 5 / 120) / Math.cos(p1);
  return [lat * 180 / Math.PI, ((zone - 1) * 6 - 180 + 3) + lon * 180 / Math.PI];
}
const toMerc = (lat, lon) => [lon * Math.PI / 180 * WGS.a, Math.log(Math.tan(Math.PI / 4 + Math.max(-85.05113, Math.min(85.05113, lat)) * Math.PI / 360)) * WGS.a];
const fromMerc = (x, y) => [(2 * Math.atan(Math.exp(y / WGS.a)) - Math.PI / 2) * 180 / Math.PI, x / WGS.a * 180 / Math.PI];
function dms(v, pos, neg, minutesOnly) {
  const h = v < 0 ? neg : pos; v = Math.abs(v);
  const d = Math.floor(v), mf = (v - d) * 60;
  if (minutesOnly) return `${d}° ${mf.toFixed(4)}′ ${h}`;
  let m = Math.floor(mf), s = (mf - m) * 60;
  if (+s.toFixed(1) >= 60) { s = 0; m += 1; }
  return `${d}° ${m}′ ${s.toFixed(1)}″ ${h}`;
}
/* any common way of writing a position -> [lat, lon] */
function parseCoords(str) {
  const s = String(str || '').trim().replace(/[’'′]/g, '′').replace(/["″]|′′/g, '″').replace(/\s+/g, ' ');
  let m = /^(-?\d+(?:\.\d+)?)[\s;,]+(-?\d+(?:\.\d+)?)$/.exec(s);
  if (m) return [+m[1], +m[2]];
  m = /^(\d{1,2})\s?([C-HJ-NP-X])?\s+(\d+(?:\.\d+)?)\s?m?E?\s+(\d+(?:\.\d+)?)\s?m?N?$/i.exec(s);
  if (m) { const band = (m[2] || 'N').toUpperCase(); return fromUTM(+m[1], band >= 'N' ? 'N' : 'S', +m[3], +m[4]); }
  const parts = [...s.matchAll(/(-?\d+(?:\.\d+)?)\s*°?\s*(?:(\d+(?:\.\d+)?)\s*′)?\s*(?:(\d+(?:\.\d+)?)\s*″)?\s*([NSEW])?/gi)].filter(x => x[0].trim());
  if (parts.length >= 2) {
    const val = p => { let v = Math.abs(+p[1]) + (+p[2] || 0) / 60 + (+p[3] || 0) / 3600; if (p[1].startsWith('-') || /[SW]/i.test(p[4] || '')) v = -v; return [v, (p[4] || '').toUpperCase()]; };
    let [a, ah] = val(parts[0]), [b, bh] = val(parts[1]);
    if (/[EW]/.test(ah) || /[NS]/.test(bh)) [a, b] = [b, a];
    return [a, b];
  }
  return null;
}
VB.icons.crosshair = '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5"/>';
VB.register('location', '.vb-location', el => {
  const name = el.getAttribute('data-vb-name');
  const st = { lat: null, lon: null, fmt: el.getAttribute('data-vb-format') || 'dd', acc: null };
  const v0 = parseCoords(el.getAttribute('data-vb-value'));
  if (v0) { st.lat = v0[0]; st.lon = v0[1]; }
  const FMTS = [['dd', 'DD'], ['dms', 'DMS'], ['ddm', 'DDM'], ['utm', 'UTM'], ['mercator', '3857']];
  el.innerHTML = `<div class="vb-location-bar"><div class="vb-location-fmts" role="tablist">${FMTS.map(([k, l]) => `<button type="button" role="tab" data-vb-fmt="${k}" title="${{ dd: 'Decimal degrees (WGS84, EPSG:4326)', dms: 'Degrees, minutes, seconds', ddm: 'Degrees and decimal minutes', utm: 'Universal Transverse Mercator (WGS84)', mercator: 'Web Mercator metres (EPSG:3857)' }[k]}">${l}</button>`).join('')}</div>
    <span class="vb-location-acts"><button type="button" class="vb-location-act" data-vb-act="here" aria-label="${T('useLocation')}" title="${T('useLocation')}"><i class="vb-i">${VB.icon('crosshair')}</i></button><button type="button" class="vb-location-act" data-vb-act="copy" aria-label="${T('copy')}" title="${T('copy')}"><i class="vb-i">${VB.icon('copy')}</i></button></span></div>
    <div class="vb-location-body"><svg class="vb-location-map" viewBox="0 0 200 100" aria-hidden="true"></svg><div class="vb-location-inputs"></div></div><div class="vb-location-foot" aria-live="polite"></div>`;
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  const box = el.querySelector('.vb-location-inputs'), foot = el.querySelector('.vb-location-foot'), map = el.querySelector('.vb-location-map');
  /* data-vb-input-variant: the boxes are fields of that look (any Inputs variant of the base library) */
  const look = el.getAttribute('data-vb-input-variant'), fid = uid('vbl');
  const field = (key, label, val, extra = '') => (look
    ? `<span class="vb-field vb-location-fld" data-vb-variant="${look}"><input class="vb-field-input${extra.includes('vb-is-short') ? ' vb-is-short' : ''}" id="${fid}-${key}" data-vb-k="${key}" value="${val}" spellcheck="false" autocomplete="off"${extra.replace(' class="vb-is-short"', '')}><label class="vb-field-label" for="${fid}-${key}">${label}</label></span>`
    : `<label class="vb-location-in"><span>${label}</span><input data-vb-k="${key}" value="${val}" spellcheck="false" autocomplete="off"${extra}></label>`);
  const has = () => st.lat !== null && isFinite(st.lat) && isFinite(st.lon);
  function draw() {
    const merc = st.fmt === 'mercator' || st.fmt === 'utm';
    const yOf = lat => (merc ? 50 - Math.log(Math.tan(Math.PI / 4 + Math.max(-80, Math.min(80, lat)) * Math.PI / 360)) / Math.PI * 50 / 1.0 : 50 - lat / 90 * 50);
    let g = '';
    for (let lo = -180; lo <= 180; lo += 30) g += `<line x1="${(lo + 180) / 1.8}" y1="0" x2="${(lo + 180) / 1.8}" y2="100" class="${lo === 0 ? 'vb-is-main' : ''}"/>`;
    for (let la = -60; la <= 60; la += 30) g += `<line x1="0" y1="${yOf(la).toFixed(2)}" x2="200" y2="${yOf(la).toFixed(2)}" class="${la === 0 ? 'vb-is-main' : ''}"/>`;
    if (st.fmt === 'utm') for (let lo = -180; lo <= 180; lo += 6) g += `<line x1="${(lo + 180) / 1.8}" y1="0" x2="${(lo + 180) / 1.8}" y2="100" class="vb-is-zone"/>`;
    const pin = has() ? `<g class="vb-location-pin" transform="translate(${((st.lon + 180) / 1.8).toFixed(2)} ${yOf(st.lat).toFixed(2)})"><circle r="7" class="vb-location-pulse"/><circle r="3"/></g>` : '';
    map.innerHTML = `<rect width="200" height="100" rx="6"/>${g}${pin}`;
    map.setAttribute('data-vb-proj', merc ? 'mercator' : 'plate');
  }
  function paint() {
    el.querySelectorAll('[data-vb-fmt]').forEach(b => { const on = b.getAttribute('data-vb-fmt') === st.fmt; b.classList.toggle('vb-is-active', on); b.setAttribute('aria-selected', on); });
    const ok = has();
    if (st.fmt === 'dd') box.innerHTML = field('lat', 'Latitude', ok ? st.lat.toFixed(6) : '', ' inputmode="decimal"') + field('lon', 'Longitude', ok ? st.lon.toFixed(6) : '', ' inputmode="decimal"');
    else if (st.fmt === 'dms' || st.fmt === 'ddm') box.innerHTML = field('lat', 'Latitude', ok ? dms(st.lat, 'N', 'S', st.fmt === 'ddm') : '') + field('lon', 'Longitude', ok ? dms(st.lon, 'E', 'W', st.fmt === 'ddm') : '');
    else if (st.fmt === 'utm') { const u = ok ? toUTM(st.lat, st.lon) : null; box.innerHTML = field('zone', 'Zone', u ? `${u.zone}${u.band}` : '', ' class="vb-is-short"') + field('e', 'Easting (m)', u ? u.easting.toFixed(1) : '', ' inputmode="decimal"') + field('n', 'Northing (m)', u ? u.northing.toFixed(1) : '', ' inputmode="decimal"'); }
    else { const p = ok ? toMerc(st.lat, st.lon) : null; box.innerHTML = field('x', 'X (m)', p ? p[0].toFixed(2) : '', ' inputmode="decimal"') + field('y', 'Y (m)', p ? p[1].toFixed(2) : '', ' inputmode="decimal"'); }
    draw();
    foot.textContent = ok ? `${st.lat.toFixed(5)}, ${st.lon.toFixed(5)}${st.acc ? ` · ±${Math.round(st.acc)} m` : ''}` : '';
  }
  function changed(silent) {
    if (hidden) hidden.value = has() ? `${st.lat.toFixed(6)},${st.lon.toFixed(6)}` : '';
    el.setAttribute('data-vb-value', has() ? `${st.lat.toFixed(6)},${st.lon.toFixed(6)}` : '');
    draw();
    foot.textContent = has() ? `${st.lat.toFixed(5)}, ${st.lon.toFixed(5)}${st.acc ? ` · ±${Math.round(st.acc)} m` : ''}` : '';
    if (!silent && has()) { const u = toUTM(st.lat, st.lon), m = toMerc(st.lat, st.lon); emit(el, 'change', { lat: st.lat, lon: st.lon, utm: u, mercator: { x: m[0], y: m[1] }, accuracy: st.acc }); }
  }
  const readInputs = () => {
    const val = s => { const i = box.querySelector(`[data-vb-k="${s}"]`); return i ? i.value.trim() : ''; };
    if (st.fmt === 'utm') { const z = /^(\d{1,2})\s*([C-HJ-NP-X])?$/i.exec(val('zone')); return z && val('e') && val('n') ? fromUTM(+z[1], (z[2] || 'N').toUpperCase() >= 'N' ? 'N' : 'S', +val('e'), +val('n')) : null; }
    if (st.fmt === 'mercator') return val('x') && val('y') ? fromMerc(+val('x'), +val('y')) : null;
    return val('lat') && val('lon') ? parseCoords(`${val('lat')} ${val('lon')}`) : null;
  };
  const valid = ll => ll && isFinite(ll[0]) && isFinite(ll[1]) && Math.abs(ll[0]) <= 90 && Math.abs(ll[1]) <= 180;
  box.addEventListener('input', e => {
    const k = e.target.getAttribute('data-vb-k'); if (!k) return;
    const v = e.target.value.trim();
    /* a whole position pasted into one box ("48.8584, 2.2945", "48°51'30"N 2°17'40"E", "31U 448252 5411932") */
    const pair = /^-?\d+(?:\.\d+)?\s*[,;\s]\s*-?\d+(?:\.\d+)?$/.test(v) || /[NS][^NSEW]*[EW]|[EW][^NSEW]*[NS]/i.test(v) || /^\d{1,2}\s?[C-HJ-NP-X]\s+\d/i.test(v);
    const whole = pair && k !== 'zone' ? parseCoords(v) : null;
    if (valid(whole)) { st.lat = whole[0]; st.lon = whole[1]; st.acc = null; el.classList.remove('vb-is-invalid'); paint(); changed(); const f = box.querySelector(`[data-vb-k="${k}"]`); if (f) f.focus(); return; }
    const ll = readInputs();
    if (valid(ll)) { st.lat = ll[0]; st.lon = ll[1]; st.acc = null; el.classList.remove('vb-is-invalid'); changed(); }
  });
  box.addEventListener('change', () => { const ll = readInputs(); el.classList.toggle('vb-is-invalid', !valid(ll)); if (valid(ll)) paint(); });
  el.addEventListener('click', async e => {
    const f = e.target.closest('[data-vb-fmt]');
    if (f) { st.fmt = f.getAttribute('data-vb-fmt'); el.setAttribute('data-vb-format', st.fmt); paint(); emit(el, 'format', { format: st.fmt }); return; }
    const a = e.target.closest('[data-vb-act]'); if (!a) return;
    if (a.getAttribute('data-vb-act') === 'copy') {
      const text = [...box.querySelectorAll('input')].map(i => i.value).join(st.fmt === 'dd' ? ', ' : ' ');
      try { await navigator.clipboard.writeText(text); a.classList.add('vb-is-done'); setTimeout(() => a.classList.remove('vb-is-done'), 1200); } catch (_) { /* no clipboard */ }
    } else if (navigator.geolocation) {
      el.classList.add('vb-is-locating');
      navigator.geolocation.getCurrentPosition(p => { el.classList.remove('vb-is-locating'); st.lat = p.coords.latitude; st.lon = p.coords.longitude; st.acc = p.coords.accuracy; paint(); changed(); },
        err => { el.classList.remove('vb-is-locating'); foot.textContent = err.message || 'Location unavailable'; }, { enableHighAccuracy: true, timeout: 15000 });
    }
  });
  paint(); changed(true);
  return { el, get value() { return has() ? { lat: st.lat, lon: st.lon } : null; }, set(lat, lon) { st.lat = +lat; st.lon = +lon; paint(); changed(); }, format(f) { st.fmt = f; paint(); }, toUTM, fromUTM, toMercator: toMerc, fromMercator: fromMerc, parse: parseCoords };
});
VB.geo = { toUTM, fromUTM, toMercator: toMerc, fromMercator: fromMerc, parse: parseCoords, dms };

/* ----- postal address: country-aware fields (order, labels, post-code pattern, browser autofill names).
   data-vb-country="GB", data-vb-name="ship" (-> ship[line1] ...), data-vb-input-variant (the look of the fields: any Inputs
   variant of the base library; data-vb-field is the older name) ----- */
const ADDR = {
  _: ['line1', 'line2', 'city|region', 'postcode|country'],
  US: ['line1', 'line2', 'city|region|postcode', 'country'], CA: ['line1', 'line2', 'city|region|postcode', 'country'], AU: ['line1', 'line2', 'city|region|postcode', 'country'],
  GB: ['line1', 'line2', 'city', 'region|postcode', 'country'], IE: ['line1', 'line2', 'city|region', 'postcode|country'],
  JP: ['postcode|region', 'city', 'line1', 'line2', 'country'], CN: ['region|city', 'line1', 'line2', 'postcode|country'], KR: ['region|city', 'line1', 'line2', 'postcode|country'],
  DE: ['line1', 'line2', 'postcode|city', 'country'], FR: ['line1', 'line2', 'postcode|city', 'country'], NL: ['line1', 'line2', 'postcode|city', 'country'], ES: ['line1', 'line2', 'postcode|city|region', 'country'], IT: ['line1', 'line2', 'postcode|city|region', 'country'],
  IN: ['line1', 'line2', 'city|region|postcode', 'country'], ID: ['line1', 'line2', 'city|region|postcode', 'country'], SG: ['line1', 'line2', 'postcode|country'], PH: ['line1', 'line2', 'city|region|postcode', 'country'], BR: ['line1', 'line2', 'city|region|postcode', 'country'], MX: ['line1', 'line2', 'city|region|postcode', 'country'], RO: ['line1', 'line2', 'city|region|postcode', 'country']
};
const ADDR_LABEL = { line1: 'Street address', line2: 'Apartment, suite, unit (optional)', city: 'City', region: 'Region', postcode: 'Postal code', country: 'Country' };
const ADDR_KIND = { US: ['State', 'ZIP code'], CA: ['Province', 'Postal code'], AU: ['State', 'Postcode'], GB: ['County (optional)', 'Postcode'], IE: ['County', 'Eircode'], JP: ['Prefecture', 'Postal code'], IN: ['State', 'PIN code'], ID: ['Province', 'Postal code'], BR: ['State', 'CEP'], MX: ['State', 'Postal code'], IT: ['Province', 'CAP'], ES: ['Province', 'Postal code'], CN: ['Province', 'Postal code'], KR: ['Province', 'Postal code'], PH: ['Province', 'ZIP code'], RO: ['County', 'Postal code'] };
const POSTCODE = { US: /^\d{5}(-\d{4})?$/, CA: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i, GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i, DE: /^\d{5}$/, FR: /^\d{5}$/, ES: /^\d{5}$/, IT: /^\d{5}$/, NL: /^\d{4} ?[A-Z]{2}$/i, JP: /^\d{3}-?\d{4}$/, IN: /^\d{6}$/, ID: /^\d{5}$/, SG: /^\d{6}$/, AU: /^\d{4}$/, BR: /^\d{5}-?\d{3}$/, MX: /^\d{5}$/, RO: /^\d{6}$/, PH: /^\d{4}$/, CN: /^\d{6}$/, KR: /^\d{5}$/, IE: /^[A-Z]\d{2} ?[A-Z\d]{4}$/i };
const US_STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');
VB.register('address', '.vb-address', el => {
  const loc = localeOf(el), rn = regionNames(loc);
  const name = el.getAttribute('data-vb-name') || 'address';
  const fv = el.getAttribute('data-vb-input-variant') || el.getAttribute('data-vb-field') || 'outline';
  const id = uid('ad');
  const st = {};
  try { Object.assign(st, JSON.parse(el.getAttribute('data-vb-value') || '{}')); } catch (_) { /* not JSON */ }
  st.country = (st.country || el.getAttribute('data-vb-country') || (() => { try { return new Intl.Locale(loc).maximize().region; } catch (_) { return 'US'; } })() || 'US').toUpperCase();
  const only = (el.getAttribute('data-vb-countries') || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
  const countries = COUNTRIES.map(([c]) => c).filter(c => !only.length || only.includes(c)).map(c => [c, rn.of(c) || c]).sort((a, b) => a[1].localeCompare(b[1], loc));
  const AUTO = { line1: 'address-line1', line2: 'address-line2', city: 'address-level2', region: 'address-level1', postcode: 'postal-code', country: 'country' };
  function render() {
    const c = st.country, kinds = ADDR_KIND[c] || ['Region', 'Postal code'];
    const lab = k => (k === 'region' ? kinds[0] : k === 'postcode' ? kinds[1] : ADDR_LABEL[k]);
    const rows = ADDR[c] || ADDR._;
    el.innerHTML = rows.map(r => `<div class="vb-address-row" style="--vb-cols:${r.split('|').length}">${r.split('|').map(k => {
      const fid = `${id}-${k}`, v = (st[k] || '').replace(/"/g, '&quot;');
      let ctl;
      if (k === 'country') ctl = `<select class="vb-field-input" id="${fid}" name="${name}[country]" autocomplete="country">${countries.map(([cc, n]) => `<option value="${cc}"${cc === c ? ' selected' : ''}>${flagOf(cc)}  ${n}</option>`).join('')}</select>`;
      else if (k === 'region' && c === 'US') ctl = `<select class="vb-field-input" id="${fid}" name="${name}[region]" autocomplete="address-level1"><option value=""></option>${US_STATES.map(s => `<option${s === st.region ? ' selected' : ''}>${s}</option>`).join('')}</select>`;
      else ctl = `<input class="vb-field-input" id="${fid}" name="${name}[${k}]" autocomplete="${AUTO[k]}" value="${v}"${k === 'line1' || k === 'city' || k === 'postcode' ? ' required' : ''}${k === 'postcode' && POSTCODE[c] ? ` pattern="${POSTCODE[c].source.replace(/^\^|\$$/g, '')}"` : ''}>`;
      return `<span class="vb-field" data-vb-variant="${fv}" data-vb-k="${k}">${ctl}<label class="vb-field-label" for="${fid}">${lab(k)}</label></span>`;
    }).join('')}</div>`).join('') + '<div class="vb-address-preview" aria-live="polite"></div>';
    VB.init(el);
    preview(true);
  }
  function preview(silent) {
    const p = el.querySelector('.vb-address-preview');
    const c = st.country;
    const line3 = (ADDR[c] || ADDR._).find(r => r.includes('city')) || '';
    const cityLine = line3.split('|').filter(k => k !== 'country').map(k => st[k]).filter(Boolean).join(c === 'US' || c === 'CA' || c === 'AU' ? ', ' : ' ');
    const text = [st.line1, st.line2, cityLine, rn.of(c)].filter(Boolean).join('\n');
    if (p) p.textContent = st.line1 ? text : '';
    const pc = el.querySelector('[data-vb-k="postcode"]');
    if (pc && st.postcode && POSTCODE[c]) pc.classList.toggle('vb-is-invalid', !POSTCODE[c].test(st.postcode.trim()));
    if (!silent) emit(el, 'change', { value: { ...st }, text });
  }
  el.addEventListener('input', e => { const f = e.target.closest('[data-vb-k]'); if (!f) return; st[f.getAttribute('data-vb-k')] = e.target.value; preview(); });
  el.addEventListener('change', e => {
    const f = e.target.closest('[data-vb-k]');
    if (f && f.getAttribute('data-vb-k') === 'country') { st.country = e.target.value; if (st.country !== 'US' && US_STATES.includes(st.region)) st.region = ''; render(); preview(); el.querySelector('[data-vb-k="country"] select').focus(); }
  });
  render();
  return { el, get value() { return { ...st }; }, set(v) { Object.assign(st, v); if (v.country) st.country = v.country.toUpperCase(); render(); } };
});

/* ----- scanner: data-vb-scan on a field / input adds a camera button; the code found (QR or barcode) is typed in.
   Uses the browser's BarcodeDetector; elsewhere set VB.scanDecoder = async (video) => text|null (e.g. with ZXing). ----- */
VB.icons.scan = '<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><path d="M7 12h10"/>';
VB.register('scan', '[data-vb-scan]', el => {
  const input = el.matches('input') ? el : el.querySelector('input, textarea');
  if (!input) return { el };
  const host = el.matches('input') ? (el.closest('.vb-field') || el) : el;
  const formats = (el.getAttribute('data-vb-scan') || '').split(',').map(s => s.trim()).filter(Boolean);
  let modal = null, stream = null, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (modal) { modal.classList.remove('vb-is-open'); setTimeout(() => { if (modal) modal.hidden = true; }, 250); } };
  const open = async () => {
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'vb-scan';
      modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-label', T('scan'));
      modal.innerHTML = `<div class="vb-scan-box"><video playsinline muted></video><span class="vb-scan-frame" aria-hidden="true"><i></i></span><p class="vb-scan-msg"></p><button type="button" class="vb-scan-close" aria-label="${T('cancel')}"><i class="vb-i">${VB.icon('x')}</i></button></div>`;
      modal.querySelector('.vb-scan-close').addEventListener('click', stop);
      modal.addEventListener('click', e => { if (e.target === modal) stop(); });
      layerRoot(host).appendChild(modal);
      escapes.push(() => { if (modal && !modal.hidden && modal.classList.contains('vb-is-open')) { stop(); return true; } return false; });
    }
    const msg = modal.querySelector('.vb-scan-msg'), video = modal.querySelector('video');
    modal.hidden = false; reflow(modal); modal.classList.add('vb-is-open');
    msg.textContent = 'Point the camera at a code';
    let detect = null;
    if (VB.scanDecoder) detect = () => VB.scanDecoder(video);
    else if ('BarcodeDetector' in window) {
      try { const supported = await window.BarcodeDetector.getSupportedFormats(); const bd = new window.BarcodeDetector({ formats: formats.length ? formats.filter(f => supported.includes(f)) : supported }); detect = async () => { const r = await bd.detect(video); return r[0] ? r[0].rawValue : null; }; } catch (_) { detect = null; }
    }
    if (!detect) { msg.textContent = 'This browser cannot read codes from the camera (no BarcodeDetector). Type the code instead.'; return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (err) { msg.textContent = `Camera unavailable: ${err.message}`; return; }
    video.srcObject = stream; await video.play().catch(() => {});
    let busy = false;
    const loop = async () => {
      if (!stream) return;
      if (!busy && video.readyState >= 2) {
        busy = true;
        try { const v = await detect(); if (v) { setInputValue(input, v); emit(el, 'scan', { value: v }); modal.classList.add('vb-is-found'); setTimeout(() => { modal.classList.remove('vb-is-found'); stop(); input.focus(); }, 450); return; } } catch (_) { /* keep trying */ }
        busy = false;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
  };
  fieldAction(host, input, 'scan', 'scan', T('scan'), open);
  return { el, open, close: stop };
});

/* ----- Likert scale: <div class="vb-likert" data-vb-scale="Strongly disagree,Disagree,Neutral,Agree,Strongly agree">
   <div class="vb-likert-item" data-vb-name="q1">Statement</div>... data-vb-variant table | dots | buttons | faces ----- */
const LIKERT_FACES = ['😠', '🙁', '😐', '🙂', '😄', '🤩', '🥰'];
VB.register('likert', '.vb-likert', el => {
  const scale = (el.getAttribute('data-vb-scale') || 'Strongly disagree,Disagree,Neutral,Agree,Strongly agree').split(',').map(s => s.trim());
  const look = variantOf(el) || 'table';
  const id = uid('lk');
  const rows = [...el.querySelectorAll(':scope > .vb-likert-item')];
  el.style.setProperty('--vb-n', scale.length);
  el.setAttribute('role', 'group');
  const head = document.createElement('div');
  head.className = 'vb-likert-head'; head.setAttribute('aria-hidden', 'true');
  head.innerHTML = `<span></span>${scale.map(s => `<span>${s}</span>`).join('')}`;
  el.insertBefore(head, el.firstChild);
  const faces = scale.length <= 5 ? [0, 1, 2, 3, 4].filter((_, i) => scale.length === 5 || (scale.length === 3 ? [0, 2, 4].includes(i) : scale.length === 4 ? i !== 2 : true)) : null;
  rows.forEach((row, r) => {
    const nm = row.getAttribute('data-vb-name') || `${id}-${r}`;
    const text = document.createElement('span');
    text.className = 'vb-likert-text';
    while (row.firstChild) text.appendChild(row.firstChild);
    row.appendChild(text);
    row.setAttribute('role', 'radiogroup');
    if (!row.id) row.id = `${id}-q${r}`;
    text.id = `${row.id}-t`;
    row.setAttribute('aria-labelledby', text.id);
    const val = row.getAttribute('data-vb-value');
    scale.forEach((s, i) => {
      const lab = document.createElement('label');
      lab.className = 'vb-likert-opt';
      lab.style.setProperty('--vb-k', i);
      const face = look === 'faces' ? (faces ? LIKERT_FACES[faces[i]] : String(i + 1)) : look === 'buttons' ? String(i + 1) : '';
      lab.innerHTML = `<input type="radio" name="${nm}" value="${i + 1}"${val === String(i + 1) ? ' checked' : ''}><span class="vb-likert-mark" aria-hidden="true">${face}</span><span class="vb-likert-label">${s}</span>`;
      row.appendChild(lab);
    });
    row.addEventListener('change', () => { row.classList.add('vb-is-answered'); emit(el, 'change', { name: nm, value: +row.querySelector('input:checked').value, answers: answers() }); });
    if (val) row.classList.add('vb-is-answered');
  });
  const answers = () => Object.fromEntries(rows.map((row, r) => { const c = row.querySelector('input:checked'); return [row.getAttribute('data-vb-name') || `${id}-${r}`, c ? +c.value : null]; }));
  return { el, get answers() { return answers(); }, get complete() { return rows.every(r => r.querySelector('input:checked')); } };
});

/* ----- step form ----- */
VB.register('stepform', '.vb-stepform', form => {
  const steps = $$('.vb-step', form);
  if (!steps.length) return { el: form };
  /* data-vb-input-variant: each answer is a field of that look (any Inputs variant of the base library) */
  const look = form.getAttribute('data-vb-input-variant');
  if (look) steps.forEach(s => {
    const inp = s.querySelector(':scope > :is(input, textarea, select)');
    if (!inp) return;
    if (!inp.id) inp.id = uid('vbs');
    const f = document.createElement('span');
    f.className = 'vb-field vb-stepform-field'; f.setAttribute('data-vb-variant', look);
    inp.classList.add('vb-field-input');
    inp.before(f); f.appendChild(inp);
    f.insertAdjacentHTML('beforeend', `<label class="vb-field-label" for="${inp.id}" aria-hidden="true"><span class="vb-field-text"></span></label>`);
  });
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

// ---- 08-layout-more.js ----
/* ==========================================================================
   Layout: collapse (data-vb-toggle="collapse"), scrollspy (data-vb-spy). The hero is CSS only.
   ========================================================================== */
/* ----- collapse ----- */
function collapseApi(el) {
  const m = store.get(el) || {};
  if (m.collapse) return m.collapse;
  const api = {
    el,
    get isOpen() { return el.classList.contains('vb-is-open'); },
    open() { if (api.isOpen) return; el.classList.add('vb-is-moving', 'vb-is-open'); el.style.height = '0px'; reflow(el); el.style.height = `${el.scrollHeight}px`; done(); },
    close() { if (!api.isOpen) return; el.style.height = `${el.scrollHeight}px`; el.classList.add('vb-is-moving'); reflow(el); el.classList.remove('vb-is-open'); el.style.height = '0px'; done(); },
    toggle() { if (api.isOpen) api.close(); else api.open(); }
  };
  let t;
  const done = () => {
    clearTimeout(t);
    t = setTimeout(() => { el.classList.remove('vb-is-moving'); el.style.height = ''; }, 380);
    $$(`[data-vb-toggle="collapse"]`, el.getRootNode()).forEach(b => { const s = b.getAttribute('data-vb-target') || b.getAttribute('href'); if (s && findIn(b, s) === el) b.setAttribute('aria-expanded', api.isOpen ? 'true' : 'false'); });
    emit(el, api.isOpen ? 'show' : 'hide');
  };
  m.collapse = api; store.set(el, m);
  return api;
}
toggles.collapse = (trigger, target) => target && collapseApi(target).toggle();
VB.collapse = t => collapseApi(resolve(t));

/* ----- scrollspy: data-vb-spy on a nav; its links' #hashes are watched while the page scrolls ----- */
VB.register('scrollspy', '[data-vb-spy]', nav => {
  const links = $$('a[href^="#"]', nav).filter(a => a.getAttribute('href').length > 1);
  const pairs = links.map(a => [a, findIn(nav, a.getAttribute('href'))]).filter(p => p[1]);
  if (!pairs.length || !('IntersectionObserver' in window)) return { el: nav };
  const visible = new Map();
  const setActive = a => {
    if (!a || a.classList.contains('vb-is-active')) return;
    links.forEach(x => { x.classList.toggle('vb-is-active', x === a); if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    nav.dispatchEvent(new PointerEvent('pointerleave'));  // a nav's moving indicator returns to the (new) active link
    emit(nav, 'spy', { link: a });
  };
  const obs = new IntersectionObserver(entries => {
    entries.forEach(en => visible.set(en.target, en.isIntersecting ? en.intersectionRatio : 0));
    const best = pairs.filter(p => visible.get(p[1]) > 0).sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top)[0];
    if (best) setActive(best[0]);
  }, { rootMargin: nav.getAttribute('data-vb-spy-margin') || '-20% 0px -55% 0px', threshold: [0, .25, .5, 1] });
  pairs.forEach(p => obs.observe(p[1]));
  return { el: nav };
});

// ---- 09-charts-more.js ----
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

// ---- 10-data.js ----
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

// ---- 11-diagrams.js ----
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

// ---- 12-schedule.js ----
/* ==========================================================================
   Scheduling: resource timeline, time tracker, timesheet, month / week scheduler, booking page with round-robin hosts
   ========================================================================== */
const dayMs = 864e5;
const isoD = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dateOf = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a, b) => Math.round((dateOf(isoD(b)) - dateOf(isoD(a))) / dayMs);
const locOf = el => localeOf(el) || document.documentElement.lang || 'en';
const mondayOf = d => addD(d, -((d.getDay() + 6) % 7));
const hm2 = s => { const m = /(\d{1,2}):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const toHm = m => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;

/* ----- resource timeline: people (or machines) down, days across, their bookings as bars; drag a bar to move it,
   onto another row to reassign it, its right edge to make it longer; each row shows its load against data-vb-capacity
   (hours per day). <div class="vb-resources" data-vb-start="2026-12-14" data-vb-days="14"><div class="vb-resource"
   data-vb-name="Ada" data-vb-capacity="8"><div class="vb-alloc" data-vb-start=".." data-vb-end=".." data-vb-hours="6">…
   vb:change { booking, resource, start, end } ----- */
VB.register('resources', '.vb-resources', el => {
  const loc = locOf(el), from = dateOf(el.getAttribute('data-vb-start')) || mondayOf(new Date()), days = +el.getAttribute('data-vb-days') || 14;
  const rows = [...el.querySelectorAll(':scope > .vb-resource')];
  el.innerHTML = `<div class="vb-rs-head"><div class="vb-rs-corner">${escH(el.getAttribute('data-vb-label') || 'Team')}</div><div class="vb-rs-days">${Array.from({ length: days }, (_, i) => { const d = addD(from, i), we = d.getDay() === 0 || d.getDay() === 6, today = isoD(d) === isoD(new Date()); return `<span class="${we ? 'vb-is-weekend' : ''}${today ? ' vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</span>`; }).join('')}</div></div><div class="vb-rs-body"></div>`;
  el.style.setProperty('--vb-days', days);
  const body = el.querySelector('.vb-rs-body');
  rows.forEach((r, i) => {
    const name = r.getAttribute('data-vb-name') || `Resource ${i + 1}`, bookings = [...r.querySelectorAll('.vb-alloc')];
    r.innerHTML = `<div class="vb-rs-who"><span class="vb-avatar vb-sm" data-vb-name="${escH(name)}"></span><span><b>${escH(name)}</b><small>${escH(r.getAttribute('data-vb-role') || '')}</small></span><span class="vb-rs-load"><i></i><em></em></span></div><div class="vb-rs-track">${Array.from({ length: days }, (_, k) => { const d = addD(from, k); return `<span class="vb-rs-cell${d.getDay() === 0 || d.getDay() === 6 ? ' vb-is-weekend' : ''}"></span>`; }).join('')}</div>`;
    const track = r.querySelector('.vb-rs-track');
    bookings.forEach((b, k) => { b.style.setProperty('--vb-bk', b.getAttribute('data-vb-color') || PALETTE[(i + k) % PALETTE.length]); if (!b.querySelector('.vb-alloc-grip')) b.insertAdjacentHTML('beforeend', '<span class="vb-alloc-grip"></span>'); b.tabIndex = 0; track.appendChild(b); });
    body.appendChild(r);
  });
  const now = document.createElement('span'); now.className = 'vb-rs-now';
  const di = daysBetween(from, new Date()); if (di >= 0 && di < days) { now.style.setProperty('--vb-t', (di + (new Date().getHours() / 24)) / days); body.appendChild(now); }
  /* place bars, stack overlaps in lanes, compute each row's load */
  function layout() {
    el.querySelectorAll('.vb-resource').forEach(r => {
      const cap = +r.getAttribute('data-vb-capacity') || 8, lanes = [];
      const bs = [...r.querySelectorAll('.vb-alloc')].map(b => ({ b, a: daysBetween(from, dateOf(b.getAttribute('data-vb-start'))), z: daysBetween(from, dateOf(b.getAttribute('data-vb-end') || b.getAttribute('data-vb-start'))) })).sort((p, q) => p.a - q.a);
      let hours = 0;
      bs.forEach(x => { let l = lanes.findIndex(e => e < x.a); if (l < 0) { l = lanes.length; lanes.push(x.z); } else lanes[l] = x.z; const a = clamp(x.a, 0, days), z = clamp(x.z + 1, 0, days); x.b.style.setProperty('--vb-a', a / days); x.b.style.setProperty('--vb-w', Math.max(0, z - a) / days); x.b.style.setProperty('--vb-lane', l); x.b.hidden = z <= 0 || a >= days; for (let d = Math.max(0, x.a); d <= Math.min(days - 1, x.z); d++) { const wd = addD(from, d).getDay(); if (wd && wd !== 6) hours += +x.b.getAttribute('data-vb-hours') || cap; } });
      r.style.setProperty('--vb-lanes', Math.max(1, lanes.length));
      const work = Array.from({ length: days }, (_, d) => addD(from, d).getDay()).filter(w => w && w !== 6).length, pct = Math.round(hours / (cap * work || 1) * 100);
      const load = r.querySelector('.vb-rs-load'); load.style.setProperty('--vb-p', `${Math.min(100, pct)}%`); load.querySelector('em').textContent = `${pct}%`; load.className = `vb-rs-load${pct > 100 ? ' vb-is-over' : pct > 85 ? ' vb-is-high' : ''}`;
    });
  }
  layout();
  pdrag(body, {
    selector: '.vb-alloc',
    start(e, b) { const t = b.parentElement.getBoundingClientRect(); return { b, resize: !!e.target.closest('.vb-alloc-grip'), s: dateOf(b.getAttribute('data-vb-start')), e: dateOf(b.getAttribute('data-vb-end') || b.getAttribute('data-vb-start')), dw: t.width / days }; },
    move(e, s, dx) {
      const n = Math.round(dx / s.dw);
      if (s.resize) s.b.setAttribute('data-vb-end', isoD(addD(s.e, Math.max(n, -daysBetween(s.s, s.e)))));
      else { s.b.setAttribute('data-vb-start', isoD(addD(s.s, n))); s.b.setAttribute('data-vb-end', isoD(addD(s.e, n))); const over = document.elementFromPoint(e.clientX, e.clientY), row = over && over.closest && over.closest('.vb-resource'); if (row && row !== s.b.closest('.vb-resource')) row.querySelector('.vb-rs-track').appendChild(s.b); }
      s.b.classList.add('vb-is-moving'); el.classList.add('vb-is-sorting'); layout();
    },
    end(e, s, moved) { s.b.classList.remove('vb-is-moving'); el.classList.remove('vb-is-sorting'); if (!moved) return; s.b.classList.remove('vb-is-dropped'); reflow(s.b); s.b.classList.add('vb-is-dropped'); emit(el, 'change', { booking: s.b, resource: s.b.closest('.vb-resource').querySelector('b').textContent, start: s.b.getAttribute('data-vb-start'), end: s.b.getAttribute('data-vb-end') }); }
  });
  return { el, layout };
});

/* ----- time tracker: what you are doing, the project, a start / stop button and the running clock; today's entries
   with their durations and a total by project. data-vb-projects="Web,App:#db2777", data-vb-store="key" keeps them.
   vb:start, vb:stop { entry } ----- */
const fmtDur = s => `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(Math.floor(s % 60))}`;
VB.register('timer', '.vb-timer', el => {
  const projects = (el.getAttribute('data-vb-projects') || 'General').split(',').map((p, i) => { const [n, c] = p.split(':'); return { n: n.trim(), c: c || PALETTE[i % PALETTE.length] }; });
  const key = el.getAttribute('data-vb-store');
  let entries = []; try { entries = JSON.parse((key && localStorage.getItem(key)) || el.getAttribute('data-vb-entries') || '[]'); } catch (_) { entries = []; }
  let run = null, tick = 0;
  el.innerHTML = `<div class="vb-timer-bar"><input class="vb-timer-what" placeholder="What are you working on?" aria-label="Description"><select class="vb-timer-proj" aria-label="Project">${projects.map(p => `<option>${escH(p.n)}</option>`).join('')}</select><span class="vb-timer-clock">0:00:00</span><button type="button" class="vb-timer-go" aria-label="Start"><span></span></button></div><div class="vb-timer-split"></div><ol class="vb-timer-list"></ol>`;
  const what = el.querySelector('.vb-timer-what'), proj = el.querySelector('.vb-timer-proj'), clock = el.querySelector('.vb-timer-clock'), go = el.querySelector('.vb-timer-go'), list = el.querySelector('.vb-timer-list'), split = el.querySelector('.vb-timer-split');
  const colorOf = n => (projects.find(p => p.n === n) || projects[0]).c;
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(entries)); } catch (_) { /* full */ } };
  const hhmm = t => new Date(t).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' });
  function draw() {
    const total = entries.reduce((a, e) => a + (e.end - e.start) / 1000, 0) + (run ? (Date.now() - run.start) / 1000 : 0);
    const by = {}; entries.forEach(e => { by[e.project] = (by[e.project] || 0) + (e.end - e.start) / 1000; }); if (run) by[run.project] = (by[run.project] || 0) + (Date.now() - run.start) / 1000;
    split.innerHTML = `<div class="vb-timer-stack">${Object.entries(by).map(([p, s]) => `<i style="--vb-p:${s / (total || 1)};background:${colorOf(p)}" title="${escH(p)} ${fmtDur(s)}"></i>`).join('')}</div><div class="vb-timer-legend">${Object.entries(by).map(([p, s]) => `<span><i style="background:${colorOf(p)}"></i>${escH(p)} <b>${fmtDur(s)}</b></span>`).join('')}<span class="vb-timer-total">Today <b>${fmtDur(total)}</b></span></div>`;
    list.innerHTML = [...entries].reverse().map((e, i) => `<li style="--vb-i:${i}"><i class="vb-timer-dot" style="background:${colorOf(e.project)}"></i><span class="vb-timer-desc">${escH(e.what || '(no description)')}<small>${escH(e.project)}</small></span><time>${hhmm(e.start)} – ${hhmm(e.end)}</time><b>${fmtDur((e.end - e.start) / 1000)}</b><button type="button" class="vb-timer-again" data-i="${entries.length - 1 - i}" aria-label="Continue">${icon('play2')}</button><button type="button" class="vb-timer-del" data-i="${entries.length - 1 - i}" aria-label="${T('remove')}">${icon('x')}</button></li>`).join('');
  }
  const start = (w, p) => { run = { what: w ?? what.value.trim(), project: p || proj.value, start: Date.now() }; what.value = run.what; proj.value = run.project; el.classList.add('vb-is-running'); go.setAttribute('aria-label', 'Stop'); clearInterval(tick); tick = setInterval(() => { clock.textContent = fmtDur((Date.now() - run.start) / 1000); if (Math.floor(Date.now() / 1000) % 5 === 0) draw(); }, 250); emit(el, 'start', { entry: run }); draw(); };
  const stop = () => { if (!run) return; const e = { ...run, end: Date.now() }; if (e.end - e.start > 999) entries.push(e); run = null; clearInterval(tick); clock.textContent = '0:00:00'; el.classList.remove('vb-is-running'); go.setAttribute('aria-label', 'Start'); save(); draw(); list.firstElementChild?.classList.add('vb-is-new'); emit(el, 'stop', { entry: e }); };
  go.addEventListener('click', () => (run ? stop() : start()));
  what.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (run) stop(); else start(); } });
  list.addEventListener('click', e => { const d = e.target.closest('.vb-timer-del'), a = e.target.closest('.vb-timer-again'); if (d) { entries.splice(+d.getAttribute('data-i'), 1); save(); draw(); } if (a) { const x = entries[+a.getAttribute('data-i')]; stop(); start(x.what, x.project); } });
  draw();
  return { el, start: () => start(), stop, get entries() { return entries.slice(); }, get running() { return run; } };
});

/* ----- timesheet: a week of hours, projects down and days across; type 1.5 or 1:30, totals per row and per day
   (a bar against the day target, over in red), the week against 40 h; add a row, move between weeks, submit (it
   locks). data-vb-rows='[{"project":"Web","task":"Design","hours":[2,3,0,4,1,0,0],"billable":true}]' vb:change, vb:submit ----- */
VB.register('timesheet', '.vb-timesheet', el => {
  const loc = locOf(el), target = +el.getAttribute('data-vb-target') || 8, weekT = target * 5;
  let week = mondayOf(dateOf(el.getAttribute('data-vb-week')) || new Date()), sheets = {}, locked = {};
  try { sheets[isoD(week)] = JSON.parse(el.getAttribute('data-vb-rows') || '[]'); } catch (_) { sheets[isoD(week)] = []; }
  const rows = () => (sheets[isoD(week)] = sheets[isoD(week)] || [{ project: '', task: '', hours: [0, 0, 0, 0, 0, 0, 0] }]);
  const parse = v => { v = String(v).trim().replace(',', '.'); const m = /^(\d+):(\d\d)$/.exec(v); return m ? +m[1] + +m[2] / 60 : +v || 0; };
  const show = h => (h ? (Math.round(h * 100) / 100).toString() : '');
  function draw() {
    const rs = rows(), lock = locked[isoD(week)], days = Array.from({ length: 7 }, (_, i) => addD(week, i));
    const dayT = days.map((_, i) => rs.reduce((a, r) => a + (+r.hours[i] || 0), 0)), tot = dayT.reduce((a, b) => a + b, 0), bill = rs.filter(r => r.billable).reduce((a, r) => a + r.hours.reduce((x, y) => x + (+y || 0), 0), 0);
    el.innerHTML = `<div class="vb-ts-head"><button type="button" class="vb-ts-nav" data-nav="-1" aria-label="Previous week">${icon('chevron-left')}</button><b>${escH(days[0].toLocaleDateString(loc, { day: 'numeric', month: 'short' }))} – ${escH(days[6].toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' }))}</b><button type="button" class="vb-ts-nav" data-nav="1" aria-label="Next week">${icon('chevron-right')}</button><span class="vb-ts-ring" style="--vb-p:${Math.min(1, tot / weekT)}"><em>${show(tot) || 0}</em><small>/ ${weekT} h</small></span><span class="vb-ts-bill">${show(bill) || 0} h billable</span>${lock ? `<span class="vb-badge vb-success" data-vb-variant="soft">${icon('check')} Submitted</span>` : `<button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-submit>Submit week</button>`}</div>
      <div class="vb-ts-scroll"><table class="vb-ts-table"><thead><tr><th>Project / task</th>${days.map(d => `<th class="${d.getDay() === 0 || d.getDay() === 6 ? 'vb-is-weekend' : ''}${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</th>`).join('')}<th>Total</th><th></th></tr></thead><tbody>${rs.map((r, i) => `<tr style="--vb-i:${i}"><td class="vb-ts-name"><input value="${escH(r.project)}" placeholder="Project" data-f="project" data-r="${i}"${lock ? ' disabled' : ''}><input value="${escH(r.task)}" placeholder="Task" data-f="task" data-r="${i}"${lock ? ' disabled' : ''}><label class="vb-ts-billable" title="Billable"><input type="checkbox" data-f="billable" data-r="${i}"${r.billable ? ' checked' : ''}${lock ? ' disabled' : ''}>$</label></td>${r.hours.map((h, d) => `<td><input class="vb-ts-h" inputmode="decimal" value="${show(+h)}" data-r="${i}" data-d="${d}" aria-label="${escH(r.project)} ${escH(days[d].toLocaleDateString(loc, { weekday: 'long' }))}"${lock ? ' disabled' : ''}></td>`).join('')}<td class="vb-ts-tot">${show(r.hours.reduce((a, b) => a + (+b || 0), 0)) || '0'}</td><td>${lock ? '' : `<button type="button" class="vb-ts-del" data-del="${i}" aria-label="${T('remove')}">${icon('x')}</button>`}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th>${lock ? '' : `<button type="button" class="vb-ts-add" data-add>${icon('plus')} Add a row</button>`}</th>${dayT.map((h, d) => `<td class="${h > target ? 'vb-is-over' : ''}"><span class="vb-ts-day" style="--vb-p:${Math.min(1, h / target)}"></span>${show(h) || 0}</td>`).join('')}<td class="vb-ts-tot">${show(tot) || 0}</td><td></td></tr></tfoot></table></div>`;
  }
  el.addEventListener('change', e => {
    const t = e.target, r = rows()[+t.getAttribute('data-r')]; if (!r) return;
    if (t.classList.contains('vb-ts-h')) r.hours[+t.getAttribute('data-d')] = parse(t.value);
    else if (t.type === 'checkbox') r.billable = t.checked; else r[t.getAttribute('data-f')] = t.value;
    const k = t.getAttribute('data-d'), f = t.getAttribute('data-f'), sel = t.classList.contains('vb-ts-h') ? `.vb-ts-h[data-r="${t.getAttribute('data-r')}"][data-d="${k}"]` : null;
    draw(); emit(el, 'change', { week: isoD(week), rows: rows() });
    const back = sel ? el.querySelector(sel) : el.querySelector(`[data-f="${f}"][data-r="${t.getAttribute('data-r')}"]`); if (back && t.type !== 'checkbox') { back.classList.add('vb-is-saved'); }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('vb-ts-h')) { e.preventDefault(); const r = +e.target.getAttribute('data-r'), d = +e.target.getAttribute('data-d'); e.target.dispatchEvent(new Event('change', { bubbles: true })); const n = el.querySelector(`.vb-ts-h[data-r="${r + (e.shiftKey ? -1 : 1)}"][data-d="${d}"]`) || el.querySelector(`.vb-ts-h[data-r="${r}"][data-d="${d}"]`); if (n) n.focus(); } });
  el.addEventListener('click', e => {
    const n = e.target.closest('[data-nav]'); if (n) { week = addD(week, 7 * +n.getAttribute('data-nav')); el.classList.remove('vb-is-sliding'); reflow(el); el.classList.add('vb-is-sliding'); el.style.setProperty('--vb-dir', n.getAttribute('data-nav')); draw(); return; }
    if (e.target.closest('[data-add]')) { rows().push({ project: '', task: '', hours: [0, 0, 0, 0, 0, 0, 0] }); draw(); el.querySelector(`[data-f="project"][data-r="${rows().length - 1}"]`).focus(); return; }
    const d = e.target.closest('[data-del]'); if (d) { rows().splice(+d.getAttribute('data-del'), 1); draw(); emit(el, 'change', { week: isoD(week), rows: rows() }); return; }
    if (e.target.closest('[data-submit]')) { locked[isoD(week)] = true; draw(); emit(el, 'submit', { week: isoD(week), rows: rows() }); }
  });
  draw();
  return { el, get rows() { return rows(); }, get week() { return isoD(week); } };
});

/* ----- scheduler: month, week and list views of events; drag an event to another day (month) or time (week), its
   lower edge to change the end, click a free day to add one. <div class="vb-scheduler" data-vb-date="2026-12-15"
   data-vb-view="month"><div class="vb-appt" data-vb-date="2026-12-15" data-vb-from="09:00" data-vb-to="10:00">Stand-up</div>
   (data-vb-end-date for several days, no times = all day). vb:change, vb:create, vb:select ----- */
VB.register('scheduler', '.vb-scheduler', el => {
  const loc = locOf(el);
  let cur = dateOf(el.getAttribute('data-vb-date')) || new Date(), view = el.getAttribute('data-vb-view') || 'month', seq = 0;
  const evs = [...el.querySelectorAll(':scope > .vb-appt')].map((n, i) => ({ id: `e${seq++}`, title: n.innerHTML, date: n.getAttribute('data-vb-date'), end: n.getAttribute('data-vb-end-date') || n.getAttribute('data-vb-date'), from: n.getAttribute('data-vb-from'), to: n.getAttribute('data-vb-to'), color: n.getAttribute('data-vb-color') || PALETTE[i % PALETTE.length] }));
  const H0 = hm2(el.getAttribute('data-vb-start')) ?? 7 * 60, H1 = hm2(el.getAttribute('data-vb-end')) ?? 20 * 60;
  el.innerHTML = `<div class="vb-sch-bar"><button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-go="today">${escH(VB.i18n.today || 'Today')}</button><button type="button" class="vb-sch-nav" data-go="-1" aria-label="Previous">${icon('chevron-left')}</button><button type="button" class="vb-sch-nav" data-go="1" aria-label="Next">${icon('chevron-right')}</button><h4 class="vb-sch-title"></h4><div class="vb-sch-views" role="tablist">${['month', 'week', 'list'].map(v => `<button type="button" role="tab" data-view="${v}">${v[0].toUpperCase()}${v.slice(1)}</button>`).join('')}</div></div><div class="vb-sch-body"></div>`;
  const body = el.querySelector('.vb-sch-body'), title = el.querySelector('.vb-sch-title');
  const on = (e, d) => { const a = dateOf(e.date), b = dateOf(e.end) || a; return d >= a && d <= b; };
  const chip = (e, d) => { const a = isoD(d) === e.date, b = isoD(d) === e.end; return `<div class="vb-sch-chip${e.from ? '' : ' vb-is-allday'}${a ? ' vb-is-first' : ''}${b ? ' vb-is-last' : ''}" data-id="${e.id}" style="--vb-ev:${e.color}" tabindex="0">${e.from && a ? `<time>${e.from}</time>` : ''}<span>${a || d.getDay() === 1 ? e.title : '&nbsp;'}</span></div>`; };
  function draw(dir = 0) {
    el.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-view') === view));
    body.style.setProperty('--vb-dir', dir); body.classList.remove('vb-is-sliding'); reflow(body); if (dir) body.classList.add('vb-is-sliding');
    if (view === 'month') {
      const first = new Date(cur.getFullYear(), cur.getMonth(), 1), start = mondayOf(first);
      title.textContent = first.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
      body.innerHTML = `<div class="vb-sch-month"><div class="vb-sch-wd">${Array.from({ length: 7 }, (_, i) => `<span>${escH(addD(start, i).toLocaleDateString(loc, { weekday: 'short' }))}</span>`).join('')}</div><div class="vb-sch-grid">${Array.from({ length: 42 }, (_, i) => {
        const d = addD(start, i), list = evs.filter(e => on(e, d)).sort((a, b) => (a.from ? 1 : 0) - (b.from ? 1 : 0) || String(a.from).localeCompare(String(b.from))), more = list.length - 3;
        return `<div class="vb-sch-day${d.getMonth() !== cur.getMonth() ? ' vb-is-outside' : ''}${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}" data-date="${isoD(d)}"><b>${d.getDate()}</b>${list.slice(0, 3).map(e => chip(e, d)).join('')}${more > 0 ? `<button type="button" class="vb-sch-more" data-more="${isoD(d)}">+${more} more</button>` : ''}</div>`;
      }).join('')}</div></div>`;
    } else if (view === 'week') {
      const start = mondayOf(cur), days = Array.from({ length: 7 }, (_, i) => addD(start, i));
      title.textContent = `${days[0].toLocaleDateString(loc, { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })}`;
      const hours = []; for (let t = Math.ceil(H0 / 60) * 60; t < H1; t += 60) hours.push(t);
      body.innerHTML = `<div class="vb-sch-week" style="--vb-span:${H1 - H0}"><div class="vb-sch-wk-head"><span></span>${days.map(d => `<span class="${isoD(d) === isoD(new Date()) ? 'vb-is-today' : ''}"><small>${escH(d.toLocaleDateString(loc, { weekday: 'short' }))}</small>${d.getDate()}</span>`).join('')}</div><div class="vb-sch-allday"><span>all day</span>${days.map(d => `<div data-date="${isoD(d)}">${evs.filter(e => !e.from && on(e, d)).map(e => chip(e, d)).join('')}</div>`).join('')}</div><div class="vb-sch-wk-body"><div class="vb-sch-hours">${hours.map(t => `<span style="--vb-t:${(t - H0) / (H1 - H0)}">${toHm(t)}</span>`).join('')}</div>${days.map(d => {
        const list = evs.filter(e => e.from && e.date === isoD(d)).map(e => ({ e, a: hm2(e.from), b: hm2(e.to) ?? hm2(e.from) + 60 })).sort((p, q) => p.a - q.a);
        const lanes = []; list.forEach(x => { let l = lanes.findIndex(z => z <= x.a); if (l < 0) { l = lanes.length; lanes.push(x.b); } else lanes[l] = x.b; x.l = l; });
        return `<div class="vb-sch-col${isoD(d) === isoD(new Date()) ? ' vb-is-today' : ''}" data-date="${isoD(d)}">${list.map(x => `<div class="vb-sch-ev" data-id="${x.e.id}" tabindex="0" style="--vb-ev:${x.e.color};--vb-top:${(x.a - H0) / (H1 - H0)};--vb-h:${(x.b - x.a) / (H1 - H0)};--vb-lane:${x.l};--vb-lanes:${lanes.length}"><time>${x.e.from} – ${x.e.to || ''}</time><span>${x.e.title}</span><i class="vb-sch-grip"></i></div>`).join('')}${isoD(d) === isoD(new Date()) ? `<span class="vb-sch-now" style="--vb-t:${((new Date().getHours() * 60 + new Date().getMinutes()) - H0) / (H1 - H0)}"></span>` : ''}</div>`;
      }).join('')}</div></div>`;
    } else {
      title.textContent = `From ${cur.toLocaleDateString(loc, { day: 'numeric', month: 'long' })}`;
      const days = Array.from({ length: 21 }, (_, i) => addD(cur, i)).map(d => [d, evs.filter(e => on(e, d))]).filter(([, l]) => l.length);
      body.innerHTML = `<div class="vb-sch-list">${days.map(([d, l], i) => `<section style="--vb-i:${i}"><h5><b>${d.getDate()}</b>${escH(d.toLocaleDateString(loc, { weekday: 'long', month: 'short' }))}</h5>${l.map(e => `<div class="vb-sch-row" data-id="${e.id}" style="--vb-ev:${e.color}"><i></i><time>${e.from ? `${e.from} – ${e.to || ''}` : 'all day'}</time><span>${e.title}</span></div>`).join('')}</section>`).join('') || '<p class="vb-sch-empty">Nothing planned.</p>'}</div>`;
    }
  }
  el.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { const k = g.getAttribute('data-go'); if (k === 'today') cur = new Date(); else { const n = +k; cur = view === 'month' ? new Date(cur.getFullYear(), cur.getMonth() + n, 1) : addD(cur, n * (view === 'week' ? 7 : 14)); } draw(k === 'today' ? 0 : +k); return; }
    const v = e.target.closest('[data-view]'); if (v) { view = v.getAttribute('data-view'); draw(); return; }
    const m = e.target.closest('[data-more]'); if (m) { cur = dateOf(m.getAttribute('data-more')); view = 'week'; draw(); return; }
    const c = e.target.closest('[data-id]'); if (c) { el.querySelectorAll('.vb-is-picked').forEach(x => x.classList.remove('vb-is-picked')); el.querySelectorAll(`[data-id="${c.getAttribute('data-id')}"]`).forEach(x => x.classList.add('vb-is-picked')); emit(el, 'select', { event: evs.find(x => x.id === c.getAttribute('data-id')) }); return; }
    const day = e.target.closest('.vb-sch-day'); if (day && !el.classList.contains('vb-is-sorting')) quickAdd(day);
  });
  /* add in place: a small input in the day */
  function quickAdd(day) {
    if (day.querySelector('.vb-sch-new')) return;
    day.insertAdjacentHTML('beforeend', '<input class="vb-sch-new" placeholder="New event">');
    const inp = day.querySelector('.vb-sch-new'); inp.focus();
    const done = ok => { const t = inp.value.trim(); inp.remove(); if (ok && t) { const ev = { id: `e${seq++}`, title: escH(t), date: day.getAttribute('data-date'), end: day.getAttribute('data-date'), color: PALETTE[seq % PALETTE.length] }; evs.push(ev); draw(); emit(el, 'create', { event: ev }); } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => done(true));
  }
  /* drag: month chips to another day; week events in time (snap 15 min), their grip for the end, sideways to another day */
  pdrag(body, {
    selector: '.vb-sch-chip, .vb-sch-ev',
    start(e, n) { const ev = evs.find(x => x.id === n.getAttribute('data-id')); const col = n.closest('.vb-sch-col'); return { n, ev, o: { ...ev }, resize: !!e.target.closest('.vb-sch-grip'), ph: col ? col.getBoundingClientRect().height : 0 }; },
    move(e, s, dx, dy) {
      el.classList.add('vb-is-sorting'); s.n.classList.add('vb-is-moving');
      const over = document.elementFromPoint(e.clientX, e.clientY), cell = over && over.closest && over.closest('[data-date]');
      const shift = cell ? daysBetween(dateOf(s.o.date), dateOf(cell.getAttribute('data-date'))) : 0;
      if (s.n.classList.contains('vb-sch-ev') && s.ph) {
        const dm = Math.round(dy / s.ph * (H1 - H0) / 15) * 15, a = hm2(s.o.from), b = hm2(s.o.to) ?? a + 60;
        if (s.resize) s.ev.to = toHm(clamp(b + dm, a + 15, H1)); else { const na = clamp(a + dm, H0, H1 - (b - a)); s.ev.from = toHm(na); s.ev.to = toHm(na + b - a); s.ev.date = s.ev.end = isoD(addD(dateOf(s.o.date), shift)); }
      } else { s.ev.date = isoD(addD(dateOf(s.o.date), shift)); s.ev.end = isoD(addD(dateOf(s.o.end), shift)); }
      const key = JSON.stringify([s.ev.date, s.ev.from, s.ev.to]); if (key !== s.last) { s.last = key; draw(); s.n = body.querySelector(`[data-id="${s.ev.id}"]`) || s.n; s.n.classList.add('vb-is-moving'); }
    },
    end(e, s, moved) { setTimeout(() => el.classList.remove('vb-is-sorting')); if (!moved) return; draw(); body.querySelectorAll(`[data-id="${s.ev.id}"]`).forEach(x => x.classList.add('vb-is-dropped')); emit(el, 'change', { event: s.ev, before: s.o }); }
  });
  draw();
  return { el, get events() { return evs.map(e => ({ ...e })); }, add(ev) { evs.push({ id: `e${seq++}`, color: PALETTE[seq % PALETTE.length], end: ev.date, ...ev }); draw(); }, view(v) { view = v; draw(); }, go(d) { cur = dateOf(d) || cur; draw(); } };
});

/* ----- booking page: pick a length, a day (only days someone works) and a time; "round-robin" gives the meeting to
   the free host with the fewest bookings ("collective": everyone must be free; "choose": the guest picks). Then a
   short form and a confirmation with an .ics file. data-vb-hosts='[{"name":"Ada","hours":"09:00-17:00","days":"1-5",
   "busy":["2026-12-16 10:00-11:00"]}]' data-vb-durations="15,30,60" data-vb-mode. vb:book { start, end, host, guest } ----- */
VB.register('booking', '.vb-booking', el => {
  const loc = locOf(el);
  let hosts = []; try { hosts = JSON.parse(el.getAttribute('data-vb-hosts') || '[]'); } catch (_) { hosts = []; }
  hosts.forEach(h => { h.count = h.count || 0; const [a, b] = (h.hours || '09:00-17:00').split('-'); h.a = hm2(a); h.b = hm2(b); const [d0, d1] = (h.days || '1-5').split('-').map(Number); h.days = Array.from({ length: 7 }, (_, d) => (d1 >= d0 ? d >= d0 && d <= d1 : d >= d0 || d <= d1)); h.busy = (h.busy || []).map(x => { const m = /(\S+)\s+(\d\d:\d\d)-(\d\d:\d\d)/.exec(x); return m && { d: m[1], a: hm2(m[2]), b: hm2(m[3]) }; }).filter(Boolean); });
  const durs = (el.getAttribute('data-vb-durations') || '15,30,60').split(',').map(Number), mode = el.getAttribute('data-vb-mode') || 'round-robin';
  let dur = durs.includes(30) ? 30 : durs[0], day = null, slot = null, pickHost = null;
  const free = (h, d, a) => h.days[d.getDay()] && a >= h.a && a + dur <= h.b && !h.busy.some(x => x.d === isoD(d) && a < x.b && a + dur > x.a) && (isoD(d) !== isoD(new Date()) || a > new Date().getHours() * 60 + new Date().getMinutes());
  const who = (d, a) => { const f = hosts.filter(h => free(h, d, a)); if (mode === 'collective') return f.length === hosts.length ? f : []; if (mode === 'choose') return f; return f.sort((x, y) => x.count - y.count).slice(0, 1); };
  const slots = d => { const out = []; for (let a = Math.min(...hosts.map(h => h.a)); a + dur <= Math.max(...hosts.map(h => h.b)); a += Math.min(30, dur)) { const w = who(d, a); if (w.length) out.push({ a, w }); } return out; };
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return 'UTC'; } })();
  el.innerHTML = `<div class="vb-bk-steps"><section class="vb-bk-pick"><aside class="vb-bk-info"><div class="vb-avatar-group">${hosts.map(h => `<span class="vb-avatar vb-sm" data-vb-name="${escH(h.name)}"></span>`).join('')}</div><small>${escH(hosts.map(h => h.name.split(' ')[0]).join(', '))}</small><h4>${escH(el.getAttribute('data-vb-title') || 'Intro call')}</h4><p>${icon('clock2')} <span class="vb-bk-dur"></span></p><div class="vb-bk-durs">${durs.map(d => `<button type="button" data-dur="${d}">${d} min</button>`).join('')}</div><p class="vb-bk-mode">${icon(mode === 'collective' ? 'users' : 'refresh')} ${mode === 'collective' ? 'With the whole team' : mode === 'choose' ? 'Pick who you meet' : 'Round-robin: you meet whoever is free (balanced)'}</p><p class="vb-bk-tz">${icon('globe2')} ${escH(tz)}</p></aside><div class="vb-bk-cal"></div><div class="vb-bk-slots"><b class="vb-bk-day">Pick a day</b><div class="vb-bk-list"></div></div></section><section class="vb-bk-form" hidden><button type="button" class="vb-bk-back">${icon('chevron-left')} Back</button><div class="vb-bk-sum"></div><label class="vb-field" data-vb-variant="outline"><input class="vb-field-input" id="${el.id || 'bk'}-n" required><span class="vb-field-label"><span class="vb-field-text">Your name</span></span></label><label class="vb-field" data-vb-variant="outline"><input class="vb-field-input" type="email" id="${el.id || 'bk'}-e" required><span class="vb-field-label"><span class="vb-field-text">E-mail</span></span></label><label class="vb-field" data-vb-variant="outline"><textarea class="vb-field-input" rows="2"></textarea><span class="vb-field-label"><span class="vb-field-text">Anything we should know?</span></span></label><button type="button" class="vb-btn" data-vb-variant="swap-up" data-confirm>Confirm booking</button></section><section class="vb-bk-done" hidden></section></div>`;
  VB.init(el);
  const pick = el.querySelector('.vb-bk-pick'), form = el.querySelector('.vb-bk-form'), done = el.querySelector('.vb-bk-done'), list = el.querySelector('.vb-bk-list');
  const step = s => { [pick, form, done].forEach(x => { x.hidden = x !== s; }); s.classList.remove('vb-is-in'); reflow(s); s.classList.add('vb-is-in'); };
  const when = () => `${day.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}, ${toHm(slot.a)} – ${toHm(slot.a + dur)}`;
  function drawSlots() {
    el.querySelector('.vb-bk-dur').textContent = `${dur} min`;
    el.querySelectorAll('[data-dur]').forEach(b => b.classList.toggle('vb-is-on', +b.getAttribute('data-dur') === dur));
    if (!day) { list.innerHTML = '<p class="vb-bk-hint">Days with free times are in bold.</p>'; return; }
    el.querySelector('.vb-bk-day').textContent = day.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
    const s = slots(day);
    list.innerHTML = s.length ? s.map((x, i) => `<div class="vb-bk-slot" style="--vb-i:${i}"><button type="button" data-a="${x.a}">${toHm(x.a)}${mode === 'choose' ? '' : `<span class="vb-avatar vb-xs" data-vb-name="${escH(x.w[0].name)}" title="${escH(x.w.map(h => h.name).join(', '))}"></span>`}</button><button type="button" class="vb-bk-next" data-next="${x.a}" tabindex="-1">Next</button></div>`).join('') : '<p class="vb-bk-hint">No free time that day.</p>';
    VB.init(list);
  }
  const cal = calendarUI(el.querySelector('.vb-bk-cal'), { mode: 'single', loc, first: +(el.getAttribute('data-vb-first-day') ?? 1), min: new Date(), disable: d => !slots(d).length, onPick(c) { day = c.value; slot = null; drawSlots(); } });
  el.addEventListener('click', e => {
    const d = e.target.closest('[data-dur]'); if (d) { dur = +d.getAttribute('data-dur'); if (cal.render) cal.render(); drawSlots(); return; }
    const a = e.target.closest('[data-a]'); if (a) { list.querySelectorAll('.vb-bk-slot').forEach(x => x.classList.toggle('vb-is-picked', x.contains(a))); slot = { a: +a.getAttribute('data-a') }; return; }
    const n = e.target.closest('[data-next]'); if (n) {
      slot = slots(day).find(x => x.a === +n.getAttribute('data-next'));
      pickHost = slot.w[0];
      el.querySelector('.vb-bk-sum').innerHTML = `<div class="vb-bk-card"><h4>${escH(el.getAttribute('data-vb-title') || 'Intro call')}</h4><p>${icon('calendar')} ${escH(when())}</p><p>${mode === 'collective' ? icon('users') : `<span class="vb-avatar vb-xs" data-vb-name="${escH(pickHost.name)}"></span>`} ${escH(mode === 'collective' ? hosts.map(h => h.name).join(', ') : pickHost.name)}</p>${mode === 'choose' && slot.w.length > 1 ? `<select class="vb-bk-host" aria-label="Host">${slot.w.map((h, i) => `<option value="${i}">${escH(h.name)}</option>`).join('')}</select>` : ''}</div>`;
      VB.init(el.querySelector('.vb-bk-sum'));
      const hs = el.querySelector('.vb-bk-host'); if (hs) hs.addEventListener('change', () => { pickHost = slot.w[+hs.value]; });
      step(form); setTimeout(() => form.querySelector('input').focus(), 50); return;
    }
    if (e.target.closest('.vb-bk-back')) { step(pick); return; }
    if (e.target.closest('[data-confirm]')) {
      const [nm, em] = form.querySelectorAll('input'); if (!nm.value.trim() || !/^\S+@\S+\.\S+$/.test(em.value)) { form.querySelectorAll('.vb-field').forEach((f, i) => f.classList.toggle('vb-is-invalid', i === 0 ? !nm.value.trim() : i === 1 ? !/^\S+@\S+\.\S+$/.test(em.value) : false)); return; }
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(slot.a / 60), slot.a % 60), end = new Date(start.getTime() + dur * 6e4);
      const hs = mode === 'collective' ? hosts : [pickHost]; hs.forEach(h => { h.count++; h.busy.push({ d: isoD(day), a: slot.a, b: slot.a + dur }); });
      const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Variants Bootstrap//Booking//EN\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@vb\r\nDTSTAMP:${stamp(new Date())}\r\nDTSTART:${stamp(start)}\r\nDTEND:${stamp(end)}\r\nSUMMARY:${(el.getAttribute('data-vb-title') || 'Meeting').replace(/[,;]/g, ' ')} with ${hs.map(h => h.name).join(' and ')}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
      done.innerHTML = `<div class="vb-bk-ok"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><h4>You are booked</h4><p>${escH(when())}</p><p>with <b>${escH(hs.map(h => h.name).join(', '))}</b>${mode === 'round-robin' ? ' (round-robin)' : ''}</p><p class="vb-bk-hint">A confirmation is on its way to ${escH(em.value)}.</p><a class="vb-btn vb-sm" data-vb-fill="outline" download="meeting.ics" href="data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}">${icon('calendar')} Add to calendar</a> <button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-again>Book another</button></div>`;
      step(done);
      emit(el, 'book', { start, end, hosts: hs.map(h => h.name), guest: { name: nm.value, email: em.value } });
      return;
    }
    if (e.target.closest('[data-again]')) { slot = null; form.querySelectorAll('input, textarea').forEach(i => { i.value = ''; }); drawSlots(); step(pick); }
  });
  drawSlots();
  return { el, get hosts() { return hosts.map(h => ({ name: h.name, bookings: h.count })); } };
});

// ---- 13-collab.js ----
/* ==========================================================================
   Collaboration: anchored comment threads, version history with a diff, a threaded team feed, a video / audio call
   grid, live polls, a Q&A moderation queue, a voice recorder that writes what you say
   ========================================================================== */
const ago = t => P.relTime(new Date(t));
const msgHtml = m => `<div class="vb-cm-msg"><span class="vb-avatar vb-xs" data-vb-name="${escH(m.who)}"></span><div><b>${escH(m.who)}</b> <time>${escH(m.time ? ago(m.time) : 'now')}</time><p>${escH(m.text)}</p></div></div>`;

/* ----- anchored comments: <div class="vb-comments" data-vb-threads='{"t1":[{"who":"Ada","text":"...","time":...}]}'>
   <div class="vb-comments-doc">text with <mark data-vb-thread="t1">anchors</mark></div></div>; the threads sit in the
   margin next to their anchors (pushed down so they never overlap), hover / click links a card and its text; select
   any text to start a new thread; reply, resolve. vb:comment, vb:resolve ----- */
VB.register('comments', '.vb-comments', el => {
  let threads = {}; try { threads = JSON.parse(el.getAttribute('data-vb-threads') || '{}'); } catch (_) { threads = {}; }
  const me = el.getAttribute('data-vb-user') || 'You';
  const doc = el.querySelector('.vb-comments-doc') || el.firstElementChild;
  const rail = document.createElement('aside'); rail.className = 'vb-cm-rail'; el.appendChild(rail);
  const add = document.createElement('button'); add.type = 'button'; add.className = 'vb-cm-add'; add.innerHTML = `${icon('chat')} Comment`; add.hidden = true; el.appendChild(add);
  let active = null;
  const card = id => rail.querySelector(`[data-thread="${CSS.escape(id)}"]`), marks = id => doc.querySelectorAll(`mark[data-vb-thread="${CSS.escape(id)}"]`);
  function draw() {
    rail.innerHTML = Object.entries(threads).filter(([id]) => marks(id).length).map(([id, list]) => `<article class="vb-cm-card${list.resolved ? ' vb-is-resolved' : ''}" data-thread="${escH(id)}" tabindex="0">${list.map(msgHtml).join('')}<div class="vb-cm-reply"><input placeholder="Reply…" aria-label="Reply"><button type="button" class="vb-cm-resolve" title="Resolve">${icon('check')}</button></div></article>`).join('');
    VB.init(rail); place();
  }
  /* each card at its anchor's height, pushed down past the one above */
  function place() {
    const top0 = el.getBoundingClientRect().top; let y = 0;
    [...rail.children].map(c => { const m = marks(c.getAttribute('data-thread'))[0]; return [c, m ? m.getBoundingClientRect().top - top0 : 0]; }).sort((a, b) => a[1] - b[1]).forEach(([c, want]) => {
      const t = active === c.getAttribute('data-thread') ? Math.max(0, want - 8) : Math.max(y, want - 8);
      c.style.transform = `translateY(${t}px)`; y = t + c.offsetHeight + 10;
    });
  }
  const activate = id => { active = id; doc.querySelectorAll('mark[data-vb-thread]').forEach(m => m.classList.toggle('vb-is-active', m.getAttribute('data-vb-thread') === id)); rail.querySelectorAll('.vb-cm-card').forEach(c => c.classList.toggle('vb-is-active', c.getAttribute('data-thread') === id)); place(); };
  doc.addEventListener('click', e => { const m = e.target.closest('mark[data-vb-thread]'); if (m) activate(m.getAttribute('data-vb-thread')); });
  doc.addEventListener('mouseover', e => { const m = e.target.closest('mark[data-vb-thread]'); rail.querySelectorAll('.vb-cm-card').forEach(c => c.classList.toggle('vb-is-hot', !!m && c.getAttribute('data-thread') === m.getAttribute('data-vb-thread'))); });
  rail.addEventListener('focusin', e => { const c = e.target.closest('.vb-cm-card'); if (c && active !== c.getAttribute('data-thread')) activate(c.getAttribute('data-thread')); });
  rail.addEventListener('click', e => {
    const c = e.target.closest('.vb-cm-card'); if (!c) return; const id = c.getAttribute('data-thread');
    if (e.target.closest('.vb-cm-resolve')) { threads[id].resolved = !threads[id].resolved; marks(id).forEach(m => m.classList.toggle('vb-is-resolved', threads[id].resolved)); draw(); emit(el, 'resolve', { thread: id, resolved: threads[id].resolved }); return; }
    if (active !== id) activate(id);
  });
  rail.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('.vb-cm-reply input') || !e.target.value.trim()) return;
    const id = e.target.closest('.vb-cm-card').getAttribute('data-thread'), m = { who: me, text: e.target.value.trim(), time: Date.now() };
    threads[id].push(m); draw(); activate(id); const n = card(id); n.querySelector('.vb-cm-msg:last-of-type').classList.add('vb-is-new'); n.querySelector('input').focus();
    emit(el, 'comment', { thread: id, message: m });
  });
  /* a selection in the document offers "Comment" */
  document.addEventListener('selectionchange', () => {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !doc.contains(s.anchorNode) || !doc.contains(s.focusNode)) { setTimeout(() => { if (!add.matches(':hover')) add.hidden = true; }, 150); return; }
    const r = s.getRangeAt(0).getBoundingClientRect(), b = el.getBoundingClientRect();
    add.style.left = `${r.left - b.left + r.width / 2}px`; add.style.top = `${r.top - b.top - 6}px`; add.hidden = false;
  });
  add.addEventListener('mousedown', e => e.preventDefault());
  add.addEventListener('click', () => {
    const s = getSelection(); if (!s.rangeCount) return;
    const id = uid('th'), m = document.createElement('mark'); m.setAttribute('data-vb-thread', id);
    try { s.getRangeAt(0).surroundContents(m); } catch (_) { const r = s.getRangeAt(0); m.appendChild(r.extractContents()); r.insertNode(m); }
    s.removeAllRanges(); add.hidden = true; threads[id] = []; draw(); activate(id);
    const c = card(id); c.classList.add('vb-is-new'); c.querySelector('input').placeholder = 'Add a comment…'; c.querySelector('input').focus();
  });
  if (window.ResizeObserver) new ResizeObserver(() => place()).observe(el);
  draw();
  return { el, get threads() { return JSON.parse(JSON.stringify(threads)); }, activate };
});

/* ----- version history & diff: <div class="vb-diff"><template data-vb-version="v3" data-vb-author="Ada" data-vb-time="...">text</template>…
   the versions down the side, the change from the one before (or any two: Shift-click) as a unified or split diff with
   the changed words marked, +n / -n, "Restore". VB.diff(a, b) is the line diff on its own. vb:restore ----- */
function lcs(a, b) {
  const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push(['=', a[i], b[j]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]);
  return out;
}
const wordDiff = (a, b) => { const tk = s => s.split(/(\s+|[.,;:!?()])/).filter(x => x !== ''); const d = lcs(tk(a), tk(b)); return [d.filter(x => x[0] !== '+').map(x => (x[0] === '-' ? `<del>${escH(x[1])}</del>` : escH(x[1]))).join(''), d.filter(x => x[0] !== '-').map(x => (x[0] === '+' ? `<ins>${escH(x[1])}</ins>` : escH(x[x[0] === '=' ? 2 : 1]))).join('')]; };
VB.diff = (a, b) => lcs(String(a).split('\n'), String(b).split('\n'));
VB.register('diff', '.vb-diff', el => {
  const vers = [...el.querySelectorAll(':scope > template')].map((t, i) => ({ id: t.getAttribute('data-vb-version') || `v${i + 1}`, who: t.getAttribute('data-vb-author') || '', time: t.getAttribute('data-vb-time'), note: t.getAttribute('data-vb-note') || '', text: t.innerHTML.replace(/^\n/, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') }));
  let sel = vers.length - 1, base = Math.max(0, sel - 1), mode = el.getAttribute('data-vb-view') || 'unified';
  el.innerHTML = `<aside class="vb-df-list"></aside><section class="vb-df-main"><header class="vb-df-head"></header><div class="vb-df-body"></div></section>`;
  const list = el.querySelector('.vb-df-list'), head = el.querySelector('.vb-df-head'), body = el.querySelector('.vb-df-body');
  function draw() {
    list.innerHTML = vers.map((v, i) => i).reverse().map(i => { const v = vers[i]; return `<button type="button" class="vb-df-ver${i === sel ? ' vb-is-on' : ''}${i === base && base !== sel ? ' vb-is-base' : ''}" data-i="${i}"><span class="vb-avatar vb-xs" data-vb-name="${escH(v.who)}"></span><span><b>${escH(v.note || v.id)}</b><small>${escH(v.who)}${v.time ? ` · ${escH(ago(+v.time || v.time))}` : ''}</small></span>${i === vers.length - 1 ? '<em>current</em>' : ''}</button>`; }).join('');
    const d = VB.diff(vers[base].text, vers[sel].text), add = d.filter(x => x[0] === '+').length, rem = d.filter(x => x[0] === '-').length;
    head.innerHTML = `<b>${escH(vers[base].id)} → ${escH(vers[sel].id)}</b><span class="vb-df-stat"><ins>+${add}</ins><del>−${rem}</del><i style="--a:${add};--r:${rem}"></i></span><span class="vb-df-views"><button type="button" data-v="unified"${mode === 'unified' ? ' class="vb-is-on"' : ''}>Unified</button><button type="button" data-v="split"${mode === 'split' ? ' class="vb-is-on"' : ''}>Split</button></span>${sel < vers.length - 1 ? `<button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-restore>${icon('history')} Restore ${escH(vers[sel].id)}</button>` : ''}`;
    /* pair a removed line with the added one after it to mark the changed words */
    const rows = []; let ln = 0, rn = 0;
    for (let k = 0; k < d.length; k++) {
      const x = d[k];
      if (x[0] === '=') { ln++; rn++; rows.push(['=', ln, rn, escH(x[1]), escH(x[2])]); }
      else if (x[0] === '-' && d[k + 1] && d[k + 1][0] === '+') { const [a, b] = wordDiff(x[1], d[k + 1][1]); ln++; rn++; rows.push(['~', ln, rn, a, b]); k++; }
      else if (x[0] === '-') { ln++; rows.push(['-', ln, '', escH(x[1]), '']); }
      else { rn++; rows.push(['+', '', rn, '', escH(x[1])]); }
    }
    body.className = `vb-df-body vb-is-${mode}`;
    body.innerHTML = mode === 'split'
      ? rows.map((r, i) => `<div class="vb-df-row vb-is-${{ '=': 'same', '~': 'change', '-': 'del', '+': 'add' }[r[0]]}" style="--vb-i:${i}"><span class="vb-df-n">${r[1]}</span><code>${r[3] || ' '}</code><span class="vb-df-n">${r[2]}</span><code>${r[4] || ' '}</code></div>`).join('')
      : rows.flatMap((r, i) => (r[0] === '~' ? [['-', r[1], '', r[3]], ['+', '', r[2], r[4]]] : [[r[0], r[1], r[2], r[0] === '+' ? r[4] : r[3]]]).map(x => `<div class="vb-df-row vb-is-${{ '=': 'same', '-': 'del', '+': 'add' }[x[0]]}" style="--vb-i:${i}"><span class="vb-df-n">${x[1]}</span><span class="vb-df-n">${x[2]}</span><span class="vb-df-sign">${x[0] === '=' ? ' ' : x[0]}</span><code>${x[3] || ' '}</code></div>`)).join('');
    VB.init(list);
  }
  el.addEventListener('click', e => {
    const v = e.target.closest('.vb-df-ver'); if (v) { const i = +v.getAttribute('data-i'); if (e.shiftKey) base = i; else { sel = i; base = Math.max(0, i - 1); } if (base > sel) [base, sel] = [sel, base]; draw(); return; }
    const m = e.target.closest('[data-v]'); if (m) { mode = m.getAttribute('data-v'); draw(); return; }
    if (e.target.closest('[data-restore]')) { vers.push({ ...vers[sel], id: `v${vers.length + 1}`, note: `Restored ${vers[sel].id}`, time: Date.now(), who: el.getAttribute('data-vb-user') || 'You' }); emit(el, 'restore', { version: vers[sel], text: vers[sel].text }); sel = vers.length - 1; base = sel - 1; draw(); list.querySelector('.vb-df-ver').classList.add('vb-is-new'); }
  });
  draw();
  return { el, get versions() { return vers.map(v => ({ ...v })); }, compare(a, b) { base = a; sel = b; draw(); } };
});

/* ----- team feed: a channel -- messages grouped by day (sticky dividers), runs by one person folded together,
   reactions that count (click to add yours), "n replies" opens the thread on the side, a composer with @mentions
   (the autocomplete engine) and emoji; data-vb-messages JSON. vb:send, vb:react ----- */
VB.register('feed', '.vb-feed', el => {
  let msgs = []; try { msgs = JSON.parse(el.getAttribute('data-vb-messages') || '[]'); } catch (_) { msgs = []; }
  const me = el.getAttribute('data-vb-user') || 'You', people = [...new Set(msgs.flatMap(m => [m.who, ...(m.replies || []).map(r => r.who)]))];
  msgs.forEach((m, i) => { m.id = m.id || `m${i}`; m.reactions = m.reactions || {}; m.replies = m.replies || []; });
  el.innerHTML = `<header class="vb-fd-head">${icon('hash')}<b>${escH(el.getAttribute('data-vb-channel') || 'general')}</b><span class="vb-avatar-group">${people.slice(0, 4).map(p => `<span class="vb-avatar vb-xs" data-vb-name="${escH(p)}"></span>`).join('')}</span></header><div class="vb-fd-main"><div class="vb-fd-list"></div><aside class="vb-fd-thread" hidden></aside></div><form class="vb-fd-compose"><span class="vb-field vb-fd-field" data-vb-variant="outline" data-vb-anim="pop"><input class="vb-field-input" placeholder="Message #${escH(el.getAttribute('data-vb-channel') || 'general')}" aria-label="Message"></span><button type="submit" class="vb-btn" data-vb-variant="lift" aria-label="${T('send')}">${icon('send')}</button></form>`;
  const list = el.querySelector('.vb-fd-list'), thread = el.querySelector('.vb-fd-thread'), form = el.querySelector('.vb-fd-compose'), input = form.querySelector('input');
  /* @mentions: the suggestion engine on the last word that starts with @ */
  suggester(form.querySelector('.vb-field'), input, { hideEmpty: true, source: () => { const m = /@(\w*)$/.exec(input.value); if (!m) return []; return people.filter(p => p.toLowerCase().startsWith(m[1].toLowerCase()) || p.toLowerCase().includes(` ${m[1].toLowerCase()}`)).map(p => ({ value: input.value.replace(/@\w*$/, `@${p.split(' ')[0]} `), label: p, q: m[1] })); } });
  const dayOf = t => new Date(t).toDateString(), dayLab = t => { const d = new Date(t), today = new Date(); return dayOf(t) === dayOf(today) ? (VB.i18n.today || 'Today') : dayOf(t) === dayOf(today - dayMs) ? (VB.i18n.yesterday || 'Yesterday') : d.toLocaleDateString(locOf(el), { weekday: 'long', day: 'numeric', month: 'long' }); };
  const textHtml = t => escH(t).replace(/@(\w+)/g, '<span class="vb-fd-mention">@$1</span>');
  const reacts = m => `<div class="vb-fd-reacts">${Object.entries(m.reactions).filter(([, w]) => w.length).map(([e, w]) => `<button type="button" class="vb-fd-react${w.includes(me) ? ' vb-is-mine' : ''}" data-r="${escH(e)}" title="${escH(w.join(', '))}">${e} <b>${w.length}</b></button>`).join('')}<button type="button" class="vb-fd-react vb-fd-add" data-pick aria-label="React">${icon('smile')}+</button></div>`;
  const one = (m, compact, inThread) => `<div class="vb-fd-msg${compact ? ' vb-is-compact' : ''}" data-id="${m.id}">${compact ? `<time class="vb-fd-t">${new Date(m.time).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' })}</time>` : `<span class="vb-avatar vb-sm" data-vb-name="${escH(m.who)}"></span>`}<div class="vb-fd-body">${compact ? '' : `<div class="vb-fd-meta"><b>${escH(m.who)}</b><time>${new Date(m.time).toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' })}</time></div>`}<p>${textHtml(m.text)}</p>${reacts(m)}${!inThread && m.replies.length ? `<button type="button" class="vb-fd-replies" data-thread="${m.id}"><span class="vb-avatar-group">${[...new Set(m.replies.map(r => r.who))].slice(0, 3).map(p => `<span class="vb-avatar vb-xs" data-vb-name="${escH(p)}"></span>`).join('')}</span>${m.replies.length} ${m.replies.length === 1 ? 'reply' : 'replies'}<small>last ${escH(ago(m.replies[m.replies.length - 1].time))}</small></button>` : ''}</div><span class="vb-fd-tools"><button type="button" data-pick aria-label="React">${icon('smile')}</button>${inThread ? '' : `<button type="button" data-thread="${m.id}" aria-label="Reply in thread">${icon('reply')}</button>`}</span></div>`;
  function draw(newId) {
    let out = '', last = null, prev = null;
    msgs.forEach(m => { if (dayOf(m.time) !== last) { out += `<div class="vb-fd-day"><span>${escH(dayLab(m.time))}</span></div>`; last = dayOf(m.time); prev = null; } out += one(m, prev && prev.who === m.who && m.time - prev.time < 5 * 6e4); prev = m; });
    list.innerHTML = out; VB.init(list);
    if (newId) { const n = list.querySelector(`[data-id="${newId}"]`); if (n) n.classList.add('vb-is-new'); }
    list.scrollTop = list.scrollHeight;
  }
  let openId = null;
  function drawThread() {
    const m = msgs.find(x => x.id === openId); if (!m) { thread.hidden = true; return; }
    thread.hidden = false;
    thread.innerHTML = `<header><b>Thread</b><button type="button" class="vb-close" data-close aria-label="Close"></button></header><div class="vb-fd-tlist">${one(m, false, true)}<div class="vb-fd-day vb-is-sub"><span>${m.replies.length} ${m.replies.length === 1 ? 'reply' : 'replies'}</span></div>${m.replies.map((r, i) => one({ ...r, id: `${m.id}.${i}`, reactions: r.reactions || {} }, false, true)).join('')}</div><form class="vb-fd-tform"><input placeholder="Reply…" aria-label="Reply"></form>`;
    VB.init(thread);
  }
  el.addEventListener('click', e => {
    const th = e.target.closest('[data-thread]'); if (th) { openId = th.getAttribute('data-thread'); drawThread(); thread.classList.remove('vb-is-in'); reflow(thread); thread.classList.add('vb-is-in'); return; }
    if (e.target.closest('[data-close]')) { openId = null; drawThread(); return; }
    const r = e.target.closest('[data-r], [data-pick]'); if (!r) return;
    const node = r.closest('[data-id]'), id = node.getAttribute('data-id'), [mid, ri] = id.split('.');
    const m = ri !== undefined ? msgs.find(x => x.id === mid).replies[+ri] : msgs.find(x => x.id === mid); m.reactions = m.reactions || {};
    const emo = r.getAttribute('data-r') || ['👍', '🎉', '❤️', '😄', '🚀', '👀'][Math.floor(Math.random() * 6)];
    const w = m.reactions[emo] = m.reactions[emo] || []; const k = w.indexOf(me); if (k >= 0) w.splice(k, 1); else w.push(me);
    if (ri !== undefined || openId === mid) drawThread(); draw();
    const b = el.querySelector(`[data-id="${id}"] [data-r="${CSS.escape(emo)}"]`); if (b) b.classList.add('vb-is-pop');
    emit(el, 'react', { message: m, emoji: emo, on: k < 0 });
  });
  const send = (text, parent) => {
    const m = { id: uid('msg'), who: me, text, time: Date.now(), reactions: {}, replies: [] };
    if (parent) { parent.replies.push(m); drawThread(); draw(); thread.querySelector('.vb-fd-msg:last-child')?.classList.add('vb-is-new'); } else { msgs.push(m); draw(m.id); }
    emit(el, 'send', { message: m, thread: parent ? parent.id : null });
  };
  form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; input.dispatchEvent(new Event('input')); send(t); });
  thread.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; send(t, msgs.find(x => x.id === openId)); thread.querySelector('.vb-fd-tform input').focus(); });
  draw();
  return { el, send: t => send(t), receive(m) { msgs.push({ id: uid('msg'), time: Date.now(), reactions: {}, replies: [], ...m }); draw(msgs[msgs.length - 1].id); }, get messages() { return msgs; } };
});

/* ----- call grid: participant tiles that re-arrange by count (grid) or one big speaker and a strip (speaker), a ring
   on whoever talks, muted / hand-raised badges, floating reactions; the bar: microphone, camera (your real camera in
   your tile), screen share, raise hand, reactions, leave. data-vb-people JSON; .speaking(name). vb:leave ----- */
VB.register('callgrid', '.vb-callgrid', el => {
  let people = []; try { people = JSON.parse(el.getAttribute('data-vb-people') || '[]'); } catch (_) { people = []; }
  const me = { name: el.getAttribute('data-vb-user') || 'You', me: true, muted: false, cam: false };
  people = [me, ...people];
  let layout = el.getAttribute('data-vb-layout') || 'grid', stream = null, screen = null, started = Date.now();
  el.innerHTML = `<div class="vb-cg-tiles"></div><div class="vb-cg-bar"><span class="vb-cg-time">0:00</span><button type="button" data-a="mic" aria-label="Microphone">${icon('mic')}</button><button type="button" data-a="cam" aria-label="Camera">${icon('video-off')}</button><button type="button" data-a="screen" aria-label="Share screen">${icon('screen')}</button><button type="button" data-a="hand" aria-label="Raise hand">${icon('hand')}</button><span class="vb-cg-emoji">${['👍', '👏', '😂', '🎉', '❤️'].map(x => `<button type="button" data-e="${x}">${x}</button>`).join('')}</span><button type="button" data-a="layout" aria-label="Layout">${icon('grid')}</button><button type="button" class="vb-cg-leave" data-a="leave" aria-label="Leave">${icon('phone-off')}</button></div>`;
  const tiles = el.querySelector('.vb-cg-tiles');
  const hue2 = n => hue(n) % 360;
  function draw() {
    const n = people.length + (screen ? 1 : 0);
    tiles.className = `vb-cg-tiles vb-is-${layout}`; tiles.style.setProperty('--vb-n', n); tiles.style.setProperty('--vb-cols', Math.ceil(Math.sqrt(n)));
    tiles.innerHTML = (screen ? '<div class="vb-cg-tile vb-is-screen"><video autoplay muted playsinline></video><b class="vb-cg-name">Your screen</b></div>' : '') + people.map((p, i) => `<div class="vb-cg-tile${p.speaking ? ' vb-is-speaking' : ''}${p.me ? ' vb-is-me' : ''}" data-i="${i}" style="--vb-h:${hue2(p.name)}">${p.me && p.cam ? '<video autoplay muted playsinline></video>' : `<span class="vb-avatar vb-xl" data-vb-name="${escH(p.name)}"></span>`}<b class="vb-cg-name">${p.muted ? icon('mic-off') : ''}${escH(p.name)}${p.me ? ' (you)' : ''}</b>${p.hand ? '<span class="vb-cg-hand">✋</span>' : ''}</div>`).join('');
    VB.init(tiles);
    const v = tiles.querySelector('.vb-is-me video'); if (v && stream) v.srcObject = stream;
    const sv = tiles.querySelector('.vb-is-screen video'); if (sv && screen) sv.srcObject = screen;
    el.querySelector('[data-a="mic"]').classList.toggle('vb-is-off', me.muted); el.querySelector('[data-a="mic"]').innerHTML = icon(me.muted ? 'mic-off' : 'mic');
    el.querySelector('[data-a="cam"]').classList.toggle('vb-is-on', me.cam); el.querySelector('[data-a="cam"]').innerHTML = icon(me.cam ? 'video' : 'video-off');
    el.querySelector('[data-a="hand"]').classList.toggle('vb-is-on', !!me.hand); el.querySelector('[data-a="screen"]').classList.toggle('vb-is-on', !!screen);
  }
  const burst = e => { const t = tiles.querySelector('.vb-is-me') || tiles; const f = document.createElement('span'); f.className = 'vb-cg-float'; f.textContent = e; f.style.left = `${20 + Math.random() * 60}%`; t.appendChild(f); setTimeout(() => f.remove(), 2200); };
  el.addEventListener('click', async e => {
    const em = e.target.closest('[data-e]'); if (em) { burst(em.getAttribute('data-e')); emit(el, 'react', { emoji: em.getAttribute('data-e') }); return; }
    const a = e.target.closest('[data-a]'); if (!a) return; const k = a.getAttribute('data-a');
    if (k === 'mic') me.muted = !me.muted;
    if (k === 'hand') me.hand = !me.hand;
    if (k === 'layout') layout = layout === 'grid' ? 'speaker' : 'grid';
    if (k === 'cam') { if (me.cam) { me.cam = false; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; } else { try { stream = await navigator.mediaDevices.getUserMedia({ video: true }); me.cam = true; } catch (_) { VB.notify && VB.notify({ title: 'No camera', message: 'The browser did not allow the camera.', type: 'warning' }); } } }
    if (k === 'screen') { if (screen) { screen.getTracks().forEach(t => t.stop()); screen = null; } else { try { screen = await navigator.mediaDevices.getDisplayMedia({ video: true }); screen.getVideoTracks()[0].addEventListener('ended', () => { screen = null; draw(); }); layout = 'speaker'; } catch (_) { /* cancelled */ } } }
    if (k === 'leave') { [stream, screen].forEach(s => s && s.getTracks().forEach(t => t.stop())); stream = screen = null; el.classList.add('vb-is-left'); emit(el, 'leave', {}); return; }
    draw();
  });
  const clock = setInterval(() => { if (!el.isConnected) { clearInterval(clock); return; } const s = (Date.now() - started) / 1000; el.querySelector('.vb-cg-time').textContent = `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`; }, 1000);
  /* the demo: someone speaks now and then (.speaking(name) for real audio levels) */
  const speaking = name => { people.forEach(p => { p.speaking = p.name === name; }); tiles.querySelectorAll('.vb-cg-tile[data-i]').forEach(t => t.classList.toggle('vb-is-speaking', people[+t.getAttribute('data-i')].speaking)); if (layout === 'speaker' && !screen) { const i = people.findIndex(p => p.name === name); if (i > 0) { people.unshift(people.splice(i, 1)[0]); draw(); } } };
  if (el.hasAttribute('data-vb-demo')) { let k = 0; const t = setInterval(() => { if (!el.isConnected || el.classList.contains('vb-is-left')) { clearInterval(t); return; } const others = people.filter(p => !p.me && !p.muted); if (others.length) speaking(others[k++ % others.length].name); }, 2600); }
  draw();
  return { el, speaking, add(p) { people.push(p); draw(); }, remove(name) { people = people.filter(p => p.name !== name || p.me); draw(); }, layout(l) { layout = l; draw(); } };
});

/* ----- live poll: a question and its options; vote and the bars grow to the new shares (yours is marked), the total
   counts up; .set(counts) for votes coming in live. data-vb-variant bars | cards | emoji. vb:vote ----- */
VB.register('poll', '.vb-poll', el => {
  const opts = [...el.querySelectorAll(':scope > [data-vb-votes], :scope > li, :scope > .vb-poll-opt')].map(o => ({ text: o.innerHTML, n: +o.getAttribute('data-vb-votes') || 0 }));
  const q = el.getAttribute('data-vb-question') || '', multi = el.hasAttribute('data-vb-multiple');
  let mine = new Set();
  el.innerHTML = `${q ? `<h4 class="vb-poll-q">${escH(q)}</h4>` : ''}<div class="vb-poll-opts">${opts.map((o, i) => `<button type="button" class="vb-poll-opt" data-i="${i}" style="--vb-i:${i}"><span class="vb-poll-fill"></span><span class="vb-poll-text">${o.text}</span><b class="vb-poll-pct"></b></button>`).join('')}</div><p class="vb-poll-foot"><span class="vb-poll-total"></span> votes${el.hasAttribute('data-vb-live') ? ' · <span class="vb-poll-live">live</span>' : ''}</p>`;
  const draw = () => {
    const tot = opts.reduce((a, o) => a + o.n, 0) || 0, max = Math.max(...opts.map(o => o.n));
    el.classList.toggle('vb-is-voted', mine.size > 0 || el.hasAttribute('data-vb-results'));
    el.querySelectorAll('.vb-poll-opt').forEach((b, i) => { const p = tot ? opts[i].n / tot * 100 : 0; b.style.setProperty('--vb-p', `${p}%`); b.querySelector('.vb-poll-pct').textContent = `${Math.round(p)}%`; b.classList.toggle('vb-is-mine', mine.has(i)); b.classList.toggle('vb-is-lead', opts[i].n === max && tot > 0); b.setAttribute('aria-pressed', String(mine.has(i))); });
    el.querySelector('.vb-poll-total').textContent = tot.toLocaleString();
  };
  el.addEventListener('click', e => { const b = e.target.closest('.vb-poll-opt'); if (!b) return; const i = +b.getAttribute('data-i'); if (mine.has(i)) { mine.delete(i); opts[i].n--; } else { if (!multi) mine.forEach(k => { opts[k].n--; }), mine.clear(); mine.add(i); opts[i].n++; } draw(); emit(el, 'vote', { index: i, votes: opts.map(o => o.n), mine: [...mine] }); });
  if (el.hasAttribute('data-vb-live')) { const t = setInterval(() => { if (!el.isConnected) { clearInterval(t); return; } const i = Math.floor(Math.pow(Math.random(), 1.6) * opts.length); opts[i].n += 1 + Math.floor(Math.random() * 3); draw(); }, 1400); }
  draw();
  return { el, set(counts) { counts.forEach((c, i) => { if (opts[i]) opts[i].n = c; }); draw(); }, get votes() { return opts.map(o => o.n); } };
});

/* ----- Q&A queue: the audience asks and up-votes, the moderator approves, dismisses, pins and marks answered; tabs with
   counts, questions re-order by votes with a glide (FLIP). data-vb-questions JSON. vb:moderate, vb:ask ----- */
VB.register('qa', '.vb-qa', el => {
  let qs = []; try { qs = JSON.parse(el.getAttribute('data-vb-questions') || '[]'); } catch (_) { qs = []; }
  qs.forEach((q, i) => { q.id = q.id || `q${i}`; q.state = q.state || 'pending'; q.votes = q.votes || 0; });
  let tab = 'pending'; const voted = new Set();
  const tabs = [['pending', 'Pending'], ['approved', 'Live'], ['answered', 'Answered'], ['dismissed', 'Dismissed']];
  el.innerHTML = `<div class="vb-qa-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}">${l} <b></b></button>`).join('')}</div><ol class="vb-qa-list"></ol><form class="vb-qa-ask"><input placeholder="Ask a question…" aria-label="Ask a question"><button type="submit" class="vb-btn vb-sm" data-vb-variant="lift">Ask</button></form>`;
  const list = el.querySelector('.vb-qa-list');
  const flipDraw = () => {
    const before = new Map([...list.children].map(li => [li.getAttribute('data-id'), li.getBoundingClientRect()]));
    draw();
    [...list.children].forEach(li => { const a = before.get(li.getAttribute('data-id')); if (!a) { li.classList.add('vb-is-new'); return; } const b = li.getBoundingClientRect(); if (a.top !== b.top) li.animate([{ transform: `translateY(${a.top - b.top}px)` }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  };
  function draw() {
    el.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('vb-is-on', b.getAttribute('data-tab') === tab); b.querySelector('b').textContent = qs.filter(q => q.state === b.getAttribute('data-tab')).length; });
    const shown = qs.filter(q => q.state === tab).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.votes - a.votes);
    const acts = tab === 'pending' ? [['approve', 'check', 'Approve'], ['dismiss', 'x', 'Dismiss']] : tab === 'approved' ? [['pin', 'pin', 'Pin'], ['answer', 'check-circle', 'Answered'], ['dismiss', 'x', 'Dismiss']] : [['restore', 'undo', 'Back to the queue']];
    list.innerHTML = shown.map(q => `<li class="vb-qa-q${q.pinned ? ' vb-is-pinned' : ''}" data-id="${q.id}"><button type="button" class="vb-qa-vote${voted.has(q.id) ? ' vb-is-on' : ''}" data-vote aria-label="Up-vote">${icon('arrow-up')}<b>${q.votes}</b></button><div class="vb-qa-body"><p>${escH(q.text)}</p><small><span class="vb-avatar vb-xs" data-vb-name="${escH(q.who || 'Anonymous')}"></span>${escH(q.who || 'Anonymous')} · ${escH(q.time ? ago(q.time) : 'now')}${q.pinned ? ` · ${icon('pin')} pinned` : ''}</small></div><span class="vb-qa-acts">${acts.map(([a, ic, l]) => `<button type="button" data-act="${a}" title="${l}" aria-label="${l}">${icon(ic)}</button>`).join('')}</span></li>`).join('') || `<li class="vb-qa-empty">${tab === 'pending' ? 'All caught up.' : 'Nothing here yet.'}</li>`;
    VB.init(list);
  }
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); draw(); return; }
    const li = e.target.closest('.vb-qa-q'); if (!li) return; const q = qs.find(x => x.id === li.getAttribute('data-id'));
    if (e.target.closest('[data-vote]')) { if (voted.has(q.id)) { voted.delete(q.id); q.votes--; } else { voted.add(q.id); q.votes++; } flipDraw(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return; const act = a.getAttribute('data-act');
    li.classList.add(`vb-is-${act}`);
    setTimeout(() => { if (act === 'pin') q.pinned = !q.pinned; else q.state = { approve: 'approved', dismiss: 'dismissed', answer: 'answered', restore: 'pending' }[act]; flipDraw(); emit(el, 'moderate', { question: q, action: act }); }, act === 'pin' ? 0 : 260);
  });
  el.querySelector('.vb-qa-ask').addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); if (!i.value.trim()) return; const q = { id: uid('q'), text: i.value.trim(), who: el.getAttribute('data-vb-user') || 'You', time: Date.now(), votes: 0, state: 'pending' }; qs.push(q); i.value = ''; tab = 'pending'; flipDraw(); emit(el, 'ask', { question: q }); });
  if (el.hasAttribute('data-vb-live')) { const t = setInterval(() => { if (!el.isConnected) { clearInterval(t); return; } const live = qs.filter(q => q.state === tab); if (live.length) { live[Math.floor(Math.random() * live.length)].votes++; flipDraw(); } }, 1800); }
  draw();
  return { el, add(q) { qs.push({ id: uid('q'), votes: 0, state: 'pending', time: Date.now(), ...q }); flipDraw(); }, get questions() { return qs.map(q => ({ ...q })); } };
});

/* ----- voice recorder: a big microphone button, a live waveform from the microphone, the time, and the words as you
   say them (the browser's speech recognition, where there is one); stop to listen back with a waveform you can click
   to seek; the transcript stays editable. data-vb-lang="en-GB". vb:transcript { text, blob } ----- */
VB.register('recorder', '.vb-recorder', el => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, BARS = 48;
  el.innerHTML = `<div class="vb-rec-top"><button type="button" class="vb-rec-btn" aria-label="Record">${icon('mic')}</button><div class="vb-rec-wave">${'<i></i>'.repeat(BARS)}</div><span class="vb-rec-time">0:00</span></div><audio class="vb-rec-audio" hidden></audio><div class="vb-rec-text" contenteditable="true" spellcheck="true" data-placeholder="${SR ? 'Press the microphone and start talking…' : 'Press the microphone to record (this browser cannot write down speech: type here).'}"></div><p class="vb-rec-note"></p>`;
  const btn = el.querySelector('.vb-rec-btn'), wave = el.querySelector('.vb-rec-wave'), bars = [...wave.children], time = el.querySelector('.vb-rec-time'), text = el.querySelector('.vb-rec-text'), audio = el.querySelector('.vb-rec-audio'), note = el.querySelector('.vb-rec-note');
  let rec = null, mr = null, an = null, raf = 0, t0 = 0, finalText = '', blob = null, peaks = null, stream = null;
  const setBars = vals => bars.forEach((b, i) => b.style.setProperty('--vb-h', (vals[i] ?? .06).toFixed(3)));
  setBars(Array.from({ length: BARS }, (_, i) => .08 + .06 * Math.abs(Math.sin(i * .9))));
  async function start() {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { note.textContent = 'The microphone is not available (blocked, or no device).'; return; }
    const ctx = getAudioCtx(); an = ctx && ctx.createAnalyser(); if (an) { an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an); }
    const chunks = []; mr = window.MediaRecorder ? new MediaRecorder(stream) : null;
    if (mr) { mr.ondataavailable = e => chunks.push(e.data); mr.onstop = async () => { blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }); audio.src = URL.createObjectURL(blob); audio.hidden = false; peaks = await audioPeaks(blob, BARS); if (peaks) setBars(peaks); el.classList.add('vb-has-audio'); emit(el, 'transcript', { text: text.innerText.trim(), blob }); }; mr.start(); }
    if (SR) { rec = new SR(); rec.lang = el.getAttribute('data-vb-lang') || document.documentElement.lang || 'en-US'; rec.continuous = true; rec.interimResults = true; finalText = text.innerText.trim() ? `${text.innerText.trim()} ` : '';
      rec.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += `${e.results[i][0].transcript.trim()} `; else interim += e.results[i][0].transcript; } text.innerHTML = `${escH(finalText)}<span class="vb-rec-interim">${escH(interim)}</span>`; };
      rec.onerror = ev => { note.textContent = ev.error === 'not-allowed' ? 'Speech recognition was not allowed.' : ''; }; rec.start(); }
    el.classList.add('vb-is-recording'); el.classList.remove('vb-has-audio'); audio.hidden = true; btn.innerHTML = icon('stop'); btn.setAttribute('aria-label', 'Stop'); t0 = performance.now(); note.textContent = '';
    const buf = an ? new Uint8Array(an.frequencyBinCount) : null;
    const loop = () => { time.textContent = fmtTime((performance.now() - t0) / 1000); if (an) { an.getByteFrequencyData(buf); setBars(bars.map((_, i) => .06 + (buf[Math.floor(i * buf.length / BARS * .7)] / 255) * .94)); } raf = requestAnimationFrame(loop); };
    loop(); emit(el, 'start', {});
  }
  function stop() { cancelAnimationFrame(raf); if (rec) { rec.onend = null; rec.stop(); rec = null; } if (mr && mr.state !== 'inactive') mr.stop(); if (stream) stream.getTracks().forEach(t => t.stop()); el.classList.remove('vb-is-recording'); btn.innerHTML = icon('mic'); btn.setAttribute('aria-label', 'Record'); text.querySelectorAll('.vb-rec-interim').forEach(s => s.replaceWith(document.createTextNode(s.textContent))); }
  btn.addEventListener('click', () => (el.classList.contains('vb-is-recording') ? stop() : start()));
  /* listen back: the bars fill as it plays, click to seek */
  audio.addEventListener('timeupdate', () => { const p = audio.currentTime / (audio.duration || 1); wave.style.setProperty('--vb-p', p); time.textContent = fmtTime(audio.currentTime); });
  wave.addEventListener('click', e => { if (!el.classList.contains('vb-has-audio')) return; const r = wave.getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * (audio.duration || 0); audio.play(); });
  text.addEventListener('input', () => emit(el, 'edit', { text: text.innerText }));
  return { el, start, stop, get text() { return text.innerText.trim(); }, get blob() { return blob; } };
});

// ---- 14-business.js ----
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

// ---- 15-app-more.js ----
/* ==========================================================================
   App, more: notification center, product tour, onboarding checklist, split panes, permissions matrix, status page,
   NPS survey, CSV importer
   ========================================================================== */

/* ----- notification center: a bell with a count (it rings on news) and a panel that pops (data-vb-anim, the pop
   engine): All / Unread / Mentions, grouped by day, avatars or icons, inline actions, mark one or all read, dismiss.
   data-vb-items JSON; .add(item). vb:read, vb:action ----- */
VB.register('notifications', '.vb-notifs', el => {
  let items = []; try { items = JSON.parse(el.getAttribute('data-vb-items') || '[]'); } catch (_) { items = []; }
  items.forEach((n, i) => { n.id = n.id || `n${i}`; });
  let tab = 'all';
  el.innerHTML = `<button type="button" class="vb-nt-bell" aria-label="Notifications" aria-expanded="false">${icon('bell')}<b class="vb-nt-count"></b></button><div class="vb-nt-panel vb-pop" role="dialog" aria-label="Notifications"><header><b>Notifications</b><button type="button" class="vb-nt-all">Mark all as read</button></header><div class="vb-nt-tabs">${[['all', 'All'], ['unread', 'Unread'], ['mention', 'Mentions']].map(([k, l]) => `<button type="button" data-tab="${k}">${l}</button>`).join('')}</div><div class="vb-nt-list"></div></div>`;
  const bell = el.querySelector('.vb-nt-bell'), panel = el.querySelector('.vb-nt-panel'), list = el.querySelector('.vb-nt-list');
  popSetup(panel, el.getAttribute('data-vb-anim') || 'spring', []);
  const dayLab = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? (VB.i18n.today || 'Today') : d.toDateString() === new Date(now - dayMs).toDateString() ? (VB.i18n.yesterday || 'Yesterday') : (VB.i18n.earlier || 'Earlier'); };
  function draw() {
    const unread = items.filter(n => !n.read).length, c = el.querySelector('.vb-nt-count');
    c.textContent = unread > 99 ? '99+' : unread || ''; c.hidden = !unread;
    el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('vb-is-on', b.getAttribute('data-tab') === tab));
    const shown = items.filter(n => tab === 'all' || (tab === 'unread' ? !n.read : n.type === 'mention')).sort((a, b) => b.time - a.time);
    let last = null;
    list.innerHTML = shown.map((n, i) => { const d = dayLab(n.time), head = d !== last ? `<h6>${escH(d)}</h6>` : ''; last = d; return `${head}<div class="vb-nt-item${n.read ? '' : ' vb-is-unread'}" data-id="${n.id}" style="--vb-i:${i}">${n.who ? `<span class="vb-avatar vb-sm" data-vb-name="${escH(n.who)}"></span>` : `<span class="vb-nt-icon vb-${n.color || 'primary'}">${icon(n.icon || 'bell')}</span>`}<div><p>${n.who ? `<b>${escH(n.who)}</b> ` : ''}${escH(n.text)}</p><time>${escH(P.relTime(new Date(n.time)))}</time>${n.actions ? `<span class="vb-nt-acts">${n.actions.map((a, k) => `<button type="button" class="vb-btn vb-xs"${k ? ' data-vb-fill="outline"' : ''} data-act="${escH(a)}">${escH(a)}</button>`).join('')}</span>` : ''}</div><button type="button" class="vb-nt-x" aria-label="Dismiss">${icon('x')}</button></div>`; }).join('') || `<div class="vb-nt-empty">${icon('check-circle')}<p>You are all caught up</p></div>`;
    VB.init(list);
  }
  const set = on => { el.classList.toggle('vb-is-open', on); bell.setAttribute('aria-expanded', String(on)); };
  bell.addEventListener('click', () => set(!el.classList.contains('vb-is-open')));
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); draw(); return; }
    if (e.target.closest('.vb-nt-all')) { items.forEach(n => { n.read = true; }); draw(); emit(el, 'read', { all: true }); return; }
    const it = e.target.closest('.vb-nt-item'); if (!it) return; const n = items.find(x => x.id === it.getAttribute('data-id'));
    if (e.target.closest('.vb-nt-x')) { it.classList.add('vb-is-leaving'); setTimeout(() => { items = items.filter(x => x !== n); draw(); }, 220); return; }
    const a = e.target.closest('[data-act]'); if (a) { emit(el, 'action', { item: n, action: a.getAttribute('data-act') }); n.actions = null; n.text += ` -- ${a.getAttribute('data-act').toLowerCase()}`; }
    if (!n.read) { n.read = true; emit(el, 'read', { item: n }); }
    draw();
  });
  outside.push((e, t) => { if (!el.contains(t)) set(false); });
  escapes.push(() => { if (!el.classList.contains('vb-is-open')) return false; set(false); bell.focus(); return true; });
  draw();
  return { el, add(n) { items.push({ id: uid('nt'), time: Date.now(), ...n }); draw(); bell.classList.remove('vb-is-ring'); reflow(bell); bell.classList.add('vb-is-ring'); }, open: () => set(true), close: () => set(false) };
});

/* ----- product tour: steps that light one element at a time (the rest dims, the light glides to the next one), a card
   beside it with the text, progress dots, Back / Next / Skip, arrow keys and Esc; hotspots (pulsing beacons) start it.
   <div class="vb-tour" data-vb-steps='[{"target":"#search","title":"Search","text":"...","placement":"bottom"}]'>
   .start(i) / .stop(); vb:step, vb:finish ----- */
VB.register('tour', '.vb-tour', el => {
  let steps = []; try { steps = JSON.parse(el.getAttribute('data-vb-steps') || '[]'); } catch (_) { steps = []; }
  const scope = el.getAttribute('data-vb-scope') ? document.querySelector(el.getAttribute('data-vb-scope')) : el.parentElement || document;
  let i = -1, layer = null, card = null;
  const find = s => (scope.querySelector ? scope.querySelector(s.target) : null) || document.querySelector(s.target);
  const beacons = () => { if (!el.hasAttribute('data-vb-beacons')) return; steps.forEach((s, k) => { const t = find(s); if (!t || t.querySelector(':scope > .vb-tour-beacon')) return; if (getComputedStyle(t).position === 'static') t.style.position = 'relative'; t.insertAdjacentHTML('beforeend', `<button type="button" class="vb-tour-beacon" data-step="${k}" aria-label="Show me: ${escH(s.title || '')}"></button>`); t.querySelector(':scope > .vb-tour-beacon').addEventListener('click', ev => { ev.stopPropagation(); start(k); }); }); };
  function place() {
    if (layer && !el.isConnected) { stop(); return; }
    const s = steps[i], t = find(s); if (!t || !layer) return;
    const r = t.getBoundingClientRect(), pad = s.padding ?? 6;
    Object.assign(layer.querySelector('.vb-tour-hole').style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const cw = card.offsetWidth, ch = card.offsetHeight, vw = innerWidth, vh = innerHeight, gap = 14;
    let pl = s.placement || 'bottom';
    if (pl === 'bottom' && r.bottom + ch + gap > vh) pl = 'top'; if (pl === 'top' && r.top - ch - gap < 0) pl = 'bottom';
    let x = pl === 'right' ? r.right + gap : pl === 'left' ? r.left - cw - gap : r.left + r.width / 2 - cw / 2, y = pl === 'bottom' ? r.bottom + gap : pl === 'top' ? r.top - ch - gap : r.top + r.height / 2 - ch / 2;
    x = clamp(x, 8, vw - cw - 8); y = clamp(y, 8, vh - ch - 8);
    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; card.setAttribute('data-vb-placement', pl);
    card.style.setProperty('--vb-ax', `${clamp(r.left + r.width / 2 - x, 16, cw - 16)}px`);
  }
  function show(k) {
    i = clamp(k, 0, steps.length - 1); const s = steps[i], t = find(s);
    if (t) t.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    card.innerHTML = `<div class="vb-tour-step">${i + 1} / ${steps.length}</div>${s.title ? `<h5>${escH(s.title)}</h5>` : ''}<p>${escH(s.text || '')}</p><footer><span class="vb-tour-dots">${steps.map((_, k2) => `<i${k2 === i ? ' class="vb-is-on"' : k2 < i ? ' class="vb-is-done"' : ''}></i>`).join('')}</span><button type="button" class="vb-tour-skip" data-t="skip">${i === steps.length - 1 ? '' : 'Skip'}</button>${i ? '<button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-t="back">Back</button>' : ''}<button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-t="next">${i === steps.length - 1 ? 'Done' : 'Next'}</button></footer>`;
    card.classList.remove('vb-is-in'); reflow(card); card.classList.add('vb-is-in');
    setTimeout(place, 0); setTimeout(place, 380);
    card.querySelector('[data-t="next"]').focus({ preventScroll: true });
    emit(el, 'step', { index: i, step: s });
  }
  function start(k = 0) {
    if (!steps.length) return;
    if (!layer) {
      layer = document.createElement('div'); layer.className = 'vb-tour-layer'; layer.innerHTML = '<div class="vb-tour-hole"></div>';
      card = document.createElement('div'); card.className = 'vb-tour-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
      layer.appendChild(card); document.body.appendChild(layer);
      layer.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) { if (e.target === layer) stop(); return; } const a = b.getAttribute('data-t'); if (a === 'next') { if (i === steps.length - 1) { stop(true); return; } show(i + 1); } else if (a === 'back') show(i - 1); else stop(); });
      addEventListener('resize', place); addEventListener('scroll', place, true);
      document.addEventListener('keydown', key, true);
    }
    show(k);
  }
  const key = e => { if (!layer) return; if (e.key === 'Escape') { e.stopPropagation(); stop(); } else if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); };
  function stop(done) { if (!layer) return; removeEventListener('resize', place); removeEventListener('scroll', place, true); document.removeEventListener('keydown', key, true); const l = layer; l.classList.add('vb-is-out'); setTimeout(() => l.remove(), 300); layer = card = null; emit(el, done ? 'finish' : 'skip', { index: i }); }
  el.addEventListener('click', e => { if (e.target.closest('[data-vb-tour-start]')) start(0); });
  setTimeout(beacons, 300);
  return { el, start, stop, next: () => show(i + 1), back: () => show(i - 1) };
});

/* ----- onboarding checklist: a progress ring, steps that tick themselves off (the tick draws, the bar fills), the next
   one open with its text and a button, confetti when all are done; it folds into a small launcher. <ol class="vb-checklist">
   <li data-vb-done data-vb-action="Invite">Invite your team<p>…</p></li>  .done(i); vb:step, vb:complete ----- */
VB.register('checklist', '.vb-checklist', el => {
  const steps = [...el.querySelectorAll(':scope > li')].map(li => ({ title: li.firstChild && li.firstChild.nodeType === 3 ? li.firstChild.textContent.trim() : (li.querySelector('b, h5') || li).textContent.trim(), body: (li.querySelector('p') || {}).innerHTML || '', action: li.getAttribute('data-vb-action') || '', done: li.hasAttribute('data-vb-done') }));
  const title = el.getAttribute('data-vb-title') || 'Get started';
  const wrap = document.createElement('div'); wrap.className = `vb-ck ${[...el.classList].filter(c => c !== 'vb-checklist').join(' ')}`;
  if (el.getAttribute('data-vb-variant')) wrap.setAttribute('data-vb-variant', el.getAttribute('data-vb-variant'));
  el.replaceWith(wrap); wrap.__vbSrc = el;
  let open = steps.findIndex(s => !s.done);
  function draw(fresh) {
    const n = steps.filter(s => s.done).length, p = n / (steps.length || 1);
    wrap.classList.toggle('vb-is-complete', n === steps.length);
    wrap.innerHTML = `<header class="vb-ck-head"><span class="vb-ck-ring" style="--vb-p:${p}"><em>${Math.round(p * 100)}%</em></span><div><b>${escH(n === steps.length ? 'All done -- nice work!' : title)}</b><small>${n} of ${steps.length} steps</small></div><button type="button" class="vb-ck-fold" aria-label="Fold">${icon('chevron-down')}</button></header><i class="vb-ck-bar" style="--vb-p:${p}"></i><ol class="vb-ck-list">${steps.map((s, k) => `<li class="vb-ck-step${s.done ? ' vb-is-done' : ''}${k === open ? ' vb-is-open' : ''}${k === fresh ? ' vb-is-fresh' : ''}" data-k="${k}"><button type="button" class="vb-ck-row"><span class="vb-ck-tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" pathLength="1"/></svg></span><span class="vb-ck-title">${escH(s.title)}</span>${icon('chevron-right')}</button><div class="vb-ck-body"><div>${s.body ? `<p>${s.body}</p>` : ''}${!s.done ? `<button type="button" class="vb-btn vb-sm" data-vb-variant="swap-up" data-go="${k}">${escH(s.action || 'Mark as done')}</button>` : ''}</div></div></li>`).join('')}</ol>`;
  }
  const confetti = () => { if (reducedMotion()) return; const box = document.createElement('div'); box.className = 'vb-ck-confetti'; box.innerHTML = Array.from({ length: 36 }, (_, k) => `<i style="--x:${(Math.random() * 2 - 1) * 160}px;--y:${-60 - Math.random() * 160}px;--r:${Math.random() * 720 - 360}deg;--d:${Math.random() * .25}s;background:${PALETTE[k % PALETTE.length]}"></i>`).join(''); wrap.appendChild(box); setTimeout(() => box.remove(), 1600); };
  const done = k => { if (steps[k].done) return; steps[k].done = true; open = steps.findIndex(s => !s.done); draw(k); emit(wrap, 'step', { index: k, step: steps[k] }); if (open < 0) { confetti(); emit(wrap, 'complete', {}); } };
  wrap.addEventListener('click', e => {
    if (e.target.closest('.vb-ck-fold')) { wrap.classList.toggle('vb-is-folded'); return; }
    const g = e.target.closest('[data-go]'); if (g) { done(+g.getAttribute('data-go')); return; }
    const row = e.target.closest('.vb-ck-row'); if (row) { const k = +row.closest('[data-k]').getAttribute('data-k'); open = open === k ? -1 : k; wrap.querySelectorAll('.vb-ck-step').forEach(li => li.classList.toggle('vb-is-open', +li.getAttribute('data-k') === open)); }
  });
  draw();
  const api = { el: wrap, done, reset() { steps.forEach(s => { s.done = false; }); open = 0; draw(); } };
  store.set(wrap, { checklist: api });
  return api;
});

/* ----- split panes: <div class="vb-split" data-vb-direction="row"><div>…</div><div>…</div></div> -- a gutter between
   each pair; drag it (or focus it and use the arrows), double-click to fold the pane before it and again to restore;
   data-vb-min (px), data-vb-sizes="30,70", data-vb-persist="key" remembers. Splits nest. vb:resize ----- */
VB.register('split', '.vb-split', el => {
  const vertical = el.getAttribute('data-vb-direction') === 'column', panes = [...el.children].filter(c => !c.classList.contains('vb-split-gutter'));
  const min = +el.getAttribute('data-vb-min') || 60, key = el.getAttribute('data-vb-persist') && `vb-split-${el.getAttribute('data-vb-persist')}`;
  let sizes = (el.getAttribute('data-vb-sizes') || '').split(',').map(Number).filter(Boolean);
  try { const s = key && JSON.parse(localStorage.getItem(key)); if (s && s.length === panes.length) sizes = s; } catch (_) { /* none */ }
  if (sizes.length !== panes.length) sizes = panes.map(() => 100 / panes.length);
  el.classList.toggle('vb-is-column', vertical);
  const gutters = panes.slice(1).map((p, i) => { const g = document.createElement('div'); g.className = 'vb-split-gutter'; g.tabIndex = 0; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical'); g.setAttribute('data-i', i); g.innerHTML = '<i></i>'; p.before(g); return g; });
  const apply = () => { panes.forEach((p, i) => { p.style.flex = `${sizes[i]} 1 0`; p.classList.toggle('vb-is-folded', sizes[i] < .5); }); gutters.forEach((g, i) => g.setAttribute('aria-valuenow', Math.round(sizes[i]))); };
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(sizes)); } catch (_) { /* full */ } emit(el, 'resize', { sizes: sizes.slice() }); };
  const total = () => (vertical ? el.clientHeight : el.clientWidth) - gutters.length * 8;
  const minPct = () => min / Math.max(1, total()) * 100;
  const moveBy = (i, d) => { const a = sizes[i], b = sizes[i + 1], m = minPct(); let na = clamp(a + d, m, a + b - m); sizes[i] = na; sizes[i + 1] = a + b - na; apply(); };
  pdrag(el, { selector: ':scope > .vb-split-gutter', threshold: 0, start(e, g) { if (g.parentElement !== el) return false; g.classList.add('vb-is-active'); el.classList.add('vb-is-resizing'); return { g, i: +g.getAttribute('data-i'), a: sizes[+g.getAttribute('data-i')], b: sizes[+g.getAttribute('data-i') + 1] }; }, move(e, s, dx, dy) { sizes[s.i] = s.a; sizes[s.i + 1] = s.b; el.classList.remove('vb-is-animating'); moveBy(s.i, (vertical ? dy : dx) / total() * 100); }, end(e, s) { s.g.classList.remove('vb-is-active'); el.classList.remove('vb-is-resizing'); save(); } });
  const folded = {};
  el.addEventListener('dblclick', e => { const g = e.target.closest('.vb-split-gutter'); if (!g || g.parentElement !== el) return; const i = +g.getAttribute('data-i'); el.classList.add('vb-is-animating'); if (sizes[i] < .5) { const back = folded[i] || 30; sizes[i + 1] -= back; sizes[i] = back; } else { folded[i] = sizes[i]; sizes[i + 1] += sizes[i]; sizes[i] = 0; } apply(); save(); setTimeout(() => el.classList.remove('vb-is-animating'), 400); });
  el.addEventListener('keydown', e => { const g = e.target.closest('.vb-split-gutter'); if (!g || g.parentElement !== el) return; const d = { ArrowLeft: -2, ArrowUp: -2, ArrowRight: 2, ArrowDown: 2 }[e.key]; if (d) { e.preventDefault(); moveBy(+g.getAttribute('data-i'), d * (e.shiftKey ? 5 : 1)); save(); } });
  apply();
  return { el, get sizes() { return sizes.slice(); }, set(s) { sizes = s.slice(); apply(); save(); } };
});

/* ----- permissions matrix: roles across, permissions down (grouped by resource); each cell a toggle -- or a level
   (none / view / edit / admin, click to cycle) with data-vb-levels; a column header ticks the whole role; changed cells
   glow and a bar slides up with "n changes" -- Save or Undo; search. data-vb-roles, data-vb-groups, data-vb-grants JSON.
   vb:save { grants } ----- */
const LEVELS = ['none', 'view', 'edit', 'admin'];
VB.register('permissions', '.vb-permissions', el => {
  const read = a => { try { return JSON.parse(el.getAttribute(a) || 'null'); } catch (_) { return null; } };
  const roles = read('data-vb-roles') || [], groups = read('data-vb-groups') || [], levels = el.hasAttribute('data-vb-levels');
  let saved = read('data-vb-grants') || {}, grants = JSON.parse(JSON.stringify(saved)), q = '';
  const k = (perm, role) => `${perm}|${role}`, val = (perm, role) => grants[k(perm, role)] ?? (levels ? 'none' : false);
  el.innerHTML = `<div class="vb-pm-tools"><label class="vb-pm-search">${icon('search')}<input type="search" placeholder="Find a permission" aria-label="Find a permission"></label>${levels ? `<span class="vb-pm-legend">${LEVELS.map(l => `<span class="vb-pm-lv vb-is-${l}">${l}</span>`).join('')}</span>` : ''}</div><div class="vb-pm-scroll"><table class="vb-pm-table"></table></div><div class="vb-pm-save" hidden><span></span><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-undo>Undo</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-save>Save changes</button></div>`;
  const table = el.querySelector('table'), bar = el.querySelector('.vb-pm-save');
  const cell = (perm, role) => { const v = val(perm, role), ch = (saved[k(perm, role)] ?? (levels ? 'none' : false)) !== v; return `<td class="${ch ? 'vb-is-changed' : ''}"><button type="button" class="vb-pm-cell${levels ? ` vb-pm-lv vb-is-${v}` : v ? ' vb-is-on' : ''}" data-p="${escH(perm)}" data-r="${escH(role)}" aria-pressed="${levels ? v !== 'none' : !!v}" aria-label="${escH(role)}: ${escH(perm)}">${levels ? escH(v) : `<span>${icon('check')}</span>`}</button></td>`; };
  function draw() {
    table.innerHTML = `<thead><tr><th></th>${roles.map(r => `<th><button type="button" class="vb-pm-role" data-role="${escH(r)}"><span class="vb-avatar vb-xs" data-vb-name="${escH(r)}"></span>${escH(r)}</button></th>`).join('')}</tr></thead><tbody>${groups.map(g => { const ps = g.perms.filter(p => !q || p.toLowerCase().includes(q) || g.name.toLowerCase().includes(q)); return ps.length ? `<tr class="vb-pm-group"><th colspan="${roles.length + 1}">${icon(g.icon || 'shield')}${escH(g.name)}</th></tr>${ps.map(p => `<tr><th>${escH(p)}</th>${roles.map(r => cell(`${g.name}: ${p}`, r)).join('')}</tr>`).join('')}` : ''; }).join('')}</tbody>`;
    VB.init(table);
    const n = Object.keys({ ...grants, ...saved }).filter(x => (saved[x] ?? (levels ? 'none' : false)) !== (grants[x] ?? (levels ? 'none' : false))).length;
    bar.hidden = !n; bar.querySelector('span').textContent = `${n} unsaved change${n === 1 ? '' : 's'}`;
  }
  el.addEventListener('click', e => {
    const c = e.target.closest('.vb-pm-cell');
    if (c) { const kk = k(c.getAttribute('data-p'), c.getAttribute('data-r')), v = val(c.getAttribute('data-p'), c.getAttribute('data-r')); grants[kk] = levels ? LEVELS[(LEVELS.indexOf(v) + 1) % LEVELS.length] : !v; draw(); const n2 = el.querySelector(`.vb-pm-cell[data-p="${CSS.escape(c.getAttribute('data-p'))}"][data-r="${CSS.escape(c.getAttribute('data-r'))}"]`); if (n2) n2.classList.add('vb-is-pop'); return; }
    const r = e.target.closest('[data-role]'); if (r) { const role = r.getAttribute('data-role'), all = groups.flatMap(g => g.perms.map(p => `${g.name}: ${p}`)), on = !all.every(p => (levels ? val(p, role) !== 'none' : val(p, role))); all.forEach(p => { grants[k(p, role)] = levels ? (on ? 'edit' : 'none') : on; }); draw(); return; }
    if (e.target.closest('[data-undo]')) { grants = JSON.parse(JSON.stringify(saved)); draw(); return; }
    if (e.target.closest('[data-save]')) { saved = JSON.parse(JSON.stringify(grants)); bar.classList.add('vb-is-saved'); setTimeout(() => { bar.classList.remove('vb-is-saved'); draw(); }, 600); emit(el, 'save', { grants: { ...grants } }); }
  });
  el.querySelector('.vb-pm-search input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  draw();
  return { el, get grants() { return { ...grants }; } };
});

/* ----- status page: the overall state on top, each component with 90 day-bars (hover for the day and its incident)
   and its uptime, then incidents as a timeline. <div class="vb-status"><div class="vb-service" data-vb-name="API"
   data-vb-days="ooooodxoo…" data-vb-status="ok">  o = up, d = degraded, x = outage, m = maintenance, . = no data ----- */
VB.register('statuspage', '.vb-status', el => {
  const svcs = [...el.querySelectorAll(':scope > .vb-service')].map(s => ({ name: s.getAttribute('data-vb-name'), days: (s.getAttribute('data-vb-days') || '').padStart(90, '.').slice(-90), status: s.getAttribute('data-vb-status') || 'ok', notes: (() => { try { return JSON.parse(s.getAttribute('data-vb-notes') || '{}'); } catch (_) { return {}; } })() }));
  const incidents = el.querySelector(':scope > .vb-timeline');
  const worst = svcs.some(s => s.status === 'outage') ? 'outage' : svcs.some(s => s.status === 'degraded') ? 'degraded' : svcs.some(s => s.status === 'maintenance') ? 'maintenance' : 'ok';
  const LAB = { ok: 'Operational', degraded: 'Degraded performance', outage: 'Major outage', maintenance: 'Under maintenance' }, DAY = { o: 'ok', d: 'degraded', x: 'outage', m: 'maintenance', '.': 'none' };
  const head = document.createElement('div'); head.className = `vb-st-banner vb-is-${worst}`;
  head.innerHTML = `${icon(worst === 'ok' ? 'check-circle' : worst === 'maintenance' ? 'wrench' : 'alert')}<div><b>${worst === 'ok' ? 'All systems operational' : worst === 'maintenance' ? 'Scheduled maintenance in progress' : worst === 'outage' ? 'We are having a major outage' : 'Some systems are degraded'}</b><small>Updated ${escH(new Date().toLocaleTimeString(locOf(el), { hour: '2-digit', minute: '2-digit' }))}</small></div>`;
  const tip = document.createElement('div'); tip.className = 'vb-chart-tip vb-st-tip'; tip.hidden = true;
  const list = document.createElement('div'); list.className = 'vb-st-list';
  list.innerHTML = svcs.map((s, i) => { const up = s.days.replace(/\./g, '').split('').reduce((a, c) => a + (c === 'o' || c === 'm' ? 1 : c === 'd' ? .98 : .9), 0) / Math.max(1, s.days.replace(/\./g, '').length) * 100; return `<section class="vb-st-svc" style="--vb-i:${i}"><div class="vb-st-top"><b>${escH(s.name)}</b><span class="vb-st-state vb-is-${s.status}">${LAB[s.status] || s.status}</span></div><div class="vb-st-days" data-s="${i}">${s.days.split('').map((c, d) => `<i class="vb-is-${DAY[c] || 'none'}" data-d="${d}" style="--vb-d:${d}"></i>`).join('')}</div><div class="vb-st-foot"><small>90 days ago</small><small>${up.toFixed(2)}% uptime</small><small>Today</small></div></section>`; }).join('');
  el.prepend(head, list); el.appendChild(tip);
  if (incidents) { const h = document.createElement('h4'); h.className = 'vb-st-h'; h.textContent = 'Past incidents'; incidents.before(h); }
  list.addEventListener('pointermove', e => {
    const d = e.target.closest('[data-d]'); if (!d) { tip.hidden = true; return; }
    const s = svcs[+d.parentElement.getAttribute('data-s')], k = +d.getAttribute('data-d'), date = new Date(Date.now() - (89 - k) * dayMs), c = s.days[k], key = date.toISOString().slice(0, 10);
    tip.innerHTML = `<b>${escH(date.toLocaleDateString(locOf(el), { day: 'numeric', month: 'short', year: 'numeric' }))}</b><div><i class="vb-st-dot vb-is-${DAY[c]}"></i><span>${escH(c === '.' ? 'No data' : LAB[DAY[c]] || '')}</span></div>${s.notes[key] ? `<div><span>${escH(s.notes[key])}</span></div>` : ''}`;
    tip.hidden = false; const r = el.getBoundingClientRect(), dr = d.getBoundingClientRect();
    tip.style.transform = `translate(${clamp(dr.left - r.left - tip.offsetWidth / 2, 0, r.width - tip.offsetWidth)}px, ${dr.top - r.top - tip.offsetHeight - 8}px)`;
  });
  list.addEventListener('pointerleave', () => { tip.hidden = true; });
  return { el };
});

/* ----- NPS survey: "How likely are you to recommend us?" 0-10 (red / amber / green), the pick pops, a follow-up that
   fits the score (detractor / passive / promoter), a comment, a thank-you; data-vb-results='{"0":4,...,"10":38}'
   shows the result view instead: the score on a gauge and the three groups. vb:submit { score, comment } ----- */
VB.register('nps', '.vb-nps', el => {
  let res = null; try { res = JSON.parse(el.getAttribute('data-vb-results') || 'null'); } catch (_) { res = null; }
  const q = el.getAttribute('data-vb-question') || 'How likely are you to recommend us to a friend or colleague?', brand = el.getAttribute('data-vb-brand') || 'us';
  const grp = s => (s >= 9 ? 'promoter' : s >= 7 ? 'passive' : 'detractor');
  if (res) {
    const tot = Object.values(res).reduce((a, b) => a + b, 0) || 1, n = g => Object.entries(res).filter(([s]) => grp(+s) === g).reduce((a, [, c]) => a + c, 0), pro = n('promoter') / tot * 100, det = n('detractor') / tot * 100, score = Math.round(pro - det);
    el.classList.add('vb-is-results');
    el.innerHTML = `<div class="vb-nps-score"><svg viewBox="0 0 120 70"><path class="vb-nps-track" d="M10 62a50 50 0 01100 0"/><path class="vb-nps-arc" d="M10 62a50 50 0 01100 0" pathLength="1" style="--vb-p:${(score + 100) / 200}"/></svg><b>${score > 0 ? '+' : ''}${score}</b><small>NPS · ${tot.toLocaleString()} answers</small></div><div class="vb-nps-split"><i class="vb-is-detractor" style="flex:${det}"></i><i class="vb-is-passive" style="flex:${100 - pro - det}"></i><i class="vb-is-promoter" style="flex:${pro}"></i></div><div class="vb-nps-legend"><span><i class="vb-is-detractor"></i>Detractors ${Math.round(det)}%</span><span><i class="vb-is-passive"></i>Passives ${Math.round(100 - pro - det)}%</span><span><i class="vb-is-promoter"></i>Promoters ${Math.round(pro)}%</span></div><div class="vb-nps-bars">${Array.from({ length: 11 }, (_, s) => `<div><i class="vb-is-${grp(s)}" style="--vb-h:${(res[s] || 0) / Math.max(...Object.values(res), 1)}"></i><small>${s}</small></div>`).join('')}</div>`;
    return { el, score };
  }
  el.innerHTML = `<p class="vb-nps-q">${escH(q)}</p><div class="vb-nps-scale" role="radiogroup">${Array.from({ length: 11 }, (_, s) => `<button type="button" role="radio" aria-checked="false" class="vb-is-${grp(s)}" data-s="${s}" style="--vb-i:${s}">${s}</button>`).join('')}</div><div class="vb-nps-ends"><small>Not likely</small><small>Very likely</small></div><div class="vb-nps-more" hidden><label class="vb-nps-follow"></label><textarea rows="3" placeholder="Tell us more (optional)"></textarea><button type="button" class="vb-btn" data-vb-variant="swap-up" data-send>Send</button></div>`;
  let score = null;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-s]');
    if (b) { score = +b.getAttribute('data-s'); el.querySelectorAll('[data-s]').forEach(x => { x.classList.toggle('vb-is-on', x === b); x.setAttribute('aria-checked', String(x === b)); }); const more = el.querySelector('.vb-nps-more'), first = more.hidden; more.hidden = false; if (first) { more.classList.add('vb-is-in'); } el.querySelector('.vb-nps-follow').textContent = { detractor: 'We are sorry. What went wrong?', passive: `What would make ${brand} a 10 for you?`, promoter: `Wonderful! What do you love most about ${brand}?` }[grp(score)]; el.setAttribute('data-vb-group', grp(score)); return; }
    if (e.target.closest('[data-send]')) { const comment = el.querySelector('textarea').value.trim(); el.innerHTML = `<div class="vb-nps-thanks"><span>${grp(score) === 'promoter' ? '💚' : grp(score) === 'passive' ? '🙏' : '🛠️'}</span><b>Thank you!</b><p>${grp(score) === 'detractor' ? 'We read every answer -- someone may get in touch to fix this.' : 'Your answer helps us decide what to build next.'}</p></div>`; emit(el, 'submit', { score, group: grp(score), comment }); }
  });
  return { el, get score() { return score; } };
});

/* ----- CSV importer: drop or paste a CSV (quotes and separators handled), match its columns to your fields (guessed
   from the names, required ones marked), preview the rows with the problems marked (e-mail, number, date, required),
   then import with progress. data-vb-fields='[{"key":"email","label":"E-mail","type":"email","required":true}]'.
   vb:import { rows, skipped } ----- */
function parseCSV(text) {
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : (text.split('\n')[0].includes('\t') ? '\t' : ',');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; } else cur += c;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
VB.register('importer', '.vb-importer', el => {
  let fields = []; try { fields = JSON.parse(el.getAttribute('data-vb-fields') || '[]'); } catch (_) { fields = []; }
  let head = [], rows = [], map = {}, step = 0;
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const check = (f, v) => { v = String(v ?? '').trim(); if (!v) return f.required ? 'required' : ''; if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'not an e-mail'; if (f.type === 'number' && isNaN(+v.replace(',', '.'))) return 'not a number'; if (f.type === 'date' && isNaN(Date.parse(v))) return 'not a date'; return ''; };
  el.innerHTML = `<ol class="vb-im-steps">${['Upload', 'Match columns', 'Review', 'Import'].map((s, i) => `<li data-st="${i}"><i>${i + 1}</i>${s}</li>`).join('')}</ol><div class="vb-im-body"></div>`;
  const body = el.querySelector('.vb-im-body');
  const go = s => { step = s; el.querySelectorAll('[data-st]').forEach(li => { const k = +li.getAttribute('data-st'); li.classList.toggle('vb-is-on', k === s); li.classList.toggle('vb-is-done', k < s); }); draw(); body.classList.remove('vb-is-in'); reflow(body); body.classList.add('vb-is-in'); };
  function load(text) {
    const all = parseCSV(text.replace(/^﻿/, '')); if (!all.length) return;
    head = all[0]; rows = all.slice(1); map = {};
    fields.forEach(f => { const k = head.findIndex(h => norm(h) === norm(f.key) || norm(h) === norm(f.label) || norm(h).includes(norm(f.key)) || (f.aliases || []).some(a => norm(h) === norm(a))); if (k >= 0) map[f.key] = k; });
    go(1);
  }
  function draw() {
    if (step === 0) {
      body.innerHTML = `<label class="vb-im-drop">${icon('upload')}<b>Drop a CSV file here</b><span>or click to choose one</span><input type="file" accept=".csv,text/csv,text/plain" hidden></label><details class="vb-im-paste"><summary>…or paste the text</summary><textarea rows="5" placeholder="name,email,plan&#10;Ada,ada@example.com,Team"></textarea><button type="button" class="vb-btn vb-sm" data-paste>Use this text</button></details>${el.getAttribute('data-vb-sample') ? '<button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-sample>Try a sample file</button>' : ''}`;
      const drop = body.querySelector('.vb-im-drop'), inp = drop.querySelector('input');
      inp.addEventListener('change', () => inp.files[0] && inp.files[0].text().then(load));
      drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('vb-is-over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('vb-is-over'));
      drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('vb-is-over'); const f = e.dataTransfer.files[0]; if (f) f.text().then(load); });
      return;
    }
    if (step === 1) {
      body.innerHTML = `<p class="vb-im-note">${rows.length} rows found. Match each field to a column of your file:</p><div class="vb-im-map">${fields.map(f => `<label><span>${escH(f.label || f.key)}${f.required ? ' <em>*</em>' : ''}</span>${icon('arrow-left')}<select data-f="${escH(f.key)}"><option value="">-- skip --</option>${head.map((h, i) => `<option value="${i}"${map[f.key] === i ? ' selected' : ''}>${escH(h)}</option>`).join('')}</select>${map[f.key] !== undefined ? `<small>e.g. ${escH(rows[0] ? rows[0][map[f.key]] ?? '' : '')}</small>` : '<small></small>'}</label>`).join('')}</div><div class="vb-im-nav"><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-go="0">Back</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-go="2"${fields.some(f => f.required && map[f.key] === undefined) ? ' disabled' : ''}>Review the rows</button></div>`;
      return;
    }
    if (step === 2) {
      const errs = rows.map(r => fields.map(f => check(f, map[f.key] !== undefined ? r[map[f.key]] : ''))), bad = errs.filter(e => e.some(Boolean)).length;
      body.innerHTML = `<p class="vb-im-note"><b class="vb-im-ok">${rows.length - bad} ready</b>${bad ? ` · <b class="vb-im-bad">${bad} with problems</b> (skipped -- fix them in the file, or import the rest)` : ''}</p><div class="vb-im-preview"><table><thead><tr><th>#</th>${fields.map(f => `<th>${escH(f.label || f.key)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 50).map((r, i) => `<tr class="${errs[i].some(Boolean) ? 'vb-is-bad' : ''}" style="--vb-i:${Math.min(i, 20)}"><td>${i + 1}</td>${fields.map((f, k) => `<td${errs[i][k] ? ` class="vb-is-err" title="${escH(errs[i][k])}"` : ''}>${escH(map[f.key] !== undefined ? r[map[f.key]] ?? '' : '')}${errs[i][k] ? `<small>${escH(errs[i][k])}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="vb-im-nav"><button type="button" class="vb-btn vb-sm" data-vb-fill="ghost" data-go="1">Back</button><button type="button" class="vb-btn vb-sm" data-vb-variant="lift" data-go="3"${rows.length - bad ? '' : ' disabled'}>Import ${rows.length - bad} rows</button></div>`;
      return;
    }
    const good = rows.filter(r => fields.every(f => !check(f, map[f.key] !== undefined ? r[map[f.key]] : ''))).map(r => Object.fromEntries(fields.filter(f => map[f.key] !== undefined).map(f => [f.key, r[map[f.key]]])));
    body.innerHTML = `<div class="vb-im-run"><div class="vb-im-prog"><i></i></div><p><b class="vb-im-n">0</b> of ${good.length} imported</p></div>`;
    const bar = body.querySelector('.vb-im-prog i'), n = body.querySelector('.vb-im-n'); let k = 0;
    const t = setInterval(() => { k = Math.min(good.length, k + Math.max(1, Math.ceil(good.length / 25))); bar.style.width = `${k / good.length * 100}%`; n.textContent = k; if (k >= good.length) { clearInterval(t); body.querySelector('.vb-im-run').insertAdjacentHTML('beforeend', `<div class="vb-im-done"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><b>Import complete</b><button type="button" class="vb-btn vb-sm" data-vb-fill="outline" data-go="0">Import another file</button></div>`); emit(el, 'import', { rows: good, skipped: rows.length - good.length }); } }, 60);
  }
  el.addEventListener('change', e => { const s = e.target.closest('[data-f]'); if (!s) return; if (s.value === '') delete map[s.getAttribute('data-f')]; else map[s.getAttribute('data-f')] = +s.value; draw(); });
  el.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !g.disabled) { go(+g.getAttribute('data-go')); return; } if (e.target.closest('[data-paste]')) load(body.querySelector('textarea').value); if (e.target.closest('[data-sample]')) load(el.getAttribute('data-vb-sample').replace(/\\n/g, '\n')); });
  go(0);
  return { el, load };
});
if (VB._booted && !document.documentElement.hasAttribute('data-vb-manual')) VB.init(document);
})();
