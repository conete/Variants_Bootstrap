/* ==========================================================================
   Forms, part 2: number stepper, field options (types, counter, reveal, clear, caret, validation)
   ========================================================================== */

/* ----- number stepper ----- */
VB.register('number', '.vb-number', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  input.classList.add('vb-number-input');
  if (input.type !== 'number') input.type = 'number';
  const btn = dir => {
    let b = el.querySelector(`.vb-number-btn[data-vb-step="${dir}"]`);
    if (!b) {
      b = document.createElement('button');
      b.className = 'vb-number-btn';
      b.setAttribute('data-vb-step', dir);
      if (dir === 'down') input.before(b); else input.after(b);
    }
    b.type = 'button';
    if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', dir === 'down' ? 'Decrease' : 'Increase');
    b.tabIndex = -1;  // the arrow keys on the input do the same; keep the tab order short
    return b;
  };
  const down = btn('down'), up = btn('up');
  const num = v => (v === '' || v == null || isNaN(+v) ? null : +v);
  const sync = () => {
    const v = num(input.value), min = num(input.min), max = num(input.max), off = input.disabled || input.readOnly;
    down.disabled = off || (min !== null && v !== null && v <= min);
    up.disabled = off || (max !== null && v !== null && v >= max);
  };
  let rollT;
  const roll = cls => {
    el.classList.remove('vb-is-up', 'vb-is-down'); reflow(el); el.classList.add(cls);
    clearTimeout(rollT); rollT = setTimeout(() => el.classList.remove(cls), 320);
  };
  const step = dir => {
    if (input.disabled || input.readOnly) return false;
    const before = input.value;
    try { if (dir > 0) input.stepUp(); else input.stepDown(); }
    catch (_) { const s = num(input.step) || 1; input.value = String((num(input.value) || 0) + dir * s); }
    if (input.value === before) return false;
    roll(dir > 0 ? 'vb-is-up' : 'vb-is-down');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    sync();
    return true;
  };
  /* press and hold: one step, a pause, then faster and faster */
  let holdT;
  const stop = () => { clearTimeout(holdT); holdT = null; };
  const hold = (dir, delay) => { if (!step(dir)) { stop(); return; } holdT = setTimeout(() => hold(dir, Math.max(40, delay * .8)), delay); };
  /* the press ends on the window: a button that hits its limit is disabled and gets no pointerup */
  let pressed = false, startValue = '';
  const release = () => {
    if (!pressed) return;
    pressed = false; stop();
    window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release);
    if (input.value !== startValue) input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  [[down, -1], [up, 1]].forEach(([b, dir]) => {
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault(); input.focus({ preventScroll: true });
      release(); pressed = true; startValue = input.value;
      window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
      hold(dir, 380);
    });
    b.addEventListener('pointerleave', release);
    b.addEventListener('click', e => { if (e.detail === 0) { step(dir); input.dispatchEvent(new Event('change', { bubbles: true })); } });  // keyboard "click"
  });
  let last = input.value;
  input.addEventListener('input', () => { const a = num(last), b = num(input.value); if (a !== null && b !== null && a !== b && !el.classList.contains('vb-is-up') && !el.classList.contains('vb-is-down')) roll(b > a ? 'vb-is-up' : 'vb-is-down'); last = input.value; sync(); });
  input.addEventListener('change', () => { el.classList.toggle('vb-is-invalid', !input.checkValidity()); sync(); });
  sync();
  return { el, input, stepUp: () => step(1), stepDown: () => step(-1), sync };
});

