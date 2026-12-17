/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Clase `dark` en <html> activa el modo oscuro
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Paleta editorial — referencia CSS variables para soportar dark mode
        // con modificadores de opacidad (bg-paper/20 funciona correctamente)
        paper: {
          DEFAULT: 'rgb(var(--paper) / <alpha-value>)',
          dark: 'rgb(var(--paper-d) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          soft: 'rgb(var(--ink-soft) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
          light: 'rgb(var(--ink-light) / <alpha-value>)',
        },
        terracota: {
          DEFAULT: 'rgb(var(--terracota) / <alpha-value>)',
          light: 'rgb(var(--terracota-l) / <alpha-value>)',
          dark: 'rgb(var(--terracota-d) / <alpha-value>)',
        },
        verde: {
          DEFAULT: 'rgb(var(--verde) / <alpha-value>)',
          light: 'rgb(var(--verde-l) / <alpha-value>)',
          dark: 'rgb(var(--verde-d) / <alpha-value>)',
        },
        // Colores por género literario (no cambian con dark mode)
        genero: {
          novela: '#7B4F3A',
          cuentos: '#3A5F7B',
          memorias: '#5A4F7B',
          ensayo: '#3A6B4C',
          ciencia: '#4F6B7B',
          infantil: '#7B6B3A',
          terror: '#5C3A3A',
          divulgacion: '#3A5A5C',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        // font-serif ahora usa Fraunces (más bonita que Georgia)
        serif:   ['Fraunces', 'Georgia', 'serif'],
        sans:    ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        'card': '0 2px 8px 0 rgba(28, 26, 23, 0.08)',
        'card-hover': '0 8px 24px 0 rgba(28, 26, 23, 0.15)',
        'inset-left': 'inset 4px 0 0 var(--lomo-color, #7B4F3A)',
      },
      animation: {
        'book-open': 'bookOpen 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'stamp': 'stamp 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards',
        'type-in': 'typeIn 0.05s steps(1) forwards',
      },
      keyframes: {
        bookOpen: {
          '0%': { transform: 'rotateY(-90deg)', opacity: '0' },
          '100%': { transform: 'rotateY(0deg)', opacity: '1' },
        },
        stamp: {
          '0%': { transform: 'scale(1.5)', opacity: '0' },
          '60%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
