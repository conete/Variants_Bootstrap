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
