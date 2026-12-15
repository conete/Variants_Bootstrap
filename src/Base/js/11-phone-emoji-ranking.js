/* ==========================================================================
   More inputs: phone number (country + format), emoji picker (inline, or on a field), ranking
   ========================================================================== */
/* ----- phone: a country button (flag + dial code, searchable list) in front of a tel field; formats as you type,
   keeps the E.164 number (+4420...) in data-vb-name's hidden input. data-vb-country="GB", data-vb-countries="GB,FR,DE" ----- */
const DIAL = 'AF93AL355DZ213AS1AD376AO244AI1AG1AR54AM374AW297AU61AT43AZ994BS1BH973BD880BB1BY375BE32BZ501BJ229BM1BT975BO591BA387BW267BR55BN673BG359BF226BI257KH855CM237CA1CV238KY1CF236TD235CL56CN86CO57KM269CG242CD243CR506CI225HR385CU53CW599CY357CZ420DK45DJ253DM1DO1EC593EG20SV503GQ240ER291EE372SZ268ET251FJ679FI358FR33GF594PF689GA241GM220GE995DE49GH233GI350GR30GL299GD1GP590GU1GT502GN224GW245GY592HT509HN504HK852HU36IS354IN91ID62IR98IQ964IE353IL972IT39JM1JP81JO962KZ7KE254KI686XK383KW965KG996LA856LV371LB961LS266LR231LY218LI423LT370LU352MO853MG261MW265MY60MV960ML223MT356MH692MQ596MR222MU230YT262MX52FM691MD373MC377MN976ME382MS1MA212MZ258MM95NA264NR674NP977NL31NC687NZ64NI505NE227NG234KP850MK389NO47OM968PK92PW680PS970PA507PG675PY595PE51PH63PL48PT351PR1QA974RE262RO40RU7RW250KN1LC1VC1WS685SM378ST239SA966SN221RS381SC248SL232SG65SX1SK421SI386SB677SO252ZA27KR82SS211ES34LK94SD249SR597SE46CH41SY963TW886TJ992TZ255TH66TL670TG228TO676TT1TN216TR90TM993TC1TV688UG256UA380AE971GB44US1UY598UZ998VU678VA39VE58VN84VG1VI1YE967ZM260ZW263FO298JE44GG44IM44CK682NU683FK500';
const COUNTRIES = (() => { const out = []; DIAL.replace(/([A-Z]{2})(\d+)/g, (m, c, d) => { out.push([c, d]); return ''; }); return out; })();
const PHONE_MASK = { US: '(###) ###-####', CA: '(###) ###-####', GB: '#### ######', DE: '#### ########', FR: '# ## ## ## ##', ES: '### ## ## ##', IT: '### ### ####', NL: '# ########', BE: '### ## ## ##', CH: '## ### ## ##', AT: '### #######',
  AU: '### ### ###', NZ: '## ### ####', JP: '##-####-####', CN: '### #### ####', IN: '#####-#####', ID: '###-####-#####', SG: '#### ####', MY: '##-### ####', PH: '### ### ####', TH: '## ### ####', VN: '### ### ####',
  KR: '##-####-####', BR: '(##) #####-####', MX: '## #### ####', AR: '## ####-####', RO: '### ### ###', PL: '### ### ###', PT: '### ### ###', SE: '##-### ## ##', NO: '### ## ###', DK: '## ## ## ##', IE: '## ### ####', ZA: '## ### ####', AE: '## ### ####', TR: '### ### ## ##', RU: '### ###-##-##' };
