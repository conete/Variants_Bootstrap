# Changelog

## 1.2.0 -- unreleased

New specialised inputs, pickers, form and content components, and new options for four old ones. Still two files.

- **Specialised inputs** -- inputs with a job, built on the plain field, so each one takes a *base input variant* (any of
  the 29 Inputs looks, `data-vb-variant` on its `.vb-field`) and a form mixing them looks the same: date / date-time /
  time / month / range field (`data-vb-picker`), calendar field (`data-vb-picker="date | range | multiple"` with
  `data-vb-calendar` looks; `multiple` = several days), time field (columns or clock dial), colour field
  (`data-vb-colorpicker`: the swatch is the button on the right), emoji field (`data-vb-emoji`), e-mail completion and
  typo check (`data-vb-email`), phone number with country list and E.164 value (`.vb-phone`: the country button is a
  field of the same look), password strength (`data-vb-strength`), input masks (`data-vb-mask`: patterns, card, IBAN,
  date, currency...), autocomplete; input groups take every look too. The buttons on the right (picker, clear, reveal,
  emoji, colour) are one strip that fits every look; the icon looks show the input's own icon (calendar, clock, lock...).
- **Pickers** (inline): `.vb-calendar` (single / range / multiple, 7 looks: round, classic, soft, material, minimal,
  outline, pill), `.vb-timepicker` (columns or a clock dial), `.vb-colorpicker` (square or wheel, opacity, HEX / RGB / HSL,
  palette, eyedropper), `.vb-emoji` (about 700 emoji, search, recent). Words from `VB.i18n`, names from the page language.
- **Forms**: one-time code (`.vb-otp`, 6 looks), ranking by drag and drop or keyboard (`.vb-ranking`, 5 looks).
- **Content**: avatars (initials and colour from the name, status, 5 shapes, 6 looks) and avatar groups, keyboard keys
  (`data-vb-keys="mod+k"`, presses itself with `data-vb-listen`), QR codes (own encoder, versions 1-40, L/M/Q/H, 5 module
  styles, logo, PNG / SVG export) and barcodes (Code 128, EAN-13, UPC-A, Code 39, ITF-14) -- all checked with an
  independent decoder.
- Rating: halves (`data-vb-half`), tenths (`data-vb-precision`), `faces` and `numbers` (0-10) variants.
  Range: two inputs in one `.vb-range` make a from-to slider (`vb:range`). Drop zone: upload progress
  (`data-vb-url`, `data-vb-demo`), file cards (`data-vb-list="cards"`).
