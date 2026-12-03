import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: [
          "var(--font-plus-jakarta)",
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
      },
      colors: {
        farm: {
          forest: "#123524",
          deep: "#0D2818",
          emerald: "#1F5E3B",
          sage: "#4A8B64",
          cream: "#FAF9F5",
          mist: "#EEF4F0",
          border: "#E3E8E4",
          charcoal: "#18201C",
          slate: "#5A6860",
          terracotta: "#C84B31",
          terracottaTint: "#FDF2EF",
          turmeric: "#D98A2B",
        },
      },
      boxShadow: {
        editorial: "0 12px 32px -12px rgba(18, 53, 36, 0.08)",
        "hero-card": "0 24px 60px -18px rgba(13, 40, 24, 0.45)",
        xs: "0 1px 2px 0 rgba(18, 53, 36, 0.06)",
        "2xs": "0 1px 1px 0 rgba(18, 53, 36, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
