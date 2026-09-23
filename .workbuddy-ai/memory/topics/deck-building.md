# Deck building (`slidep` 6.4.1, `realestate-portal-pitch/`)

- Deck is 16 pages, one `.slide` file per page, upserted into `realestate-portal-pitch.pptx`. `slidep upsert-dsl <file> --dsl-file <page> --page-index N` places at index N; **omitting `--page-index` appends**. The first call in a session can fail with `SaveKeyframe: presentation is not open` — just retry it.
- **`slidep screenshot` is broken in this environment** (`render failed: … 'filename' must be … Received 'file:///workspace/node_modules/…'` — the render SDK resolves a Linux path). To verify what actually rendered, unzip the `.pptx` and read the `<a:t>` runs:
  `python -c "import re;print(re.findall(r'<a:t>(.*?)</a:t>', open('ppt/slides/slide2.xml',encoding='utf-8').read(), re.S))"`
- **`&amp;` in a `Text` child decodes correctly to `&`** in the emitted `<a:t>` (single-escaped in the XML). A double escape (`&amp;amp;` in the run) would mean it did *not* decode — check that way if in doubt.
- **`lint` rules and their real triggers:**
  - `zero-position` fires when an absolutely-positioned Box has **both `left` and `top` negative** (origin off-canvas top-left). Use `bottom: -N` instead of `top: -N` to keep `top` positive.
  - `child-containment` **over-estimates text height by ~20–25%** over `fontSize × lineHeight` — a Box sized to the exact computed height still overflows. Leave ≥ 12% headroom on any Box that wraps text.
  - `child-containment` also fires on **row width**: `flex: 1` children are not resolved for width, and a fixed-width child is measured against the parent's inner width. Give every child of a `flexDirection: 'row'` an explicit width, and compute `parentWidth − padding×2 − Σ(sibling widths) − Σ(gaps)` before writing the value.
- **Font Awesome names**: both FA5 legacy (`search`, `cog`, `check-circle`, `file-text`, `map-marker-alt`) and FA6 (`magnifying-glass`, `gear`, `circle-check`, `file-lines`, `location-dot`) resolve. A bad name logs `Icon X not found in metadata. Total icons in metadata: 1992` from the converter — use a throwaway probe deck to test names in bulk instead of guessing.
- The deck deliberately uses **no photographic images** — visuals are product-UI surfaces built from `Box`, plus `Chart` and icon lists, so the client's real screenshots can drop in later. See `realestate-portal-pitch/DESIGN.md` §5.0.
