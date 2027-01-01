---
description: Guidelines for building web intro animations (CSS, inline SVG, and 2D Canvas).
---

# Web Intro Animations

Whenever building or prototyping web intro animations:

1. **Prefer code over video:** Use pure HTML + CSS (for simple geometric shapes) or HTML5 2D `<canvas>` + vanilla JS (for curved blades, procedural masks, and rapid photo cycling) instead of video files or heavy animation libraries. Use inline `<svg>` + CSS for flat illustrated characters, crests, and botanical scenes.
2. **Required guardrails on every intro:**
   - Lock scroll (`overflow: hidden`) and set `inert` on `<main>` while the intro overlay is active.
   - Respect `@media (prefers-reduced-motion: reduce)` by skipping or shortening the animation cleanly.
   - Include a **Replay** button during preview/prototyping (and consider `sessionStorage` once-per-session gating for production).
3. **SVG envelope flap flips:** On inline `<svg>` envelopes, use a cross-browser two-stage `scaleY` flap flip (`transform-box: view-box` anchored at the hinge edge) rather than 3D `rotateX`, to avoid Safari rendering quirks.
4. **Reference frames before coding complex shapes:** Before coding complex mechanical or illustrated shapes (such as curved multi-blade camera apertures or custom character poses), ask for **2–3 visual reference frames** (e.g., *open*, *half-closed*, *closed*) or a live URL/clip so geometry and layering match accurately.
5. **Canvas aperture safety guards:** When drawing procedural `N`-blade shutters, use the analytical chord angle (`Math.PI / 2 + step / 2`) so closing to radius `0` never produces `NaN`/gaps, and keep `rOuter > rOpen` during `destination-out` iris-out reveals.
