import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        line: 'var(--color-line)',
        accent: 'var(--color-accent)',
        'accent-soft': 'var(--color-accent-soft)',
        danger: 'var(--color-danger)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        sans: 'var(--font-sans)',
        mono: 'var(--font-mono)',
      },
      fontSize: {
        'display-xl': ['clamp(64px, 14vw, 220px)', { lineHeight: '0.9', letterSpacing: '-0.03em' }],
        display: ['clamp(48px, 8vw, 120px)', { lineHeight: '0.95', letterSpacing: '-0.02em' }],
        h1: ['clamp(36px, 4.5vw, 56px)', { lineHeight: '1.08', letterSpacing: '-0.015em' }],
        h2: ['clamp(28px, 3.2vw, 40px)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        h3: ['clamp(22px, 2.2vw, 28px)', { lineHeight: '1.25' }],
        body: ['17px', { lineHeight: '1.7' }],
        caption: ['12px', { lineHeight: '1.4', letterSpacing: '0.2em' }],
      },
      borderRadius: {
        none: '0px',
        xs: '1px',
        sm: '2px',
        DEFAULT: '2px',
      },
      spacing: {
        'section-sm': '96px',
        'section-md': '128px',
        'section-lg': '160px',
        'section-xl': '192px',
      },
      boxShadow: {
        overlay: '0 24px 64px -16px rgba(28, 28, 26, 0.14)',
        sheet: '0 -12px 48px -12px rgba(28, 28, 26, 0.16)',
      },
      transitionTimingFunction: {
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
