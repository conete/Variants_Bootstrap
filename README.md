<p align="center">
  <img src="https://variantsbootstrap.com/assets/icon.svg" alt="Variants Bootstrap" width="96" height="96">
</p>

<h1 align="center">Variants Bootstrap</h1>

<p align="center">
  Animated UI components written like Bootstrap -- and every one comes in dozens of variants.<br>
  Change one attribute, get a different look. One CSS + one JS file, no dependencies.<br>
  <b>Variants Bootstrap Pro</b>, in this repository too: AI chat, charts, app layouts, rich inputs and app templates on top of it.
</p>

<p align="center">
  <a href="https://variantsbootstrap.com"><b>🌐 variantsbootstrap.com</b></a>
</p>

<p align="center">
  <a href="https://variantsbootstrap.com/index.html"><b>Website</b></a> ·
  <a href="https://variantsbootstrap.com/components/index.html"><b>Components demo</b></a> ·
  <a href="https://variantsbootstrap.com/components/index.html#/new"><b>What's new</b></a> ·
  <a href="https://variantsbootstrap.com/designer/index.html"><b>Page designer</b></a> ·
  <a href="https://variantsbootstrap.com/studio/index.html"><b>CSS Studio</b></a> ·
  <a href="https://variantsbootstrap.com/pro/index.html"><b>Pro</b></a> ·
  <a href="https://variantsbootstrap.com/components_pro/index.html"><b>Pro components</b></a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-4f46e5">
  <img alt="version" src="https://img.shields.io/badge/version-1.2.0-db2777">
  <img alt="Pro version" src="https://img.shields.io/badge/pro-0.1.0-7c3aed">
  <img alt="no dependencies" src="https://img.shields.io/badge/dependencies-0-0f766e">
</p>

---

```html
<button class="vb-btn vb-primary vb-lg" data-vb-variant="swap-up">Save</button>
<button class="vb-btn vb-primary vb-lg" data-vb-variant="jelly" data-vb-shape="pill">Save</button>
<button class="vb-btn vb-primary vb-lg" data-vb-variant="orbit" data-vb-fill="outline">Save</button>
```

Same button, three effects. The same idea runs through the whole library: buttons, inputs, checkboxes,
selects, tabs, nav menus, dropdowns, modals, notifications, tooltips, tables, page transitions, loaders,
animated text -- **58 component families, about 770 variants, fills and shapes**.

## Links

| | |
|---|---|
| Website | https://variantsbootstrap.com |
| Components demo -- every variant, live, with its code | https://variantsbootstrap.com/components/index.html |
| What's new in this version | https://variantsbootstrap.com/components/index.html#/new |
| Page designer -- drag and drop a page, download its HTML | https://variantsbootstrap.com/designer/index.html |
| CSS Studio -- design your own styles on top of the components, export plain CSS | https://variantsbootstrap.com/studio/index.html |
| Pro -- AI chat, charts, app layouts, rich inputs, templates | https://variantsbootstrap.com/pro/index.html |
| Pro components demo | https://variantsbootstrap.com/components_pro/index.html |
| CSS (pinned version) | https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.css |
| JavaScript (pinned version) | https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.js |
| Pro (pinned version) | https://variantsbootstrap.com/releases/pro/0.1.0/variants-bootstrap-pro.min.css · [.js](https://variantsbootstrap.com/releases/pro/0.1.0/variants-bootstrap-pro.min.js) |
| Latest build (changes with each release) | https://variantsbootstrap.com/dist/Base/variants-bootstrap.min.css · [.js](https://variantsbootstrap.com/dist/Base/variants-bootstrap.min.js) |

## Quick start

Add the two files (pinned to a version, so they never change under you):

<!-- vb:cdn -->
```html
<link rel="stylesheet" href="https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.css">
<script src="https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.js" defer></script>
```
<!-- /vb:cdn -->

