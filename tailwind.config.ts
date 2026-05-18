import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"]
      },
      boxShadow: {
        ember: "0 0 18px rgba(244, 120, 60, 0.55)",
        arcane: "0 0 26px rgba(143, 97, 255, 0.55)"
      }
    }
  },
  plugins: []
};

export default config;
