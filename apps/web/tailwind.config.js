/** @type {import('tailwindcss').Config} */

/** Relie une couleur Tailwind à un design token CSS (avec support de l'opacité). */
const tokenColor = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // ⚠️ Ne pas mettre de valeurs en dur ici : modifier src/theme/tokens.css
      colors: {
        backdrop: tokenColor('backdrop'),
        paper: tokenColor('paper'),
        surface: tokenColor('surface'),
        line: tokenColor('line'),
        track: tokenColor('track'),
        ink: tokenColor('ink'),
        muted: tokenColor('muted'),
        'on-ink': tokenColor('on-ink'),
        'on-accent': tokenColor('on-accent'),
        primary: tokenColor('primary'),
        success: tokenColor('success'),
        accent: tokenColor('accent'),
      },
      fontFamily: {
        serif: ['var(--font-display)'],
        sans: ['var(--font-body)'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
      },
    },
  },
  plugins: [],
};
