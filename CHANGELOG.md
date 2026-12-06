# Changelog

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
