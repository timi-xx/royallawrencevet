"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

interface Point {
  x: number;
  y: number;
}

interface SampledPoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number;
}

interface BraidBuckets {
  centerD: string[];
  bodyGoldD: string[];
  bodyDarkD: string[];
  crownD: string[];
  sheenD: string[];
  creaseD: string[];
}

interface RopeGeometry {
  width: number;
  height: number;
  strokeWidth: number;
  backStrokeWidth: number;
  maskStrokeWidth: number;
  maskD: string;
  holesD: string;
  back: {
    centerD: string;
    bodyGoldD: string;
    bodyDarkD: string;
    creaseD: string;
  };
  front: {
    centerD: string;
    bodyGoldD: string;
    bodyDarkD: string;
    crownD: string;
    sheenD: string;
    creaseD: string;
  };
  totalLength: number;
  endX: number;
  endY: number;
  endAngleDeg: number;
  knots: Array<{ y: number; s: number }>;
}

const HORIZONTAL_BAND_PX = 95;
const SCROLL_LERP = 0.22;

/** Rounds to whole integers to keep SVG path strings compact and fast to parse/paint. */
function f(n: number): string {
  return String(Math.round(n));
}

function makeBuckets(): BraidBuckets {
  return {
    centerD: [],
    bodyGoldD: [],
    bodyDarkD: [],
    crownD: [],
    sheenD: [],
    creaseD: [],
  };
}

function appendEllipsePath(
  parts: string[],
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  parts.push(
    `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`
  );
}

function appendBraidedStraight(
  buckets: BraidBuckets,
  p0: Point,
  p1: Point,
  sw: number,
  pitch: number
) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;

  buckets.centerD.push(`M${f(p0.x)} ${f(p0.y)}L${f(p1.x)} ${f(p1.y)}`);

  const hw = sw * 0.52;
  const skew = pitch * 0.82;
  const halfBand = pitch * 0.46;
  const count = Math.max(1, Math.floor(len / pitch));

  for (let k = 0; k < count; k++) {
    const sC = k * pitch + pitch * 0.5;
    const sB = Math.max(0, sC - halfBand);
    const sF = Math.min(len, sC + halfBand);

    const bx = p0.x + tx * sB;
    const by = p0.y + ty * sB;
    const fx = p0.x + tx * sF;
    const fy = p0.y + ty * sF;
    const cx = p0.x + tx * sC;
    const cy = p0.y + ty * sC;

    const sk = skew * 0.46;
    const bBotX = bx - nx * hw - tx * sk;
    const bBotY = by - ny * hw - ty * sk;
    const bTopX = bx + nx * hw + tx * sk;
    const bTopY = by + ny * hw + ty * sk;
    const fTopX = fx + nx * hw + tx * sk;
    const fTopY = fy + ny * hw + ty * sk;
    const fBotX = fx - nx * hw - tx * sk;
    const fBotY = fy - ny * hw - ty * sk;

    const strandD = `M${f(bBotX)} ${f(bBotY)}L${f(bTopX)} ${f(bTopY)} ${f(fTopX)} ${f(fTopY)} ${f(fBotX)} ${f(fBotY)}Z`;
    if (k % 2 === 0) buckets.bodyGoldD.push(strandD);
    else buckets.bodyDarkD.push(strandD);

    buckets.creaseD.push(
      `M${f(bBotX)} ${f(bBotY)}L${f(bTopX)} ${f(bTopY)}`
    );

    const crx = cx - tx * halfBand * 0.12;
    const cry = cy - ty * halfBand * 0.12;
    const cHw = hw * 0.68;
    const cSk = skew * 0.68 * 0.48;
    buckets.crownD.push(
      `M${f(crx - nx * cHw - tx * cSk)} ${f(cry - ny * cHw - ty * cSk)}L${f(crx + nx * cHw + tx * cSk)} ${f(cry + ny * cHw + ty * cSk)}`
    );

    if (sw >= 5.5) {
      const sHw = hw * 0.42;
      const sSk = skew * 0.42 * 0.42;
      const shx = cx + tx * halfBand * 0.08;
      const shy = cy + ty * halfBand * 0.08;
      buckets.sheenD.push(
        `M${f(shx - nx * sHw - tx * sSk)} ${f(shy - ny * sHw - ty * sSk)}L${f(shx + nx * sHw + tx * sSk)} ${f(shy + ny * sHw + ty * sSk)}`
      );
    }
  }
}

