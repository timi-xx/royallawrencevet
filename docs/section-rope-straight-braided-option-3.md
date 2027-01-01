# Archived Option 3: Straight Braided-Gold Section Rope (`SectionRope`)

This document preserves the minimalist straight-line braided-gold rope design (**Option 3**) for future reference without keeping unused code inside the client bundle. The active homepage currently uses the optimized hybrid braided spiral-binding rope in `components/SectionRope.tsx`.

## What Option 3 Does
- Calm, continuous diagonal twisted-ply braided-gold cord running straight across all six horizontal homepage section dividers (`#about`, `#services`, `#consultation`, `.testimonials-section`, `#contact`, `footer`).
- Smooth, open rounded quarter-bend corners (`k = 0.5523` cubic Bézier circular arc approximation) flowing down the alternating outer margins — no spiral rings, punched holes, or pinched edge loops.
- Gentle curved braided tail leading into the multi-strand silk gold tassel on Contact → Footer.
- Full performance optimizations: analytical straight-line braiding (`appendBraidedStraight`), `0.5px` coordinate rounding, cached `ResizeObserver`, tight scroll `<mask>` (`sw * 2.1`), CSS `contain: layout style paint`, and `rAF` `lerp` (`0.22`) scroll smoothing with static `prefers-reduced-motion: reduce` support.

## Key Geometry Function (Preserved Verbatim)

