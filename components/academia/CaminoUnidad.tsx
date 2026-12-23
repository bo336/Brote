'use client';

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Loader2, Lock, Play, Shuffle, Trophy } from 'lucide-react';
import type { LeccionDeUnidad } from '@/lib/academia/modelo';
import { cn } from '@/lib/utils/cn';

/** Cuánto se corre cada paso del centro, en rem: dibuja la curva del camino. */
const CURVA = [0, 3.2, 4.2, 2.2, -1.6, -4, -3];

/**
 * El camino de la unidad: botones grandes en curva, uno por lección. El que
 * toca está marcado; los hechos se pueden rehacer; el desafío está abierto
 * desde el principio para quien ya sabe el tema.
 */
export function CaminoUnidad({
  lecciones,
  color,
  sinSavia,
  arrancando,
  onEmpezar,
}: {
  lecciones: LeccionDeUnidad[];
  color: string;
  sinSavia: boolean;
  arrancando: string | null;
  onEmpezar: (id: string) => void;
}) {
  const t = useTranslations('arbol');
  const proxima = lecciones.find((l) => l.estado === 'disponible');

  return (
    <ol className="flex flex-col items-center gap-5 pb-2 pt-8">
      {lecciones.map((l, i) => {
        const hecha = l.estado === 'completa';
        const cerrada = l.estado === 'bloqueada';
        const actual = l.id === proxima?.id;
        const cargando = arrancando === l.id;
        const Icono = cargando ? Loader2 : hecha ? Check : cerrada ? Lock : l.tipo === 'desafio' ? Trophy : l.tipo === 'practica' ? Shuffle : Play;
        const estado = cerrada ? t('estado_bloqueada') : hecha ? t('rehacer') : t('empezar');
        return (
          <li key={l.id} className="flex w-44 flex-col items-center" style={{ transform: `translateX(${CURVA[i % CURVA.length]}rem)` }}>
            <span className="relative">
              {actual ? (
                <span className="absolute -top-9 left-1/2 z-[1] -translate-x-1/2" aria-hidden>
                  <span className="block animate-bounce whitespace-nowrap rounded-button bg-foreground px-2.5 py-1 text-caption font-bold text-background shadow-soft motion-reduce:animate-none">
                    {t('empezar')}
                  </span>
                </span>
              ) : null}
              <button
                type="button"
                disabled={cerrada || !!arrancando || (sinSavia && !hecha)}
                onClick={() => onEmpezar(l.id)}
                aria-label={`${t(`tipoSesion_${l.tipo}`)}: ${l.titulo_es}. ${estado}`}
                className={cn(
                  'flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-b-[6px] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring',
                  cerrada ? 'border-border bg-surface-2 text-muted-foreground' : 'border-black/25 text-white active:translate-y-1 active:border-b-2',
                  actual && 'ring-4 ring-offset-4 ring-offset-background',
                )}
                style={!cerrada ? ({ backgroundColor: color, '--tw-ring-color': `${color}66` } as CSSProperties) : undefined}
              >
                <Icono
                  className={cn('h-7 w-7', cargando && 'animate-spin')}
                  strokeWidth={2.6}
                  fill={Icono === Play ? 'currentColor' : 'none'}
                  aria-hidden
                />
              </button>
            </span>
            <span className={cn('mt-3 text-center text-small font-semibold leading-tight', cerrada && 'text-muted-foreground')}>
              {l.titulo_es}
            </span>
            {l.mejor_score > 0 ? (
              <span className="tnum mt-0.5 text-caption text-muted-foreground">{t('mejor', { n: l.mejor_score })}</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