/* ----- field options (called by the field component in 01-forms.js) ----- */
const RAISED_TYPES = /^(date|time|datetime-local|month|week|color|file|range)$/;
function fieldExtras(el, input) {
  const isSelect = input.tagName === 'SELECT';
  if (isSelect || RAISED_TYPES.test(input.type)) el.classList.add('vb-has-placeholder');
  /* buttons / caret over the right end of the input */
  const acts = [];
  const addAct = (name, iconName, label, onClick) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vb-field-action'; b.setAttribute('data-vb-act', name);
    b.setAttribute('aria-label', label); b.innerHTML = `<i class="vb-i" data-vb-i="${iconName}"></i>`;
    b.querySelector('.vb-i').innerHTML = VB.icon(iconName);
    b.addEventListener('click', onClick);
    acts.push(b); return b;
  };
  if (el.hasAttribute('data-vb-clear') && !isSelect) {
    addAct('clear', 'x', 'Clear', () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); input.focus(); });
  }
  if (el.hasAttribute('data-vb-reveal') && input.type === 'password') {
    const b = addAct('reveal', 'eye', 'Show password', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
      b.style.color = show ? 'var(--vb-c)' : '';
    });
    b.setAttribute('aria-pressed', 'false');
  }
  if (isSelect) { const c = document.createElement('span'); c.className = 'vb-field-caret'; c.setAttribute('aria-hidden', 'true'); acts.push(c); }
  if (acts.length) {
    const box = document.createElement('span');
    box.className = 'vb-field-actions';
    acts.forEach(a => box.appendChild(a));
    el.appendChild(box);
    el.classList.add('vb-has-actions');
    el.style.setProperty('--vb-acts', acts.length);
    const place = () => { box.style.top = `${input.offsetTop}px`; box.style.height = `${input.offsetHeight}px`; };
    place();
    if (window.ResizeObserver) new ResizeObserver(place).observe(input);
  }
  /* help + counter in one footer line */
  const foot = () => {
    let f = el.querySelector(':scope > .vb-field-foot');
    if (!f) {
      f = document.createElement('span'); f.className = 'vb-field-foot';
      const h = el.querySelector(':scope > .vb-field-help');
      if (h) h.before(f), f.appendChild(h); else el.appendChild(f);
    }
    return f;
  };
  if (el.hasAttribute('data-vb-counter')) {
    const max = +input.getAttribute('maxlength') || +el.getAttribute('data-vb-counter') || 0;
    const c = document.createElement('span');
    c.className = 'vb-field-counter';
    c.setAttribute('aria-live', 'polite');
    foot().appendChild(c);
    const count = () => { const n = input.value.length; c.textContent = max ? `${n} / ${max}` : String(n); c.classList.toggle('vb-is-full', !!max && n >= max); };
    input.addEventListener('input', count);
    count();
  }
  /* validation: native constraints -> .vb-is-valid / .vb-is-invalid + message */
  const form = input.form;
  if (el.hasAttribute('data-vb-validate') || (form && form.hasAttribute('data-vb-validate'))) {
    let touched = false;
    const help = () => {
      let h = el.querySelector('.vb-field-help');
      if (!h) { h = document.createElement('span'); h.className = 'vb-field-help'; (el.querySelector(':scope > .vb-field-foot') || el).prepend(h); }
      return h;
    };
    const plainHelp = (el.querySelector('.vb-field-help') || {}).textContent || '';
    const check = () => {
      if (!touched) return true;
      const ok = input.checkValidity();
      el.classList.toggle('vb-is-valid', ok && input.value !== '');
      el.classList.toggle('vb-is-invalid', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      const msg = ok ? (input.value !== '' && el.getAttribute('data-vb-valid')) || plainHelp : (el.getAttribute('data-vb-invalid') || input.validationMessage);
      if (msg || el.querySelector('.vb-field-help')) help().textContent = msg;
      return ok;
    };
    input.addEventListener('blur', () => { touched = true; check(); });
    input.addEventListener('input', check);
    input.addEventListener('change', () => { touched = true; check(); });
    if (form && !form._abValidate) {
      form._abValidate = true;
      form.noValidate = true;
      form.addEventListener('submit', e => {
        let first = null;
        $$('.vb-field', form).forEach(f => { const m = VB.get(f, 'field'); if (m && m.validate && !m.validate() && !first) first = m.input; });
        $$('.vb-number input', form).forEach(i => { if (!i.checkValidity()) { i.closest('.vb-number').classList.add('vb-is-invalid'); if (!first) first = i; } });
        if (first) { e.preventDefault(); e.stopImmediatePropagation(); first.focus(); emit(form, 'invalid', { field: first }); }
      });
    }
    return { validate: () => { touched = true; return check(); } };
  }
  return { validate: () => input.checkValidity() };
}
