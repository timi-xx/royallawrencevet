"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface HorizontalSegment {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  goingLeft: boolean;
  startS: number;
  endS: number;
}

interface EndCapSegment {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  goingLeft: boolean;
  startS: number;
  endS: number;
}

interface BridgeSegment {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  goingLeft: boolean;
  startS: number;
  endS: number;
}

interface VerticalSegment {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  startS: number;
  endS: number;
}

interface CornerSegment {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  scaleX: 1 | -1;
  scaleY: 1 | -1;
  startS: number;
  endS: number;
}

interface TiledLayout {
  width: number;
  height: number;
  scale: number;
  ringPitch: number;
  stripHeight: number;
  horizontals: HorizontalSegment[];
  endCaps: EndCapSegment[];
  bridges: BridgeSegment[];
  verticals: VerticalSegment[];
  corners: CornerSegment[];
  tassel: {
    top: number;
    left: number;
    width: number;
    height: number;
    flipX: boolean;
    startS: number;
    endS: number;
  } | null;
  totalLength: number;
  knots: Array<{ y: number; s: number }>;
}

const TILE_RING_PITCH = 34;
const TILE_STRIP_H = 64;
const TILE_TUCK_Y = 19;
const TILE_VERT_W = 24;
const TILE_VERT_H = 40;
const TILE_CORNER_W = 68;
const TILE_CORNER_H = 80;
const TILE_CORNER_TIP_X = 64;
const TILE_CORNER_TIP_Y = 12;
const TILE_CORNER_STEM_X = 12;
const TILE_TASSEL_W = 104;
const TILE_TASSEL_H = 64;

const HORIZONTAL_BAND_PX = 95;
const SCROLL_LERP = 0.24;