function sampleCubic(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  steps = 12
): { samples: SampledPoint[]; d: string; totalLength: number } {
  const raw: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    raw.push({
      x:
        u * u * u * p0.x +
        3 * u * u * t * p1.x +
        3 * u * t * t * p2.x +
        t * t * t * p3.x,
      y:
        u * u * u * p0.y +
        3 * u * u * t * p1.y +
        3 * u * t * t * p2.y +
        t * t * t * p3.y,
    });
  }

  const samples: SampledPoint[] = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) {
      s += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    }
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    samples.push({ x: raw[i].x, y: raw[i].y, tx, ty, nx: -ty, ny: tx, s });
  }

  const d = `M${f(p0.x)} ${f(p0.y)}C${f(p1.x)} ${f(p1.y)} ${f(p2.x)} ${f(p2.y)} ${f(p3.x)} ${f(p3.y)}`;
  return { samples, d, totalLength: Math.max(1, s) };
}

function sampleAtArcLength(samples: SampledPoint[], targetS: number): SampledPoint {
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s < targetS) lo = mid + 1;
    else hi = mid;
  }
  const idx = Math.max(1, lo);
  const a = samples[idx - 1];
  const b = samples[idx];
  const span = Math.max(0.0001, b.s - a.s);
  const t = Math.min(1, Math.max(0, (targetS - a.s) / span));
  const tx = a.tx + (b.tx - a.tx) * t;
  const ty = a.ty + (b.ty - a.ty) * t;
  const len = Math.hypot(tx, ty) || 1;
  const utx = tx / len;
  const uty = ty / len;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    tx: utx,
    ty: uty,
    nx: -uty,
    ny: utx,
    s: targetS,
  };
}

function appendBraidedCurve(
  buckets: BraidBuckets,
  curve: { samples: SampledPoint[]; d: string; totalLength: number },
  sw: number,
  pitch: number,
  isBackLayer = false
) {
  buckets.centerD.push(curve.d);

  const hw = sw * 0.52;
  const skew = pitch * 0.82;
  const halfBand = pitch * 0.46;
  const count = Math.max(1, Math.floor(curve.totalLength / pitch));

  for (let k = 0; k < count; k++) {
    const sC = k * pitch + pitch * 0.5;
    const pC = sampleAtArcLength(curve.samples, sC);
    const pB = sampleAtArcLength(curve.samples, Math.max(0, sC - halfBand));
    const pF = sampleAtArcLength(curve.samples, Math.min(curve.totalLength, sC + halfBand));

    const sk = skew * 0.46;
    const bBotX = pB.x - pB.nx * hw - pB.tx * sk;
    const bBotY = pB.y - pB.ny * hw - pB.ty * sk;
    const bTopX = pB.x + pB.nx * hw + pB.tx * sk;
    const bTopY = pB.y + pB.ny * hw + pB.ty * sk;
    const fTopX = pF.x + pF.nx * hw + pF.tx * sk;
    const fTopY = pF.y + pF.ny * hw + pF.ty * sk;
    const fBotX = pF.x - pF.nx * hw - pF.tx * sk;
    const fBotY = pF.y - pF.ny * hw - pF.ty * sk;

    const strandD = `M${f(bBotX)} ${f(bBotY)}L${f(bTopX)} ${f(bTopY)} ${f(fTopX)} ${f(fTopY)} ${f(fBotX)} ${f(fBotY)}Z`;
    if (k % 2 === 0) buckets.bodyGoldD.push(strandD);
    else buckets.bodyDarkD.push(strandD);

    buckets.creaseD.push(
      `M${f(bBotX)} ${f(bBotY)}L${f(bTopX)} ${f(bTopY)}`
    );

    if (isBackLayer) continue;

    const pCr = sampleAtArcLength(
      curve.samples,
      Math.max(0, Math.min(curve.totalLength, sC - halfBand * 0.12))
    );
    const cHw = hw * 0.68;
    const cSk = skew * 0.68 * 0.48;
    buckets.crownD.push(
      `M${f(pCr.x - pCr.nx * cHw - pCr.tx * cSk)} ${f(pCr.y - pCr.ny * cHw - pCr.ty * cSk)}L${f(pCr.x + pCr.nx * cHw + pCr.tx * cSk)} ${f(pCr.y + pCr.ny * cHw + pCr.ty * cSk)}`
    );

    if (sw >= 5.5) {
      const sHw = hw * 0.42;
      const sSk = skew * 0.42 * 0.42;
      buckets.sheenD.push(
        `M${f(pC.x - pC.nx * sHw - pC.tx * sSk + pC.tx * halfBand * 0.08)} ${f(pC.y - pC.ny * sHw - pC.ty * sSk + pC.ty * halfBand * 0.08)}L${f(pC.x + pC.nx * sHw + pC.tx * sSk + pC.tx * halfBand * 0.08)} ${f(pC.y + pC.ny * sHw + pC.ty * sSk + pC.ty * halfBand * 0.08)}`
      );
    }
  }
}

