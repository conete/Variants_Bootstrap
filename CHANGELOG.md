# Changelog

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
