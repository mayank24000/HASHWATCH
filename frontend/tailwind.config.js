/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hw: {
          // ── Tactical Modern Brand Palette ─────────────────────────
          // Primary surfaces (Deep Forest)
          bg:            '#080B12',
          'bg-secondary':'#0D121C',
          card:          '#111927',
          'card-elevated':'#172235',

          // Brand accent (Amber)
          accent:        '#73E0FF',
          'accent-hover':'#A0EBFF',

          // Text / Mist family
          text:          '#F0F5FF',
          'text-secondary':'#A5B3C9',
          'text-muted':  '#77869E',

          // Semantic status colours (restrained palette — no neon)
          success: '#65E6A5',
          warning: '#F5B95C',
          danger:  '#FF647C',

          // Borders
          border:       '#202B3C',
          'border-strong':'#34445D',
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