/**
 * Builds the optimized hybrid braided-gold spiral-binding rope:
 * - Tight uniform diagonal twisted-ply gold spiral rings with dimmed rear arcs
 *   and punched gold-rimmed dark holes (batched into ONE single SVG <path>).
 * - Smooth, open rounded corner bends (no pinched/crossing corner loops) flowing
 *   effortlessly between each divider's final/first ring and the outer margins.
 * - Analytical straight-line braiding for outer vertical runs, 0.5px coordinate
 *   rounding, and a curved silk gold tassel finish on Contact -> Footer.
 */
function buildHybridSpiralGeometry(
  width: number,
  height: number,
  dividers: number[]
): RopeGeometry | null {
  if (width < 200 || height < 200 || dividers.length < 2) return null;

  const isDesktop = width >= 1024;
  const isTablet = width >= 640 && width < 1024;

  const contentWidth = Math.min(1180, width - Math.max(36, Math.min(64, width * 0.08)));
  const sideMargin = Math.max(18, (width - contentWidth) / 2);

  const sw = isDesktop ? 8.2 : isTablet ? 6.4 : 4.8;
  const backSw = sw * 0.78;
  const braidPitch = isDesktop ? 8.6 : isTablet ? 7.0 : 5.4;
  const marginBraidPitch = isDesktop ? 11.5 : isTablet ? 8.8 : 6.6;

  const ringPitch = isDesktop ? 34 : isTablet ? 28 : 22;
  const tuckY = isDesktop ? 19 : isTablet ? 15.5 : 12;
  const frontBulge = isDesktop ? 15 : isTablet ? 12 : 9;
  const backLean = ringPitch * 0.44;
  const holeRx = isDesktop ? 4.8 : isTablet ? 3.8 : 3.0;
  const holeRy = isDesktop ? 2.8 : isTablet ? 2.3 : 1.8;

  const minEdge = sw * 0.75 + 2;
  const laneX = isDesktop
    ? Math.min(28, Math.max(minEdge + 4, sideMargin * 0.28))
    : isTablet
      ? Math.min(12, Math.max(minEdge, sideMargin * 0.4))
      : Math.min(7.5, Math.max(minEdge - 1, sideMargin * 0.4));

  // Generous open margin clearance so corner bends sweep cleanly without pinching or looping
  const cornerGap = isDesktop ? 52 : isTablet ? 34 : 22;
  const baseCornerR = isDesktop ? 36 : isTablet ? 22 : 14;
  const endPad = isDesktop ? 74 : isTablet ? 46 : 36;
  const maskStrokeWidth = Math.ceil(tuckY * 2.64 + sw * 1.4);

  const frontBuckets = makeBuckets();
  const backBuckets = makeBuckets();
  const holeParts: string[] = [];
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

    const xStart = isFirst
      ? goingLeft
        ? width - (isDesktop ? 42 : isTablet ? 26 : 16)
        : isDesktop
          ? 42
          : isTablet
            ? 26
            : 16
      : goingLeft
        ? rightEdgeX - cornerGap
        : leftEdgeX + cornerGap;

    const xStop = isLast
      ? goingLeft
        ? endPad + (isDesktop ? 46 : isTablet ? 32 : 24)
        : width - endPad - (isDesktop ? 46 : isTablet ? 32 : 24)
      : goingLeft
        ? leftEdgeX + cornerGap
        : rightEdgeX - cornerGap;

    if (isFirst) {
      // Smooth entry from off-screen right into the first ring's upper hole
      const leadStart: Point = { x: width + sw, y: ySeam - tuckY * 0.28 };
      const firstTop: Point = { x: xStart, y: ySeam - tuckY };
      const leadCurve = sampleCubic(
        leadStart,
        { x: width - (isDesktop ? 16 : 8), y: ySeam - tuckY * 0.48 },
        { x: xStart + (isDesktop ? 18 : 10), y: ySeam - tuckY - (isDesktop ? 4 : 2.5) },
        firstTop,
        10
      );
      appendBraidedCurve(frontBuckets, leadCurve, sw, marginBraidPitch, false);
      maskParts.push(`M${f(width + sw)} ${f(ySeam)}`);
      cursorS += leadCurve.totalLength;
    }

    const span = Math.abs(xStop - xStart);
    const numRings = Math.max(3, Math.round(span / ringPitch));
    const step = (xStop - xStart) / Math.max(1, numRings - 1);

    let lastBotX = xStop;
    const lastBotY = ySeam + tuckY;

    for (let j = 0; j < numRings; j++) {
      const topX = xStart + step * j;
      const topY = ySeam - tuckY;
      const botX = topX + dir * (Math.abs(step) * 0.3);
      const botY = ySeam + tuckY;

      appendEllipsePath(holeParts, topX, topY, holeRx, holeRy);
      appendEllipsePath(holeParts, botX, botY, holeRx, holeRy);

      // Front braided-gold ring arching proudly over the seam
      const frontRing = sampleCubic(
        { x: topX, y: topY },
        { x: topX + dir * frontBulge * 0.9, y: topY - tuckY * 0.24 },
        { x: botX + dir * frontBulge * 0.96, y: botY + tuckY * 0.2 },
        { x: botX, y: botY },
        12
      );
      appendBraidedCurve(frontBuckets, frontRing, sw, braidPitch, false);
      cursorS += frontRing.totalLength;

      // Recessed rear braided half-ring diving diagonally behind the seam
      if (j < numRings - 1) {
        const nextTopX = xStart + step * (j + 1);
        const backRing = sampleCubic(
          { x: botX, y: botY },
          { x: botX - dir * backLean * 0.42, y: botY + tuckY * 0.16 },
          { x: nextTopX - dir * backLean * 0.42, y: topY - tuckY * 0.16 },
          { x: nextTopX, y: topY },
          10
        );
        appendBraidedCurve(backBuckets, backRing, backSw, braidPitch * 1.38, true);
        cursorS += backRing.totalLength;
      } else {
        lastBotX = botX;
      }
    }

    maskParts.push(`L${f(xStop)} ${f(ySeam)}`);
    knots.push({
      y: Math.max(knots[knots.length - 1].y + 1, ySeam + HORIZONTAL_BAND_PX),
      s: cursorS,
    });

    if (isLast) {
      // Graceful curved braided tail emerging from the final ring into the silk tassel
      const targetX = goingLeft ? endPad : width - endPad;
      const tailCurve = sampleCubic(
        { x: lastBotX, y: lastBotY },
        {
          x: lastBotX + dir * (isDesktop ? 18 : 11),
          y: lastBotY + (isDesktop ? 7 : 4.5),
        },
        {
          x: targetX - dir * (isDesktop ? 24 : 14),
          y: ySeam - (isDesktop ? 8 : 5),
        },
        { x: targetX, y: ySeam + (isDesktop ? 1 : 0.5) },
        12
      );
      appendBraidedCurve(frontBuckets, tailCurve, sw, braidPitch, false);
      maskParts.push(`L${f(targetX)} ${f(ySeam)}`);
      cursorS += tailCurve.totalLength;
      knots[knots.length - 1].s = cursorS;

      const lastSample = tailCurve.samples[tailCurve.samples.length - 1];
      endX = lastSample.x;
      endY = lastSample.y;
      endAngleDeg = (Math.atan2(lastSample.ty, lastSample.tx) * 180) / Math.PI;
      break;
    }

    // Smooth open outer corner bend: last ring bottom hole -> vertical margin straight run
    const cornerX = goingLeft ? leftEdgeX : rightEdgeX;
    const yNext = dividers[i + 1];
    const clearY = Math.max(24, yNext - ySeam - tuckY * 2);
    const rOut = Math.min(baseCornerR, clearY * 0.36);
    const rNext = Math.min(baseCornerR, clearY * 0.36);

    const vStart: Point = { x: cornerX, y: ySeam + tuckY + rOut };
    const vEnd: Point = { x: cornerX, y: yNext - tuckY - rNext };

    const dxExit = Math.abs(cornerX - lastBotX);
    const exitCurve = sampleCubic(
      { x: lastBotX, y: lastBotY },
      { x: lastBotX + dir * dxExit * 0.56, y: lastBotY + tuckY * 0.42 },
      { x: cornerX, y: vStart.y - rOut * 0.55 },
      vStart,
      14
    );
    appendBraidedCurve(frontBuckets, exitCurve, sw, marginBraidPitch, false);
    cursorS += exitCurve.totalLength;

    // Mask follows a smooth rounded arc onto the vertical margin
    const k = 0.5523;
    const mExitR = Math.min(cornerGap, vStart.y - ySeam);
    maskParts.push(
      `C${f(xStop - dir * mExitR * k)} ${f(ySeam)} ${f(cornerX)} ${f(ySeam + mExitR * (1 - k))} ${f(cornerX)} ${f(vStart.y)}`
    );

    // Fast analytical braided straight run down the outer margin
    appendBraidedStraight(frontBuckets, vStart, vEnd, sw, marginBraidPitch);
    maskParts.push(`L${f(cornerX)} ${f(vEnd.y)}`);
    cursorS += Math.abs(vEnd.y - vStart.y);
    knots.push({
      y: Math.max(knots[knots.length - 1].y + 1, yNext - HORIZONTAL_BAND_PX),
      s: cursorS,
    });

    // Smooth open outer corner bend: vertical margin -> next divider first ring upper hole
    const nextDir = goingLeft ? 1 : -1;
    const nextStartX = goingLeft ? leftEdgeX + cornerGap : rightEdgeX - cornerGap;
    const nextTop0: Point = { x: nextStartX, y: yNext - tuckY };

    const entryCurve = sampleCubic(
      vEnd,
      { x: cornerX, y: vEnd.y + rNext * 0.55 },
      { x: nextStartX - nextDir * cornerGap * 0.56, y: nextTop0.y - tuckY * 0.42 },
      nextTop0,
      14
    );
    appendBraidedCurve(frontBuckets, entryCurve, sw, marginBraidPitch, false);
    cursorS += entryCurve.totalLength;

    const mEntryR = Math.min(cornerGap, yNext - vEnd.y);
    maskParts.push(
      `C${f(cornerX)} ${f(yNext - mEntryR * (1 - k))} ${f(nextStartX - nextDir * mEntryR * k)} ${f(yNext)} ${f(nextStartX)} ${f(yNext)}`
    );
  }

  return {
    width,
    height,
    strokeWidth: sw,
    backStrokeWidth: backSw,
    maskStrokeWidth,
    maskD: maskParts.join(""),
    holesD: holeParts.join(""),
    back: {
      centerD: backBuckets.centerD.join(""),
      bodyGoldD: backBuckets.bodyGoldD.join(""),
      bodyDarkD: backBuckets.bodyDarkD.join(""),
      creaseD: backBuckets.creaseD.join(""),
    },
    front: {
      centerD: frontBuckets.centerD.join(""),
      bodyGoldD: frontBuckets.bodyGoldD.join(""),
      bodyDarkD: frontBuckets.bodyDarkD.join(""),
      crownD: frontBuckets.crownD.join(""),
      sheenD: frontBuckets.sheenD.join(""),
      creaseD: frontBuckets.creaseD.join(""),
    },
    totalLength: Math.max(1, cursorS),
    endX,
    endY,
    endAngleDeg,
    knots,
  };
}

