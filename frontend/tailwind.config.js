/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hw: {
          // ── Tactical Modern Brand Palette ─────────────────────────
          // Primary surfaces (Deep Forest)
          bg:            '#0E1F1F',   // main app background (Deep Forest lightened slightly)
          'bg-secondary':'#142B2B',   // secondary bg — exact Deep Forest brand colour
          card:          '#1A3333',   // panel / card surface
          'card-elevated':'#1F3B3B',  // raised card / hover surface

          // Brand accent (Amber)
          accent:        '#FFB547',   // primary CTA, active nav, highlights
          'accent-hover':'#FFCA7A',   // lighter amber for hover states

          // Text / Mist family
          text:          '#E8F1E8',   // primary text — Mist
          'text-secondary':'#ADBDAD', // subdued text — desaturated mist
          'text-muted':  '#6B857A',   // muted — green-gray

          // Semantic status colours (restrained palette — no neon)
          success: '#6EC98F',          // soft green
          warning: '#FFB547',          // amber — same as accent
          danger:  '#E0665A',          // muted red-coral

          // Borders
          border:       '#243E3E',     // default border — deep green-gray
          'border-strong':'#2E5050',   // stronger border for elevated elements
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
