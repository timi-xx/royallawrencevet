// Procedural royal gold feather renderer using Canvas 2D.
// Preserves the exact Bézier geometry, silk barbs, gradients, seed (2026), and
// soft drop shadow from royal-intro-test.html, while caching the artwork into
// a single reusable bitmap so the browser never builds ~2,352 SVG <path> DOM
// nodes or re-runs full-screen SVG feDropShadow blurs during animation frames.

export const FEATHER_BOX = {
  x: 63,
  y: 11,
  w: 240,
  h: 652,
} as const;

// Stage-space bounds for the transformed horizontal feathers (V2 top/bottom)
// matching: translate(895, -44) scale(0.90, 0.64) rotate(90)
// (x, y) -> (895 - 0.90 * y, -44 + 0.64 * x)
export const V2_STAGE_BOX = {
  x: 298,
  y: -4,
  w: 588,
  h: 156,
} as const;

const P0 = { x: 268, y: 638 };
const P1 = { x: 174, y: 492 };
const P2 = { x: 126, y: 248 };
const P3 = { x: 226, y: 44 };

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function bezierPoint(t: number) {
  const u = 1 - t;
  const u2 = u * u;
  const u3 = u2 * u;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: u3 * P0.x + 3 * u2 * t * P1.x + 3 * u * t2 * P2.x + t3 * P3.x,
    y: u3 * P0.y + 3 * u2 * t * P1.y + 3 * u * t2 * P2.y + t3 * P3.y,
  };
}

