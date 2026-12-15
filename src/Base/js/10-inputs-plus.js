/* ==========================================================================
   More inputs: e-mail completion, one-time code, password strength, input masks
   ========================================================================== */

/* ----- e-mail: completes the domain as you type (Tab or the right arrow accepts) and catches typos ----- */
const EMAIL_DOMAINS = 'gmail.com,outlook.com,hotmail.com,yahoo.com,icloud.com,proton.me,protonmail.com,live.com,aol.com,gmx.com,gmx.de,web.de,yandex.com,mail.com,zoho.com,me.com,msn.com,qq.com,163.com,naver.com'.split(',');
function editDistance(a, b) {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
VB.register('email', '[data-vb-email]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const host = el.matches('input') ? el.parentElement : el;
  if (input.type !== 'email') input.type = 'email';
  const extra = (el.getAttribute('data-vb-email') || '').split(',').map(s => s.trim().toLowerCase()).filter(d => d && d !== 'true');
  const domains = [...extra, ...EMAIL_DOMAINS.filter(d => !extra.includes(d))];
  if (el !== host) for (const a of ['data-vb-suggest', 'data-vb-anim']) if (el.hasAttribute(a)) host.setAttribute(a, el.getAttribute(a));
  if (!host.hasAttribute('data-vb-suggest')) host.setAttribute('data-vb-suggest', 'ghost');
  /* list / chips offer whole addresses (or the domains) once there is a name before the @ */
  const source = () => {
    const v = input.value.trim(), at = v.indexOf('@');
    if (!v || /\s/.test(v)) return [];
    const name = at < 0 ? v : v.slice(0, at), typed = at < 0 ? '' : v.slice(at + 1).toLowerCase();
    if (!name) return [];
    return domains.filter(d => d.startsWith(typed) && d !== typed).slice(0, 6).map(d => ({ value: `${name}@${d}`, html: `${escT(name)}<mark>@${escT(typed)}</mark>${escT(d.slice(typed.length))}`, label: `@${d}` }))
      .map(o => (host.getAttribute('data-vb-suggest') === 'chips' ? { ...o, html: `@${escT(o.value.split('@')[1])}` } : o));
  };
  const sug = suggester(host, input, {
    source,
    ghost: v => { const at = v.lastIndexOf('@'); if (at < 1) return ''; const typed = v.slice(at + 1).toLowerCase(); const hit = typed && domains.find(d => d.startsWith(typed) && d !== typed); return hit ? hit.slice(typed.length) : ''; },
    pick: v => { emit(el, 'select', { value: v }); verify(); }
  });
  /* "Did you mean ...?" for a near-miss domain */
  const tip = document.createElement('button');
  tip.type = 'button'; tip.className = 'vb-email-tip'; tip.hidden = true;
  if (el.classList.contains('vb-field')) el.appendChild(tip); else input.after(tip);
  /* data-vb-verify: a tick (or a cross) drawn in the field once the address is complete */
  const mark = el.hasAttribute('data-vb-verify') ? document.createElement('span') : null;
  if (mark) { mark.className = 'vb-email-mark'; mark.setAttribute('aria-hidden', 'true'); mark.innerHTML = '<svg viewBox="0 0 24 24"><path class="vb-ok" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/><path class="vb-bad" d="M7 7l10 10M17 7L7 17" pathLength="1"/></svg>'; host.appendChild(mark); }
  const valid = v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);
  function verify() {
    if (!mark) return;
    const v = input.value.trim();
    host.classList.toggle('vb-email-ok', !!v && valid(v));
    host.classList.toggle('vb-email-bad', !!v && !valid(v) && document.activeElement !== input);
  }
  const check = () => {
    const v = input.value.trim(), at = v.lastIndexOf('@');
    tip.hidden = true;
    if (at < 1) return;
    const dom = v.slice(at + 1).toLowerCase();
    if (!dom || domains.includes(dom)) return;
    let best = null, bd = 3;
    for (const d of domains) { const k = editDistance(dom, d); if (k < bd) { bd = k; best = d; } }
    if (best && bd <= 2) { tip.innerHTML = 'Did you mean <b></b>?'; tip.querySelector('b').textContent = `${v.slice(0, at + 1)}${best}`; tip.hidden = false; tip.onclick = () => { setInputValue(input, `${v.slice(0, at + 1)}${best}`); tip.hidden = true; verify(); input.focus(); }; }
  };
  input.addEventListener('input', () => { tip.hidden = true; verify(); });
  input.addEventListener('blur', () => { check(); verify(); });
  return { el, input, accept: sug.accept };
});