Also on jsDelivr, straight from this repository's tags:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/conete/Variants_Bootstrap@v1.1.0/dist/variants-bootstrap.min.css">
<script src="https://cdn.jsdelivr.net/gh/conete/Variants_Bootstrap@v1.1.0/dist/variants-bootstrap.min.js" defer></script>
```

Or copy `dist/` into your project. Nothing to call: every component on the page -- including ones added
later -- sets itself up. (Opt out with `<html data-vb-manual>` and call `VB.init(el)` yourself.)

Don't want to write HTML? Lay a page out in the **[page designer](https://variantsbootstrap.com/designer/index.html)**
and download it -- the exported page already links the CDN.

## CSS Studio

Want a look the variants don't have? **[CSS Studio](https://variantsbootstrap.com/studio/index.html)** designs CSS classes
visually, in the browser:

- **From scratch** -- a card, a badge, a headline, a page layout -- **or on top of any component.** Pick a button,
  a table, tabs, a radio group...: your class goes next to the library's (`.vb-btn.my-cta`), so the component keeps its
  variants, its JavaScript and its phone behaviour. "All variants" shows your style on every variant at once.
- **Parts and states.** Style the parts inside a component (the active tab, the header cells, the chosen radio...) --
  found automatically in the live preview, or picked by clicking it -- in any state: hover, focus, pressed,
  current / open / checked, disabled, component hovered, dark theme.
- **Mobile ready.** Switch to Tablet or Phone and every change you make applies only there (media queries).
- **Everything visual:** gradient layers with draggable colour stops, multi-layer shadows, borders and per-corner radius,
  text and gradient text, filters and frosted glass, 2D / 3D transforms, transitions with your own easing curve.
- **Keyframe animations** on a timeline -- scrub, add, drag keyframes -- that play on load, on hover, when scrolled into
  view, or while the component is current.
- **Layouts:** name areas and paint them on a grid, per screen size; an area left off a size is hidden there.
- **Table, tab and menu stylers:** one form per component (header gradient, column / row lines, alternate rows; tab skins;
  a drop-down menu bar written as indented lines that becomes one list on phones), each field writing into the matching part.
- **The library's tokens** (`--vb-c`, `--vb-radius`, each component's own variables -- read from the stylesheet at build time).
- **Export** plain CSS, a demo page or the project as JSON. Your styles also show up in the page designer (same browser):
  as components in its list, as a Style option on every component, and layouts as containers with a drop zone per area.

## Radio groups (new in 1.1)

```html
<div class="vb-radios vb-primary" data-vb-variant="drop" aria-label="Service">
  <label class="vb-radio"><input type="radio" name="svc" value="wash" checked> <span class="vb-radio-label">Car wash</span></label>
  <label class="vb-radio"><input type="radio" name="svc" value="oil"> <span class="vb-radio-label">Oil change</span></label>