const flagOf = c => String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
function regionNames(loc) { try { return new Intl.DisplayNames([loc, 'en'], { type: 'region' }); } catch (_) { return { of: c => c }; } }
function applyPattern(digits, pat) {
  let out = '', k = 0;
  for (const ch of pat) { if (k >= digits.length) break; if (ch === '#') out += digits[k++]; else out += ch; }
  return k < digits.length ? out + digits.slice(k) : out;
}
const PHONE_CC_LOOK = { 'panel-aside': 'filled', 'icon-panel': 'filled', 'icon-divider': 'outline', 'icon-push': 'outline', 'circle-flood': 'filled' };
VB.register('phone', '.vb-phone', el => {
  const input = el.querySelector('input');
  if (!input) return { el };
  input.type = 'tel'; input.inputMode = 'tel'; if (!input.autocomplete) input.autocomplete = 'tel-national';
  const loc = localeOf(el), rn = regionNames(loc);
  const only = (el.getAttribute('data-vb-countries') || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
  const list = COUNTRIES.filter(([c]) => !only.length || only.includes(c)).map(([c, d]) => ({ c, d, n: rn.of(c) || c })).sort((a, b) => a.n.localeCompare(b.n, loc));
  const guess = (() => { try { return (new Intl.Locale(loc).maximize().region) || 'US'; } catch (_) { return 'US'; } })();
  let cur = list.find(x => x.c === (el.getAttribute('data-vb-country') || '').toUpperCase()) || list.find(x => x.c === guess) || list[0];
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.appendChild(hidden); }
  /* the country button: in front of a .vb-field it is a field of the same look (its base input variant), so it gets the
     same border, fill or line; the icon looks take their plain counterpart (the icon stays on the number) */
  const field = input.closest('.vb-field');
  let btn;
  if (field && field.parentNode === el) {
    const cc = document.createElement('span');
    const look = variantOf(field);
    cc.className = ['vb-field', 'vb-phone-cc', 'vb-has-placeholder', ...[...field.classList].filter(c => /^vb-(xs|sm|lg|xl|[a-z]+)$/.test(c) && c !== 'vb-field' && !c.startsWith('vb-is-') && !c.startsWith('vb-has-'))].join(' ');
    const plain = PHONE_CC_LOOK[look] || look;
    if (plain) cc.setAttribute('data-vb-variant', plain);
    cc.setAttribute('data-vb-icon', 'none');
    cc.innerHTML = `<button type="button" class="vb-field-input vb-phone-country" aria-haspopup="listbox"></button><label class="vb-field-label"><span class="vb-field-text">${T('country')}</span></label>`;
    el.insertBefore(cc, el.firstChild);
    btn = cc.firstChild;
    VB.init(cc);
    /* it looks used (filled) when the number is */
    const mirror = () => { const on = field.classList.contains('vb-is-filled'); btn.value = on ? 'x' : ''; cc.classList.toggle('vb-is-filled', on); };
    new MutationObserver(mirror).observe(field, { attributes: true, attributeFilter: ['class'] });
    mirror();
  } else {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vb-phone-country vb-input-group-text'; btn.setAttribute('aria-haspopup', 'listbox');
    el.insertBefore(btn, el.firstChild);
  }
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-phone-panel';
  panel.innerHTML = `<input class="vb-phone-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}"><div class="vb-phone-list" role="listbox"></div>`;
  const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  const search = panel.querySelector('input'), box = panel.querySelector('.vb-phone-list');
  const fill = q => {
    q = q.trim().toLowerCase().replace(/^\+/, '');
    box.innerHTML = '';
    list.filter(x => !q || x.n.toLowerCase().includes(q) || x.d.startsWith(q) || x.c.toLowerCase() === q).forEach(x => {
      const o = document.createElement('button');
      o.type = 'button'; o.className = 'vb-phone-opt'; o.setAttribute('role', 'option'); o.setAttribute('data-vb-c', x.c);
      o.innerHTML = `<span class="vb-flag">${flagOf(x.c)}</span><span></span><small>+${x.d}</small>`;
      o.children[1].textContent = x.n;
      if (x === cur) o.setAttribute('aria-selected', 'true');
      box.appendChild(o);
    });
  };
  const fp = floatPanel(el, panel, { focus: () => btn.focus(), onOpen() { search.value = ''; fill(''); requestAnimationFrame(() => { search.focus(); const s = box.querySelector('[aria-selected]'); if (s) s.scrollIntoView({ block: 'center' }); }); } });
  const digits = () => input.value.replace(/\D/g, '');
  const sync = silent => {
    btn.innerHTML = `<span class="vb-flag">${flagOf(cur.c)}</span><span>+${cur.d}</span><i class="vb-i">${VB.icon('chevron-down')}</i>`;
    btn.setAttribute('aria-label', `${cur.n} +${cur.d}`);
    el.setAttribute('data-vb-country', cur.c);
    const d = digits().replace(/^0+/, cur.c === 'IT' ? '' : '');
    const e164 = d ? `+${cur.d}${d}` : '';
    if (hidden) hidden.value = e164;
    if (!silent) emit(el, 'change', { country: cur.c, dial: cur.d, national: input.value, e164 });
  };
  const format = () => {
    let raw = input.value;
    if (/^\s*(\+|00)/.test(raw)) {
      const d = raw.replace(/\D/g, '').replace(/^00/, '');
      const hit = list.filter(x => d.startsWith(x.d)).sort((a, b) => b.d.length - a.d.length || (a.c === cur.c ? -1 : 1))[0];
      if (!hit) { input.value = `+${d}`; return; }       /* still typing the dial code (they are prefix-free) */
      cur = hit; raw = d.slice(hit.d.length);
    }
    const d = raw.replace(/\D/g, '');
    const pat = PHONE_MASK[cur.c];
    const next = pat ? applyPattern(d, pat) : d.replace(/(\d{3})(?=\d)/g, '$1 ');
    if (next !== input.value) { const atEnd = input.selectionStart === input.value.length; input.value = next; if (atEnd) input.setSelectionRange(next.length, next.length); }
    sync();
  };
  input.addEventListener('input', format);
  btn.addEventListener('click', () => fp.toggle());
  search.addEventListener('input', () => fill(search.value));
  search.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); const f = box.querySelector('.vb-phone-opt'); if (f) f.focus(); } else if (e.key === 'Enter') { e.preventDefault(); const f = box.querySelector('.vb-phone-opt'); if (f) f.click(); } });
  box.addEventListener('keydown', e => { const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (!d) return; e.preventDefault(); const n = e.target[d]; if (n) n.focus(); else if (e.key === 'ArrowUp') search.focus(); });
  box.addEventListener('click', e => { const o = e.target.closest('.vb-phone-opt'); if (!o) return; cur = list.find(x => x.c === o.getAttribute('data-vb-c')); format(); fp.close(); input.focus(); });
  format(); sync(true);
  return { el, get country() { return cur.c; }, setCountry(c) { const x = list.find(y => y.c === String(c).toUpperCase()); if (x) { cur = x; format(); } }, get e164() { return hidden ? hidden.value : ''; } };
});

