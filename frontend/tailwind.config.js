/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        handwriting: ['Kalam', 'cursive'],
      },
      colors: {
        slate: {
          950: '#0B1120',
          900: '#0F172A',
          850: '#151E32',
          800: '#1E293B',
          700: '#334155',
        },
        indigo: {
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
        }
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'laser-glow': 'laserGlow 1.5s ease-in-out infinite alternate',
      },
      keyframes: {
        laserGlow: {
          '0%': { transform: 'scale(1)', opacity: '0.8' },
          '100%': { transform: 'scale(1.3)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}
