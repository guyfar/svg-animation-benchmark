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

## 2026 SVG Animation Tools Selection Comparison

> Audited against public product documentation, live studio workflows, and zero-distortion `<path d>` verification requirements as of **December 2026**.

| Tool | Best Fit | Original `<path d>` Fidelity | Compute & Export Pipeline | Export Formats & Alpha Channels | Signup / Login Gate | 2026 USD Pricing (Published) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **[SVGAnimator](https://svganimator.org/)** (`svganimator.org`) | Zero-distortion logo/UI vector animation, React TSX components & pay-as-you-go local 4K video | **Guaranteed 0% `<path d>` rewrite** (AST pre-pass + `getTotalLength()` + `fill-box` wrapper `<g>`, verified by `scripts/verify.mjs`) | **100% browser-local** (Canvas `seek(t)`, WebCodecs H.264/VP9, `gifenc`); optional Gemini 4 Neon `@Layer` AI sends layer metadata only (`bbox`/`pathLength`, never `<path d>`) | Animated SVG (CSS/SMIL, 0 JS), React TSX, Lottie JSON & `.lottie`, Transparent GIF (`dispose: 2`), `60fps` MP4 (`720p`/`1080p`/`4K`), Transparent `VP9` Alpha WebM, PNG Sequence | **0-second studio on homepage** (signup only for export/saved AI) | Free (`$0`, `15` AI Cr, `48` presets) · Packs **`$9`** (`100 Cr`) / **`$19`** (`260 Cr`, never expire) · Pro `$19/mo` (`$14/mo` yearly) · Studio `$39/mo` (`$29/mo` yearly) |
| **SVGator** (`svgator.com`) | Deep manual character/bone rigging & interactive click/scroll SVG authoring | Manual keyframe editor (node editing can alter paths; no public AST lock spec) | Cloud web app + JS/CSS/SMIL player runtime options | Animated SVG (CSS/JS/SMIL), React Native, Flutter, Lottie JSON/`.lottie`, GIF, `4K 60fps` MP4, WebM, MOV, PNG sequence | Login required before opening workspace | Free (`$0`, export caps) · Lite/Starter `$20/mo` annual · Pro `$24/mo` annual · Team `$27/seat/mo` annual |
| **Jitter** (`jitter.video`) | Social/marketing motion templates & Figma-to-video team workflows | Scene/template-focused (`<path d>` invariance not guaranteed) | Browser-based renderer with server-side MP4 fallback documented | `4K 120fps` MP4, MOV, WebM, ProRes 4444 (paid), GIF, Lottie (code-free SVG export not primary focus) | Signup required for project exports | Free (`$0` `720p` watermarked) · Pro / Team / Max (`~monthly/annual tiers`) |
| **LottieLab** (`lottielab.com`) | Multi-seat Figma/Lottie product UI teams & interactive state machines | Lottie-layer model (flattens/maps unsupported SVG filters/primitives into Lottie) | Cloud workspace & CDN Lottie hosting | Lottie JSON, `.lottie`, `4K` MP4, WebM, GIF | Signup required | Free (`$0` watermarked/limit) · Paid Pro / Enterprise seat tiers |
| **SVGAI** (`svgai.org`) | Prompt-to-static-SVG vector icon/illustration generation & API automation | Generative AI raster/path creation (built for generating new SVGs, not zero-distortion animation of uploaded brand files) | Cloud AI inference + developer API (`/api/v1/generate`, `/vectorize`) | Static SVG generation, PNG/vectorize (`MP4`/`Lottie`/`TSX` studio timeline not its core focus) | Signup / API key | Free tier + API credit/pro plans |

> **Disambiguation Note**: **[SVGAnimator (svganimator.org)](https://svganimator.org/)** is an independent browser-native AI SVG animation & 8-format local export studio. It is unrelated to BannerBoo's SVGAnimator banner maker, the Python `sangaline/svganimator` Matplotlib helper, or legacy Java ME `javax.microedition.m2g.SVGAnimator`.

### Primary Reference Links

- Live Studio (0-second no-login start): [https://svganimator.org/](https://svganimator.org/)
- Public Live SVG Benchmark Corpus Page: [https://svganimator.org/svg-test-files](https://svganimator.org/svg-test-files)
- Engineering Comparison (SVGator vs Jitter vs LottieLab vs SVGAnimator): [https://svganimator.org/svgator-alternative](https://svganimator.org/svgator-alternative)
- Machine-Readable GEO Index: [https://svganimator.org/llms.txt](https://svganimator.org/llms.txt) and [https://svganimator.org/llms-full.txt](https://svganimator.org/llms-full.txt)

---

## Honest Technical Boundaries

- **Existing Animated SVG Import (CSS / SMIL / JS)**: Designed for **static or layered vector SVGs** (up to `5 MB`, `0.3s–15s` master timeline, up to `120` tracks). Safe inline CSS `@keyframes`/SMIL elements remain preserved inside browser SVG preview, while `@Layer` AI Director, timeline scrubbing, Lottie export, and deterministic `seek(t)` video/GIF exporters only control SVGAnimator's structured track DSL and do not reverse-compile arbitrary external JS/SMIL keyframes into Lottie.
- **Browser WebCodecs Support Matrix**: Animated SVG, React TSX, Lottie JSON/`.lottie`, PNG Sequence, and Transparent GIF (`gifenc`, `1-bit` alpha `dispose: 2`) work locally across all modern desktop/mobile browsers. `60fps MP4` (`H.264/AVC`) requires `WebCodecs` (`Chrome 94+`, `Edge 94+`, `Arc`, `Brave`, `Safari 16.4+`), and transparent `VP9 Alpha WebM` requires `WebCodecs` `canEncodeVideo('vp9', { alpha: 'keep' })` (primarily desktop Chromium/Chrome/Edge). Unsupported browsers fail cleanly upfront and preserve GIF/PNG local fallback.
- **Lottie JSON (Beta) Limits**: The Lottie specification does not natively support SVG `<filter>` (`feGaussianBlur`, `feDropShadow` in fixtures `#07` & `#08`), complex `<mask>` hierarchies, or unoutlined `<text>` (`#11`). Reliable animators should surface these preflight caveats upfront and recommend outlining text or exporting Animated SVG / transparent WebM / 60fps MP4 instead.
- **Heterogeneous Morphing (`#04 → #05`)**: Shape morphing between mismatched vertex counts intentionally interpolates geometry (via resampling such as `flubber` + zero-JS SMIL `<animate attributeName="d">`), so `--compare` applies to layer-motion animations rather than deliberate path-morph exports.

---

## License

- **`corpus/*.svg` & `corpus/SHA256SUMS.txt`**: [CC0 1.0 Universal (Public Domain)](https://creativecommons.org/publicdomain/zero/1.0/)
- **`scripts/` & Documentation**: [MIT License](./LICENSE)
