/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F4FD',
          100: '#E0E8FA',
          200: '#C2D2F5',
          600: '#294EB8',
          700: '#1E3E99',
          800: '#17307A',
          900: '#112257',
        },
        surface: {
          50: '#F5F7FB',
          100: '#EBF0F7',
          200: '#D6DEEC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Malayalam', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
