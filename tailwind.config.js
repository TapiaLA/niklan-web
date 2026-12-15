/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "surface-dim": "#131314",
        "on-surface": "#e5e2e3",
        "surface-variant": "#353436",
        "on-surface-variant": "#b9cacb",
        "primary-fixed": "#7df4ff",
        "primary": "#dbfcff",
        "primary-container": "#00f0ff",
        "on-primary-container": "#006970",
        "secondary-container": "#0050ee",
        "on-secondary-fixed": "#001550",
        "tertiary-container": "#ffd0ac",
        "tertiary-fixed": "#ffdcc2",
        "tertiary-fixed-dim": "#ffb77b",
        "outline": "#849495",
        "error": "#ffb4ab",
        "surface-container-low": "#1c1b1c",
        "surface-container-lowest": "#0e0e0f",
        "surface-container": "#201f20",
      },
      spacing: {
        "xs": "4px", "sm": "12px", "md": "24px", "lg": "48px", "xl": "80px",
        "grid-margin": "32px", "grid-gutter": "24px"
      },
      fontSize: {
        "h1": ["clamp(2.25rem, 5vw, 3.75rem)", { lineHeight: "1.1", fontWeight: "900", letterSpacing: "-0.025em" }],
        "h2": ["clamp(1.5rem, 3vw, 2.25rem)", { lineHeight: "1.2", fontWeight: "700", letterSpacing: "-0.015em" }],
        "h3": ["1.25rem", { lineHeight: "1.35", fontWeight: "700" }],
        "body-lg": ["1.125rem", { lineHeight: "1.65" }],
        "body-md": ["0.95rem", { lineHeight: "1.6" }],
        "label-caps": ["0.75rem", { lineHeight: "1rem", fontWeight: "600", letterSpacing: "0.08em" }],
      },
      fontFamily: {
        "inter": ["Inter", "sans-serif"],
        "h1": ["Inter", "sans-serif"],
        "label-caps": ["Inter", "sans-serif"],
        "h2": ["Inter", "sans-serif"],
        "h3": ["Inter", "sans-serif"],
        "body-md": ["Inter", "sans-serif"],
        "body-lg": ["Inter", "sans-serif"]
      }
    },
  },
  plugins: [],
}