function interpolateProgress(
  scrollTriggerLocalY: number,
  knots: Array<{ y: number; s: number }>,
  totalLength: number
): number {
  if (knots.length === 0) return 1;
  if (scrollTriggerLocalY <= knots[0].y) return 0;
  const last = knots[knots.length - 1];
  if (scrollTriggerLocalY >= last.y) return 1;

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    if (scrollTriggerLocalY >= a.y && scrollTriggerLocalY <= b.y) {
      const span = Math.max(1, b.y - a.y);
      const t = (scrollTriggerLocalY - a.y) / span;
      const s = a.s + (b.s - a.s) * t;
      return Math.min(1, Math.max(0, s / totalLength));
    }
  }
  return 1;
}

/**
 * Optimized hybrid braided-gold spiral-binding rope:
 * - Uniform diagonal twisted-ply gold spiral rings wrapping all six homepage
 *   section dividers with dimmed rear arcs and punched gold-rimmed holes.
 * - Smooth open rounded outer corner bends (no pinched/crossing edge knots).
 * - Batched single-path holes, analytical vertical braiding, 0.5px rounding,
 *   cached ResizeObserver, tight SVG mask fillrate, CSS containment, and rAF
 *   lerp scroll smoothing that halts automatically at rest (0% idle CPU).
 */
