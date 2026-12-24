'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EscenaAnimada } from '@/components/academia/EscenaAnimada';
import { elegirEscena } from '@/lib/academia/escenas';
import type { Siguiente } from '@/lib/academia/modelo';
import { useEmpezar } from '@/lib/academia/usar-empezar';
import { getDomainColor } from '@/lib/domains';

const COLOR_TRONCO = '#1FB57A';

/**
 * La lección de hoy: un dibujo, un título y un botón. Es lo primero de la
 * pantalla porque es lo que casi todos vienen a hacer. Cuál es lo decide el
 * servidor (la que quedó a medias, un tema que te interesa, lo básico).
 */
export function LeccionHoy({ siguiente, ramaNombre, sinSavia }: { siguiente: Siguiente; ramaNombre: string; sinSavia: boolean }) {
  const t = useTranslations('arbol');
  const { empezar, arrancando } = useEmpezar();
  const { unidad, leccion: l } = siguiente;
  const color = unidad.rama_slug === 'tronco' ? COLOR_TRONCO : getDomainColor(unidad.rama_slug);

  return (
    <section aria-labelledby="leccion-hoy" className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
      <EscenaAnimada
        escena={elegirEscena(unidad.rama_slug, l.titulo_es, unidad.titulo_es)}
        color={color}
        className="h-40 rounded-none sm:h-52"
      />
      <div className="p-4 sm:p-5">
        <p className="text-small font-semibold text-muted-foreground">{t('hoyLinea', { tema: ramaNombre, min: l.minutos })}</p>
        <h2 id="leccion-hoy" className="mt-0.5 text-balance font-display text-h1 font-extrabold leading-tight">
          {l.titulo_es}
        </h2>
        <Button block size="lg" className="mt-4" disabled={sinSavia} loading={arrancando === l.id} onClick={() => void empezar(l.id)}>
          <Play className="h-4 w-4" aria-hidden fill="currentColor" />
          {t('empezar')}
        </Button>
        <Link
          href={`/aprender/u/${unidad.slug}`}
          className="mt-1 flex min-h-[44px] items-center justify-center text-small font-semibold text-muted-foreground hover:text-foreground"
        >
          {t('verUnidad')}
        </Link>
      </div>
    </section>
  );
}