/* ----- one-time code: N single-character boxes; paste fills them all; vb:complete when full ----- */
VB.register('otp', '.vb-otp', el => {
  const n = Math.max(2, Math.min(12, +el.getAttribute('data-vb-length') || 6));
  const alpha = el.getAttribute('data-vb-type') === 'text';
  const mask = el.hasAttribute('data-vb-mask');
  const groups = +el.getAttribute('data-vb-group') || 0;
  const name = el.getAttribute('data-vb-name');
  el.setAttribute('role', 'group');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Verification code');
  el.innerHTML = '';
  const boxes = [];
  for (let i = 0; i < n; i++) {
    if (groups && i && i % groups === 0) { const s = document.createElement('span'); s.className = 'vb-otp-sep'; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); }
    const b = document.createElement('input');
    b.className = 'vb-otp-box'; b.maxLength = n; b.autocomplete = i === 0 ? 'one-time-code' : 'off';
    b.inputMode = alpha ? 'text' : 'numeric'; if (!alpha) b.pattern = '[0-9]*';
    if (mask) b.type = 'password';
    b.setAttribute('aria-label', `Character ${i + 1} of ${n}`);
    el.appendChild(b); boxes.push(b);
  }
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  const ok = ch => (alpha ? /^[a-z0-9]$/i.test(ch) : /^\d$/.test(ch));
  const value = () => boxes.map(b => b.value).join('');
  const sync = () => {
    const v = value();
    if (hidden) hidden.value = v;
    el.classList.toggle('vb-is-complete', v.length === n);
    boxes.forEach(b => b.classList.toggle('vb-is-filled', !!b.value));
    emit(el, 'input', { value: v });
    if (v.length === n) emit(el, 'complete', { value: v });
  };
  const spread = (from, text) => {
    const chars = [...text].filter(ok);
    let k = from;
    for (const ch of chars) { if (k >= n) break; boxes[k].value = alpha ? ch.toUpperCase() : ch; boxes[k].classList.remove('vb-is-pop'); reflow(boxes[k]); boxes[k].classList.add('vb-is-pop'); k++; }
    boxes[Math.min(k, n - 1)].focus();
    sync();
  };
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => { const v = b.value; b.value = ''; spread(i, v); });
    b.addEventListener('keydown', e => {
      if (e.key === 'Backspace') { e.preventDefault(); if (b.value) b.value = ''; else if (i) { boxes[i - 1].value = ''; boxes[i - 1].focus(); } sync(); }
      else if (e.key === 'ArrowLeft' && i) { e.preventDefault(); boxes[i - 1].focus(); }
      else if (e.key === 'ArrowRight' && i < n - 1) { e.preventDefault(); boxes[i + 1].focus(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !ok(e.key)) e.preventDefault();
    });
    b.addEventListener('paste', e => { e.preventDefault(); spread(i, (e.clipboardData || window.clipboardData).getData('text')); });
    b.addEventListener('focus', () => b.select());
  });
  const init = el.getAttribute('data-vb-value'); if (init) spread(0, init);
  return {
    el, get value() { return value(); },
    clear() { boxes.forEach(b => { b.value = ''; }); boxes[0].focus(); sync(); },
    invalid() { el.classList.remove('vb-is-invalid'); reflow(el); el.classList.add('vb-is-invalid'); setTimeout(() => el.classList.remove('vb-is-invalid'), 700); },
    focus() { (boxes.find(b => !b.value) || boxes[n - 1]).focus(); }
  };
});

/* ----- password strength: data-vb-strength="bar | segments | rules" on a password field ----- */
const STRENGTH_RULES = [['len', '8+ characters', v => v.length >= 8], ['upper', 'An upper-case letter', v => /[A-Z]/.test(v)], ['lower', 'A lower-case letter', v => /[a-z]/.test(v)], ['num', 'A number', v => /\d/.test(v)], ['sym', 'A symbol', v => /[^A-Za-z0-9]/.test(v)]];
const STRENGTH_WORDS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
function passwordScore(v) {
  if (!v) return 0;
  let s = 0;
  s += Math.min(4, Math.floor(v.length / 4));
  s += STRENGTH_RULES.slice(1).filter(r => r[2](v)).length;
  if (/(.)\1{2,}/.test(v)) s -= 1;
  if (/^(?:123|abc|qwe|pass|admin|letmein|welcome)/i.test(v)) s -= 2;
  if (v.length < 6) return 1;
  return Math.max(1, Math.min(4, Math.round(s / 2)));
}
VB.register('strength', '[data-vb-strength]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const look = el.getAttribute('data-vb-strength') || 'segments';
  const meter = document.createElement('div');
  meter.className = 'vb-strength'; meter.setAttribute('data-vb-look', look); meter.setAttribute('aria-live', 'polite');
  meter.innerHTML = `<div class="vb-strength-bar">${'<i></i>'.repeat(4)}</div><span class="vb-strength-word"></span>${look === 'rules' ? `<ul class="vb-strength-rules">${STRENGTH_RULES.map(r => `<li data-vb-rule="${r[0]}">${r[1]}</li>`).join('')}</ul>` : ''}`;
  (el.matches('input') ? input : el).after(meter);
  const sync = () => {
    const v = input.value, s = passwordScore(v);
    meter.style.setProperty('--vb-s', s);
    meter.setAttribute('data-vb-score', v ? s : 0);
    meter.querySelector('.vb-strength-word').textContent = v ? STRENGTH_WORDS[s] : '';
    meter.querySelectorAll('[data-vb-rule]').forEach(li => li.classList.toggle('vb-is-ok', STRENGTH_RULES.find(r => r[0] === li.getAttribute('data-vb-rule'))[2](v)));
    emit(el, 'strength', { score: v ? s : 0 });
  };
  input.addEventListener('input', sync);
  sync();
  return { el, get score() { return passwordScore(input.value); } };
});

