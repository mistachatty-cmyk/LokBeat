/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // All colors resolve through CSS vars so a LokBook theme pack can be
        // dropped in later without touching a single component. See src/theme.
        ink: 'rgb(var(--lb-ink) / <alpha-value>)',
        paper: 'rgb(var(--lb-paper) / <alpha-value>)',
        surface: 'rgb(var(--lb-surface) / <alpha-value>)',
        raised: 'rgb(var(--lb-raised) / <alpha-value>)',
        muted: 'rgb(var(--lb-muted) / <alpha-value>)',
        accent: 'rgb(var(--lb-accent) / <alpha-value>)',
        good: 'rgb(var(--lb-good) / <alpha-value>)',
        warn: 'rgb(var(--lb-warn) / <alpha-value>)',
        bad: 'rgb(var(--lb-bad) / <alpha-value>)',
      },
      boxShadow: {
        // Riso-print hard drop shadows — no blur, ever.
        hard: '4px 4px 0 0 rgb(var(--lb-ink))',
        'hard-sm': '2px 2px 0 0 rgb(var(--lb-ink))',
        'hard-lg': '6px 6px 0 0 rgb(var(--lb-ink))',
      },
      borderRadius: { lb: '14px' },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Inter', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
