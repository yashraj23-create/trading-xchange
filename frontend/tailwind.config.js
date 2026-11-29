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
        apex: {
          bg: '#0b0e14',
          panel: '#111622',
          card: '#161d2d',
          cardHover: '#1c2538',
          border: '#1f293d',
          borderLight: '#2a3752',
          muted: '#64748b',
          text: '#f1f5f9',
          green: '#10b981',
          greenHover: '#059669',
          greenBg: 'rgba(16, 185, 129, 0.12)',
          red: '#ef4444',
          redHover: '#dc2626',
          redBg: 'rgba(239, 68, 68, 0.12)',
          accent: '#3b82f6',
          accentHover: '#2563eb',
        }
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
