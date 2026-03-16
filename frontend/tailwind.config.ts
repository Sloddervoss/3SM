import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 3SM Brand palette
        carbon:  { DEFAULT: "#0a0a0a", 50: "#f5f5f5", 100: "#141414", 200: "#1c1c1c", 300: "#242424", 400: "#2e2e2e", 500: "#3a3a3a" },
        stripe:  { DEFAULT: "#e8001c", light: "#ff1f38", dark: "#b0001a" },   // 3SM red accent
        chrome:  { DEFAULT: "#c0c0c0", dim: "#888888", bright: "#e8e8e8" },   // silver/chrome
        amber:   { DEFAULT: "#f59e0b", dim: "#92400e" },
        teal:    { DEFAULT: "#14b8a6" },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body:    ["var(--font-body)", "sans-serif"],
        mono:    ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        "carbon-noise":  "url('/noise.svg')",
        "stripe-glow":   "radial-gradient(ellipse at top, rgba(232,0,28,0.12) 0%, transparent 60%)",
        "grid-subtle":   "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
      },
      backgroundSize: {
        "grid-subtle": "40px 40px",
      },
      animation: {
        "fade-up":    "fadeUp 0.5s ease forwards",
        "fade-in":    "fadeIn 0.4s ease forwards",
        "scan-line":  "scanLine 3s linear infinite",
        "pulse-red":  "pulseRed 2s ease-in-out infinite",
        "number-tick": "numberTick 0.3s ease",
      },
      keyframes: {
        fadeUp:     { "0%": { opacity: "0", transform: "translateY(16px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        fadeIn:     { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        scanLine:   { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100vh)" } },
        pulseRed:   { "0%,100%": { boxShadow: "0 0 0 0 rgba(232,0,28,0)" }, "50%": { boxShadow: "0 0 20px 4px rgba(232,0,28,0.3)" } },
        numberTick: { "0%": { transform: "translateY(-4px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
      },
      boxShadow: {
        "stripe":   "0 0 24px rgba(232,0,28,0.25)",
        "chrome":   "0 1px 0 rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.04)",
        "card":     "0 0 0 1px rgba(255,255,255,0.06), 0 4px 24px rgba(0,0,0,0.6)",
        "card-hover": "0 0 0 1px rgba(232,0,28,0.3), 0 8px 32px rgba(0,0,0,0.8)",
      },
      transitionTimingFunction: {
        "racing": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
      },
    },
  },
  plugins: [],
};

export default config;
