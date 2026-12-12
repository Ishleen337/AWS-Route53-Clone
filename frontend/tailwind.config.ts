import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aws: {
          navy: "#0f1b2a",
          header: "#161e2d",
          orange: "#ec7211",
          orangeHover: "#eb5f07",
          blue: "#0972d3",
          blueHover: "#033160",
          blueLight: "#539fe5",
          border: "#d5dbdb",
          borderDark: "#414d5c",
          bg: "#f2f3f3",
          bgDark: "#0f1b2a",
          surface: "#ffffff",
          surfaceDark: "#192534",
        },
      },
      fontFamily: {
        sans: [
          '"Amazon Ember"',
          '"Helvetica Neue"',
          "Roboto",
          "Arial",
          "sans-serif",
        ],
        mono: [
          '"Monaco"',
          '"Menlo"',
          '"Ubuntu Mono"',
          '"Consolas"',
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
