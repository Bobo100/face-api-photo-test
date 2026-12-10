/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    colors: {
      ...require("tailwindcss/colors"),
      title: "#61dafb",
    },
    extend: {},
  },
  plugins: [],
};
