# SVG Animation Benchmark (2026–2027)

Open **CC0 1.0 SVG edge-case test corpus** (15 synthetic fixtures) and reproducible zero-dependency verification scripts for benchmarking **0% `<path d>` coordinate distortion**, `getTotalLength()` / `getBBox()` geometry fidelity, nested `<g transform>` isolation, and multi-format export (Animated SVG, React TSX, Lottie JSON, Transparent GIF, and 60fps MP4/WebM).

Maintained by the engineering team behind **[SVGAnimator](https://svganimator.org/)** — a zero-distortion, browser-local AI SVG animation studio.

- Interactive CC0 Test Suite & 1-Click Live AST Inspector: **https://svganimator.org/svg-test-files**
- Fullscreen Zero-Login Browser Studio: **https://svganimator.org/studio**
- Engineering Architecture & Verification Matrix: **https://svganimator.org/about**
- Deep Guide — How to Animate SVG Without Distortion: **https://svganimator.org/blog/how-to-animate-svg-without-distortion**
- Format Benchmark (Animated SVG vs React vs Lottie vs GIF vs 60fps MP4): **https://svganimator.org/blog/svg-animation-formats-mp4-gif-lottie-benchmark-2026**

---

## Why This Benchmark Exists

Most online SVG animators and LLM-based SVG generators look fine on a single circle, then break silently on production brand logos and UI graphics exported from Figma, Adobe Illustrator, or Sketch. In our engineering evaluations, we found five recurring failure modes:

1. **Silent `<path d>` Coordinate Distortion**: Naive LLM animation prompts regenerate the raw `<svg>` XML, rounding Bezier control points, shifting curves, or dropping subpaths on brand marks.
2. **Broken Rotation Pivots (`transform-box` Missing)**: Rotating a sub-layer without measuring real local geometry (`getBBox()`) and setting `transform-box: fill-box` causes icons and logos to swing around the top-left `(0, 0)` viewport corner instead of their true center.
3. **Overwritten Nested `transform` Matrices**: Applying CSS `transform: rotate(...)` directly onto a `<g transform="translate(130 130) rotate(-22)">` wipes out the designer's original matrix and throws orbital elements off-canvas.
4. **Hardcoded Stroke-Dash Guessing**: Hardcoding `stroke-dasharray: 1000` instead of computing true path lengths via `getTotalLength()` causes visible stall gaps or clipped line-draw animations on short icons and long diagram connectors.
5. **Unscoped `<defs>` / `<clipPath>` DOM Collisions & XSS Risks**: Embedding multiple animated SVGs with generic IDs (`#clip0`, `#grad1`) causes cross-SVG rendering corruption, while un-sanitized `<script>`, `<foreignObject>`, or `on*` handlers introduce XSS and Canvas `SecurityError` tainting.

---

## CC0 1.0 Synthetic Test Corpus (`corpus/`)

All **15 fixtures** are 100% synthetic, zero-trademark vector files dedicated to the Public Domain under **CC0 1.0 Universal** (no third-party logos, no personal data, no external links):

| # | Fixture | Bytes | Shapes | Paths | Edge-Case Stress Category | SHA-256 (prefix) |
|---:|---|---:|---:|---:|---|---|
| 01 | `01-linear-gradient-brand-prism.svg` | 1,074 | 3 | 3 | Multi-stop `<linearGradient>` multi-facet brand mark | `65eb5b4dcfc5` |
| 02 | `02-multilayer-ribbon-emblem.svg` | 879 | 4 | 2 | Layered overlapping Bezier ribbon strokes + end nodes | `b0d1e48d73b3` |
| 03 | `03-stroke-only-shield-icon.svg` | 431 | 2 | 2 | Stroke-only (`fill="none"`) UI icon & Lottie Trim Path | `da7ffb3f8215` |
| 04 | `04-morph-source-heart.svg` | 472 | 2 | 1 | Heterogeneous morph source (curved Bezier heart) | `3a72046187ba` |
| 05 | `05-morph-target-star.svg` | 415 | 2 | 1 | Heterogeneous morph target (10-vertex 5-point star) | `d9fe7a552687` |
| 06 | `06-singlepath-compound-mark.svg` | 385 | 1 | 1 | Single compound `<path d>` with `fill-rule="evenodd"` cutouts | `251e2f9f953f` |
| 07 | `07-radial-gradient-filter-orb.svg` | 894 | 3 | 0 | `<radialGradient>` + `<filter><feGaussianBlur>` Lottie preflight | `3314aa3e4ed8` |
| 08 | `08-clippath-mask-badge.svg` | 1,636 | 8 | 1 | `<clipPath>` + `<mask>` + `<feDropShadow>` ID scoping | `164284328b92` |
| 09 | `09-nested-transform-orbit.svg` | 1,143 | 6 | 1 | Nested `<g transform="translate(...) rotate(...) scale(...)">` | `9b713246b819` |
| 10 | `10-nonzero-viewbox-compass.svg` | 948 | 9 | 0 | Negative origin `viewBox="-100 -100 200 200"` pivot lock | `5d287e3e2cd0` |
| 11 | `11-wordmark-text-and-paths.svg` | 986 | 7 | 2 | Mixed `<path>` + unoutlined `<text>` / `<tspan>` Lottie check | `5b22508143b7` |
| 12 | `12-saas-architecture-diagram.svg` | 2,198 | 18 | 6 | Multi-node SaaS diagram with Bezier data-flow connectors | `5d1138660bed` |
| 13 | `13-data-chart-dashboard.svg` | 1,294 | 12 | 1 | Staggered 6-bar chart + trend curve + KPI peak dot | `381154a17d0e` |
| 14 | `14-minimal-loader-multiring.svg` | 547 | 4 | 2 | Concentric dual-arc counter-rotating spinner (`getTotalLength`) | `843eb05f5a57` |
| 15 | `15-dirty-illustrator-export.svg` | 1,085 | 3 | 1 | Adobe Illustrator `.st0` internal `<style>`, XML prolog & unused defs | `1d89af6edaf5` |

---

## Reproducible CLI Verification (`scripts/verify.mjs`)

Requires only **Node.js 18+** (zero `npm install` or external packages).

### 1. Audit Corpus Integrity, `viewBox` Validity & Security Hygiene

```bash
node scripts/verify.mjs
```

Or verify cryptographic checksums directly:

```bash
cd corpus && shasum -a 256 -c SHA256SUMS.txt
```

### 2. Verify 0% `<path d>` Distortion on Any Animated SVG Output

Animate any corpus fixture using **[SVGAnimator](https://svganimator.org/studio)** or any third-party SVG animation tool, export the animated `.svg`, and verify byte-identical source `<path d>` invariance:

```bash
node scripts/verify.mjs --compare corpus/09-nested-transform-orbit.svg path/to/animated-orbit.svg
```

The verifier asserts:
- Every source `<path d="...">` string is preserved verbatim (**0 coordinate mutations**).
- The root `viewBox` attribute is preserved intact.
- Zero XSS or network-tainting vectors (`<script>`, `<iframe>`, `<foreignObject>`, inline `on*` handlers, `javascript:` URIs, external `href`) were introduced.

---

## Reference Results (SVGAnimator Non-Destructive AST Pipeline)

| Verification Dimension | Benchmark Scope | Measured Result |
|---|---|---|
| **Original `<path d>` Preservation** | 15 edge-case fixtures × deterministic presets | **100% verbatim identical** (0 coordinate mutations) |
| **Nested Transform Protection** | `09-nested-transform-orbit.svg` rotated/scaled groups | **100% isolated** via transparent `<g data-sa-anim-wrap="1">` |
| **Negative `viewBox` Pivot Lock** | `10-nonzero-viewbox-compass.svg` (`-100 -100 200 200`) | **0 px center drift** via `getBBox()` + `transform-box: fill-box` |
| **Real Perimeter Line-Draw** | `03`, `12`, `14` stroke layers | Exact `getTotalLength()` dash calibration (no hardcoded `1000`) |
| **Multi-Format Local Browser Export** | Animated SVG, React TSX, `GIF89a`, 60fps `MP4` / WebM, Lottie JSON | **100% browser-local** (0 server GPU render queues) |
| **Security Sanitization** | `<script>`, `<foreignObject>`, `on*`, external URLs | **100% stripped** prior to DOM mount & Canvas export |

---

## Honest Technical Boundaries

- **Lottie JSON (Beta) Limits**: The Lottie specification does not natively support SVG `<filter>` (`feGaussianBlur`, `feDropShadow` in fixtures `#07` & `#08`), complex `<mask>` hierarchies, or unoutlined `<text>` (`#11`). Reliable animators should surface these preflight caveats upfront and recommend outlining text or exporting Animated SVG / transparent WebM / 60fps MP4 instead.
- **Heterogeneous Morphing (`#04 → #05`)**: Shape morphing between mismatched vertex counts intentionally interpolates geometry (via resampling such as `flubber` + zero-JS SMIL `<animate attributeName="d">`), so `--compare` applies to layer-motion animations rather than deliberate path-morph exports.

---

## License

- **`corpus/*.svg` & `corpus/SHA256SUMS.txt`**: [CC0 1.0 Universal (Public Domain)](https://creativecommons.org/publicdomain/zero/1.0/)
- **`scripts/` & Documentation**: [MIT License](./LICENSE)
