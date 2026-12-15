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