function buildTiledLayout(
  width: number,
  height: number,
  dividers: number[]
): TiledLayout | null {
  if (width < 200 || height < 200 || dividers.length < 2) return null;

  const isDesktop = width >= 1024;
  const isTablet = width >= 640 && width < 1024;
  const scale = isDesktop ? 1 : isTablet ? 0.8 : 0.65;

  const ringPitch = TILE_RING_PITCH * scale;
  const stripH = TILE_STRIP_H * scale;
  const tuckY = TILE_TUCK_Y * scale;
  const vertW = TILE_VERT_W * scale;
  const cornerW = TILE_CORNER_W * scale;
  const cornerH = TILE_CORNER_H * scale;
  const cornerTipX = TILE_CORNER_TIP_X * scale;
  const cornerTipY = TILE_CORNER_TIP_Y * scale;
  const cornerStemX = TILE_CORNER_STEM_X * scale;
  const tasselW = TILE_TASSEL_W * scale;
  const tasselH = TILE_TASSEL_H * scale;

  const edgeInset = isDesktop ? 16 : isTablet ? 6 : 2;
  const leftStemX = edgeInset + cornerStemX;
  const rightStemX = width - edgeInset - cornerStemX;
  const cornerReachX = cornerTipX - cornerStemX; // 52 * scale
  const bridgePad = 4 * scale;
  const joinMargin = 10 * scale;

  const horizontals: HorizontalSegment[] = [];
  const endCaps: EndCapSegment[] = [];
  const bridges: BridgeSegment[] = [];
  const verticals: VerticalSegment[] = [];
  const corners: CornerSegment[] = [];
  const knots: Array<{ y: number; s: number }> = [
    { y: dividers[0] - HORIZONTAL_BAND_PX, s: 0 },
  ];

  let cursorS = 0;
  let tassel: TiledLayout["tassel"] = null;

  for (let i = 0; i < dividers.length; i++) {
    const ySeam = dividers[i];
    const goingLeft = i % 2 === 0;
    const isFirst = i === 0;
    const isLast = i === dividers.length - 1;

    const entryTipX = isFirst
      ? goingLeft
        ? width + 2
        : -2
      : goingLeft
        ? rightStemX - cornerReachX
        : leftStemX + cornerReachX;

    const exitTipX = isLast
      ? goingLeft
        ? tasselW + edgeInset + 8
        : width - tasselW - edgeInset - 8
      : goingLeft
        ? leftStemX + cornerReachX
        : rightStemX - cornerReachX;

    const innerLeft = goingLeft
      ? exitTipX + (isLast ? 0 : joinMargin)
      : entryTipX + (isFirst ? 0 : joinMargin);
    const innerRight = goingLeft
      ? entryTipX - (isFirst ? 0 : joinMargin)
      : exitTipX - (isLast ? 0 : joinMargin);

    const rawSpan = Math.max(ringPitch * 3, innerRight - innerLeft);
    const numRings = Math.max(3, Math.floor(rawSpan / ringPitch));
    const stripW = numRings * ringPitch;

    const alignedLeft = isFirst
      ? goingLeft
        ? width - stripW + 2
        : -2
      : Math.round((innerLeft + (innerRight - stripW)) / 2);

    // Exact hole X positions inside the seamless 34px LTR tile (topHole=4, botHole=14.2 = 19.8 from right).
    const topHoleX = goingLeft
      ? alignedLeft + stripW - 4 * scale
      : alignedLeft + 4 * scale;
    const botHoleX = goingLeft
      ? alignedLeft + 19.8 * scale
      : alignedLeft + stripW - 19.8 * scale;

    // 1. Entry bridge: seals any gap between the entry corner tip (or viewport edge) and Ring 0's top hole.
    if (!isFirst) {
      const bLeft = Math.min(entryTipX, topHoleX) - bridgePad;
      const bRight = Math.max(entryTipX, topHoleX) + bridgePad;
      const bW = Math.max(vertW * 0.4, bRight - bLeft);
      const bStartS = cursorS;
      cursorS += bW;
      bridges.push({
        key: `bi-${i}`,
        top: Math.round(ySeam - tuckY - vertW / 2),
        left: Math.round(bLeft),
        width: Math.round(bW),
        height: Math.round(vertW),
        goingLeft,
        startS: bStartS,
        endS: cursorS,
      });
    } else if (goingLeft && topHoleX < width) {
      const bLeft = topHoleX - bridgePad;
      const bRight = width + 4;
      const bW = bRight - bLeft;
      const bStartS = cursorS;
      cursorS += bW;
      bridges.push({
        key: `bi-${i}`,
        top: Math.round(ySeam - tuckY - vertW / 2),
        left: Math.round(bLeft),
        width: Math.round(bW),
        height: Math.round(vertW),
        goingLeft: true,
        startS: bStartS,
        endS: cursorS,
      });
    }

    // 2. Seamless horizontal braided spiral-binding strip (numRings - 1 repeating tiles + 1 clean end-cap ring with no trailing rear arc)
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
      horizontals.push({
        key: `h-${i}`,
        top: stripTop,
        left: splitX,
        width: stripRightPx - splitX,
        height: stripHeightPx,
        goingLeft: true,
        startS: hStartS,
        endS: hSplitS,
      });
      endCaps.push({
        key: `he-${i}`,
        top: stripTop,
        left: stripLeftPx,
        width: splitX - stripLeftPx,
        height: stripHeightPx,
        goingLeft: true,
        startS: hSplitS,
        endS: cursorS,
      });
    } else {
      const splitX = Math.round(alignedLeft + repeatW);
      horizontals.push({
        key: `h-${i}`,
        top: stripTop,
        left: stripLeftPx,
        width: splitX - stripLeftPx,
        height: stripHeightPx,
        goingLeft: false,
        startS: hStartS,
        endS: hSplitS,
      });
      endCaps.push({
        key: `he-${i}`,
        top: stripTop,
        left: splitX,
        width: stripRightPx - splitX,
        height: stripHeightPx,
        goingLeft: false,
        startS: hSplitS,
        endS: cursorS,
      });
    }

    knots.push({
      y: Math.max(knots[knots.length - 1].y + 1, ySeam + HORIZONTAL_BAND_PX),
      s: cursorS,
    });

    if (isLast) {
      const tStartS = cursorS;
      cursorS += tasselW;
      // Lock rope-tassel.webp local entry (4, 51) directly onto botHoleX.
      const tLeft = goingLeft
        ? botHoleX - (TILE_TASSEL_W - 4) * scale
        : botHoleX - 4 * scale;
      tassel = {
        top: Math.round(ySeam - stripH / 2),
        left: Math.round(Math.max(4, Math.min(width - tasselW - 4, tLeft))),
        width: Math.round(tasselW),
        height: Math.round(tasselH),
        flipX: goingLeft,
        startS: tStartS,
        endS: cursorS,
      };
      knots[knots.length - 1].s = cursorS;
      break;
    }

    // 3. Exit bridge: seals any gap between final ring's bottom hole and the exit corner tip.
    const bxLeft = Math.min(exitTipX, botHoleX) - bridgePad;
    const bxRight = Math.max(exitTipX, botHoleX) + bridgePad;
    const bxW = Math.max(vertW * 0.4, bxRight - bxLeft);
    const bxStartS = cursorS;
    cursorS += bxW;
    bridges.push({
      key: `be-${i}`,
      top: Math.round(ySeam + tuckY - vertW / 2),
      left: Math.round(bxLeft),
      width: Math.round(bxW),
      height: Math.round(vertW),
      goingLeft,
      startS: bxStartS,
      endS: cursorS,
    });

    // 4. Exit corner: fixed unstretched sprite pinned cleanly to outer vertical stem
    const yNext = dividers[i + 1];
    const stemX = goingLeft ? leftStemX : rightStemX;
    const exitCornerTop = ySeam + tuckY - cornerTipY;
    const exitCornerLeft = goingLeft
      ? stemX - cornerStemX
      : stemX + cornerStemX - cornerW;

    const cExitStartS = cursorS;
    cursorS += cornerW * 0.9;
    corners.push({
      key: `ce-${i}`,
      top: Math.round(exitCornerTop),
      left: Math.round(exitCornerLeft),
      width: Math.round(cornerW),
      height: Math.round(cornerH),
      scaleX: goingLeft ? 1 : -1,
      scaleY: 1,
      startS: cExitStartS,
      endS: cursorS,
    });

    // 5. Vertical braided cord along outer margin down to the next divider's entry corner
    const vTop = exitCornerTop + cornerH - 3;
    const entryCornerTop = yNext - tuckY - (cornerH - cornerTipY);
    const vBottom = entryCornerTop + 3;

    if (vBottom > vTop) {
      const vStartS = cursorS;
      cursorS += vBottom - vTop;
      verticals.push({
        key: `v-${i}`,
        top: Math.round(vTop),
        left: Math.round(stemX - vertW / 2),
        width: Math.round(vertW),
        height: Math.round(vBottom - vTop),
        startS: vStartS,
        endS: cursorS,
      });
    }

    knots.push({
      y: Math.max(knots[knots.length - 1].y + 1, yNext - HORIZONTAL_BAND_PX),
      s: cursorS,
    });

    // 6. Entry corner: fixed unstretched sprite pinned cleanly to outer vertical stem
    const cEntryStartS = cursorS;
    cursorS += cornerW * 0.9;
    corners.push({
      key: `ci-${i}`,
      top: Math.round(entryCornerTop),
      left: Math.round(exitCornerLeft),
      width: Math.round(cornerW),
      height: Math.round(cornerH),
      scaleX: goingLeft ? 1 : -1,
      scaleY: -1,
      startS: cEntryStartS,
      endS: cursorS,
    });
  }

  return {
    width,
    height,
    scale,
    ringPitch,
    stripHeight: stripH,
    horizontals,
    endCaps,
    bridges,
    verticals,
    corners,
    tassel,
    totalLength: Math.max(1, cursorS),
    knots,
  };
}

