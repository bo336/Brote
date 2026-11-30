'use client';

import { Maximize, Minimize } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { usePantallaCompleta } from '../state/pantallaCompleta';
import { useTactil } from './useMedia';

/**
 * Into full screen and back. It hides the browser's bars and nothing else: it
 * never turns the screen (see `pantallaCompleta.ts`).
 * Drawn only on a touch screen that can do it — never on an iPhone, which has
 * no such thing for a web page.
 */
export function BotonPantallaCompleta() {
  const touch = useTactil();
  const pantalla = usePantallaCompleta();
  const t = useTranslations('mundo.giro');
  if (!touch || !pantalla.posible) return null;
  return (
    // 36 px drawn, 44 px to the thumb.
    <button
      type="button"
      onClick={() => (pantalla.activa ? pantalla.salir() : void pantalla.entrar())}
      aria-label={pantalla.activa ? t('salirCompleta') : t('completa')}
      aria-pressed={pantalla.activa}
      className="pointer-events-auto -m-1.5 flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brote-ink/45 text-white backdrop-blur-sm">
        {pantalla.activa ? <Minimize className="h-4 w-4" aria-hidden /> : <Maximize className="h-4 w-4" aria-hidden />}
      </span>
    </button>
  );
}
