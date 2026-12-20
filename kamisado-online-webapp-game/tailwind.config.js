/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm charcoal "sumi" surfaces: neutral enough that the board's eight colours own the screen.
        sumi: {
          950: '#171512', // sidebar, top and tab bars
          900: '#211e1b', // panels
          850: '#2a2723', // cards inside panels
          800: '#2e2a26', // page
          700: '#35302b', // raised dialogs
          600: '#3c3631', // raised rows, secondary buttons
          500: '#48413a', // lines
          400: '#5a5249',
        },
        paper: {
          DEFAULT: '#efe8dc',
          muted: '#a39a8e',
          faint: '#766d63',
        },
        gold: {
          DEFAULT: '#f0b43c',
          light: '#ffd57a',
          edge: '#b5801a',
          ink: '#2b1c03',
        },
        hanko: '#c63a2b',
        jade: '#5bb784',
        kamisado: {
          brown: '#572600',
          green: '#009157',
          red: '#d23339',
          yellow: '#e3c301',
          pink: '#d2719e',
          purple: '#6f3787',
          blue: '#006bab',
          orange: '#d77522',
        },
      },
      fontFamily: {
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Shippori Mincho B1"', '"Noto Serif JP"', '"Hiragino Mincho ProN"', '"Yu Mincho"', 'Georgia', 'serif'],
        brand: ['"Shippori Mincho B1"', '"Noto Serif JP"', '"Hiragino Mincho ProN"', '"Yu Mincho"', 'Georgia', 'serif'],
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': {
          from: { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        stamp: {
          '0%': { opacity: '0', transform: 'scale(1.6) rotate(-8deg)' },
          '60%': { opacity: '1', transform: 'scale(0.94) rotate(-3deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-3deg)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out both',
        'pop-in': 'pop-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both',
        stamp: 'stamp 420ms cubic-bezier(0.2, 0.9, 0.25, 1.1) both',
      },
    },
  },
  plugins: [],
};
