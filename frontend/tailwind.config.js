/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#b3ccff',
          300: '#80a8ff',
          400: '#5c85f5',
          500: '#3d63e0',
          600: '#2e4bc2',
          700: '#25399a',
          800: '#1c2c73',
          900: '#141f52',
        },
        surface: {
          light: '#f5f7fb',
          dark: '#0b1120',
          cardDark: 'rgba(19,26,46,0.65)',
          cardLight: 'rgba(255,255,255,0.7)',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Sora"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(15, 23, 42, 0.12)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
