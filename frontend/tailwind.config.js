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
        brand: {
          darkest: '#080d1a',
          navy: '#0f172a',
          slate: '#1e293b',
          card: '#131e36',
          border: '#1e2e4f',
          accent: '#3b82f6',
          glow: '#60a5fa',
        },
        fraud: {
          low: '#10b981',
          medium: '#f59e0b',
          high: '#ef4444',
          critical: '#b91c1c'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
}
