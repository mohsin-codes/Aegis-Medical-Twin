import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#06111f",
        panel: "rgba(14, 28, 47, 0.68)",
        stroke: "rgba(125, 211, 252, 0.18)",
      },
      boxShadow: {
        glow: "0 0 48px rgba(14, 165, 233, 0.22)",
        panel: "0 24px 80px rgba(0, 0, 0, 0.35)",
      },
      animation: {
        float: "float 7s ease-in-out infinite",
        "pulse-soft": "pulseSoft 2.6s ease-in-out infinite",
        "slide-up": "slideUp 0.55s ease-out both",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.78", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.03)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
