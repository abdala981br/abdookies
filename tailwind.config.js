/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#fde68a', // Exemplo: Cores da Abdookies
          DEFAULT: '#fbbf24',
          dark: '#d97706',
        }
      }
    },
  },
  plugins: [],
}
