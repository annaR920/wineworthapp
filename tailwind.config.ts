import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        wine: {
          50: "#fdf2f3",
          100: "#fce7e9",
          200: "#f9d2d6",
          300: "#f4adb5",
          400: "#ec7f8d",
          500: "#e05368",
          600: "#cb3350",
          700: "#aa2641",
          800: "#8e223b",
          900: "#722f37", // Main wine accent
          950: "#43121a",
        },
      },
    },
  },
  plugins: [],
};

export default config;