VB.icons.smile = '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/><path d="M9 9.5h.01M15 9.5h.01"/>';
/* ----- emoji: a picker panel (search, categories, recent). data-vb-emoji on a field / textarea / [contenteditable]
   adds a smile button that inserts at the caret; .vb-emoji is an inline picker. vb:select { emoji } ----- */
const EMOJI = [
  ['Smileys', '😀 grin happy|😃 smile happy|😄 laugh happy|😁 beam grin|😆 laugh squint|😅 sweat laugh|🤣 rofl laugh|😂 joy tears laugh|🙂 slight smile|🙃 upside|😉 wink|😊 blush smile|😇 angel halo|🥰 love hearts|😍 heart eyes love|🤩 star struck|😘 kiss|😗 kiss|😚 kiss|😋 yum tongue|😛 tongue|😜 wink tongue|🤪 zany crazy|😝 squint tongue|🤑 money|🤗 hug|🤭 oops hand|🤫 shush quiet|🤔 think|🤐 zipper|🤨 raised eyebrow|😐 neutral|😑 expressionless|😶 no mouth|😏 smirk|😒 unamused|🙄 eye roll|😬 grimace|😌 relieved|😔 pensive|😪 sleepy|🤤 drool|😴 sleep|😷 mask sick|🤒 thermometer sick|🤕 bandage hurt|🤢 nausea|🤮 vomit|🥵 hot|🥶 cold|🥴 woozy|😵 dizzy|🤯 mind blown|🤠 cowboy|🥳 party|😎 cool sunglasses|🤓 nerd|🧐 monocle|😕 confused|😟 worried|🙁 frown|😮 open mouth wow|😯 hushed|😲 astonished|😳 flushed|🥺 pleading|😦 frown|😧 anguished|😨 fearful|😰 anxious sweat|😥 sad relieved|😢 cry|😭 sob cry|😱 scream|😖 confounded|😣 persevere|😞 disappointed|😓 sweat|😩 weary|😫 tired|🥱 yawn|😤 triumph steam|😡 angry pout|😠 angry|🤬 swear|😈 devil|👿 imp|💀 skull|💩 poop|🤡 clown|👻 ghost|👽 alien|🤖 robot|😺 cat smile|😸 cat grin|😹 cat joy|😻 cat heart|🙈 see no evil monkey|🙉 hear no evil|🙊 speak no evil'],
  ['People', '👋 wave hello|🤚 hand|✋ raised hand|🖐 hand fingers|👌 ok|🤌 pinched|🤏 pinch small|✌️ victory peace|🤞 fingers crossed luck|🤟 love you|🤘 rock|🤙 call me|👈 left|👉 right|👆 up|👇 down|☝️ point up|👍 thumbs up like yes|👎 thumbs down no|✊ fist|👊 punch|🤛 fist left|🤜 fist right|👏 clap|🙌 raise hands|👐 open hands|🤲 palms|🤝 handshake deal|🙏 pray thanks please|✍️ write|💅 nail polish|💪 muscle strong|🧠 brain|👀 eyes look|👁 eye|👄 mouth|🗣 speak|👶 baby|🧒 child|👦 boy|👧 girl|🧑 person|👨 man|👩 woman|🧓 older|👴 old man|👵 old woman|👮 police|🕵️ detective|💂 guard|👷 builder worker|🤴 prince|👸 princess|🧑‍💻 developer coder|🧑‍🔧 mechanic|🧑‍🍳 cook chef|🧑‍🚀 astronaut|🧑‍⚕️ doctor health|🧑‍🏫 teacher|🧑‍🎨 artist|🦸 superhero|🧙 wizard|🧛 vampire|🧜 merperson|🧚 fairy|💃 dance|🕺 dance man|🏃 run|🚶 walk|🧘 yoga|🛌 sleep bed|👫 couple|👪 family'],
  ['Nature', '🐶 dog|🐱 cat|🐭 mouse|🐹 hamster|🐰 rabbit bunny|🦊 fox|🐻 bear|🐼 panda|🐨 koala|🐯 tiger|🦁 lion|🐮 cow|🐷 pig|🐸 frog|🐵 monkey|🐔 chicken|🐧 penguin|🐦 bird|🐤 chick|🦆 duck|🦅 eagle|🦉 owl|🦇 bat|🐺 wolf|🐴 horse|🦄 unicorn|🐝 bee|🐛 bug|🦋 butterfly|🐌 snail|🐞 ladybug|🐢 turtle|🐍 snake|🦎 lizard|🐙 octopus|🦀 crab|🐠 fish tropical|🐬 dolphin|🐳 whale|🦈 shark|🐊 crocodile|🐘 elephant|🦒 giraffe|🐪 camel|🌵 cactus|🎄 christmas tree|🌲 tree evergreen|🌳 tree|🌴 palm|🌱 seedling plant|🌿 herb|☘️ shamrock|🍀 clover luck|🍁 maple leaf|🍂 leaves fall|🌷 tulip|🌹 rose|🌺 hibiscus|🌸 blossom|🌼 flower|🌻 sunflower|🌞 sun face|🌝 moon face|🌙 moon|⭐ star|🌟 glow star|✨ sparkles|⚡ lightning zap|🔥 fire hot|🌈 rainbow|☀️ sun|⛅ cloud sun|☁️ cloud|🌧 rain|⛈ storm|❄️ snow|☃️ snowman|💧 drop water|🌊 wave ocean|🌍 earth globe|🌋 volcano'],
  ['Food', '🍏 apple green|🍎 apple|🍐 pear|🍊 orange|🍋 lemon|🍌 banana|🍉 watermelon|🍇 grapes|🍓 strawberry|🫐 blueberries|🍒 cherries|🍑 peach|🥭 mango|🍍 pineapple|🥥 coconut|🥝 kiwi|🍅 tomato|🥑 avocado|🍆 eggplant|🥔 potato|🥕 carrot|🌽 corn|🌶 pepper hot|🥒 cucumber|🥦 broccoli|🍄 mushroom|🥜 peanuts|🍞 bread|🥐 croissant|🥨 pretzel|🧀 cheese|🥚 egg|🍳 cooking egg|🥞 pancakes|🥓 bacon|🍗 chicken leg|🍔 burger|🍟 fries|🍕 pizza|🌭 hot dog|🥪 sandwich|🌮 taco|🌯 burrito|🥗 salad|🍝 pasta spaghetti|🍜 noodles ramen|🍲 stew|🍛 curry|🍣 sushi|🍱 bento|🥟 dumpling|🍤 shrimp|🍚 rice|🍙 rice ball|🍦 ice cream|🍩 donut|🍪 cookie|🎂 cake birthday|🍰 cake slice|🧁 cupcake|🍫 chocolate|🍬 candy|🍭 lollipop|🍯 honey|☕ coffee|🍵 tea|🧃 juice|🥤 drink soda|🍺 beer|🍻 cheers beers|🥂 champagne toast|🍷 wine|🍸 cocktail|🍹 tropical drink|🍾 bottle party'],
  ['Activity', '⚽ soccer football|🏀 basketball|🏈 american football|⚾ baseball|🎾 tennis|🏐 volleyball|🏉 rugby|🎱 billiards|🏓 ping pong|🏸 badminton|🥅 goal|🏒 hockey|⛳ golf|🏹 archery|🎣 fishing|🥊 boxing|🥋 martial arts|⛸ skate|🎿 ski|🏂 snowboard|🏋️ weights gym|🤸 cartwheel|🚴 cycling bike|🏊 swim|🏄 surf|🧗 climb|🏆 trophy win|🥇 gold medal first|🥈 silver second|🥉 bronze third|🏅 medal|🎖 military medal|🎫 ticket|🎟 ticket admission|🎪 circus|🎭 theatre|🎨 art palette|🎬 movie clapper|🎤 microphone sing|🎧 headphones music|🎼 score music|🎹 piano|🥁 drum|🎷 sax|🎺 trumpet|🎸 guitar|🎻 violin|🎲 dice game|♟ chess|🎯 target bullseye|🎳 bowling|🎮 video game controller|🧩 puzzle|🎁 gift present|🎈 balloon|🎉 party popper tada|🎊 confetti|🎀 ribbon'],
  ['Travel', '🚗 car|🚕 taxi|🚙 suv|🚌 bus|🚎 trolleybus|🏎 race car|🚓 police car|🚑 ambulance|🚒 fire engine|🚐 van|🛻 pickup|🚚 truck delivery|🚛 lorry|🚜 tractor|🛵 scooter|🏍 motorcycle|🚲 bicycle|🛴 kick scooter|🚨 siren|🚔 police|⛽ fuel gas station|🔋 battery|🔌 plug charge ev|🅿️ parking|🚦 traffic light|🛣 motorway road|🗺 map|🧭 compass|📍 pin location|🏁 finish flag|✈️ plane flight|🛫 departure|🛬 arrival|🚁 helicopter|🚀 rocket launch|🛸 ufo|🚂 train|🚆 train|🚇 metro|🚊 tram|🚢 ship|⛵ sailboat|🛶 canoe|⚓ anchor|🏠 house home|🏡 house garden|🏢 office|🏥 hospital|🏦 bank|🏨 hotel|🏪 shop store|🏫 school|🏭 factory|🏰 castle|🗼 tower|🗽 statue liberty|⛪ church|🕌 mosque|🛕 temple|⛲ fountain|⛺ tent camping|🌁 fog|🌃 night|🏙 city|🌅 sunrise|🌇 sunset|🎡 ferris wheel|🎢 roller coaster|🏖 beach|🏝 island|🏔 mountain snow|⛰ mountain|🗻 fuji'],
  ['Objects', '⌚ watch|📱 phone mobile|💻 laptop computer|⌨️ keyboard|🖥 desktop|🖨 printer|🖱 mouse computer|💾 floppy save|💿 disc|📷 camera|📸 camera flash|📹 video camera|🎥 movie camera|📺 tv|📻 radio|🎙 studio mic|⏰ alarm clock|⏳ hourglass|📡 satellite|💡 bulb idea|🔦 flashlight|🕯 candle|🧯 extinguisher|💸 money wings|💵 dollar|💶 euro|💷 pound|💴 yen|💳 credit card|🧾 receipt|💎 gem diamond|⚖️ scales|🧰 toolbox|🔧 wrench|🔨 hammer|🛠 tools|⚙️ gear settings|🔩 bolt|🧲 magnet|🔫 water pistol|💣 bomb|🔪 knife|🛡 shield|🔑 key|🗝 old key|🔒 lock|🔓 unlock|🚪 door|🛏 bed|🛋 couch|🚿 shower|🛁 bath|🧴 lotion|🧹 broom|🧺 basket|🧻 paper|🧼 soap|🛒 cart shopping|🎒 backpack|👓 glasses|🕶 sunglasses|👔 tie|👕 shirt|👖 jeans|👗 dress|👟 shoe sneaker|👠 heel|👑 crown|🎩 top hat|💍 ring|💼 briefcase|📦 package box|📫 mailbox|✉️ envelope mail|📧 email|📨 incoming|📝 memo note|📄 page document|📑 tabs|📊 bar chart|📈 chart up|📉 chart down|📋 clipboard|📅 calendar date|📆 calendar|🗂 dividers|📁 folder|📂 open folder|📌 pushpin|📎 paperclip|✂️ scissors|🖊 pen|✏️ pencil|🔍 search magnifier|🔎 search|🔗 link|📚 books|📖 book open|🔔 bell notification|🔕 mute bell|📣 megaphone|📢 loudspeaker|💬 speech chat|💭 thought|🗨 speech'],
  ['Symbols', '❤️ heart love red|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart|🤍 white heart|🤎 brown heart|💔 broken heart|❣️ heart exclamation|💕 two hearts|💞 revolving hearts|💓 beating heart|💗 growing heart|💖 sparkling heart|💘 cupid|💝 heart gift|✅ check done yes|☑️ ballot check|✔️ check|❌ cross no|❎ cross box|➕ plus add|➖ minus|➗ divide|✖️ multiply|❓ question|❔ question white|❗ exclamation|❕ exclamation white|‼️ double exclamation|⁉️ interrobang|💯 hundred perfect|🔴 red circle|🟠 orange circle|🟡 yellow circle|🟢 green circle|🔵 blue circle|🟣 purple circle|⚫ black circle|⚪ white circle|🟥 red square|🟩 green square|🟦 blue square|⬛ black square|⬜ white square|🔶 orange diamond|🔷 blue diamond|♻️ recycle|⚠️ warning|🚫 prohibited|⛔ no entry|📵 no phones|🔞 18|☢️ radioactive|🆗 ok button|🆕 new|🆓 free|🆙 up|🆒 cool|🔝 top|🔙 back|🔜 soon|▶️ play|⏸ pause|⏹ stop|⏺ record|⏭ next|⏮ previous|🔀 shuffle|🔁 repeat|🔼 up|🔽 down|➡️ right arrow|⬅️ left arrow|⬆️ up arrow|⬇️ down arrow|↩️ return|🔃 refresh|♾ infinity|💲 dollar sign|💱 currency|©️ copyright|®️ registered|™️ trademark|#️⃣ hash|*️⃣ asterisk|🔟 ten|🔢 numbers|🔤 abc|ℹ️ info|🆘 sos|⏏️ eject|🔅 dim|🔆 bright|📶 signal|🛜 wifi|🔇 mute|🔈 speaker|🔊 loud'],
  ['Flags', '🏳️ white flag|🏴 black flag|🏁 chequered|🚩 triangular flag|🏳️‍🌈 rainbow flag|🇺🇳 united nations|🇪🇺 european union|🇺🇸 usa united states|🇬🇧 uk united kingdom britain|🇨🇦 canada|🇦🇺 australia|🇳🇿 new zealand|🇮🇪 ireland|🇫🇷 france|🇩🇪 germany|🇪🇸 spain|🇮🇹 italy|🇵🇹 portugal|🇳🇱 netherlands|🇧🇪 belgium|🇨🇭 switzerland|🇦🇹 austria|🇸🇪 sweden|🇳🇴 norway|🇩🇰 denmark|🇫🇮 finland|🇵🇱 poland|🇷🇴 romania|🇬🇷 greece|🇹🇷 turkey|🇺🇦 ukraine|🇷🇺 russia|🇯🇵 japan|🇰🇷 korea|🇨🇳 china|🇹🇼 taiwan|🇭🇰 hong kong|🇸🇬 singapore|🇮🇩 indonesia|🇲🇾 malaysia|🇹🇭 thailand|🇻🇳 vietnam|🇵🇭 philippines|🇮🇳 india|🇵🇰 pakistan|🇦🇪 uae emirates|🇸🇦 saudi arabia|🇮🇱 israel|🇪🇬 egypt|🇿🇦 south africa|🇳🇬 nigeria|🇰🇪 kenya|🇲🇦 morocco|🇧🇷 brazil|🇦🇷 argentina|🇲🇽 mexico|🇨🇱 chile|🇨🇴 colombia|🇵🇪 peru']
].map(([cat, s]) => [cat, s.split('|').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; })]);
const EMOJI_ICON = { Smileys: '😀', People: '👋', Nature: '🌿', Food: '🍔', Activity: '⚽', Travel: '🚗', Objects: '💡', Symbols: '❤️', Flags: '🏁' };
/* emoji the system font cannot draw as one picture (newer ones on older systems) come out as several glyphs:
   measure them once and leave those out */
