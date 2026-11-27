import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Literales, no var(): Tailwind v3 necesita el valor real para poder
      // aplicar opacidades (bg-ink-50/70). Deben coincidir con :root en globals.css.
      colors: {
        canvas: "#f7f8f9",
        surface: "#ffffff",
        ink: {
          50: "#f1f3f5",
          100: "#e7eaee",
          200: "#d7dbe1",
          300: "#b6bdc7",
          400: "#8a93a1",
          500: "#646e7d",
          600: "#4a5361",
          700: "#27303d",
          800: "#18222f",
          900: "#0e1622",
          950: "#080c14",
        },
        accent: {
          DEFAULT: "#a3e635",
          strong: "#8fd11f",
          ink: "#1b2a05",
        },
        // Estados de pedido: una familia por significado, todos por debajo de 65% de saturación
        state: {
          pending: "#c08a2e",
          received: "#4c7bb5",
          transit: "#2f8577",
          delivered: "#3e8e5a",
          incident: "#c0503f",
          cancelled: "#8a93a1",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      letterSpacing: {
        tightest: "-0.03em",
      },
      borderRadius: {
        sm: "3px",
        DEFAULT: "5px",
        md: "6px",
        lg: "8px",
        xl: "10px",
        "2xl": "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(14, 22, 34, 0.04)",
        raised: "0 1px 2px rgba(14, 22, 34, 0.05), 0 4px 12px -6px rgba(14, 22, 34, 0.12)",
        pop: "0 2px 6px rgba(8, 12, 20, 0.06), 0 18px 44px -12px rgba(8, 12, 20, 0.28)",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.2, 0.7, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
