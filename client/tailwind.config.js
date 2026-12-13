/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      colors: {
        theme: {
          bg: 'var(--ar-bg)',
          surface: 'var(--ar-surface)',
          elevated: 'var(--ar-elevated)',
          text: 'var(--ar-text)',
          muted: 'var(--ar-muted)',
          border: 'var(--ar-border)',
          accent: 'var(--ar-accent)',
          'accent-fg': 'var(--ar-accent-fg)',
        },
      },
      transitionDuration: {
        150: '150ms',
      },
    },
  },
  plugins: [],
};