let emojiOk = null;
function emojiFilter() {
  if (emojiOk) return emojiOk;
  const c = document.createElement('canvas').getContext('2d');
  if (!c) return (emojiOk = () => true);
  c.font = '20px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  const one = c.measureText('😀').width || 20;
  const memo = new Map();
  return (emojiOk = e => { if (!memo.has(e)) memo.set(e, c.measureText(e).width <= one * 1.35); return memo.get(e); });
}
function emojiUI(host, onPick) {
  const okE = emojiFilter();
  const KEY = 'vb-emoji-recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } };
  host.classList.add('vb-emoji-ui');
  host.innerHTML = `<input class="vb-emoji-search" type="search" placeholder="${T('search')}" aria-label="${T('search')}"><div class="vb-emoji-tabs" role="tablist"><button type="button" role="tab" data-vb-cat="Recent" title="Recent">🕘</button>${EMOJI.map(([c]) => `<button type="button" role="tab" data-vb-cat="${c}" title="${c}">${EMOJI_ICON[c]}</button>`).join('')}</div><div class="vb-emoji-grid" role="listbox"></div><div class="vb-emoji-foot"><span class="vb-emoji-big"></span><span class="vb-emoji-name"></span></div>`;
  const grid = host.querySelector('.vb-emoji-grid'), search = host.querySelector('.vb-emoji-search'), big = host.querySelector('.vb-emoji-big'), nm = host.querySelector('.vb-emoji-name');
  const cell = ([e, k]) => `<button type="button" class="vb-emoji-cell" role="option" data-vb-e="${e}" title="${k.split(' ')[0]}">${e}</button>`;
  const fill = q => {
    q = q.trim().toLowerCase();
    if (q) { const hits = EMOJI.flatMap(([, l]) => l).filter(([e, k]) => k.includes(q) && okE(e)); grid.innerHTML = hits.length ? hits.slice(0, 120).map(cell).join('') : `<p class="vb-emoji-none">${T('noResults')}</p>`; return; }
    const r = recent().map(e => EMOJI.flatMap(([, l]) => l).find(x => x[0] === e) || [e, '']);
    grid.innerHTML = (r.length ? `<h6 data-vb-sec="Recent">Recent</h6>${r.map(cell).join('')}` : '') + EMOJI.map(([c, l]) => { const ok = l.filter(([e]) => okE(e)); return ok.length ? `<h6 data-vb-sec="${c}">${c}</h6>${ok.map(cell).join('')}` : ''; }).join('');
    host.querySelectorAll('[data-vb-cat]').forEach(b => { b.hidden = b.getAttribute('data-vb-cat') !== 'Recent' && !grid.querySelector(`h6[data-vb-sec="${b.getAttribute('data-vb-cat')}"]`); });
  };
  const mark = () => {
    const top = grid.scrollTop + 8;
    let curSec = null;
    grid.querySelectorAll('h6').forEach(h => { if (h.offsetTop - grid.offsetTop <= top) curSec = h.getAttribute('data-vb-sec'); });
    host.querySelectorAll('[data-vb-cat]').forEach(b => b.classList.toggle('vb-is-active', b.getAttribute('data-vb-cat') === (curSec || 'Recent')));
  };
  grid.addEventListener('scroll', mark, { passive: true });
  host.addEventListener('click', e => {
    const c = e.target.closest('[data-vb-cat]');
    if (c) { search.value = ''; fill(''); const h = grid.querySelector(`h6[data-vb-sec="${c.getAttribute('data-vb-cat')}"]`); grid.scrollTop = h ? h.offsetTop - grid.offsetTop : 0; mark(); return; }
    const b = e.target.closest('.vb-emoji-cell'); if (!b) return;
    const em = b.getAttribute('data-vb-e');
    try { localStorage.setItem(KEY, JSON.stringify([em, ...recent().filter(x => x !== em)].slice(0, 24))); } catch (_) { /* private mode */ }
    b.classList.remove('vb-is-pop'); reflow(b); b.classList.add('vb-is-pop');
    onPick(em, e);
  });
  grid.addEventListener('pointerover', e => { const b = e.target.closest('.vb-emoji-cell'); if (!b) return; big.textContent = b.getAttribute('data-vb-e'); nm.textContent = b.title; });
  search.addEventListener('input', () => fill(search.value));
  grid.addEventListener('keydown', e => {
    const cells = [...grid.querySelectorAll('.vb-emoji-cell')], i = cells.indexOf(document.activeElement); if (i < 0) return;
    const cols = Math.max(1, Math.round(grid.clientWidth / (cells[0].offsetWidth || 32)));
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (!d) return;
    e.preventDefault(); const n = cells[i + d]; if (n) n.focus();
  });
  search.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); const f = grid.querySelector('.vb-emoji-cell'); if (f) { if (e.key === 'Enter') f.click(); else f.focus(); } } });
  fill(''); mark();
  return { reset() { search.value = ''; fill(''); grid.scrollTop = 0; mark(); }, focus() { search.focus({ preventScroll: true }); } };
}
function insertAtCaret(target, text) {
  if (target.isContentEditable) { target.focus(); document.execCommand('insertText', false, text); return; }
  const s = target.selectionStart ?? target.value.length, e = target.selectionEnd ?? s;
  target.setRangeText(text, s, e, 'end');
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.focus();
}
VB.register('emoji-inline', '.vb-emoji', el => { emojiUI(el, (em) => emit(el, 'select', { emoji: em })); return { el }; });
VB.register('emoji', '[data-vb-emoji]', el => {
  const target = el.matches('input, textarea, [contenteditable]') ? el : el.querySelector('input, textarea, [contenteditable]');
  if (!target) return { el };
  const host = el.matches('input, textarea') ? (el.closest('.vb-field') || el) : el;
  const panel = document.createElement('div');
  panel.className = 'vb-picker-panel vb-emoji-panel';
  const theme = el.closest('[data-vb-theme]'); if (theme) panel.setAttribute('data-vb-theme', theme.getAttribute('data-vb-theme'));
  let ui = null, range = null;
  const keepOpen = el.getAttribute('data-vb-emoji') === 'multi';
  const fp = floatPanel(host, panel, {
    align: 'end', focus: () => target.focus(),
    onOpen() { if (!ui) ui = emojiUI(panel, em => { if (range && target.isContentEditable) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); } insertAtCaret(target, em); if (target.isContentEditable) range = getSelection().rangeCount ? getSelection().getRangeAt(0).cloneRange() : null; emit(el, 'select', { emoji: em }); if (!keepOpen) fp.close(); }); else ui.reset(); requestAnimationFrame(() => ui.focus()); }
  });
  const remember = () => { if (target.isContentEditable) { const s = getSelection(); if (s.rangeCount && target.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); } };
  ['keyup', 'mouseup', 'blur'].forEach(ev => target.addEventListener(ev, remember));
  const btn = fieldAction(host, target, 'emoji', 'smile', 'Emoji', () => fp.toggle());
  btn.addEventListener('mousedown', e => e.preventDefault());
  return { el, open: () => fp.open(), close: () => fp.close() };
});

