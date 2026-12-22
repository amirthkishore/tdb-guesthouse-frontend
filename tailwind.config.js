/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: '#FDF4F3',
          100: '#FBE5E2',
          200: '#F5C6BF',
          600: '#8F241F',
          700: '#721C18',
          800: '#581512',
          900: '#42100E',
        },
        sandal: {
          50: '#FAF8F5',
          100: '#F3EFE8',
          200: '#E5DDD0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Malayalam', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
