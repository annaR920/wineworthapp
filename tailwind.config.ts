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
          900: "#722f37",
          950: "#43121a",
        },
        peach: {
          50: "#FFF5F0",
          100: "#FFE8DD",
          200: "#FFD0B8",
          300: "#FFB494",
          400: "#FBAB7E", // Primary brand
          500: "#F4935E",
          600: "#E07A45",
          700: "#C46335",
          800: "#A34D28",
          900: "#843D1F",
        },
        coral: {
          50: "#FFF0F0",
          100: "#FFE0E0",
          200: "#FFC5C2",
          300: "#FFA09B",
          400: "#F07068", // Primary action
          500: "#E05A52",
          600: "#C94640",
          700: "#AB3533",
          800: "#8E2B29",
          900: "#742524",
        },
        canvas: "#FFF8F5",
      },
    },
  },
  plugins: [],
};

export default config;