export function SectionRope() {
  const uid = useId().replace(/:/g, "");
  const maskId = `rlRopeMask-${uid}`;
  const tasselGradId = `rlRopeTassel-${uid}`;
  const tasselKnotGradId = `rlRopeTasselKnot-${uid}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const maskPathRef = useRef<SVGPathElement>(null);
  const tasselRef = useRef<SVGGElement>(null);
  const geometryRef = useRef<RopeGeometry | null>(null);
  const measureKeyRef = useRef("");
  const reducedMotionRef = useRef(false);
  const isOnScreenRef = useRef(true);
  const layoutMetricsRef = useRef({
    docWrapperTop: 0,
    maxScroll: 0,
    viewportHeight: 0,
  });
  const lastDashRef = useRef<number | null>(null);
  const lastTasselOpacityRef = useRef<number | null>(null);
  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const [geometry, setGeometry] = useState<RopeGeometry | null>(null);

  const paintProgress = useCallback((progress: number) => {
    const maskPath = maskPathRef.current;
    if (maskPath) {
      const nextDash = Math.round((1 - progress) * 10000) / 10;
      if (lastDashRef.current === null || Math.abs(nextDash - lastDashRef.current) >= 0.2) {
        lastDashRef.current = nextDash;
        maskPath.setAttribute("stroke-dashoffset", String(nextDash));
      }
    }
    if (tasselRef.current) {
      const tasselOpacity =
        progress <= 0.92
          ? 0
          : Math.round(Math.min(1, (progress - 0.92) / 0.08) * 100) / 100;
      if (lastTasselOpacityRef.current !== tasselOpacity) {
        lastTasselOpacityRef.current = tasselOpacity;
        tasselRef.current.style.opacity = String(tasselOpacity);
      }
    }
  }, []);

  // Pure arithmetic during scroll — ZERO forced layout reads (getBoundingClientRect/scrollHeight).
  const computeTargetProgress = useCallback((): number => {
    const geom = geometryRef.current;
    if (!geom) return 0;
    if (reducedMotionRef.current) return 1;

    const { docWrapperTop, maxScroll, viewportHeight } = layoutMetricsRef.current;
    const scrollY = window.scrollY;
    if (maxScroll > 0 && scrollY >= maxScroll - 24) {
      return 1;
    }

    const viewportTrigger = scrollY + viewportHeight * 0.78;
    return interpolateProgress(
      viewportTrigger - docWrapperTop,
      geom.knots,
      geom.totalLength
    );
  }, []);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null || !isOnScreenRef.current) return;

    const step = () => {
      rafRef.current = null;
      if (reducedMotionRef.current) {
        currentProgressRef.current = 1;
        targetProgressRef.current = 1;
        paintProgress(1);
        return;
      }

      if (!isOnScreenRef.current) {
        return;
      }

      const diff = targetProgressRef.current - currentProgressRef.current;
      if (Math.abs(diff) < 0.001) {
        currentProgressRef.current = targetProgressRef.current;
        paintProgress(currentProgressRef.current);
        return;
      }

      currentProgressRef.current += diff * SCROLL_LERP;
      paintProgress(currentProgressRef.current);
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [paintProgress]);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const parent = container?.parentElement;
    if (!container || !parent) return;

    const parentRect = parent.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    layoutMetricsRef.current = {
      docWrapperTop: parentRect.top + window.scrollY,
      maxScroll: Math.max(0, document.documentElement.scrollHeight - viewportHeight),
      viewportHeight,
    };

    const selectors = [
      "#about",
      "#services",
      "#consultation",
      ".testimonials-section",
      "#contact",
      "footer",
    ];

    const dividers: number[] = [];
    for (const sel of selectors) {
      const el = parent.querySelector(sel);
      if (el) {
        dividers.push(Math.round(el.getBoundingClientRect().top - parentRect.top));
      }
    }

    const wKey = Math.round(parentRect.width);
    const hKey = Math.round(parentRect.height);
    const key = `${wKey}x${hKey}:${dividers.join(",")}`;
    if (key === measureKeyRef.current) {
      return;
    }
    measureKeyRef.current = key;

    const next = buildHybridSpiralGeometry(wKey, hKey, dividers);
    geometryRef.current = next;
    lastDashRef.current = null;
    lastTasselOpacityRef.current = null;
    setGeometry(next);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;

    function handleMotionChange(event: MediaQueryListEvent) {
      reducedMotionRef.current = event.matches;
      targetProgressRef.current = computeTargetProgress();
      if (event.matches) {
        currentProgressRef.current = 1;
        paintProgress(1);
      } else {
        scheduleTick();
      }
    }

    mq.addEventListener("change", handleMotionChange);
    return () => mq.removeEventListener("change", handleMotionChange);
  }, [computeTargetProgress, paintProgress, scheduleTick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isOnScreenRef.current = entry.isIntersecting;
        if (entry.isIntersecting && !reducedMotionRef.current) {
          targetProgressRef.current = computeTargetProgress();
          scheduleTick();
        } else if (!entry.isIntersecting && rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      },
      { rootMargin: "120px 0px 120px 0px" }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [computeTargetProgress, scheduleTick]);

  useEffect(() => {
    let measureRaf: number | null = null;
    const requestMeasure = () => {
      if (measureRaf !== null) return;
      measureRaf = window.requestAnimationFrame(() => {
        measureRaf = null;
        measure();
      });
    };

    measure();

    const parent = containerRef.current?.parentElement;
    const resizeObserver =
      typeof ResizeObserver !== "undefined" && parent
        ? new ResizeObserver(requestMeasure)
        : null;
    if (resizeObserver && parent) {
      resizeObserver.observe(parent);
    }

    window.addEventListener("resize", requestMeasure, { passive: true });
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) requestMeasure();
    });

    return () => {
      active = false;
      if (measureRaf !== null) window.cancelAnimationFrame(measureRaf);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", requestMeasure);
    };
  }, [measure]);

  useEffect(() => {
    if (!geometry) return;

    const initial = computeTargetProgress();
    currentProgressRef.current = initial;
    targetProgressRef.current = initial;
    paintProgress(initial);

    // Static rendering when reduced motion is preferred — do not attach a scroll listener.
    if (reducedMotionRef.current) {
      return;
    }

    function onScroll() {
      if (!isOnScreenRef.current) return;
      targetProgressRef.current = computeTargetProgress();
      scheduleTick();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [geometry, computeTargetProgress, paintProgress, scheduleTick]);

  const sw = geometry?.strokeWidth ?? 8.2;
  const backSw = geometry?.backStrokeWidth ?? sw * 0.78;
  const tasselScale = sw / 9.4;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden [contain:layout_style_paint]"
    >
      {geometry && (
        <svg
          width={geometry.width}
          height={geometry.height}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="block h-full w-full overflow-hidden"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Tight mask fits spiral ring apexes cleanly without excess per-frame fillrate */}
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={geometry.width}
              height={geometry.height}
            >
              <path
                ref={maskPathRef}
                d={geometry.maskD}
                pathLength={1000}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={geometry.maskStrokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1000"
                strokeDashoffset={1000}
              />
            </mask>

            <linearGradient id={tasselGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#694208" />
              <stop offset="22%" stopColor="#c9932c" />
              <stop offset="48%" stopColor="#f9e396" />
              <stop offset="72%" stopColor="#be8720" />
              <stop offset="100%" stopColor="#593605" />
            </linearGradient>

            <radialGradient id={tasselKnotGradId} cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#fff4c8" />
              <stop offset="45%" stopColor="#dfb042" />
              <stop offset="82%" stopColor="#8f6010" />
              <stop offset="100%" stopColor="#583505" />
            </radialGradient>
          </defs>

          <g mask={`url(#${maskId})`}>
            {/* 1. Dimmed recessed rear braided half-rings diving behind each seam */}
            <g opacity="0.78">
              <path
                d={geometry.back.centerD}
                stroke="#4d2f05"
                strokeWidth={backSw * 1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={geometry.back.centerD}
                stroke="#855810"
                strokeWidth={backSw * 0.96}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={geometry.back.bodyDarkD} fill="#9c6c18" />
              <path d={geometry.back.bodyGoldD} fill="#b58122" />
              <path
                d={geometry.back.creaseD}
                stroke="#4a2b04"
                strokeWidth={Math.max(0.7, backSw * 0.1)}
                strokeLinecap="round"
                opacity="0.78"
              />
            </g>

            {/* 2. Punched gold-rimmed dark seam holes (batched into one single SVG path) */}
            <path
              d={geometry.holesD}
              fill="#1a140c"
              stroke="rgba(212, 175, 55, 0.58)"
              strokeWidth="0.95"
            />

            {/* 3. Soft contact shadow lifting foreground rings & margin cords */}
            <path
              d={geometry.front.centerD}
              transform="translate(0, 2.6)"
              stroke="rgba(18, 14, 9, 0.24)"
              strokeWidth={sw * 1.18}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 4. Deep bronze silhouette rim */}
            <path
              d={geometry.front.centerD}
              stroke="#5c3906"
              strokeWidth={sw * 1.1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 5. Antique gold base core */}
            <path
              d={geometry.front.centerD}
              stroke="#9c6b14"
              strokeWidth={sw * 0.96}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 6. True diagonal twisted-ply gold braiding */}
            <path d={geometry.front.bodyDarkD} fill="#c48f26" />
            <path d={geometry.front.bodyGoldD} fill="#dfb042" />
            <path
              d={geometry.front.crownD}
              stroke="#f6dc84"
              strokeWidth={Math.max(1.2, sw * 0.26)}
              strokeLinecap="round"
              opacity="0.93"
            />
            {geometry.front.sheenD && (
              <path
                d={geometry.front.sheenD}
                stroke="#fff7d8"
                strokeWidth={Math.max(0.7, sw * 0.11)}
                strokeLinecap="round"
                opacity="0.88"
              />
            )}
            <path
              d={geometry.front.creaseD}
              stroke="#563405"
              strokeWidth={Math.max(0.75, sw * 0.1)}
              strokeLinecap="round"
              opacity="0.8"
            />

            {/* 7. Multi-strand silk gold tassel finishing Contact -> Footer */}
            <g
              ref={tasselRef}
              transform={`translate(${f(geometry.endX)}, ${f(geometry.endY)}) rotate(${geometry.endAngleDeg.toFixed(1)}) scale(${tasselScale.toFixed(2)})`}
              style={{ opacity: 0 }}
            >
              <path
                d="M 10 -6 L 44 -14 Q 49 0 44 14 L 10 6 Z"
                fill="rgba(22, 18, 12, 0.2)"
                transform="translate(0, 2.5)"
              />
              <rect
                x="-2"
                y="-6.5"
                width="8"
                height="13"
                rx="3"
                fill={`url(#${tasselGradId})`}
                stroke="#5c3906"
                strokeWidth="1"
              />
              <ellipse
                cx="10.5"
                cy="0"
                rx="7"
                ry="8"
                fill={`url(#${tasselKnotGradId})`}
                stroke="#5c3906"
                strokeWidth="1"
              />
              <path
                d="M 15.5 -6.2 Q 30 -10.5 43 -13.2 Q 46.5 0 43 13.2 Q 30 10.5 15.5 6.2 Z"
                fill={`url(#${tasselGradId})`}
                stroke="#5c3906"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
              {[
                { y0: -5.2, y1: -11.4, c: "#6b4308", w: 0.9, o: 0.75 },
                { y0: -4.2, y1: -9.2, c: "#f7de8b", w: 1.0, o: 0.85 },
                { y0: -3.0, y1: -6.8, c: "#784c0a", w: 0.85, o: 0.7 },
                { y0: -1.8, y1: -4.1, c: "#fff3c2", w: 1.05, o: 0.88 },
                { y0: -0.6, y1: -1.5, c: "#6b4308", w: 0.85, o: 0.65 },
                { y0: 0.6, y1: 1.3, c: "#fce69c", w: 1.05, o: 0.88 },
                { y0: 1.8, y1: 4.0, c: "#6b4308", w: 0.85, o: 0.72 },
                { y0: 3.0, y1: 6.7, c: "#f0cb66", w: 0.95, o: 0.82 },
                { y0: 4.1, y1: 9.2, c: "#633e07", w: 0.9, o: 0.76 },
                { y0: 5.1, y1: 11.4, c: "#d9a93c", w: 0.9, o: 0.8 },
              ].map((thread, idx) => (
                <path
                  key={idx}
                  d={`M 16 ${thread.y0} Q 30 ${(thread.y0 + thread.y1) * 0.52} 43.2 ${thread.y1}`}
                  stroke={thread.c}
                  strokeWidth={thread.w}
                  strokeLinecap="round"
                  opacity={thread.o}
                />
              ))}
              <path
                d="M 15.5 -6.2 Q 18 0 15.5 6.2"
                stroke="#fff4c4"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.8"
              />
            </g>
          </g>
        </svg>
      )}
    </div>
  );
}
