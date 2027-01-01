# Tiled Scroll Path — Geometry, Mirroring & Performance Reference

## 1. Sprite Crop & Anchor Math

Suppose a repeating diagonal spiral binding has:

- `ringPitch = 34` (logical px)
- `stripH = 64` (logical px)
- `ySeam = 32`
- `tuckY = 19` (so `topY = 13`, `botY = 51`)
- `SCALE = 2` (render SVG at `density: 72 * SCALE` and extract with coordinates multiplied by `SCALE`)

When rendering 5 consecutive periods (`j = 0..4`) starting at `topX = 12 + ringPitch * j` and `botX = topX + ringPitch * 0.3`:

- Period `j = 2` has `topX = 80`, `botX = 90.2`.
- Crop rectangle: `{ x: 12 + ringPitch * 2 - 4, y: 0, w: ringPitch, h: stripH }` = `{ x: 76, y: 0, w: 34, h: 64 }`.
- Anchor coordinates inside the cropped LTR `34×64` tile:
  - `topHole.x = 4` (`4 * scale` from entry edge)
  - `botHole.x = 14.2` (`19.8 * scale` from exit edge)
- Anchor coordinates inside an RTL (`scaleX(-1)`) strip of width `stripW`:
  - `topHoleX = alignedLeft + stripW - 4 * scale`
  - `botHoleX = alignedLeft + 19.8 * scale`
- Anchor coordinates inside an LTR strip of width `stripW`:
  - `topHoleX = alignedLeft + 4 * scale`
  - `botHoleX = alignedLeft + stripW - 19.8 * scale`

### Building the Clean End Cap (`*-end.webp`)

Use the **exact same** `totalW`, `H`, and crop rectangle `{ x: 76, y: 0, w: 34, h: 64 }`, but draw:
- For `j === 1`: **only** the rear connecting arc from `bot(1)` into `top(2)` (matches the left edge of the repeating tile seamlessly).
- For `j === 2`: **only** the front ring + both holes (NO `j === 2` rear arc exiting `bot(2)`).

This guarantees the final ring has zero stray diagonal segment sticking out toward either a corner bend or a terminal tassel.

## 2. Shared Integer Split Boundary (No 1px Seams)

Compute integer pixel edges once per horizontal divider so fractional scales (`0.8` tablet, `0.65` mobile) never open a 1px gap between the repeating strip and the end cap:

```ts
const repeatRings = Math.max(1, numRings - 1);
const repeatW = repeatRings * ringPitch;
const stripTop = Math.round(ySeam - stripH / 2);
const stripLeftPx = Math.round(alignedLeft);
const stripRightPx = Math.round(alignedLeft + stripW);
const stripHeightPx = Math.round(stripH);
const hStartS = cursorS;
const hSplitS = hStartS + repeatW;
cursorS += stripW;

if (goingLeft) {
  const splitX = Math.round(alignedLeft + ringPitch);
  // Repeating strip occupies the RIGHT (numRings - 1) rings
  repeatSeg = { left: splitX, width: stripRightPx - splitX, startS: hStartS, endS: hSplitS };
  // End cap occupies the LEFT 1 ring
  endCapSeg = { left: stripLeftPx, width: splitX - stripLeftPx, startS: hSplitS, endS: cursorS };
} else {
  const splitX = Math.round(alignedLeft + repeatW);
  // Repeating strip occupies the LEFT (numRings - 1) rings
  repeatSeg = { left: stripLeftPx, width: splitX - stripLeftPx, startS: hStartS, endS: hSplitS };
  // End cap occupies the RIGHT 1 ring
  endCapSeg = { left: splitX, width: stripRightPx - splitX, startS: hSplitS, endS: cursorS };
}
```

CSS rules that prevent drift or clipped subpixels:
- Repeating strip: `backgroundRepeat: "repeat-x"`, `backgroundPosition: "0 0"`, `backgroundSize: "${ringPitch.toFixed(2)}px ${stripH.toFixed(2)}px"`.
- End cap & corner & tassel: `backgroundRepeat: "no-repeat"`, `backgroundSize: "100% 100%"`.

## 3. Terminal Ornament Alignment

If a terminal sprite (e.g., `104×64` tassel) starts its cord at local `(4, 51)`:

```ts
const tLeft = goingLeft
  ? botHoleX - (TILE_TASSEL_W - 4) * scale
  : botHoleX - 4 * scale;
```

Clamp softly inside `[4, width - tasselW - 4]` only as a narrow-screen safety net. Fade it in smoothly via `opacity` + `visibility` once `s >= tStartS`.

## 4. Segment Clip-Path Cheat Sheet

| Segment | Transform | `clip-path` as `f` goes `0 → 1` |
| --- | --- | --- |
| Bridge (LTR) | none | `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)` |
| Bridge (RTL) | none | `inset(0 0 0 ${((1 - f) * 100).toFixed(1)}%)` |
| Spiral repeat strip (LTR or RTL) | `scaleX(-1)` if RTL | `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)` |
| Spiral end cap (LTR or RTL) | `scaleX(-1)` if RTL | `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)` |
| Vertical cord | none | `inset(0 0 ${((1 - f) * 100).toFixed(1)}% 0)` |
| Exit corner (`scaleY: 1`) | `scale(±1, 1)` | `inset(0 0 ${((1 - f) * 100).toFixed(1)}% 0)` |
| Entry corner (`scaleY: -1`) | `scale(±1, -1)` | `inset(${((1 - f) * 100).toFixed(1)}% 0 0 0)` |
| Terminal ornament | `scaleX(-1)` if RTL | `opacity: rounded` (with `visibility`) |

Set `clipPath = "none"` when `rounded >= 1` so completed segments drop their clip rect cleanly.

## 5. `sharp` Build Helper Notes

When running a standalone `.mjs` scratch script outside the project root that imports `sharp`:

```js
import { createRequire } from "node:module";
const require = createRequire("path/to/project/package.json");
const sharp = require("sharp");
```

Export with:

```js
await pipe.webp({ quality: 90, alphaQuality: 96, effort: 6 }).toFile(dst);
```

## 6. Reference Benchmark (Royal Lawrence Homepage)

Measured on `http://localhost:3000/` production build:

| Variant | Mobile scroll step | Desktop scroll step | Sprite/SVG payload |
| --- | --- | --- | --- |
| Original inline SVG + `<mask>` | `139–209 ms` | `140–218 ms` (spikes `340/486 ms`) | `315K–351K` chars `<svg>` |
| Optimized inline SVG + `<mask>` | `19–93 ms` | `27–68 ms` | `129K–241K` chars `<svg>` |
| No rope | `8–22 ms` (avg `13.4 ms`) | `15–66 ms` (avg `28.9 ms`) | `0` |
| **Tiled `@2x` WebP + end cap** | **`13–16 ms` (avg `14.3 ms`)** | `28–54 ms` (avg `42.4 ms`) | **`6` sprites (`17.3 KB` total), `0` `<svg>`** |
