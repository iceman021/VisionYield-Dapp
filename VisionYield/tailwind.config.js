/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#020408',
          900: '#060d16',
          800: '#0a1628',
          700: '#0f2040',
          600: '#142a52',
        },
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
        glass: {
          white: 'rgba(255,255,255,0.05)',
          border: 'rgba(255,255,255,0.08)',
          teal: 'rgba(20,184,166,0.12)',
        },
      },
      backgroundImage: {
        'space-gradient': 'radial-gradient(ellipse at top, #0a1628 0%, #020408 70%)',
        'teal-glow': 'radial-gradient(ellipse at center, rgba(20,184,166,0.15) 0%, transparent 70%)',
        'star-field': 'radial-gradient(2px 2px at 20px 30px, rgba(255,255,255,0.4), transparent), radial-gradient(2px 2px at 80px 60px, rgba(255,255,255,0.2), transparent), radial-gradient(1px 1px at 150px 100px, rgba(255,255,255,0.3), transparent)',
      },
      boxShadow: {
        'teal-glow': '0 0 20px rgba(20,184,166,0.3), 0 0 40px rgba(20,184,166,0.1)',
        'teal-sm': '0 0 10px rgba(20,184,166,0.2)',
        'glass': '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)',
        'card': '0 4px 24px rgba(0,0,0,0.6)',
      },
      animation: {
        'pulse-teal': 'pulse-teal 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'orbit': 'orbit 20s linear infinite',
        'twinkle': 'twinkle 3s ease-in-out infinite',
        'countdown': 'countdown 1s ease-in-out infinite',
      },
      keyframes: {
        'pulse-teal': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(20,184,166,0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(20,184,166,0.6), 0 0 80px rgba(20,184,166,0.2)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        orbit: {
          '0%': { transform: 'rotate(0deg) translateX(120px) rotate(0deg)' },
          '100%': { transform: 'rotate(360deg) translateX(120px) rotate(-360deg)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '1' },
        },
        countdown: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