- **Polish round (still 1.2.0)**:
  - One **pop engine** (`26-pop.css`, `VB.pop`) for every list that pops out of a control: dropdown menus, select lists,
    autocomplete / e-mail suggestions, menu-bar flyouts, your own `.vb-pop`. 20 animations (fade, scale, flip, swing,
    curtain, grow, cascade, drop, wave, unfold, pop, stack, fan, scatter, elastic, spring, blur, pointer, material,
    lined); `data-vb-anim` on a select / suggestion field / menu bar.
  - **Select**: opens at once (a variant's own transition used to delay it ~0.5 s), `data-vb-mark` (tick, raised, fill,
    bar, check, none), `<select multiple>` with chips, option icons and second lines (`data-vb-icon`, `data-vb-desc`),
    new looks floating, glass, chips.
  - **Suggestions engine** shared by Autocomplete and the E-mail field: `data-vb-suggest="list | ghost | chips"`;
    e-mail `data-vb-verify` draws a tick when the address is complete.
  - **Input groups** are now an option of every specialised input, the Inputs and the Number input (the separate
    Input groups page is gone; the designer migrates saved ones). Number input moved to Specialised inputs.
  - **Checkboxes**: new `pen` variant (a pen writes the tick, blue ink on a white box). Inputs: `underline` and
    `line-slide` no longer look alike (underline only recolours; line-slide's bar travels left to right, in and out).
  - **Tabs / nav menus**: new `frame-sweep` strip style; `glide` is now a dot that stretches as it travels; the gallery
    starts with lift-tab, slider, glide-box, frame-sweep.
  - **Floating action button**: `data-vb-corner` (four corners, actions open away from it; radial becomes a quarter
    circle), `data-vb-fixed="parent"`, new `labels` variant, the sideways actions no longer stay at 40% size.
  - **Multi-level menu**: `data-vb-layout="horizontal"` -- a full-width menu bar with flyouts (any pop animation),
    keyboard support, a burger and stacked lists below 768px.
  - **`VB.sortable`**: one drag engine (lists, nesting, drop rules, FLIP) used by the ranking and Pro's board, tasks,
    agenda, pivot, query builder and invoice lines.
- **Moved to [Variants Bootstrap Pro](https://variantsbootstrap.com/pro/index.html)** (free, MIT): hero, collapse
  (`VB.collapse`), scrollspy, step form, and the 1.2 previews of the Likert scale, camera scan, rich text editor, code
  block, signature, image upload, audio, location and address -- the base library stays small. `VB._` exposes the shared
  helpers Pro uses.
- Fixed: the emoji grid squashed to thin lines (its rows collapsed in Chrome).
- Website: a **Pro** tab; the page designer's "Show / hide" container is a plain `<details>` now.
- **One repository for both libraries**: `src/Base` + `src/Pro` build to `dist/Base` + `dist/Pro` (one `build.py`;
  `version` and `proVersion` in package.json). The latest build moved to `/dist/Base/` -- the old `/dist/variants-bootstrap.min.*`
  addresses keep answering. Pro releases: `/releases/pro/<version>/`.

## Pro 0.1.0 -- unreleased

First release: 113 components and 60 app templates, on top of Variants Bootstrap 1.2.

- **Charts** -- the engine takes plug-in types (`VB.pro.chartTypes`) and gained 14: heatmap, calendar heatmap,
  treemap and sunburst (click to drill in), Sankey, funnel, cohort retention, candlestick with volume and moving
  average, waterfall, bullet, flame graph (click to zoom), polar area, plus sprint burndown / velocity and a live
  Grafana-style panel (`chart.push()`). All cartesian charts: `options.markers` (none / auto / all / last, pulsing),
  hover markers on every line, thresholds (`lines`, `bands`, `xlines`), drag-to-zoom (`zoom: true`), streamgraphs
  (`stacked: "stream"`), range bands (forecast intervals), gaps for null values, `data-vb-anim` and the looks
  grafana / pastel / bold.
- **Data**: virtual-scrolling data grid (100 000 rows, sort, multi-sort, resize, frozen columns, selection, search,
  typed cells), tree grid, master-detail table, pivot table (drag fields between zones), collaborative spreadsheet
  (formulas, ranges, copy / paste, presence cursors), multi-currency ledger with reconciliation.
- **Diagrams & canvas**: one node-and-edge engine (layered / tree / radial / free layouts, curve / elbow / straight
  edges, pan and zoom, drag, fold branches) for a dependency graph with PERT critical path, a workflow builder (palette,
  ports, connect, rename, delete), org chart, mind map, ER diagram and customer journey canvas; an infinite canvas with
  minimap and a whiteboard (pen, shapes, arrows, text, sticky notes, eraser, undo / redo, SVG export).
- **Work**: the kanban board gained move rules (`data-vb-move` both / forward / backward / within / none), folding
  columns, card meta (due date, checklist, priority, comments, files), sizes, notion and swimlane looks, selection and
  amounts with weighted forecasts (the **deal pipeline**); the timeline gained split / rail / glow / log / horizontal
  looks, entrances, day groups and a self-drawing rail; the agenda moves events in time (`data-vb-move="time"`) or as a
  nestable list (`"order"`, the ranking's drag engine).
- **Scheduling**: resource timeline, time tracker, timesheet, calendar scheduler (month / week / list, drag to
  reschedule), booking page with round-robin hosts and .ics.
- **Collaboration**: anchored comment threads, version history with line and word diff (`VB.diff`), threaded team
  messaging with reactions and @mentions, video / audio call grid (real camera and screen share), live poll, Q&A
  moderation queue, voice-to-text recorder.
- **Business**: query / filter builder (SQL, JSON, sentence), faceted search with live counts, async multi-select
  combobox, usage & subscription meters, invoice & quote builder, pricing table, file manager.
- **App**: notification center, product tour, onboarding checklist, split panes, permissions matrix, status page, NPS
  survey, CSV importer.
- **App templates**: a page of 60 templates (`/pro/templates/`) -- 54 generated from `apps.js`, each copyable as one
  HTML file -- with category filter, search and a desktop / tablet / phone preview.

- **Rich inputs**, moved here from the base library's 1.2 previews: rich text editor (`.vb-editor`), code block & editor
  (`.vb-code`), signature pad, image upload, audio. New: **WYSIWYG editor** (`.vb-wysiwyg`: font, size, text and highlight
  colour, sub / superscript, indent, justify, tables with Tab between cells, picture upload, HTML source, full screen;
  variants classic, document, minimal, paper) on the same engine as the rich text editor. `data-vb-editable="false"`
  (and the `.editable` property) makes the editors read-only; the code block takes `data-vb-editable="true | false"`.
  The cleaner keeps colours, fonts, sizes and alignment now.
- **Specialised inputs**: camera scan (`data-vb-scan`), postal address, location -- with a base input variant
  (`data-vb-input-variant` on the address and location; any Inputs look of the base library).
- **Forms**: step form (`data-vb-input-variant` for its answers) and Likert scale. **Page parts**: hero, collapse
  (`VB.collapse`), scrollspy -- moved from the base library.
- Needs Variants Bootstrap 1.2 (without its old extras file).

- AI: conversation, message, prompt input, suggestions, reasoning, chain of thought, tool call, approval card, sources and
  citations, model selector, attachments, loaders and shimmer, chat list; a safe Markdown renderer (`VB.markdown`).
- Charts: area, bar, line, composed, pie / donut / semi, radar, radial / gauge, scatter, sparkline, KPI tiles (`VB.chart`).
- App: app layout, sidebar, table of contents, file tree, carousel, command palette, context menu, hover card.
- Work: kanban board, tasks, timeline, agenda, gantt, filter bar, inbox, empty state.
- Commerce & media: product card, item card group, cart, music player, reactions.
- Templates: AI chat, dashboard, project board, inbox, shop, music app.

## 1.1.0 -- 2026-12-06

- New component: **radio groups** (`.vb-radios` > `label.vb-radio`), 21 variants. The travelling ones move one shared
  dot between the circles: `glide`, `tunnel` (only seen through the circles), `hop` (jumps over every option in between),
  `worm` (stretches, then the tail catches up), `segment` (a sliding pill). Per-option ones: `drop` (sinks into its circle,
  rises from the new one), `teleport` (shakes, vanishes, flashes in), `dot`, `fill`, `ring`, `check`, `fade`, `pop`,
  `ripple`, `neu`, `morph`, `flip`, `draw`, `orbit`, `liquid`, `tile`. `data-vb-layout="stack"`; API `select(i)`, `index`,
  `value`, `refresh()`; event `vb:change`; `data-vb-defaults` key `radios`.
- **CSS Studio** (`studio/`): design CSS classes visually, from scratch or on top of any component -- parts, states,
  tablet / phone overrides, gradients, shadows, transforms, filters, keyframe timeline, grid-area layouts, the library's
  tokens. Exports CSS, a demo page or a JSON project; its styles appear in the page designer.
  Table styler, tab styler (8 skins) and a menu bar with drop-down sub menus (menu styler, 5 looks).
- Build: `assets/vb-tokens.js` -- the `--vb-*` variables each component class uses, read from the stylesheet.

## 1.0.0 -- 2026-12-06

First public release as **Variants Bootstrap** (previously an internal library called Active Bootstrap).

- Renamed: classes `vb-*`, attributes `data-vb-*`, variables `--vb-*`, events `vb:*`, global `VB` (alias `VariantsBootstrap`).
- Shared motion engine (`src/css/00-motion.css`): components reuse `vb-in`, `vb-out`, `vb-spin`, `vb-flip`, `vb-shake`,
  `vb-beat`, `vb-pass`, `vb-pan`, `vb-slide`, tuned by non-inheriting variables, instead of ~45 near-duplicate keyframes.
  Page transitions were defined twice (the first copies were dead code); now once.
- Real minification: lightningcss (CSS) and terser (JS), with source maps; new `variants-bootstrap.min.js`.
- Tables: variants `emphasis`, `zebra-cols`, `newspaper`, `compare` (pricing / feature matrix, `.vb-yes` / `.vb-no`),
  `hatched`, `accent-rows`; `data-vb-hover="column|cross"`; sticky header / first column (`data-vb-sticky`, `.vb-table-scroll`);
  rotated headers (`data-vb-head="rotated"`).
- Buttons: shapes `arrow`, `ribbon`, `skew`, `tag`, `sketch`; fill `neumorph`; variant `orbit`; end cells
  (`.vb-btn-part`, `data-vb-part="static|flip|slide|grow"`); two-line labels (`.vb-btn-lines`).
- `vb-w-100` full width for any component (Bootstrap's w-100 / btn-block); every table mobile ready (cards that keep the look, or sideways scroll); minimal and box table styles; every component checked at 375 / 320 px.
- New component: scroll hint (`.vb-scroll-hint`: mouse, chevron, chevrons, line).
- Website, components page and an in-browser page designer.
