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
