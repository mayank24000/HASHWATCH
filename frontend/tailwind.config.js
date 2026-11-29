/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hw: {
          bg: '#080B12',
          'bg-secondary': '#0D121C',
          card: '#111927',
          'card-elevated': '#172235',
          accent: '#73E0FF',
          'accent-secondary': '#A18BFF',
          success: '#65E6A5',
          warning: '#F5B95C',
          danger: '#FF647C',
          text: '#F0F5FF',
          'text-secondary': '#91A2BD',
          'text-muted': '#5C6D8A',
          border: '#1E2A40',
          'border-strong': '#2B3B58',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        panel: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.03), 0 8px 30px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