```ts
/**
 * Builds Option 3 — minimalist continuous braided-gold rope with smooth,
 * generous rounded corner turns (no pinched edge knots) and a gentle curved
 * finish leading into the silk gold tassel on Contact -> Footer.
 */
function buildRopeGeometry(
  width: number,
  height: number,
  dividers: number[]
): RopeGeometry | null {
  if (width < 200 || height < 200 || dividers.length < 2) return null;

  const isDesktop = width >= 1024;
  const isTablet = width >= 640 && width < 1024;

  const contentWidth = Math.min(1180, width - Math.max(36, Math.min(64, width * 0.08)));
  const sideMargin = Math.max(18, (width - contentWidth) / 2);

  // Refined braided gold proportions with slightly wider pitch for faster SVG parsing
  const sw = isDesktop ? 10.5 : isTablet ? 7.8 : 5.2;
  const braidPitch = isDesktop ? 10 : isTablet ? 7.6 : 5.6;

  const minEdge = sw * 0.72 + 2;
  const laneX = isDesktop
    ? Math.min(28, Math.max(minEdge + 4, sideMargin * 0.28))
    : isTablet
      ? Math.min(12, Math.max(minEdge, sideMargin * 0.4))
      : Math.min(7.5, Math.max(minEdge - 1, sideMargin * 0.4));

  // Generous smooth fillet radius so corners feel draped rather than bent/coiled tightly
  const baseRadius = isDesktop ? 44 : isTablet ? 24 : 14;
  const endPad = isDesktop ? 74 : isTablet ? 46 : 36;

  const buckets = makeBuckets();
  const maskParts: string[] = [];
  const knots: Array<{ y: number; s: number }> = [
    { y: dividers[0] - HORIZONTAL_BAND_PX, s: 0 },
  ];
  let cursorS = 0;

  let endX = width - endPad;
  let endY = dividers[dividers.length - 1];
  let endAngleDeg = 0;

  for (let i = 0; i < dividers.length; i++) {
    const ySeam = dividers[i];
    const goingLeft = i % 2 === 0;
    const isFirst = i === 0;
    const isLast = i === dividers.length - 1;
    const dir = goingLeft ? -1 : 1;

    const leftEdgeX = laneX;
    const rightEdgeX = width - laneX;
    const nextSpanY = isLast ? 200 : Math.max(40, dividers[i + 1] - ySeam);
    const prevSpanY = isFirst ? 200 : Math.max(40, ySeam - dividers[i - 1]);
    const rOut = Math.min(baseRadius, nextSpanY * 0.42, (width - 2 * laneX) * 0.42);
    const rIn = Math.min(baseRadius, prevSpanY * 0.42, (width - 2 * laneX) * 0.42);

    const hStartX = isFirst
      ? width + sw
      : goingLeft
        ? rightEdgeX - rIn
        : leftEdgeX + rIn;
    const hStopX = isLast
      ? goingLeft
        ? endPad + (isDesktop ? 30 : 18)
        : width - endPad - (isDesktop ? 30 : 18)
      : goingLeft
        ? leftEdgeX + rOut
        : rightEdgeX - rOut;

    if (isFirst) {
      maskParts.push(`M${f(hStartX)} ${f(ySeam)}`);
    }

    appendBraidedStraight(
      buckets,
      { x: hStartX, y: ySeam },
      { x: hStopX, y: ySeam },
      sw,
      braidPitch
    );
    maskParts.push(`L${f(hStopX)} ${f(ySeam)}`);
    cursorS += Math.abs(hStopX - hStartX);
    knots.push({ y: Math.max(knots[knots.length - 1].y + 1, ySeam + HORIZONTAL_BAND_PX), s: cursorS });

    if (isLast) {
      // Gentle curved braided flourish leading smoothly into the silk gold tassel
      const targetX = goingLeft ? endPad : width - endPad;
      const tailCurve = sampleCubic(
        { x: hStopX, y: ySeam },
        { x: hStopX + dir * (isDesktop ? 12 : 6), y: ySeam - (isDesktop ? 6 : 3.5) },
        { x: targetX - dir * (isDesktop ? 14 : 8), y: ySeam + (isDesktop ? 5 : 3) },
        { x: targetX, y: ySeam + (isDesktop ? 2 : 1) },
        14
      );
      appendBraidedCurve(buckets, tailCurve, sw, braidPitch);
      maskParts.push(tailCurve.d.replace(/^M[^C]+/, ""));
      cursorS += tailCurve.totalLength;
      knots[knots.length - 1].s = cursorS;

      const lastSample = tailCurve.samples[tailCurve.samples.length - 1];
      endX = lastSample.x;
      endY = lastSample.y;
      endAngleDeg = (Math.atan2(lastSample.ty, lastSample.tx) * 180) / Math.PI;
      break;
    }

    // Smooth open quarter-bend curving from horizontal divider down into the outer margin
    const cornerX = goingLeft ? leftEdgeX : rightEdgeX;
    const yNext = dividers[i + 1];
    const rNext = Math.min(baseRadius, (yNext - ySeam) * 0.42, (width - 2 * laneX) * 0.42);
    const k = 0.5523; // exact cubic Bézier circular arc approximation

    const topCorner = sampleCubic(
      { x: hStopX, y: ySeam },
      { x: hStopX - dir * rOut * k, y: ySeam },
      { x: cornerX, y: ySeam + rOut * (1 - k) },
      { x: cornerX, y: ySeam + rOut },
      14
    );
    appendBraidedCurve(buckets, topCorner, sw, braidPitch);
    maskParts.push(topCorner.d.replace(/^M[^C]+/, ""));
    cursorS += topCorner.totalLength;

    // Straight vertical braided run down the outer margin
    const vStart: Point = { x: cornerX, y: ySeam + rOut };
    const vEnd: Point = { x: cornerX, y: yNext - rNext };
    appendBraidedStraight(buckets, vStart, vEnd, sw, braidPitch);
    maskParts.push(`L${f(vEnd.x)} ${f(vEnd.y)}`);
    cursorS += Math.abs(vEnd.y - vStart.y);
    knots.push({
      y: Math.max(knots[knots.length - 1].y + 1, yNext - HORIZONTAL_BAND_PX),
      s: cursorS,
    });

    // Smooth open quarter-bend curving from outer margin onto the next divider
    const nextDir = goingLeft ? 1 : -1;
    const botCorner = sampleCubic(
      vEnd,
      { x: cornerX, y: yNext - rNext * (1 - k) },
      { x: cornerX + nextDir * rNext * (1 - k), y: yNext },
      { x: cornerX + nextDir * rNext, y: yNext },
      14
    );
    appendBraidedCurve(buckets, botCorner, sw, braidPitch);
    maskParts.push(botCorner.d.replace(/^M[^C]+/, ""));
    cursorS += botCorner.totalLength;
  }

  return {
    width,
    height,
    strokeWidth: sw,
    maskD: maskParts.join(""),
    centerD: buckets.centerD.join(""),
    bodyGoldD: buckets.bodyGoldD.join(""),
    bodyDarkD: buckets.bodyDarkD.join(""),
    crownD: buckets.crownD.join(""),
    sheenD: buckets.sheenD.join(""),
    creaseD: buckets.creaseD.join(""),
    totalLength: Math.max(1, cursorS),
    endX,
    endY,
    endAngleDeg,
    knots,
  };
}
```

## Notes for Restoring
1. Remove the `back` braid buckets, `holesD`, `holeRx`/`holeRy`, and the horizontal spiral-binding loop from `components/SectionRope.tsx`.
2. Restore the `buildRopeGeometry` function above and drop the mask `<path>` `strokeWidth` back to `sw * 2.1`.
3. Reuse the existing `appendBraidedStraight`, `appendBraidedCurve`, `sampleCubic`, `tassel` markup, `ResizeObserver` cache, and `rAF` `lerp` scroll smoothing.
