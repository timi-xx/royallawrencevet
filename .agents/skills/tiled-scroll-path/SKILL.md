---
name: tiled-scroll-path
description: >-
  Build ultra-fast, continuous scroll-linked decorative borders, braided ropes,
  spiral bindings, ribbons, and repeating divider paths across webpage sections
  using @2x transparent WebP sprites and GPU-composited clip-path reveals. Use
  this skill whenever designing a scroll-revealed decorative path across section
  boundaries, fixing stray stubs/gaps at corners or end ornaments, or optimizing
  a slow full-page inline SVG/mask scroll animation.
---

# Tiled Scroll Path (GPU-Composited Sprite Architecture)

Use this procedure to build continuous, scroll-linked decorative paths (ropes, spiral bindings, braided trims, ribbons, dotted/scalloped dividers) that wrap cleanly across webpage sections at near-zero scroll cost — matching "no animation" frame times without inline `<svg>` bloat or full-page `<mask>` rasterization.

For exact geometry formulas, LTR/RTL mirroring math, `sharp` sprite generation settings, and benchmarking baselines, read [architecture-and-math.md](./references/architecture-and-math.md).

## Why Tiled `@2x` WebP Beats Full-Page Inline SVG

- Full-page inline `<svg>` paths with repeating braid/coil teeth + `<mask>` force heavy CPU rasterization on every scroll tick (often `140–210 ms` per scroll step on mobile).
- Splitting the ornament into **5–6 tiny `@2x` transparent WebP sprites** (`~10–25 KB` total) tiled by CSS and revealed per-segment with `clip-path: inset(...)` eliminates `<svg>`, `<mask>`, and `<filter>` completely, bringing mobile scroll steps down to `~13–16 ms`.

## Workflow

### 1. Design the Sprite Set (Never Skip the End Cap or Bridges)

Generate every sprite at `2×` density (`SCALE = 2`) with `sharp` from crisp procedural SVG strings, exported to transparent WebP (`quality: 90, alphaQuality: 96, effort: 6`). Always include **all** of these distinct pieces when the ornament has overlapping/diagonal strokes:

1. **Repeating middle tile (`*-tile.webp`, `repeat-x`)**: Render at least **5 consecutive periods** (`j = 0..4`) and crop **strictly 1 period from the middle (`j = 2`)** so edge shadows and connecting arcs tile seamlessly.
2. **Clean exit end-cap tile (`*-end.webp`, `no-repeat`)**: Same dimensions as 1 period, containing **only** the final front element, its anchors/holes, and its *leading* connector from the previous period — with **no trailing arc or stroke exiting past the final anchor**. Using a repeating tile at the end leaves dangling stubs before corners and ghost half-coils behind tassels/finials.
3. **Straight bridge tile (`*-horizontal-tile.webp`, `repeat-x`)**: Low `z-index` (behind eyelets/holes), seals any fractional gap between entry/exit anchor points and corner tips at responsive widths.
4. **Margin/vertical tile (`*-vertical-tile.webp`, `repeat-y`)**: Built with an **integer strand pitch** (e.g., `pitch = 10`, crop `h = 40` — never non-integer values like `9.6`) and cropped from the middle as an exact multiple of pitch so braided teeth align seamlessly with zero drift across tile boundaries.
5. **Corner bend (`*-corner.webp`, `no-repeat`)**: Single unstretched curved turn connecting a known `(tipX, tipY)` to a vertical stem `stemX`. Reuse for all 4 orientations via `transform: scale(±1, ±1)`.
6. **Terminal ornament (optional, e.g. `*-tassel.webp`, `no-repeat`)**: Drawn with an explicit entry coordinate that locks directly onto the final ring's exit anchor inside the end cap.

**Inspect each generated sprite visually** before wiring it up — specifically compare the repeating middle tile side-by-side with the end cap and confirm zero stray trailing strokes exit the end cap's far side.

### 2. Align Segments & Mirror Safely (LTR + RTL)

1. Use **one canonical LTR orientation** for horizontal sprites and mirror RTL segments with `transform: scaleX(-1)`.
2. For each horizontal divider, split `numRings` into:
   - **`(numRings - 1)` repeating tiles** (`*-tile.webp`, `repeat-x`, `backgroundPosition: "0 0"`, `backgroundSize: "${ringPitch}px ${stripH}px"`).
   - **`1` end-cap tile** (`*-end.webp`, `no-repeat`, `backgroundSize: "100% 100%"`) placed on the **exit side** (`right` for LTR, `left` for RTL).
