/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0a0d14',
          900: '#0f1420',
          850: '#141b2d',
          800: '#1a233a',
          700: '#263352',
          600: '#34466f',
        },
        indigo: {
           accent: '#6366f1',
           hover: '#4f46e5',
        }
      }
    },
  },
  plugins: [],
}
