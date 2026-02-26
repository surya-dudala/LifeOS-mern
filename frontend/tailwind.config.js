/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "lifeos-bg": "#020617",
        "lifeos-surface": "rgba(15,23,42,0.9)",
      },
      boxShadow: {
        "glass-strong": "0 24px 80px rgba(15,23,42,0.95)",
      },
      borderRadius: {
        "2xl": "1rem",
      },
    },
  },
  plugins: [],
};

