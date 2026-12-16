/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        civic: {
          deep: "#134E4A",
          primary: "#0F766E",
          accent: "#0D9488",
          canvas: "#F4F7F9",
          darkCanvas: "#0B1220",
          darkCard: "#111A2E",
        },
      },
    },
  },
  plugins: [],
};
