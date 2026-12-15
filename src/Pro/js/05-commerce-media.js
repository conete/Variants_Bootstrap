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