function bezierTangent(t: number) {
  const u = 1 - t;
  const dx =
    3 * u * u * (P1.x - P0.x) +
    6 * u * t * (P2.x - P1.x) +
    3 * t * t * (P3.x - P2.x);
  const dy =
    3 * u * u * (P1.y - P0.y) +
    6 * u * t * (P2.y - P1.y) +
    3 * t * t * (P3.y - P2.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function outerNormal(t: number) {
  const tan = bezierTangent(t);
  return { x: tan.y, y: -tan.x };
}

function outerWidth(t: number): number {
  if (t <= 0.16) return 0;
  return (
    Math.pow(Math.sin(Math.min(1, (t - 0.16) / 0.84) * Math.PI * 0.96), 0.72) *
    80
  );
}

function innerWidth(t: number): number {
  if (t <= 0.18) return 0;
  return (
    Math.pow(Math.sin(Math.min(1, (t - 0.18) / 0.82) * Math.PI * 0.97), 0.78) *
    58
  );
}

function makeObjectBoxGradient(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stops: ReadonlyArray<readonly [number, string]>
): CanvasGradient {
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const grad = ctx.createLinearGradient(
    minX + x1 * w,
    minY + y1 * h,
    minX + x2 * w,
    minY + y2 * h
  );
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

const PLUME_GOLD_A = [
  [0, "#875d24"],
  [0.32, "#c49547"],
  [0.68, "#ebd091"],
  [1, "#a87a34"],
] as const;

const PLUME_GOLD_B = [
  [0, "#9e7232"],
  [0.4, "#d7b164"],
  [0.76, "#f7e4b4"],
  [1, "#b98a3f"],
] as const;

const PLUME_SHADOW = [
  [0, "#6e4b1c"],
  [0.55, "#ab7f39"],
  [1, "#d9b66c"],
] as const;

const RACHIS_GRAD = [
  [0, "#6c491c"],
  [0.28, "#d4ad60"],
  [0.52, "#fff0c6"],
  [0.78, "#a67933"],
  [1, "#5d3d16"],
] as const;

const QUILL_TIP_GRAD = [
  [0, "#f5dfb0"],
  [0.55, "#b5863d"],
  [1, "#684519"],
] as const;

const OUTER_PLUMES: Array<[number, number, number]> = [
  [0.19, 0.3, 0.88],
  [0.27, 0.39, 0.96],
  [0.36, 0.49, 1.03],
  [0.45, 0.59, 1.06],
  [0.54, 0.69, 1.02],
  [0.64, 0.78, 0.97],
  [0.73, 0.86, 0.91],
  [0.81, 0.93, 0.82],
  [0.88, 1.0, 0.72],
];

const INNER_PLUMES: Array<[number, number, number]> = [
  [0.21, 0.33, 0.86],
  [0.3, 0.43, 0.98],
  [0.4, 0.53, 1.04],
  [0.5, 0.63, 1.02],
  [0.6, 0.73, 0.96],
  [0.69, 0.82, 0.9],
  [0.78, 0.91, 0.84],
  [0.86, 1.0, 0.74],
];

const SILK_PALETTE = [
  "#6e4a1c",
  "#8f6528",
  "#b3843c",
  "#cea356",
  "#e4c47d",
  "#f5e0ab",
  "#fff3cf",
  "#a67933",
];

function drawBaseFeather(
  ctx: CanvasRenderingContext2D,
  seed = 2026
): void {
  const rand = createRng(seed);

  // Back silhouette shadow wash
  const backPts: Array<{ x: number; y: number }> = [];
  const backInner: Array<{ x: number; y: number }> = [];
  let bMinX = Infinity;
  let bMinY = Infinity;
  let bMaxX = -Infinity;
  let bMaxY = -Infinity;

  for (let i = 0; i <= 36; i++) {
    const t = 0.2 + (i / 36) * 0.79;
    const p = bezierPoint(t);
    const n = outerNormal(t);
    const ow = outerWidth(t) * 0.62;
    const iw = innerWidth(t) * 0.62;
    const ox = p.x + n.x * ow;
    const oy = p.y + n.y * ow;
    const ix = p.x - n.x * iw;
    const iy = p.y - n.y * iw;
    backPts.push({ x: ox, y: oy });
    backInner.unshift({ x: ix, y: iy });
    bMinX = Math.min(bMinX, ox, ix);
    bMinY = Math.min(bMinY, oy, iy);
    bMaxX = Math.max(bMaxX, ox, ix);
    bMaxY = Math.max(bMaxY, oy, iy);
  }

  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(backPts[0].x, backPts[0].y);
  for (let i = 1; i < backPts.length; i++) {
    ctx.lineTo(backPts[i].x, backPts[i].y);
  }
  for (let i = 0; i < backInner.length; i++) {
    ctx.lineTo(backInner[i].x, backInner[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = makeObjectBoxGradient(
    ctx,
    bMinX,
    bMinY,
    bMaxX,
    bMaxY,
    0,
    0,
    1,
    0.4,
    PLUME_SHADOW
  );
  ctx.fill();
  ctx.restore();

  function drawPlumes(
    segments: Array<[number, number, number]>,
    isOuter: boolean
  ) {
    const sign = isOuter ? 1 : -1;
    const wFn = isOuter ? outerWidth : innerWidth;

    segments.forEach(([t0, t1, scaleW], idx) => {
      const pBase = bezierPoint(t0);
      const pMid = bezierPoint(t0 + (t1 - t0) * 0.48);
      const pTop = bezierPoint(t1);
      const tanTop = bezierTangent(t1);
      const nMid = outerNormal(t0 + (t1 - t0) * 0.48);
      const nTip = outerNormal(Math.min(0.99, t1 - 0.04));
      const span = wFn(t0 + (t1 - t0) * 0.55) * scaleW;
      const isTip = t1 >= 0.99;
      const lift = isTip ? 6 : 22 + (1 - t0) * 18;
      const c1x = pMid.x + sign * nMid.x * span * 0.98;
      const c1y = pMid.y + sign * nMid.y * span * 0.98;
      const tipX = isTip
        ? P3.x + sign * nTip.x * 4
        : pTop.x + sign * nTip.x * (span * 0.88) + tanTop.x * lift;
      const tipY = isTip
        ? P3.y + sign * nTip.y * 2
        : pTop.y + sign * nTip.y * (span * 0.88) + tanTop.y * lift;
      const c2x = pTop.x + sign * nTip.x * span * 0.34;
      const c2y = pTop.y + sign * nTip.y * span * 0.34;

      const minX = Math.min(pBase.x, c1x, tipX, c2x, pTop.x);
      const minY = Math.min(pBase.y, c1y, tipY, c2y, pTop.y);
      const maxX = Math.max(pBase.x, c1x, tipX, c2x, pTop.x);
      const maxY = Math.max(pBase.y, c1y, tipY, c2y, pTop.y);

      ctx.save();
      ctx.globalAlpha = isOuter ? 0.96 : 0.94;
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.quadraticCurveTo(c1x, c1y, tipX, tipY);
      ctx.quadraticCurveTo(c2x, c2y, pTop.x, pTop.y);
      ctx.closePath();
      ctx.fillStyle = makeObjectBoxGradient(
        ctx,
        minX,
        minY,
        maxX,
        maxY,
        0,
        1,
        idx % 2 === 0 ? 1 : 0.8,
        0,
        idx % 2 === 0 ? PLUME_GOLD_A : PLUME_GOLD_B
      );
      ctx.fill();
      ctx.restore();

      ctx.lineCap = "round";
      const count = isTip ? 16 : 20;
      for (let b = 0; b < count; b++) {
        const f = b / (count - 1);
        const tb = t0 + (t1 - t0) * (0.04 + f * 0.9);
        const bp = bezierPoint(tb);
        const bn = outerNormal(tb);
        const bt = bezierTangent(tb);
        const lenScale = Math.pow(Math.sin(f * Math.PI * 0.92 + 0.14), 0.72);
        const blen = Math.max(
          8,
          span * (0.45 + 0.56 * lenScale) * (isTip ? 1 - f * 0.52 : 1)
        );
        const bLift = 8 + (1 - f) * 14 + (isTip ? 4 : 10);
        let ci = Math.floor(rand() * SILK_PALETTE.length);
        if (f > 0.3 && f < 0.72 && rand() > 0.35) {
          ci = 4 + Math.floor(rand() * 3);
        } else if (f < 0.18 && rand() > 0.3) {
          ci = Math.floor(rand() * 3);
        }
        const width = 0.65 + rand() * 0.9;
        const alpha = 0.42 + rand() * 0.48;

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = SILK_PALETTE[ci];
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(bp.x, bp.y);
        ctx.quadraticCurveTo(
          bp.x + sign * bn.x * blen * 0.58 + bt.x * bLift * 0.18,
          bp.y + sign * bn.y * blen * 0.58 + bt.y * bLift * 0.18,
          bp.x + sign * bn.x * blen + bt.x * bLift * 0.92,
          bp.y + sign * bn.y * blen + bt.y * bLift * 0.92
        );
        ctx.stroke();
      }
    });
  }

  drawPlumes(OUTER_PLUMES, true);
  drawPlumes(INNER_PLUMES, false);

  // Fine down barbs near quill base
  ctx.lineCap = "round";
  for (let i = 0; i < 38; i++) {
    const sign = i % 2 === 0 ? 1 : -1;
    const t = 0.11 + rand() * 0.14;
    const bp = bezierPoint(t);
    const bn = outerNormal(t);
    const bt = bezierTangent(t);
    const len = 14 + rand() * 36;
    const droop = (rand() - 0.38) * 18;
    const curl = (rand() - 0.5) * 20;
    const stroke = rand() > 0.4 ? "#cfa85c" : "#8f6528";
    const width = 0.55 + rand() * 0.85;
    const alpha = 0.36 + rand() * 0.45;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(bp.x, bp.y);
    ctx.quadraticCurveTo(
      bp.x + sign * bn.x * len * 0.52 + bt.x * (droop * 0.4 + curl),
      bp.y + sign * bn.y * len * 0.52 + bt.y * (droop * 0.4 + curl * 0.5),
      bp.x + sign * bn.x * len + bt.x * droop,
      bp.y + sign * bn.y * len + bt.y * droop
    );
    ctx.stroke();
  }

  // Tapered rachis shaft, shadow, highlight ridge, and quill tip
  const leftEdge: Array<{ x: number; y: number }> = [];
  const rightEdge: Array<{ x: number; y: number }> = [];
  const ridge: Array<{ x: number; y: number }> = [];
  let rMinX = Infinity;
  let rMinY = Infinity;
  let rMaxX = -Infinity;
  let rMaxY = -Infinity;

  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const p = bezierPoint(t);
    const n = outerNormal(t);
    const hw = t < 0.03 ? 2.4 + t * 80 : 4.9 * Math.pow(1 - t * 0.88, 1.32);
    const lx = p.x + n.x * hw;
    const ly = p.y + n.y * hw;
    const rx = p.x - n.x * hw;
    const ry = p.y - n.y * hw;
    leftEdge.push({ x: lx, y: ly });
    rightEdge.unshift({ x: rx, y: ry });
    ridge.push({ x: p.x + n.x * hw * 0.24, y: p.y + n.y * hw * 0.24 });
    rMinX = Math.min(rMinX, lx, rx);
    rMinY = Math.min(rMinY, ly, ry);
    rMaxX = Math.max(rMaxX, lx, rx);
    rMaxY = Math.max(rMaxY, ly, ry);
  }

  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = "#5c3c16";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(P0.x + 1.5, P0.y + 1);
  ctx.bezierCurveTo(P1.x + 2, P1.y, P2.x + 2, P2.y, P3.x + 1, P3.y);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(leftEdge[0].x, leftEdge[0].y);
  for (let i = 1; i < leftEdge.length; i++) {
    ctx.lineTo(leftEdge[i].x, leftEdge[i].y);
  }
  for (let i = 0; i < rightEdge.length; i++) {
    ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = makeObjectBoxGradient(
    ctx,
    rMinX,
    rMinY,
    rMaxX,
    rMaxY,
    0,
    0,
    1,
    0,
    RACHIS_GRAD
  );
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = "#fff7dc";
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ridge[0].x, ridge[0].y);
  for (let i = 1; i < ridge.length; i++) {
    ctx.lineTo(ridge[i].x, ridge[i].y);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1;
  const qx = P0.x - 1;
  const qy = P0.y - 4;
  ctx.translate(qx, qy);
  ctx.rotate((-30 * Math.PI) / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = makeObjectBoxGradient(
    ctx,
    -2.2,
    -5.2,
    2.2,
    5.2,
    0,
    0,
    1,
    1,
    QUILL_TIP_GRAD
  );
  ctx.fill();
  ctx.restore();
}

function createFeatherSprite(scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(FEATHER_BOX.w * scale));
  canvas.height = Math.max(1, Math.round(FEATHER_BOX.h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.translate(-FEATHER_BOX.x, -FEATHER_BOX.y);
  drawBaseFeather(ctx, 2026);
  return canvas;
}

function createShadowedFeatherSprite(
  base: HTMLCanvasElement,
  scale: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = base.width;
  canvas.height = base.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.save();
  ctx.shadowColor = "rgba(139, 98, 38, 0.14)";
  ctx.shadowBlur = 10 * scale;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4 * scale;
  ctx.drawImage(base, 0, 0);
  ctx.restore();
  return canvas;
}

export interface RoyalIntroFeatherCanvasRefs {
  v1Left: HTMLCanvasElement | null;
  v1Right: HTMLCanvasElement | null;
  v2Top: HTMLCanvasElement | null;
  v2Bottom: HTMLCanvasElement | null;
}

/**
 * Generates the procedural feather once at an optimal DPR-capped scale and
 * stamps it onto all four framing canvases. Returns a lightweight PNG data URL
 * of the shadowless feather for the two small inline logo crest feathers.
 */
export function renderRoyalIntroFeathers(
  refs: RoyalIntroFeatherCanvasRefs,
  stageWidth: number
): string {
  const logicalToCss = stageWidth > 0 ? stageWidth / 1200 : 1;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(1.75, Math.max(0.75, logicalToCss * dpr));

  const baseSprite = createFeatherSprite(scale);
  const shadowSprite = createShadowedFeatherSprite(baseSprite, scale);

  // V1 left & right vertical feathers (identical upright orientation; mirrored via CSS on right)
  for (const canvas of [refs.v1Left, refs.v1Right]) {
    if (!canvas) continue;
    canvas.width = shadowSprite.width;
    canvas.height = shadowSprite.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(shadowSprite, 0, 0);
  }

  // V2 top horizontal feather pre-transformed into V2_STAGE_BOX:
  // matches translate(895, -44) scale(0.90, 0.64) rotate(90)
  // Shadow is applied in stage space so it falls straight downward (dy = +4).
  if (refs.v2Top) {
    const canvas = refs.v2Top;
    canvas.width = Math.max(1, Math.round(V2_STAGE_BOX.w * scale));
    canvas.height = Math.max(1, Math.round(V2_STAGE_BOX.h * scale));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.shadowColor = "rgba(139, 98, 38, 0.14)";
      ctx.shadowBlur = 10 * scale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4 * scale;
      ctx.scale(scale, scale);
      ctx.translate(-V2_STAGE_BOX.x, -V2_STAGE_BOX.y);
      ctx.translate(895, -44);
      ctx.scale(0.9, 0.64);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(
        baseSprite,
        FEATHER_BOX.x,
        FEATHER_BOX.y,
        FEATHER_BOX.w,
        FEATHER_BOX.h
      );
      ctx.restore();
    }
  }

  // V2 bottom horizontal feather mirrors V2 top vertically in stage space
  // while keeping the soft drop shadow directed downward (dy = +4).
  if (refs.v2Bottom && refs.v2Top) {
    const canvas = refs.v2Bottom;
    canvas.width = refs.v2Top.width;
    canvas.height = refs.v2Top.height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.shadowColor = "rgba(139, 98, 38, 0.14)";
      ctx.shadowBlur = 10 * scale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4 * scale;
      ctx.scale(scale, scale);
      ctx.translate(-V2_STAGE_BOX.x, -(675 - (V2_STAGE_BOX.y + V2_STAGE_BOX.h)));
      ctx.translate(0, 675);
      ctx.scale(1, -1);
      ctx.translate(895, -44);
      ctx.scale(0.9, 0.64);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(
        baseSprite,
        FEATHER_BOX.x,
        FEATHER_BOX.y,
        FEATHER_BOX.w,
        FEATHER_BOX.h
      );
      ctx.restore();
    }
  }

  // Compact shadowless sprite for the two small inline logo feathers
  const logoScale = 0.65;
  const logoCanvas = document.createElement("canvas");
  logoCanvas.width = Math.max(1, Math.round(FEATHER_BOX.w * logoScale));
  logoCanvas.height = Math.max(1, Math.round(FEATHER_BOX.h * logoScale));
  const lctx = logoCanvas.getContext("2d");
  if (lctx) {
    lctx.drawImage(baseSprite, 0, 0, logoCanvas.width, logoCanvas.height);
  }
  return logoCanvas.toDataURL("image/png");
}