</div>
```

21 variants that animate the change from one choice to the next: the dot sinks into its circle and rises from the new
one (`drop`), shakes and teleports (`teleport`), glides (`glide`), travels unseen between the circles (`tunnel`), hops over
every option in between (`hop`), stretches like a worm (`worm`), plus `dot`, `fill`, `ring`, `check`, `fade`, `pop`, `ripple`,
`neu`, `morph`, `flip`, `draw`, `orbit`, `liquid`, `tile` and a `segment`ed control. Native inputs: keyboard, forms and
validation work as usual; `data-vb-layout="stack"` lists them one under the other.

## Why

- **One attribute per look.** `data-vb-variant` picks the effect; `data-vb-fill`, `data-vb-shape` and colour /
  size classes combine with any of them.
- **Lives next to Bootstrap.** Everything is prefixed (`vb-`, `data-vb-`, `--vb-`) and the stylesheet never styles a
  bare element -- no reset, no `body` or `button` rules. Bootstrap 5 pages keep their look.
- **Themed with variables.** Each component reads one current colour, `--vb-c`, set by the colour classes. Recolour
  anything inline (`style="--vb-c:#ff5a1f"`), override the palette once, or darken a page or section with
  `data-vb-theme="dark"`.
- **Shared motion engine.** Components reuse one set of parameterised keyframes (`vb-in`, `vb-out`, `vb-shake`,
  `vb-pass`...) instead of shipping their own, and all motion respects `prefers-reduced-motion`.
- **Shadow DOM ready.** `VB.observe(shadowRoot)` initialises components inside web components; floating parts
  (tooltips, notifications, backdrops) are placed inside that root.

## Conventions

| | Bootstrap | Variants Bootstrap |
|---|---|---|
| classes | `.btn .btn-primary .btn-lg` | `.vb-btn .vb-primary .vb-lg` |
| behaviour | `data-bs-toggle="modal"` | `data-vb-toggle="modal"` / `data-vb-dismiss="modal"` |
| the look | -- | `data-vb-variant="newspaper"` |
| other options | extra classes | `data-vb-fill`, `data-vb-shape`, `data-vb-placement`, `data-vb-width`... |
| state | `.active .show` | `.vb-is-active .vb-is-open` |
| events | `show.bs.modal` | `vb:show vb:shown vb:hide vb:hidden vb:tab vb:select vb:complete...` |
| variables | `--bs-*` | `--vb-*` |

Full width: add `vb-w-100` to any component (like Bootstrap's `w-100` / `btn-block`) -- buttons, inputs, selects, cards,
progress, tabs... then fill their column. Colours: `vb-primary secondary success danger warning info light dark accent teal`. Sizes: `vb-xs vb-sm vb-lg vb-xl`
(every component is em-based). `data-vb-defaults='{"btn":"slide","field":"line-slide"}'` on a container gives every
matching component inside it a default variant.

## Components

**Layout** grid, cards, tables, accordion, list group, footer ·
**Content** headings, quotes, images, lightbox, chips, avatars and avatar groups, keyboard keys, QR codes, barcodes ·
**Data** data table (search / sort / pages / selection), pagination, stat tiles ·
**Forms** buttons, progress buttons, inputs (every type, counter, reveal, clear, validation), number stepper,
range (one or two thumbs), rating (halves, faces, 0-10), chips input, file drop zone (with upload progress),
checkboxes & switches, radio groups, select, search, one-time code, ranking ·
**Specialised inputs** input groups, e-mail completion, phone number, password strength, input masks, autocomplete,
date & time field, calendar field (one day / a range / several days), time field, colour field, emoji field -- each one
takes a *base input variant*: any look of the Inputs (`data-vb-variant` on its `.vb-field`), so a whole form looks the same ·
**Pickers** inline calendar, clock-dial time picker, colour picker, emoji picker ·
**Navigation** tabs and nav menus (one shared set of 71 strip styles), links, dropdowns, multi-level menu,
burger icons, off-canvas, navbar, breadcrumb, floating action button, scroll hint ·
**Feedback** modals, notifications, alerts, tooltips, popovers, skeletons, spinners, progress, page loading bar, badges ·
**Motion** icon buttons, animated text, page transitions, `data-vb-motion` animations, elevation / hover / mask utilities.

Every variant, with live parameters and copyable code: **[components demo](https://variantsbootstrap.com/components/index.html)**.

**Bigger pieces** are in **Variants Bootstrap Pro** -- below.

## Variants Bootstrap Pro

The bigger components for real apps, in a second pair of files (`dist/Pro/`) so the base library stays small. Free and
MIT licensed like the rest: "Pro" only means the pieces most simple pages do not need. Load the base library first:

<!-- vbp:cdn -->
```html
<link rel="stylesheet" href="https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.css">
<link rel="stylesheet" href="https://variantsbootstrap.com/releases/pro/0.1.0/variants-bootstrap-pro.min.css">
<script src="https://variantsbootstrap.com/releases/1.2.0/variants-bootstrap.min.js" defer></script>
<script src="https://variantsbootstrap.com/releases/pro/0.1.0/variants-bootstrap-pro.min.js" defer></script>
```
<!-- /vbp:cdn -->

```html
<div class="vb-chat" id="chat" style="--vb-chat-h:24rem"></div>
<form class="vb-prompt" id="prompt"><textarea placeholder="Ask anything"></textarea><input type="file" multiple></form>
<script>
  document.getElementById('prompt').addEventListener('vb:submit', async e => {
    const chat = VB.chat('#chat');
    chat.add({ role: 'user', text: e.detail.text });
    const w = chat.stream({ name: 'Assistant', avatar: 'ai' });
    for await (const chunk of askYourModel(e.detail.text)) w.write(chunk);   // Markdown, re-rendered as it grows
    w.done();
  });
