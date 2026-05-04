/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      boxShadow: {
        luxury: "0 24px 80px rgba(15, 23, 42, 0.18)",
      },
      fontFamily: {
        display: ['"Playfair Display"', "serif"],
        body: ['"Manrope"', "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fff8ef",
          100: "#ffeac9",
          300: "#f6b55b",
          500: "#d67c1f",
          700: "#8f4711",
          900: "#4a250c",
        },
      },
    },
  },
  plugins: [],
};
