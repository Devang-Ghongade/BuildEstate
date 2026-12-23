/** @type {import('tailwindcss').Config} */
export default {
  content: ["./frontend/index.html", "./frontend/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17231e",
        moss: "#315e4b",
        lime: "#d9ef8b",
        paper: "#f7f7f4",
        muted: "#78817b"
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
        display: ["Manrope", "sans-serif"]
      },
      boxShadow: {
        soft: "0 16px 48px rgba(23,35,30,.08)"
      }
    }
  },
  plugins: []
};
