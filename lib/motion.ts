export const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SECTION_VIEWPORT = {
  once: true,
  amount: 0.28,
  margin: "0px 0px -80px 0px",
} as const;

export const SECTION_VIEWPORT_TALL = {
  once: true,
  amount: 0.14,
  margin: "0px 0px -80px 0px",
} as const;

export function makeSlideFromRight(delay = 0.15, duration = 0.85) {
  return {
    hidden: { opacity: 0, x: 24 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration, delay, ease: EASE_SMOOTH },
    },
  };
}

export function makeSlideFromBottom(delay = 0.42, duration = 0.85) {
  return {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration, delay, ease: EASE_SMOOTH },
    },
  };
}
