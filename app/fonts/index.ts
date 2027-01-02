import localFont from "next/font/local";

// Fonts are stored in the repo instead of using next/font/google, which downloads
// them during every build and fails the deployment when Google is unreachable.
// The "-ext" faces hold characters outside basic Latin, including the naira sign.

const playfairDisplay = localFont({
  src: [
    { path: "./playfair-display-latin.woff2", weight: "500 700", style: "normal" },
    { path: "./playfair-display-italic-latin.woff2", weight: "500 700", style: "italic" },
  ],
  variable: "--font-playfair-display",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const playfairDisplayExt = localFont({
  src: [
    { path: "./playfair-display-latin-ext.woff2", weight: "500 700", style: "normal" },
    { path: "./playfair-display-italic-latin-ext.woff2", weight: "500 700", style: "italic" },
  ],
  variable: "--font-playfair-display-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

const dmSans = localFont({
  src: "./dm-sans-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-dm-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

const dmSansExt = localFont({
  src: "./dm-sans-latin-ext.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-dm-sans-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

const cinzel = localFont({
  src: "./cinzel-latin.woff2",
  weight: "600 700",
  style: "normal",
  variable: "--font-cinzel",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const fontVariables = [
  playfairDisplay,
  playfairDisplayExt,
  dmSans,
  dmSansExt,
  cinzel,
]
  .map((font) => font.variable)
  .join(" ");