3. Compute **one shared integer pixel boundary (`splitX`)** between the repeat strip and the end cap so fractional responsive scales (e.g., `0.8`, `0.65`) never introduce a 1px hairline seam.
4. Lock entry/exit bridges and terminal ornaments directly to the **exact anchor coordinates inside the sprite** (measured from the crop origin), never eyeball offsets.

### 3. Build the Zero-Re-Render Scroll Renderer

1. **Wrapper**: `position: absolute; inset: 0; pointer-events: none; overflow: hidden; contain: layout style paint;` with `aria-hidden="true"`. Parent spans `<main>` + `<footer>` with `relative overflow-x-clip` — **never** `overflow-hidden`, which breaks `position: sticky` headers.
2. **Cached measurement only**: Call `measure()` on mount, `ResizeObserver`, `window.resize`, and `document.fonts.ready` (never inside `onScroll`). Cache `docWrapperTop`, `maxScroll`, and `viewportHeight`. Skip rebuilding layout when `${w}x${h}:${dividers.join(",")}` is unchanged.
3. **Direct DOM clip-path reveals**: On scroll, update only `targetSRef` and schedule one `requestAnimationFrame` lerp loop (`SCROLL_LERP ≈ 0.24`). Mutate `el.style.clipPath`, `el.style.visibility`, and `el.style.opacity` directly via refs — zero React `setState` on scroll. Quantize fractions (`Math.round(frac * 200) / 200`) to skip redundant style writes.
4. **Direction-safe reveal clipping**: Because `scaleX(-1)` flips local X automatically, **both** LTR and RTL horizontal strips + end caps reveal in flow order with `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)`. Vertical cords use `inset(0 0 ${((1 - f) * 100).toFixed(1)}% 0)`. Exit corners reveal top-down; entry corners (`scaleY: -1`) reveal from their flipped top edge (`inset(${((1 - f) * 100).toFixed(1)}% 0 0 0)`).
5. **Bottom snap**: When `maxScroll > 0 && scrollY >= maxScroll - 24`, snap target to `totalLength` so the final ornament always finishes revealing.
6. **Offscreen sleep & reduced motion**:
   - Use `IntersectionObserver` (`rootMargin: "120px 0px"`) to cancel `rAF` when offscreen.
   - Under `prefers-reduced-motion: reduce`, paint `totalLength` statically and do **not** attach a scroll listener.

### 4. Verify in Production Before Finishing

1. Run a **production build** (never concurrently with a running dev/start server sharing `.next`).
2. Confirm every sprite returns HTTP `200`, `0` console errors, `0` HTTP `4xx`/`5xx`, and `0px` horizontal overflow on desktop (`1440×900`) and mobile (`390×844`).
3. Wait `~700 ms` after scrolling to each boundary so the `rAF` lerp settles completely, then visually inspect screenshots of:
   - Entry corner (both left and right orientations).
   - Exit corner (confirm **no trailing stub** sticking out past the final coil before turning down).
   - Terminal ornament / footer join (confirm **no extra partial coil** behind the finial/tassel).
4. When replacing an existing SVG or canvas animation, compare per-step scroll timing before and after on desktop and mobile.
5. Keep any replaced legacy component on disk untouched if reverting might be needed, and leave original source images intact unless explicitly asked to delete them.

## Visual & Workflow Gotchas

- **Sculptural strands over dashed lines:** Dashed/dotted SVG strokes read as "dots and traces" rather than real cord. Use overlapping alternating-shade braided strand geometry with highlights, creases, and subtle drop shadows.
- **Open margin corners over edge loops:** Avoid pinched or crossing loops where a path turns around screen edges. Use smooth open rounded corners pinned to outer vertical margin stems so text and buttons stay clear.
- **Bridge viewport-edge entries:** On the first divider when starting from the viewport edge (e.g., RTL right-edge entry), include a horizontal bridge sealing from the first hole out past the viewport edge (`width + 4`).
- **Archive alternate styles while iterating:** When comparing visual options (e.g., straight-line braided vs. hybrid coiled spiral), archive alternate implementations in `docs/` so you can switch back without bloating the client bundle.
