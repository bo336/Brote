'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Full screen. On a phone this is worth a lot: the browser's bars take a fifth
 * of a landscape screen.
 *
 * **It never turns the screen.** The owner's rule (2026-11-30): the world only
 * goes sideways when the player turns the phone; we suggest it, never force it.
 * So no `screen.orientation.lock` here — the phone's own rotation setting
 * decides.
 *
 * An iPhone has no full screen for ordinary elements, so there `posible` is
 * false and the button is not drawn.
 */

/** Leave full screen: leaving the world must not leave the app in it. */
export function soltarPantalla(): void {
  if (typeof document !== 'undefined' && document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  }
}

export function usePantallaCompleta() {
  const [posible, setPosible] = useState(false);
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    setPosible(document.fullscreenEnabled === true && typeof document.documentElement.requestFullscreen === 'function');
    const sync = () => setActiva(!!document.fullscreenElement);
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  /** Must run from a tap: browsers refuse it otherwise. */
  const entrar = useCallback(async () => {
    try {
      // The whole document, so toasts and overlays outside the world still show.
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      // Refused: the world works the same without it.
    }
  }, []);

  return { posible, activa, entrar, salir: soltarPantalla };
}
