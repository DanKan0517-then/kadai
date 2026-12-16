import containerQueries from '@tailwindcss/container-queries'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'ui-serif', 'Georgia', 'serif'],
      },
      colors: {
        paper: '#F6F5F1',
        ink: { DEFAULT: '#141413', soft: '#3D3C38', mute: '#76746D', faint: '#A8A59C' },
        line: { DEFAULT: '#E6E3DC', strong: '#D6D2C8' },
        ember: { DEFAULT: '#FF5B2E', soft: '#FFE9E1', deep: '#E2411A' },
        moss: { DEFAULT: '#2F9E6B', soft: '#E3F4EB' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,20,19,0.04), 0 8px 24px -12px rgba(20,20,19,0.12)',
        lift: '0 2px 4px rgba(20,20,19,0.05), 0 24px 48px -20px rgba(20,20,19,0.25)',
        ring: '0 0 0 4px rgba(255,91,46,0.14)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        pulseRing: { '0%': { transform: 'scale(1)', opacity: '0.6' }, '100%': { transform: 'scale(1.8)', opacity: '0' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        pulseRing: 'pulseRing 1.2s ease-out infinite',
      },
    },
  },
  plugins: [containerQueries],
}
