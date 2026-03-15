import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      keyframes: {
        'pulse-ring': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(255,255,255,0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(255,255,255,0)' },
        },
        'card-flip': {
          '0%': { transform: 'rotateY(0deg)' },
          '100%': { transform: 'rotateY(180deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '15%':       { transform: 'translateX(-6px)' },
          '30%':       { transform: 'translateX(6px)' },
          '45%':       { transform: 'translateX(-5px)' },
          '60%':       { transform: 'translateX(5px)' },
          '75%':       { transform: 'translateX(-3px)' },
          '90%':       { transform: 'translateX(3px)' },
        },
        'fade-up': {
          '0%':   { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(-28px)' },
        },
        'pop-in': {
          '0%':   { opacity: '0', transform: 'scale(0.6)' },
          '70%':  { transform: 'scale(1.08)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'draw-check': {
          '0%':   { strokeDashoffset: '60' },
          '100%': { strokeDashoffset: '0' },
        },
      },
      animation: {
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shake:        'shake 0.45s ease-in-out',
        'fade-up':    'fade-up 0.9s ease-out forwards',
        'pop-in':     'pop-in 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'draw-check': 'draw-check 0.5s ease-out 0.2s forwards',
      },
    },
  },
  plugins: [],
}

export default config
