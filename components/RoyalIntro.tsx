"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  clearRoyalIntroPendingAttr,
  markRoyalIntroCompleted,
  shouldPlayRoyalIntro,
} from "@/lib/intro";
import {
  FEATHER_BOX,
  renderRoyalIntroFeathers,
} from "@/lib/royal-intro-feather";
import { populateRoyalIntroCurtainSvg } from "@/lib/royal-intro-svg";
import styles from "@/components/RoyalIntro.module.css";

declare global {
  interface Window {
    __rlIntroMounted?: boolean;
    __rlIntroFailsafeTimer?: number;
  }
}

export type RoyalIntroHostPhase = "idle" | "active" | "revealing";

interface RoyalIntroProps {
  onPhaseChange?: (phase: RoyalIntroHostPhase) => void;
  onIntroComplete?: () => void;
}

const IS_DEV = process.env.NODE_ENV !== "production";
const EXIT_CLEANUP_MS = 780;
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Homepage-only royal feather & velvet curtain intro ported from royal-intro-test.html.
 * - Initial SSR render is null to avoid hydration mismatches.
 * - A synchronous inline boot script in app/page.tsx sets html[data-rl-intro="pending"]
 *   before first paint when playback is due, matching this overlay's radial backdrop.
 * - Procedural feather artwork is rasterized once onto a cached Canvas 2D sprite
 *   (with its soft drop shadow baked in) and revealed via GPU-composited CSS clip-path
 *   and transforms—eliminating ~2,352 SVG <path> nodes and per-frame feDropShadow blurs.
 * - Plays on every homepage load in development; once per browser in production
 *   using a versioned localStorage completion flag (independent of auth/account state).
 * - Returning production visitors never receive data-rl-intro="pending", so the
 *   homepage paints immediately with zero blank flash.
 * - Silent (no autoplay audio), skippable (button + Escape), and respects reduced motion.
 */
