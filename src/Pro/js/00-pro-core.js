/* ==========================================================================
   Variants Bootstrap Pro -- shared helpers: a safe Markdown renderer, number / time formatting, count-up
   ========================================================================== */
VB.pro = { version: '__VERSION__', needs: '__NEEDS__' };
(() => {   /* warn once when the base library is older than Pro needs */
  const v = s => String(s || '0').split('.').map(n => parseInt(n, 10) || 0);
  const [a, b] = [v(VB.version), v('__NEEDS__')];
  if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))) console.warn(`[Variants Bootstrap Pro] needs Variants Bootstrap __NEEDS__ or newer, found ${VB.version}`);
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
