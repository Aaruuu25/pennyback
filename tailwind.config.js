/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'var(--bg-app)',
        surface: {
          DEFAULT: 'var(--surface)',
          subtle: 'var(--surface-subtle)',
        },
        border: 'var(--border)',
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          'on-primary': 'var(--text-on-primary)',
          'on-brand': 'var(--text-on-brand)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          soft: 'var(--primary-soft)',
        },
        info: {
          DEFAULT: 'var(--info)',
          soft: 'var(--info-soft)',
          text: 'var(--info-text)',
        },
        success: {
          DEFAULT: 'var(--success)',
          soft: 'var(--success-soft)',
          text: 'var(--success-text)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          soft: 'var(--danger-soft)',
          text: 'var(--danger-text)',
        },
        attention: {
          DEFAULT: 'var(--attention)',
          soft: 'var(--attention-soft)',
          text: 'var(--attention-text)',
        },
        // Alias for backwards compatibility where accent was used
        accent: {
          DEFAULT: 'var(--attention)',
          soft: 'var(--attention-soft)',
          text: 'var(--attention-text)',
        },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        heading: ['"Instrument Serif"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '14px',
        btn: '10px',
      },
      ringColor: {
        DEFAULT: 'var(--ring)',
        info: 'var(--ring)',
      },
    },
  },
  plugins: [],
};