/* ----- masks: data-vb-mask="(999) 999-9999" (9 digit, a letter, * either; anything else is kept as typed)
   or a named one: card | date | time | iban | currency (data-vb-currency="EUR") | integer | decimal ----- */
const NAMED_MASKS = { card: '9999 9999 9999 9999', date: '99/99/9999', time: '99:99', iban: 'aa99 **** **** **** **** **** **** **', zip: '99999', ssn: '999-99-9999' };
VB.register('mask', '[data-vb-mask]', el => {
  const input = el.matches('input') ? el : el.querySelector('input');
  if (!input) return { el };
  const kind = el.getAttribute('data-vb-mask');
  const loc = localeOf(el);
  if (kind === 'currency' || kind === 'decimal' || kind === 'integer') {
    input.inputMode = kind === 'integer' ? 'numeric' : 'decimal';
    const cur = el.getAttribute('data-vb-currency') || '';
    const nf = new Intl.NumberFormat(loc, { maximumFractionDigits: kind === 'integer' ? 0 : 2 });
    const dec = (1.5).toLocaleString(loc).charAt(1);
    const sym = cur ? (() => { try { return new Intl.NumberFormat(loc, { style: 'currency', currency: cur }).formatToParts(1).find(p => p.type === 'currency').value; } catch (_) { return cur; } })() : '';
    if (sym) { el.classList.add('vb-has-prefix'); el.setAttribute('data-vb-prefix', sym); }
    const parse = s => { const t = String(s).replace(new RegExp(`[^0-9${dec === ',' ? ',' : '.'}-]`, 'g'), '').replace(dec, '.'); return t === '' || t === '-' ? null : +t; };
    const fmt = () => {
      const v = input.value;
      const endDec = kind !== 'integer' && v.endsWith(dec);
      const m = v.split(dec);
      const n = parse(v);
      if (n === null) { input.dataset.vbNumber = ''; return; }
      let out = nf.format(Math.trunc(n) || 0).replace(/^-?0$/, n < 0 ? '-0' : '0');
      if (Math.trunc(n) === 0 && n < 0) out = '-0';
      if (kind !== 'integer' && m.length > 1) out += dec + m[1].replace(/\D/g, '').slice(0, 2); else if (endDec) out += dec;
      const atEnd = input.selectionStart === v.length;
      input.value = out; input.dataset.vbNumber = String(n);
      if (atEnd) input.setSelectionRange(out.length, out.length);
    };
    input.addEventListener('input', fmt);
    fmt();
    return { el, get number() { return parse(input.value); } };
  }
  const pat = NAMED_MASKS[kind] || kind;
  const test = (p, ch) => (p === '9' ? /\d/.test(ch) : p === 'a' ? /[a-z]/i.test(ch) : p === '*' ? /[a-z0-9]/i.test(ch) : false);
  if (/^[9\W]+$/.test(pat)) input.inputMode = 'numeric';
  if (!input.placeholder && el.hasAttribute('data-vb-mask-placeholder')) input.placeholder = pat.replace(/[9a*]/g, '_');
  input.maxLength = pat.length;
  const apply = () => {
    const raw = [...input.value].filter(ch => /[a-z0-9]/i.test(ch));
    let out = '', k = 0;
    for (const p of pat) {
      if (k >= raw.length) break;
      if (p === '9' || p === 'a' || p === '*') { while (k < raw.length && !test(p, raw[k])) k++; if (k < raw.length) out += p === 'a' ? raw[k++].toUpperCase() : raw[k++]; }
      else out += p;
    }
    const atEnd = input.selectionStart === input.value.length;
    input.value = out;
    if (atEnd) input.setSelectionRange(out.length, out.length);
    el.classList.toggle('vb-is-complete', out.length === pat.length);
  };
  input.addEventListener('input', e => { if (e.inputType && e.inputType.startsWith('delete')) { el.classList.remove('vb-is-complete'); return; } apply(); });
  apply();
  return { el, get raw() { return input.value.replace(/[^a-z0-9]/gi, ''); }, get complete() { return input.value.length === pat.length; } };
});