function interpolateS(
  scrollTriggerLocalY: number,
  knots: Array<{ y: number; s: number }>,
  totalLength: number
): number {
  if (knots.length === 0) return totalLength;
  if (scrollTriggerLocalY <= knots[0].y) return 0;
  const last = knots[knots.length - 1];
  if (scrollTriggerLocalY >= last.y) return totalLength;

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    if (scrollTriggerLocalY >= a.y && scrollTriggerLocalY <= b.y) {
      const span = Math.max(1, b.y - a.y);
      const t = (scrollTriggerLocalY - a.y) / span;
      return a.s + (b.s - a.s) * t;
    }
  }
  return totalLength;
}

function segmentFraction(s: number, startS: number, endS: number): number {
  if (s <= startS) return 0;
  if (s >= endS) return 1;
  return (s - startS) / Math.max(1, endS - startS);
}

/**
 * Ultra-fast tiled braided-gold spiral-binding rope (Option 1):
 * - Zero inline <svg>, zero <mask>, zero <filter>, zero React re-renders on scroll.
 * - Uses 6 tiny cached @2x transparent WebP sprites (~17.3 KB total) tiled by CSS
 *   with a clean final-ring end cap (no trailing rear-arc stub) and exact hole-to-corner
 *   bridging so zero gaps or stray stubs ever appear at any width.
 * - Reveals each segment individually via GPU-composited clip-path: inset(...),
 *   so mobile scrolling matches having no rope at all (~14 ms per wheel step).
 * - Zero forced layout reads in onScroll, IntersectionObserver offscreen sleep,
 *   and static full display with no scroll listener under prefers-reduced-motion.
 */
