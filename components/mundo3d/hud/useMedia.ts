'use client';

import { useEffect, useState } from 'react';

import { ACOSTADO_MEDIA } from '@/lib/world/orientacion';

/** A media query as state: follows the phone as it turns. False on the first render. */
export function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const sync = () => setMatches(list.matches);
    sync();
    list.addEventListener('change', sync);
    return () => list.removeEventListener('change', sync);
  }, [query]);
  return matches;
}

/** A phone held sideways (`lib/world/orientacion.ts`). */
export const useAcostado = (): boolean => useMedia(ACOSTADO_MEDIA);

/** A touch screen. */
export const useTactil = (): boolean => useMedia('(pointer: coarse)');
