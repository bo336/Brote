'use client';

import { useEffect } from 'react';
import { debeSoltarGiro } from '@/lib/giro';

/**
 * Una copia vieja de la app instalada sigue trabada en vertical por el manifest
 * de antes. Al abrirla suelta la rotación (ver `lib/giro.ts`). No dibuja nada.
 */
export function SoltarGiro() {
  useEffect(() => {
    const o = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> };
    const instalada =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches;
    const android = /android/i.test(navigator.userAgent);
    if (!debeSoltarGiro({ instalada, android, hayLock: typeof o?.lock === 'function' })) return;
    // Si el navegador lo rechaza no pasa nada: el teléfono sigue decidiendo.
    o.lock?.('any').catch(() => {});
  }, []);
  return null;
}
