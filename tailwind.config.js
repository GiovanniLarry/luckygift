/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          950: '#062a1f',
        },
        gold: {
          50: '#fffaf0',
          100: '#fef0c2',
          200: '#fddf84',
          300: '#f9c84a',
          400: '#f0b429',
          500: '#d99a1a',
          600: '#b87a10',
          700: '#93590e',
          800: '#784613',
          900: '#633a13',
        },
        midnight: '#0b1220',
        champagne: '#f7e7c1',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(240,180,41,0.18), 0 20px 60px rgba(0,0,0,0.35)',
        soft: '0 10px 40px rgba(2, 20, 12, 0.12)',
      },
      backgroundImage: {
        'hero-radial': 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(240,180,41,0.25), transparent 60%), radial-gradient(ellipse 60% 50% at 80% 20%, rgba(16,120,80,0.35), transparent 60%)',
      }
    },
  },
  plugins: [],
}
