/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'monster-red': '#ff4444',
        'monster-green': '#44ff44',
        'monster-blue': '#4444ff',
        'battle-bg': '#1a1a2e',
        'victory-gold': '#ffd700',
      },
      animation: {
        'monster-shake': 'shake 0.5s ease-in-out infinite',
        'battle-pulse': 'pulse 1s ease-in-out infinite',
        'victory-bounce': 'bounce 1s ease-in-out infinite',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-10px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(10px)' },
        }
      }
    },
  },
  plugins: [],
}
