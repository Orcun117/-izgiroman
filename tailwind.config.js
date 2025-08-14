
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./views/**/*.ejs", "./public/**/*.js"],
  theme: {
    extend: {
      colors: {
        dark: "#000000",
        muted: "#3e3636",
        accent: "#d72323",
        light: "#f5eded",
      },
    },
  },
  plugins: [],
}