</script>
```

**AI** conversation (stick-to-bottom, streaming Markdown with tables and code), message, prompt input (files, model
selector, tool toggles, / commands, @ mentions, send / stop), prompt suggestions, reasoning, chain of thought, tool call,
approval card, sources & citations, model selector, attachments, typing loaders & text shimmer, chat list ·
**Charts** area, bar, line, composed (second axis), pie / donut / semi, radar, radial bars & gauge, scatter, sparklines,
KPI tiles -- SVG, no chart library ·
**App** app layout (folding sidebar, drawer on phones, right panel, Ctrl/Cmd+B), sidebar, table of contents, file tree,
carousel (slide, fade, cards, coverflow, multi, peek), command palette (Ctrl/Cmd+K), context menu, hover card ·
**Work** kanban board, tasks, timeline, agenda, gantt chart, filter bar, inbox, empty state ·
**Commerce & media** product card, item card group, shopping cart, music player, reactions ·
**Rich inputs** WYSIWYG editor (fonts, sizes, colours, tables, picture upload, HTML source, full screen), rich text editor,
code block & editor, signature pad, image upload, audio (play / upload / record) -- the editors take `data-vb-editable` ·
**Specialised inputs** camera scan (`data-vb-scan`), postal address, location (DD, DMS, UTM, Web Mercator) ·
**Forms** step form, Likert scale ·
**Page parts** hero, collapse (`VB.collapse`), scrollspy.

The Pro inputs take the same **base input variants** (`data-vb-variant` on a `.vb-field`, or `data-vb-input-variant` on the
address, location and step form, which draw their own fields), so a form mixing base and Pro inputs looks the same.
**App templates** (AI chat, analytics dashboard, project board, mail inbox, shop, music app) -- whole pages built only from
these components: [variantsbootstrap.com/pro](https://variantsbootstrap.com/pro/index.html#templates).

## JavaScript API (optional)

Everything works from attributes alone; the API is there when you need it.

```js
VB.modal('#id').open() / .close() / .toggle()
VB.offcanvas('#id').open()
VB.notify({ title, message, type: 'success', variant: 'jelly', position: 'top-right', timeout: 5000 })
VB.progressButton(el).start().set(0.5).done(true)
VB.progress(el).set(80)
VB.pages('#id').go('next' | 'prev' | index)
VB.loadingBar.start({ variant: 'gradient' }); VB.loadingBar.done()
VB.get(el, 'tabs').show(2)          // any instance by component name
VB.tooltip.show(el) / .hide()
VB.popover('#btn').open() / .close() / .toggle()
VB.datatable('#cars').setRows([['Model Y', 'Electric', '533 km']])
VB.observe(shadowRoot)               // initialise inside a shadow root, now and later
VB.icon('heart')                     // built-in SVG icons, also <i class="vb-i" data-vb-i="heart"></i>
document.addEventListener('vb:hidden', e => console.log('closed', e.target));
```

## Browser support

Current evergreen browsers: Chrome / Edge 111+, Safari 16.4+, Firefox 128+ (it uses `color-mix()`, `:is()`,
`:has()` and `@property`). No Internet Explorer.

## File sizes

<!-- vb:sizes -->
| file | size | gzip |
|---|---|---|
| `variants-bootstrap.min.css` | 458 KB | 69 KB |
| `variants-bootstrap.min.js` | 192 KB | 64 KB |
<!-- /vb:sizes -->

Pro:

<!-- vbp:sizes -->
| file | size | gzip |
|---|---|---|
| `variants-bootstrap-pro.min.css` | 288 KB | 50 KB |
| `variants-bootstrap-pro.min.js` | 376 KB | 116 KB |
<!-- /vbp:sizes -->

Most of the stylesheet is selectors for the variants, which compress well. The readable `variants-bootstrap.css` /
`.js` and source maps are in `dist/Base/` and `dist/Pro/` too.

## Build from source

```
npm install            # lightningcss + terser (minifiers) and surge (CDN deploy)
python build.py        # src/Base -> dist/Base, src/Pro -> dist/Pro (+ the website's version / size files)
python build.py --check
```

Edit `src/Base/{css,js}` and `src/Pro/{css,js}` (concatenated in file-name order), never `dist/`. Nav menus and tab
strips share their styles through small build macros (see the top of `build.py`). Pro takes the base library's shared
helpers from `VB._` and registers its components in the same registry. Versions: `version` (base) and `proVersion` (Pro)
in `package.json`.

```
src/Base/  src/Pro/      library source (css + js)
dist/Base/ dist/Pro/     built files (committed, so jsDelivr / GitHub can serve them)
releases/<version>/      every published base version's minified files (also on the CDN, for good)
releases/pro/<version>/  the same for Pro
```

The website -- home page, components demos (base and Pro), page designer, CSS Studio, Pro templates -- and the release
scripts are published on variantsbootstrap.com rather than kept in this repository.


## Credits

Many of the effects started as a spark from the wonderful [Codrops](https://tympanus.net/codrops/) demos -- years of generous,
beautifully made experiments that taught a generation of web designers what motion can do. Thank you, Codrops team. ♥
Every effect here was re-implemented with love from scratch, with its own descriptive name; the library contains no Codrops code.

## License

[MIT](LICENSE) © 2026 conete