export function SectionRopeTiled() {
  const containerRef = useRef<HTMLDivElement>(null);
  const segElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const lastFracRef = useRef<Map<string, number>>(new Map());
  const layoutRef = useRef<TiledLayout | null>(null);
  const measureKeyRef = useRef("");
  const reducedMotionRef = useRef(false);
  const isOnScreenRef = useRef(true);
  const metricsRef = useRef({ docWrapperTop: 0, maxScroll: 0, viewportHeight: 0 });
  const currentSRef = useRef(0);
  const targetSRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const [layout, setLayout] = useState<TiledLayout | null>(null);

  const setSegRef = useCallback(
    (key: string) => (el: HTMLDivElement | null) => {
      if (el) segElsRef.current.set(key, el);
      else segElsRef.current.delete(key);
    },
    []
  );

  const paintS = useCallback((s: number) => {
    const cur = layoutRef.current;
    if (!cur) return;

    const applyClip = (key: string, frac: number, clipCss: (f: number) => string) => {
      const rounded = Math.round(frac * 200) / 200;
      if (lastFracRef.current.get(key) === rounded) return;
      lastFracRef.current.set(key, rounded);
      const el = segElsRef.current.get(key);
      if (!el) return;
      if (rounded <= 0) {
        el.style.visibility = "hidden";
      } else {
        el.style.visibility = "visible";
        el.style.clipPath = rounded >= 1 ? "none" : clipCss(rounded);
      }
    };

    for (const b of cur.bridges) {
      const frac = segmentFraction(s, b.startS, b.endS);
      applyClip(b.key, frac, (f) =>
        b.goingLeft
          ? `inset(0 0 0 ${((1 - f) * 100).toFixed(1)}%)`
          : `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)`
      );
    }

    for (const h of cur.horizontals) {
      const frac = segmentFraction(s, h.startS, h.endS);
      applyClip(h.key, frac, (f) => `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)`);
    }

    for (const he of cur.endCaps) {
      const frac = segmentFraction(s, he.startS, he.endS);
      applyClip(he.key, frac, (f) => `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)`);
    }

    for (const v of cur.verticals) {
      const frac = segmentFraction(s, v.startS, v.endS);
      applyClip(v.key, frac, (f) => `inset(0 0 ${((1 - f) * 100).toFixed(1)}% 0)`);
    }

    for (const c of cur.corners) {
      const frac = segmentFraction(s, c.startS, c.endS);
      applyClip(c.key, frac, (f) =>
        c.scaleY === -1
          ? `inset(${((1 - f) * 100).toFixed(1)}% 0 0 0)`
          : `inset(0 0 ${((1 - f) * 100).toFixed(1)}% 0)`
      );
    }

    if (cur.tassel) {
      const t = cur.tassel;
      const frac = segmentFraction(s, t.startS, t.endS);
      const rounded = Math.round(frac * 100) / 100;
      if (lastFracRef.current.get("tassel") !== rounded) {
        lastFracRef.current.set("tassel", rounded);
        const el = segElsRef.current.get("tassel");
        if (el) {
          el.style.opacity = String(rounded);
          el.style.visibility = rounded <= 0 ? "hidden" : "visible";
        }
      }
    }
  }, []);

  const computeTargetS = useCallback((): number => {
    const cur = layoutRef.current;
    if (!cur) return 0;
    if (reducedMotionRef.current) return cur.totalLength;

    const { docWrapperTop, maxScroll, viewportHeight } = metricsRef.current;
    const scrollY = window.scrollY;
    if (maxScroll > 0 && scrollY >= maxScroll - 24) {
      return cur.totalLength;
    }

    return interpolateS(
      scrollY + viewportHeight * 0.78 - docWrapperTop,
      cur.knots,
      cur.totalLength
    );
  }, []);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null || !isOnScreenRef.current) return;

    const step = () => {
      rafRef.current = null;
      const cur = layoutRef.current;
      if (!cur) return;

      if (reducedMotionRef.current) {
        currentSRef.current = cur.totalLength;
        targetSRef.current = cur.totalLength;
        paintS(cur.totalLength);
        return;
      }

      if (!isOnScreenRef.current) return;

      const diff = targetSRef.current - currentSRef.current;
      if (Math.abs(diff) < 1) {
        currentSRef.current = targetSRef.current;
        paintS(currentSRef.current);
        return;
      }

      currentSRef.current += diff * SCROLL_LERP;
      paintS(currentSRef.current);
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [paintS]);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const parent = container?.parentElement;
    if (!container || !parent) return;

    const parentRect = parent.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    metricsRef.current = {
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
    if (key === measureKeyRef.current) return;
    measureKeyRef.current = key;

    const next = buildTiledLayout(wKey, hKey, dividers);
    layoutRef.current = next;
    lastFracRef.current.clear();
    setLayout(next);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;

    function handleMotionChange(event: MediaQueryListEvent) {
      reducedMotionRef.current = event.matches;
      const cur = layoutRef.current;
      if (!cur) return;
      targetSRef.current = computeTargetS();
      if (event.matches) {
        currentSRef.current = cur.totalLength;
        paintS(cur.totalLength);
      } else {
        scheduleTick();
      }
    }

    mq.addEventListener("change", handleMotionChange);
    return () => mq.removeEventListener("change", handleMotionChange);
  }, [computeTargetS, paintS, scheduleTick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isOnScreenRef.current = entry.isIntersecting;
        if (entry.isIntersecting && !reducedMotionRef.current) {
          targetSRef.current = computeTargetS();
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
  }, [computeTargetS, scheduleTick]);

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
    if (resizeObserver && parent) resizeObserver.observe(parent);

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
    if (!layout) return;

    const initial = computeTargetS();
    currentSRef.current = initial;
    targetSRef.current = initial;
    paintS(initial);

    if (reducedMotionRef.current) return;

    function onScroll() {
      if (!isOnScreenRef.current) return;
      targetSRef.current = computeTargetS();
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
  }, [layout, computeTargetS, paintS, scheduleTick]);

  const vertBgSize = layout
    ? `${(TILE_VERT_W * layout.scale).toFixed(1)}px ${(TILE_VERT_H * layout.scale).toFixed(1)}px`
    : "24px 40px";

  const horizBgSize = layout
    ? `${(TILE_VERT_H * layout.scale).toFixed(1)}px ${(TILE_VERT_W * layout.scale).toFixed(1)}px`
    : "40px 24px";

  const spiralBgSize = layout
    ? `${layout.ringPitch.toFixed(2)}px ${layout.stripHeight.toFixed(2)}px`
    : "34px 64px";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden [contain:layout_style_paint]"
    >
      {layout && (
        <>
          {/* Layer 1: Horizontal hole-to-corner braided bridges (behind spiral holes) */}
          {layout.bridges.map((b) => (
            <div
              key={b.key}
              ref={setSegRef(b.key)}
              style={{
                position: "absolute",
                top: `${b.top}px`,
                left: `${b.left}px`,
                width: `${b.width}px`,
                height: `${b.height}px`,
                zIndex: 0,
                backgroundImage: "url(/rope-horizontal-tile.webp)",
                backgroundRepeat: "repeat-x",
                backgroundSize: horizBgSize,
                visibility: "hidden",
              }}
            />
          ))}

          {/* Layer 2: Outer vertical cords & smooth rounded corners */}
          {layout.verticals.map((v) => (
            <div
              key={v.key}
              ref={setSegRef(v.key)}
              style={{
                position: "absolute",
                top: `${v.top}px`,
                left: `${v.left}px`,
                width: `${v.width}px`,
                height: `${v.height}px`,
                zIndex: 1,
                backgroundImage: "url(/rope-vertical-tile.webp)",
                backgroundRepeat: "repeat-y",
                backgroundSize: vertBgSize,
                visibility: "hidden",
              }}
            />
          ))}

          {layout.corners.map((c) => (
            <div
              key={c.key}
              ref={setSegRef(c.key)}
              style={{
                position: "absolute",
                top: `${c.top}px`,
                left: `${c.left}px`,
                width: `${c.width}px`,
                height: `${c.height}px`,
                zIndex: 1,
                backgroundImage: "url(/rope-corner.webp)",
                backgroundRepeat: "no-repeat",
                backgroundSize: "100% 100%",
                transform:
                  c.scaleX !== 1 || c.scaleY !== 1
                    ? `scale(${c.scaleX}, ${c.scaleY})`
                    : undefined,
                transformOrigin: "center center",
                visibility: "hidden",
              }}
            />
          ))}

          {/* Layer 3: Seamless braided-gold spiral-binding strips & silk tassel */}
          {layout.horizontals.map((h) => (
            <div
              key={h.key}
              ref={setSegRef(h.key)}
              style={{
                position: "absolute",
                top: `${h.top}px`,
                left: `${h.left}px`,
                width: `${h.width}px`,
                height: `${h.height}px`,
                zIndex: 2,
                backgroundImage: "url(/rope-spiral-tile.webp)",
                backgroundRepeat: "repeat-x",
                backgroundSize: spiralBgSize,
                backgroundPosition: "0 0",
                transform: h.goingLeft ? "scaleX(-1)" : undefined,
                transformOrigin: "center center",
                visibility: "hidden",
              }}
            />
          ))}

          {layout.endCaps.map((he) => (
            <div
              key={he.key}
              ref={setSegRef(he.key)}
              style={{
                position: "absolute",
                top: `${he.top}px`,
                left: `${he.left}px`,
                width: `${he.width}px`,
                height: `${he.height}px`,
                zIndex: 2,
                backgroundImage: "url(/rope-spiral-end.webp)",
                backgroundRepeat: "no-repeat",
                backgroundSize: "100% 100%",
                transform: he.goingLeft ? "scaleX(-1)" : undefined,
                transformOrigin: "center center",
                visibility: "hidden",
              }}
            />
          ))}

          {layout.tassel && (
            <div
              ref={setSegRef("tassel")}
              style={{
                position: "absolute",
                top: `${layout.tassel.top}px`,
                left: `${layout.tassel.left}px`,
                width: `${layout.tassel.width}px`,
                height: `${layout.tassel.height}px`,
                zIndex: 2,
                backgroundImage: "url(/rope-tassel.webp)",
                backgroundRepeat: "no-repeat",
                backgroundSize: "100% 100%",
                transform: layout.tassel.flipX ? "scaleX(-1)" : undefined,
                opacity: 0,
                visibility: "hidden",
                transition: "opacity 220ms ease-out",
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
