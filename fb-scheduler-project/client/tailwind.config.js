/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        glow: "0 20px 45px -15px rgba(14, 116, 144, 0.35)",
      },
      backgroundImage: {
        "gradient-radial":
          "radial-gradient(circle at top, rgba(14,165,233,0.15), transparent 60%)",
      },
    },
  },
  plugins: [],
};
