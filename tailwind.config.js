/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  
  // A SAFELIST MÁGICA: Protege as principais classes de serem deletadas pelo Tailwind!
  safelist: [
    // Padrões de Layout e Tamanhos que você pode usar no CMS (Banners/Landing Pages)
    { pattern: /^(bg|text|border|ring)-(red|green|blue|yellow|orange|brand|purple|pink|gray|black|white)/ },
    { pattern: /^(bg|text|border|ring)-(red|green|blue|yellow|orange|brand|purple|pink|gray)-(50|100|200|300|400|500|600|700|800|900|950)/ },
    { pattern: /^(bg|text)-(transparent|current)/ },
    { pattern: /^(w|h|min-w|min-h|max-w|max-h)-/ },
    { pattern: /^(m|p|mt|mb|ml|mr|pt|pb|pl|pr|gap)-/ },
    { pattern: /^(flex|grid|hidden|block|inline)/ },
    { pattern: /^(items|justify|self|place)-/ },
    { pattern: /^(text|font)-/ },
    { pattern: /^(rounded|shadow|opacity|z|relative|absolute|inset)-/ },
    { pattern: /^animate-/ }
  ],
  
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#fde68a',
          DEFAULT: '#fbbf24', 
          dark: '#d97706', 
        }
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-15px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        }
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        'float-slow': 'float-slow 5s ease-in-out infinite',
        wiggle: 'wiggle 1s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
