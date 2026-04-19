/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#f4efe5',
        ink: '#11131b',
        muted: '#5e6270',
        surface: '#f7f3eb',
        panel: '#fffaf4',
        line: '#d9d1c4',
        accent: '#b85c38',
        'accent-soft': '#efd7ca',
        success: '#2f6b56',
        warning: '#9c6d22',
        dashboard: '#0e1422',
      },
      fontFamily: {
        sans: ['Geist', 'sans-serif'],
        display: ['Poppins', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 22px 60px rgba(17, 19, 27, 0.08)',
      },
    },
  },
  plugins: [],
};
