import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

import { ACOSTADO_MEDIA } from './lib/world/orientacion';

/**
 * Brote design tokens (BUILD_SPEC §2).
 * Colors are wired to CSS variables defined in app/globals.css so that the
 * light/dark themes can swap values without touching component classes.
 * Domain accent colors are fixed hex (they are identity, not theme-dependent).
 */
const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './stores/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Core brand (fixed identity colors)
        brote: {
          green: '#1FB57A',
          'green-deep': '#0E7A52',
          ink: '#0C1A13',
          'ink-soft': '#16261D',
          cream: '#F7F5EF',
          'cream-soft': '#FFFFFF',
          sun: '#FFB23E',
          coral: '#FF6B5E',
          /*
           * `brote-aqua` was already referenced by PipChat's expert toggle and
           * the home news card, but had never been defined — so the toggle had
           * no visible active state and the icon swatch rendered transparent.
           * Defined here to match the Agua domain accent it was clearly meant
           * to echo.
           */
          aqua: '#2DB4D4',
          /*
           * Same story as `aqua`: the 3D world's level path (its progress bar),
           * the Bitácora's badges and the level-up title all asked for
           * `brote-lime`, which did not exist — so the bar was invisible and the
           * title's gradient faded into nothing. A light leaf green that reads
           * on the ink sheets it is used on.
           */
          lime: '#8FE0A6',
        },
        // Theme-aware semantic tokens (driven by CSS vars)
        background: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
        foreground: 'rgb(var(--fg) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        'muted-foreground': 'rgb(var(--muted-fg) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        ring: 'rgb(var(--ring) / <alpha-value>)',
        // El color del lugar donde estás (lib/lugares.ts): tinta en Hoy y en
        // tu perfil, coral en la Plaza, índigo en la Liga… NO es el verde.
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          foreground: 'rgb(var(--primary-fg) / <alpha-value>)',
        },
        // Lo hecho: siempre verde (tildes, +puntos), no depende del lugar.
        hecho: {
          DEFAULT: 'rgb(var(--hecho) / <alpha-value>)',
          foreground: 'rgb(var(--hecho-fg) / <alpha-value>)',
        },
        // Cada lugar con su color propio, para lo que muestra varios a la vez
        // (la barra, Explorar, la fila de lugares de Hoy). Cambian con el tema.
        lugar: {
          acciones: 'rgb(var(--l-acciones) / <alpha-value>)',
          plaza: 'rgb(var(--l-plaza) / <alpha-value>)',
          liga: 'rgb(var(--l-liga) / <alpha-value>)',
          academia: 'rgb(var(--l-academia) / <alpha-value>)',
          mundo: 'rgb(var(--l-mundo) / <alpha-value>)',
          mercado: 'rgb(var(--l-mercado) / <alpha-value>)',
          proyectos: 'rgb(var(--l-proyectos) / <alpha-value>)',
        },
        // Domain accents (BUILD_SPEC §2.3 / §3.4) — identity colors
        domain: {
          residuos: '#C2703D',
          agua: '#2DB4D4',
          energia: '#F4A62A',
          movilidad: '#5B6CF0',
          plantas: '#3CB371',
          animales: '#E8638C',
          alimentacion: '#9CC93B',
          consumo: '#B07CD6',
          digital: '#3DC1C1',
          comunidad: '#FF8A3D',
          agua_azul: '#1E88A8',
          aire_suelo: '#A38B6D',
          ciencia: '#6FBF73',
        },
        // Niveles de evidencia (brote-negocios 07 §5). Nuevos, no reciclados de
        // los dominios. El Nivel 4 no tiene color: lleva la gradiente de marca
        // en el BORDE, nunca en el relleno. Y el nivel nunca va solo por color:
        // siempre color + número + palabra (07 §7).
        nivel: {
          1: '#8A8F98', // gris pizarra — declarado
          2: '#2DB4D4', // cian — documentado (el cian ya significa "verificable" en Brote)
          3: '#0E7A52', // verde profundo — certificado
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Bricolage Grotesque', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        // The one brand gradient — canopy green to dawn amber. Used only on
        // hero headlines, key stat numbers and the primary CTA, never as a
        // section wash (Bitácora Viva §1).
        'brand-gradient': 'linear-gradient(115deg, #0E7A52 0%, #1FB57A 45%, #FFB23E 100%)',
        'ink-scrim': 'linear-gradient(180deg, rgba(12,26,19,0) 0%, rgba(12,26,19,0.55) 60%, rgba(12,26,19,0.94) 100%)',
      },
      fontSize: {
        // Oversized editorial hero — the featured-story headline scale.
        hero: ['clamp(2.1rem, 5.2vw, 3.4rem)', { lineHeight: '1.03', letterSpacing: '-0.03em' }],
        'display-xl': ['2.5rem', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'display-l': ['2rem', { lineHeight: '1.08', letterSpacing: '-0.02em' }],
        h1: ['1.6rem', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        h2: ['1.3rem', { lineHeight: '1.2' }],
        h3: ['1.1rem', { lineHeight: '1.3' }],
        body: ['1rem', { lineHeight: '1.5' }],
        small: ['0.875rem', { lineHeight: '1.45' }],
        caption: ['0.75rem', { lineHeight: '1.4' }],
      },
      // `bg-primary/12` (28 usos) y `/8` no están en la escala de Tailwind 3.4:
      // sin esto esas clases no se generaban y la píldora activa de la barra,
      // la de la barra lateral y varios fondos tenues no se veían.
      opacity: {
        8: '0.08',
        12: '0.12',
      },
      borderRadius: {
        card: '20px',
        button: '14px',
        sheet: '24px',
        pill: '999px',
      },
      spacing: {
        '4.5': '1.125rem',
        '18': '4.5rem',
        '22': '5.5rem',
      },
      boxShadow: {
        /*
         * Layered rather than one cast: a tight contact shadow for the edge
         * plus a wide ambient one for depth. A single blurred shadow is the
         * main thing that makes an interface read as a template.
         */
        soft: '0 1px 2px -1px rgb(15 60 40 / 0.10), 0 3px 10px -3px rgb(15 60 40 / 0.10), 0 8px 28px -12px rgb(15 60 40 / 0.10)',
        'soft-lg':
          '0 2px 4px -2px rgb(15 60 40 / 0.12), 0 8px 20px -6px rgb(15 60 40 / 0.14), 0 20px 48px -20px rgb(15 60 40 / 0.20)',
        /* Hover elevation for cards that lift. */
        lift: '0 3px 6px -3px rgb(15 60 40 / 0.14), 0 12px 28px -8px rgb(15 60 40 / 0.18), 0 28px 60px -24px rgb(15 60 40 / 0.22)',
        /* Inset hairline that keeps a filled button from looking flat. */
        crisp: 'inset 0 1px 0 0 rgb(255 255 255 / 0.14), 0 1px 2px -1px rgb(15 60 40 / 0.24), 0 4px 12px -4px rgb(15 60 40 / 0.22)',
        glow: '0 0 0 1px rgb(31 181 122 / 0.25), 0 0 24px -4px rgb(31 181 122 / 0.35)',
        'sun-glow': '0 0 24px -4px rgb(255 178 62 / 0.5)',
      },
      keyframes: {
        'count-pop': {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '60%': { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'leaf-burst': {
          '0%': { transform: 'translateY(0) scale(0.4) rotate(0deg)', opacity: '0' },
          '30%': { opacity: '1' },
          '100%': { transform: 'translateY(-48px) scale(1) rotate(40deg)', opacity: '0' },
        },
        'flame-flicker': {
          '0%, 100%': { transform: 'scaleY(1) translateY(0)' },
          '50%': { transform: 'scaleY(1.08) translateY(-1px)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pip-bob': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        'live-pulse': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(31,181,122,0.5)' },
          '50%': { opacity: '0.55', boxShadow: '0 0 0 5px rgba(31,181,122,0)' },
        },
      },
      animation: {
        'count-pop': 'count-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        'leaf-burst': 'leaf-burst 0.9s ease-out forwards',
        'flame-flicker': 'flame-flicker 1.6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
        'pip-bob': 'pip-bob 3s ease-in-out infinite',
        'live-pulse': 'live-pulse 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    // `acostado:` — a phone held sideways (`lib/world/orientacion.ts`). A plugin
    // variant and not a screen: a raw screen would switch off `max-*:` and
    // `min-[…]:`. Note it is emitted BEFORE `sm:` and friends, so on the same
    // property a breakpoint wins; don't mix the two on one property.
    plugin(({ addVariant }) => addVariant('acostado', `@media ${ACOSTADO_MEDIA}`)),
  ],
};

export default config;