/* ----- ranking: drag (or Space + arrows) to put a list in order. <ol class="vb-ranking"><li data-vb-value="a">A</li>...
   data-vb-variant numbered | cards | podium | compact | chips; data-vb-name keeps "a,b,c" ----- */
VB.register('ranking', '.vb-ranking', el => {
  const name = el.getAttribute('data-vb-name');
  let hidden = null;
  if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; el.after(hidden); }
  const live = document.createElement('span'); live.className = 'vb-visually-hidden'; live.setAttribute('aria-live', 'assertive'); el.after(live);
  const items = () => [...el.children].filter(c => c.tagName === 'LI');
  const horizontal = variantOf(el) === 'chips';
  items().forEach(li => {
    li.classList.add('vb-ranking-item');
    li.tabIndex = 0;
    if (!li.getAttribute('data-vb-value')) li.setAttribute('data-vb-value', li.textContent.trim());
    if (!li.querySelector('.vb-ranking-handle')) li.insertAdjacentHTML('afterbegin', `<span class="vb-ranking-handle" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg></span><span class="vb-ranking-num" aria-hidden="true"></span>`);
  });
  el.setAttribute('role', 'listbox');
  const sync = silent => {
    const list = items();
    list.forEach((li, i) => { li.style.setProperty('--vb-rank', i + 1); li.querySelector('.vb-ranking-num').textContent = i + 1; li.setAttribute('aria-posinset', i + 1); li.setAttribute('aria-setsize', list.length); li.setAttribute('data-vb-rank', i + 1); });
    const order = list.map(li => li.getAttribute('data-vb-value'));
    if (hidden) hidden.value = order.join(',');
    if (!silent) emit(el, 'change', { order });
  };
  /* the shared drag engine (13-sortable.js); its FLIP also animates the keyboard moves */
  const eng = sortable(el, { item: '.vb-ranking-item', axis: horizontal ? 'x' : 'y', ghostClass: 'vb-ranking-ghost', tilt: horizontal ? 0 : 1.5, onDrop: () => sync() });
  const flip = eng.flip;
  el.addEventListener('keydown', e => {
    const li = e.target.closest('.vb-ranking-item'); if (!li) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const on = !li.classList.contains('vb-is-grabbed'); items().forEach(x => x.classList.remove('vb-is-grabbed')); li.classList.toggle('vb-is-grabbed', on); li.setAttribute('aria-grabbed', on); live.textContent = on ? `${li.textContent.trim()} grabbed, position ${items().indexOf(li) + 1}. Use the arrow keys, Space to drop.` : `Dropped at position ${items().indexOf(li) + 1}.`; return; }
    const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (!d) return;
    e.preventDefault();
    const list = items(), i = list.indexOf(li);
    if (li.classList.contains('vb-is-grabbed')) {
      const j = i + d; if (j < 0 || j >= list.length) return;
      flip(() => el.insertBefore(li, d > 0 ? list[j].nextElementSibling : list[j]));
      li.focus(); sync(); live.textContent = `Position ${j + 1} of ${list.length}`;
    } else if (list[i + d]) list[i + d].focus();
  });
  sync(true);
  return { el, get order() { return items().map(li => li.getAttribute('data-vb-value')); }, set(order) { flip(() => order.forEach(v => { const li = items().find(x => x.getAttribute('data-vb-value') === v); if (li) el.appendChild(li); })); sync(); } };
});