export function RoyalIntro({
  onPhaseChange,
  onIntroComplete,
}: RoyalIntroProps) {
  const [phase, setPhase] = useState<"hidden" | "playing" | "fading">("hidden");
  const [showV1, setShowV1] = useState(false);
  const [showV2, setShowV2] = useState(false);
  const [showCurtain, setShowCurtain] = useState(false);
  const [openCurtain, setOpenCurtain] = useState(false);
  const [revealLogo, setRevealLogo] = useState(false);

  const timersRef = useRef<number[]>([]);
  const rafsRef = useRef<number[]>([]);
  const fadeTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const stageInnerRef = useRef<HTMLDivElement>(null);

  const v1CanvasLeftRef = useRef<HTMLCanvasElement>(null);
  const v1CanvasRightRef = useRef<HTMLCanvasElement>(null);
  const v2CanvasTopRef = useRef<HTMLCanvasElement>(null);
  const v2CanvasBottomRef = useRef<HTMLCanvasElement>(null);
  const logoFeatherLeftImgRef = useRef<SVGImageElement>(null);
  const logoFeatherRightImgRef = useRef<SVGImageElement>(null);

  const valanceGroupRef = useRef<SVGGElement>(null);
  const v4ClosedLeftRef = useRef<SVGGElement>(null);
  const v4ClosedRightRef = useRef<SVGGElement>(null);
  const v4CordLeftRef = useRef<SVGGElement>(null);
  const v4CordRightRef = useRef<SVGGElement>(null);
  const v3DrapeLeftRef = useRef<SVGGElement>(null);
  const v3DrapeRightRef = useRef<SVGGElement>(null);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    rafsRef.current.forEach((id) => window.cancelAnimationFrame(id));
    timersRef.current = [];
    rafsRef.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) {
      return;
    }
    completedRef.current = true;
    clearScheduled();

    if (!IS_DEV) {
      markRoyalIntroCompleted(window.localStorage);
    }

    // Clear the pre-paint backdrop right as the coordinated cross-fade begins
    // so the real homepage emerges smoothly underneath with no double-opaque pop.
    clearRoyalIntroPendingAttr();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      document.body.style.overflow = "";
      onPhaseChange?.("idle");
      onIntroComplete?.();
      setPhase("hidden");
      return;
    }

    // Keep body scroll locked until the cross-fade finishes so the desktop
    // scrollbar never pops in mid-reveal and shifts the homepage horizontally.
    onPhaseChange?.("revealing");
    setPhase("fading");
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      document.body.style.overflow = "";
      onPhaseChange?.("idle");
      onIntroComplete?.();
      setPhase("hidden");
    }, EXIT_CLEANUP_MS);
  }, [clearScheduled, onPhaseChange, onIntroComplete]);

  // Decide synchronously before paint on the client so SSR HTML matches while
  // both hard loads (backed by the inline boot script) and client-side returns
  // to "/" in dev show zero homepage flash.
  useIsomorphicLayoutEffect(() => {
    if (shouldPlayRoyalIntro(IS_DEV, window.localStorage)) {
      window.__rlIntroMounted = true;
      if (typeof window.__rlIntroFailsafeTimer === "number") {
        window.clearTimeout(window.__rlIntroFailsafeTimer);
        window.__rlIntroFailsafeTimer = undefined;
      }
      completedRef.current = false;
      setPhase("playing");
    } else {
      clearRoyalIntroPendingAttr();
      onIntroComplete?.();
    }

    return () => {
      clearRoyalIntroPendingAttr();
      document.body.style.overflow = "";
      onPhaseChange?.("idle");
      delete window.__rlIntroMounted;
      if (typeof window.__rlIntroFailsafeTimer === "number") {
        window.clearTimeout(window.__rlIntroFailsafeTimer);
        window.__rlIntroFailsafeTimer = undefined;
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [onPhaseChange, onIntroComplete]);

  // Populate cached feather canvases + curtain SVG synchronously before first
  // intro frame so Beat 1 starts immediately without main-thread stutter.
  useIsomorphicLayoutEffect(() => {
    if (phase !== "playing") {
      return;
    }

    document.body.style.overflow = "hidden";
    onPhaseChange?.("active");
    skipBtnRef.current?.focus({ preventScroll: true });

    const stageWidth =
      stageInnerRef.current?.getBoundingClientRect().width ?? 1200;

    const logoFeatherDataUrl = renderRoyalIntroFeathers(
      {
        v1Left: v1CanvasLeftRef.current,
        v1Right: v1CanvasRightRef.current,
        v2Top: v2CanvasTopRef.current,
        v2Bottom: v2CanvasBottomRef.current,
      },
      stageWidth
    );

    // Assign both inline crest feathers directly via DOM to avoid extra renders.
    logoFeatherLeftImgRef.current?.setAttribute("href", logoFeatherDataUrl);
    logoFeatherRightImgRef.current?.setAttribute("href", logoFeatherDataUrl);

    populateRoyalIntroCurtainSvg({
      valanceGroup: valanceGroupRef.current,
      v4ClosedLeft: v4ClosedLeftRef.current,
      v4ClosedRight: v4ClosedRightRef.current,
      v4CordLeft: v4CordLeftRef.current,
      v4CordRight: v4CordRightRef.current,
      v3DrapeLeft: v3DrapeLeftRef.current,
      v3DrapeRight: v3DrapeRightRef.current,
    });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      // Show a brief, motionless reveal frame before unlocking the homepage.
      setShowV1(true);
      setShowV2(true);
      setShowCurtain(true);
      setOpenCurtain(true);
      setRevealLogo(true);
      timersRef.current.push(window.setTimeout(finishIntro, 250));
    } else {
      // Double rAF guarantees the initial clipped frame commits before Beat 1
      // begins its GPU-composited clip-path transition.
      const raf1 = window.requestAnimationFrame(() => {
        const raf2 = window.requestAnimationFrame(() => {
          setShowV1(true);
        });
        rafsRef.current.push(raf2);
      });
      rafsRef.current.push(raf1);

      // Beat 2 (0.36s -> 1.14s): Top & bottom horizontal gold feathers sweep left -> right
      timersRef.current.push(window.setTimeout(() => setShowV2(true), 360));

      // Beat 3 (0.86s -> 1.54s): Closed royal gold curtain glides into center frame
      timersRef.current.push(
        window.setTimeout(() => setShowCurtain(true), 860)
      );

      // Beat 4 (1.50s -> 2.32s): Curtain parts open & inline RL crest reveals
      timersRef.current.push(
        window.setTimeout(() => {
          setOpenCurtain(true);
          setRevealLogo(true);
        }, 1500)
      );

      // Beat 5 (2.75s -> 3.30s): Smooth GPU opacity fade-out into homepage
      timersRef.current.push(window.setTimeout(finishIntro, 2750));
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        finishIntro();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearScheduled();
    };
  }, [phase, finishIntro, clearScheduled, onPhaseChange]);

  if (phase === "hidden") {
    return null;
  }

  const rootClasses = [
    styles.intro,
    showV1 ? styles.showV1 : "",
    showV2 ? styles.showV2 : "",
    showCurtain ? styles.showCurtain : "",
    openCurtain ? styles.openCurtain : "",
    revealLogo ? styles.revealLogo : "",
    phase === "fading" ? styles.done : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClasses}
      role="dialog"
      aria-modal="true"
      aria-label="Royal Lawrence Veterinary Clinic intro"
    >
      <button
        ref={skipBtnRef}
        type="button"
        onClick={finishIntro}
        className={styles.skipBtn}
        aria-label="Skip intro"
      >
        Skip
      </button>

      <div className={styles.stage}>
        <div ref={stageInnerRef} className={styles.stageInner}>
          {/* Layer 1: Ambient golden sparkles & floating motes */}
          <svg
            className={`${styles.royalStage} ${styles.ambientSvg}`}
            viewBox="0 0 1200 675"
            width="1200"
            height="675"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="rlIntroSparkleGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff1b8" />
                <stop offset="55%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#9a7b1c" />
              </linearGradient>
            </defs>

            <g fill="url(#rlIntroSparkleGold)">
              <path
                className={styles.sparkle}
                d="M278 190 Q280 202 292 204 Q280 206 278 218 Q276 206 264 204 Q276 202 278 190 Z"
              />
              <path
                className={`${styles.sparkle} ${styles.s2}`}
                d="M926 176 Q928 190 942 192 Q928 194 926 208 Q924 194 910 192 Q924 190 926 176 Z"
              />
              <path
                className={`${styles.sparkle} ${styles.s3}`}
                d="M258 470 Q259.5 480 270 481.5 Q259.5 483 258 493 Q256.5 483 246 481.5 Q256.5 480 258 470 Z"
              />
              <path
                className={`${styles.sparkle} ${styles.s4}`}
                d="M944 468 Q946 480 958 482 Q946 484 944 496 Q942 484 930 482 Q942 480 944 468 Z"
              />
              <path
                className={`${styles.sparkle} ${styles.s5}`}
                d="M600 94 Q601.5 103 610 104.5 Q601.5 106 600 115 Q598.5 106 590 104.5 Q598.5 103 600 94 Z"
              />
              <path
                className={`${styles.sparkle} ${styles.s6}`}
                d="M600 572 Q601.5 581 610 582.5 Q601.5 584 600 593 Q598.5 584 590 582.5 Q598.5 581 600 572 Z"
              />
            </g>

            <g fill="#d4af37">
              <circle className={styles.mote} cx="290" cy="340" r="3" opacity="0.55" />
              <circle
                className={`${styles.mote} ${styles.m2}`}
                cx="912"
                cy="316"
                r="3.5"
                opacity="0.5"
              />
              <circle
                className={`${styles.mote} ${styles.m3}`}
                cx="242"
                cy="296"
                r="2.4"
                opacity="0.45"
              />
              <circle className={styles.mote} cx="956" cy="378" r="2.6" opacity="0.5" />
            </g>
          </svg>

          {/* Layer 2: Beat 1 — Left & right vertical gold feathers (GPU clip-path) */}
          <div className={styles.v1Clip} aria-hidden="true">
            <div className={styles.v1SwayL}>
              <canvas ref={v1CanvasLeftRef} className={styles.featherCanvas} />
            </div>
            <div className={styles.v1SwayR}>
              <canvas
                ref={v1CanvasRightRef}
                className={styles.featherCanvasMirrorX}
              />
            </div>
          </div>

          {/* Layer 3: Beat 2 — Top & bottom horizontal gold feathers (GPU clip-path) */}
          <div className={styles.v2Clip} aria-hidden="true">
            <div className={styles.v2SwayT}>
              <canvas ref={v2CanvasTopRef} className={styles.featherCanvas} />
            </div>
            <div className={styles.v2SwayB}>
              <canvas ref={v2CanvasBottomRef} className={styles.featherCanvas} />
            </div>
          </div>

          {/* Layer 4: Beats 3 & 4 — Curtain stage & inline RL crest */}
          <svg
            className={`${styles.royalStage} ${styles.curtainSvg}`}
            viewBox="0 0 1200 675"
            width="1200"
            height="675"
            role="img"
            aria-label="Royal gold feathers frame the edges while golden velvet curtains open to reveal the Royal Lawrence Veterinary Clinic crest"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="rlIntroRodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5916" />
                <stop offset="22%" stopColor="#fff0bc" />
                <stop offset="46%" stopColor="#d89e34" />
                <stop offset="76%" stopColor="#7c4b0e" />
                <stop offset="100%" stopColor="#a8701d" />
              </linearGradient>
              <radialGradient id="rlIntroFinialGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fff4cb" />
                <stop offset="38%" stopColor="#e3ad40" />
                <stop offset="78%" stopColor="#965d10" />
                <stop offset="100%" stopColor="#5a3406" />
              </radialGradient>
              <linearGradient id="rlIntroPleatGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7c4909" />
                <stop offset="18%" stopColor="#c38219" />
                <stop offset="44%" stopColor="#f7d373" />
                <stop offset="62%" stopColor="#e8ac38" />
                <stop offset="86%" stopColor="#9e6210" />
                <stop offset="100%" stopColor="#693b06" />
              </linearGradient>
              <linearGradient id="rlIntroPleatGradDeep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#613605" />
                <stop offset="24%" stopColor="#b47514" />
                <stop offset="50%" stopColor="#ecc055" />
                <stop offset="78%" stopColor="#8e540b" />
                <stop offset="100%" stopColor="#532d04" />
              </linearGradient>
              <linearGradient id="rlIntroValanceTopShadow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4e2903" stopOpacity="0.65" />
                <stop offset="28%" stopColor="#4e2903" stopOpacity="0.18" />
                <stop offset="76%" stopColor="#fff0b8" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#6c3d07" stopOpacity="0.38" />
              </linearGradient>
              <linearGradient id="rlIntroDrapeTopShadow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3c2002" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#3c2002" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="rlIntroDrapeBotShadow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5a3305" stopOpacity="0" />
                <stop offset="100%" stopColor="#5a3305" stopOpacity="0.28" />
              </linearGradient>
              <linearGradient id="rlIntroTasselGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7c4f13" />
                <stop offset="35%" stopColor="#e5bc64" />
                <stop offset="55%" stopColor="#fae4a2" />
                <stop offset="85%" stopColor="#9e6d20" />
                <stop offset="100%" stopColor="#663e0b" />
              </linearGradient>
              <radialGradient id="rlIntroFloorShadowWide" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#8c5a18" stopOpacity="0.24" />
                <stop offset="68%" stopColor="#8c5a18" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#8c5a18" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="rlIntroStageSpotlight" cx="50%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#fffdf8" />
                <stop offset="58%" stopColor="#faf5e8" />
                <stop offset="100%" stopColor="#efe3c6" />
              </radialGradient>

              <clipPath id="rlIntroCurtainClip">
                <rect x="256" y="148" width="688" height="500" />
              </clipPath>
            </defs>

            <g className={styles.curtainStage}>
              <g transform="translate(120, 106) scale(0.80, 0.71)">
                <rect
                  x="266"
                  y="152"
                  width="668"
                  height="464"
                  fill="url(#rlIntroStageSpotlight)"
                />
                <ellipse
                  cx="600"
                  cy="618"
                  rx="368"
                  ry="15"
                  fill="url(#rlIntroFloorShadowWide)"
                />

                <g className={styles.royalLogoReveal}>
                  <g transform="translate(412, 210) scale(1.25)">
                    <g className={styles.logoFeatherL}>
                      <g transform="translate(138, 256) rotate(-29) scale(0.34) translate(-268, -638)">
                        <image
                          ref={logoFeatherLeftImgRef}
                          x={FEATHER_BOX.x}
                          y={FEATHER_BOX.y}
                          width={FEATHER_BOX.w}
                          height={FEATHER_BOX.h}
                        />
                      </g>
                    </g>
                    <g className={styles.logoFeatherR}>
                      <g transform="translate(300, 0) scale(-1, 1)">
                        <g transform="translate(138, 256) rotate(-29) scale(0.34) translate(-268, -638)">
                          <image
                            ref={logoFeatherRightImgRef}
                            x={FEATHER_BOX.x}
                            y={FEATHER_BOX.y}
                            width={FEATHER_BOX.w}
                            height={FEATHER_BOX.h}
                          />
                        </g>
                      </g>
                    </g>

                    <path
                      className={styles.logoShieldFill}
                      d="M150 14 235 45v70c0 55-35 92-85 111-50-19-85-56-85-111V45l85-31Z"
                      fill="#0B1D51"
                    />
                    <path
                      className={styles.logoShieldDraw}
                      d="M150 14 235 45v70c0 55-35 92-85 111-50-19-85-56-85-111V45l85-31Z"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="5.5"
                      strokeLinejoin="round"
                    />

                    <g className={styles.logoInnerDetails}>
                      <path
                        d="M150 31 220 56v59c0 43-26 73-70 91-44-18-70-48-70-91V56l70-25Z"
                        fill="none"
                        stroke="#D4AF37"
                        strokeOpacity=".62"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M150 55v24m-12-12h24"
                        fill="none"
                        stroke="#D4AF37"
                        strokeWidth="5.2"
                        strokeLinecap="round"
                      />
                      <text
                        x="150"
                        y="160"
                        textAnchor="middle"
                        fill="#FAF8F5"
                        fontFamily="Georgia, 'Times New Roman', serif"
                        fontSize="72"
                        fontWeight="500"
                        letterSpacing="-3"
                      >
                        RL
                      </text>
                      <path d="M112 179h76" stroke="#D4AF37" strokeWidth="2" />
                      <path
                        d="M137 192c4 7 8 10 13 13 5-3 9-6 13-13"
                        fill="none"
                        stroke="#FAF8F5"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                </g>

                <g clipPath="url(#rlIntroCurtainClip)">
                  <g className={styles.v3LeftWrap}>
                    <g ref={v3DrapeLeftRef} />
                  </g>
                  <g className={styles.v3RightWrap}>
                    <g transform="translate(1200, 0) scale(-1, 1)">
                      <g ref={v3DrapeRightRef} />
                    </g>
                  </g>

                  <g className={styles.v4LeftWrap}>
                    <g ref={v4ClosedLeftRef} />
                  </g>
                  <g className={styles.v4RightWrap}>
                    <g transform="translate(1200, 0) scale(-1, 1)">
                      <g ref={v4ClosedRightRef} />
                    </g>
                  </g>
                  <line
                    className={styles.v4Seam}
                    x1="600"
                    y1="154"
                    x2="600"
                    y2="615"
                    stroke="#472604"
                    strokeWidth="2.4"
                    opacity="0.58"
                  />
                </g>

                <g className={styles.v4Cords}>
                  <g ref={v4CordLeftRef} />
                  <g ref={v4CordRightRef} />
                </g>

                <g ref={valanceGroupRef} />

                <g>
                  <rect
                    x="248"
                    y="62"
                    width="704"
                    height="14"
                    rx="4"
                    fill="url(#rlIntroRodGrad)"
                  />
                  <line
                    x1="252"
                    y1="65.5"
                    x2="948"
                    y2="65.5"
                    stroke="#fff7d8"
                    strokeWidth="1.3"
                    opacity="0.72"
                  />
                  <g transform="translate(248, 69)">
                    <rect
                      x="-4"
                      y="-9"
                      width="6"
                      height="18"
                      rx="2"
                      fill="url(#rlIntroRodGrad)"
                    />
                    <ellipse
                      cx="-10"
                      cy="0"
                      rx="8"
                      ry="7.5"
                      fill="url(#rlIntroFinialGrad)"
                    />
                    <ellipse
                      cx="-19"
                      cy="0"
                      rx="4.5"
                      ry="4"
                      fill="url(#rlIntroFinialGrad)"
                    />
                    <circle cx="-24" cy="0" r="2.2" fill="url(#rlIntroFinialGrad)" />
                  </g>
                  <g transform="translate(952, 69) scale(-1, 1)">
                    <rect
                      x="-4"
                      y="-9"
                      width="6"
                      height="18"
                      rx="2"
                      fill="url(#rlIntroRodGrad)"
                    />
                    <ellipse
                      cx="-10"
                      cy="0"
                      rx="8"
                      ry="7.5"
                      fill="url(#rlIntroFinialGrad)"
                    />
                    <ellipse
                      cx="-19"
                      cy="0"
                      rx="4.5"
                      ry="4"
                      fill="url(#rlIntroFinialGrad)"
                    />
                    <circle cx="-24" cy="0" r="2.2" fill="url(#rlIntroFinialGrad)" />
                  </g>
                </g>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
