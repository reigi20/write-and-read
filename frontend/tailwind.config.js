/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { 50: '#f3f1ff', 100: '#e7e3ff', 500: '#6d5bd0', 600: '#5b49bd', 700: '#4a3a9e' } },
      fontFamily: { serif: ['Georgia', 'Cambria', 'serif'] },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
