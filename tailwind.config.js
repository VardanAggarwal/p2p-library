/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Georgia', 'ui-serif', 'serif'],
      },
      colors: {
        paper: '#faf8f4',
        ink: '#1c1a17',
        muted: '#6b6459',
        edge: '#e4ded2',
      },
    },
  },
  plugins: [],
};
