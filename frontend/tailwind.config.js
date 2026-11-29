/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hw: {
          // ── Tactical Modern Brand Palette ─────────────────────────
          // Deep Forest surfaces with restrained green-gray elevation.
          bg:            '#142B2B',
          'bg-secondary':'#102323',
          card:          '#1A3333',
          'card-elevated':'#203D3D',

          // Brand accent (Amber)
          accent:        '#FFB547',
          'accent-hover':'#FFB547',

          // Text / Mist family
          text:          '#E8F1E8',
          'text-secondary':'#ADBDAD',
          'text-muted':  '#83968B',

          // Semantic status colours (restrained palette — no neon)
          success: '#A9BBAA',
          warning: '#FFB547',
          danger:  '#D5DDD5',

          // Borders
          border:       '#2E4A4A',
          'border-strong':'#3B5B58',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        // Subtle inset highlight + deep shadow — no neon glow
        panel: 'inset 0 1px 0 0 rgba(232,241,232,0.04), 0 8px 32px rgba(0,0,0,0.45)',
        // Modal shadow
        modal: '0 24px 64px rgba(0,0,0,0.65)',
      },
    },
  },
  plugins: [],
};
