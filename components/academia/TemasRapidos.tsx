'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { List, Loader2, Sprout } from 'lucide-react';
import { DomainIcon } from '@/components/icons/DomainIcon';
import { ProgressBar } from '@/components/ui/progress';
import type { LeccionDelMapa, RamaDelMapa } from '@/lib/academia/modelo';
import { useEmpezar } from '@/lib/academia/usar-empezar';
import { getDomainColor } from '@/lib/domains';
import { useSession } from '@/stores/session';

const COLOR_TRONCO = '#1FB57A';

/** La lección que toca en un tema: la primera pendiente de la primera unidad abierta. */
export function proximaDe(r: RamaDelMapa): LeccionDelMapa | null {
  for (const u of r.unidades) {
    if (u.estado !== 'en_curso' && u.estado !== 'disponible') continue;
    const l = u.lecciones.find((x) => x.estado === 'disponible');
    if (l) return l;
  }
  return null;
}

/**
 * Elegí un tema y arrancá: un toque empieza la lección que sigue. El botón de
 * al lado abre el temario, para quien quiere elegir. Ningún tema pide otro
 * antes, y "Lo básico" va al final porque es optativo.
 */
export function TemasRapidos({ ramas, sinSavia }: { ramas: RamaDelMapa[]; sinSavia: boolean }) {
  const t = useTranslations('arbol');
  const { empezar, arrancando } = useEmpezar();
  // Primero lo que eligió como interés; lo básico, al final.
  const intereses = useSession((x) => x.profile?.interests) as string[] | undefined;
  const puesto = (r: RamaDelMapa) => (r.es_tronco ? 2 : intereses?.includes(r.slug) ? 0 : 1);
  const lista = [...ramas].filter((r) => r.unidades.length > 0).sort((a, b) => puesto(a) - puesto(b));

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {lista.map((r) => {
        const color = r.es_tronco ? COLOR_TRONCO : getDomainColor(r.slug);
        const l = proximaDe(r);
        const total = r.unidades.reduce((a, u) => a + u.total, 0);
        const hechas = r.unidades.reduce((a, u) => a + u.hechas, 0);
        const nombre = r.es_tronco ? t('loBasico') : r.nombre_es;
        return (
          <li key={r.slug} className="relative">
            <button
              type="button"
              disabled={!l || sinSavia || !!arrancando}
              onClick={() => l && void empezar(l.id)}
              aria-label={l ? t('empezarTema', { tema: nombre, titulo: l.titulo_es }) : t('temaCompleto', { tema: nombre })}
              className="press flex h-full w-full flex-col rounded-card border border-border bg-surface p-3.5 text-left shadow-soft transition-shadow hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: `${color}24`, color }}>
                {l && arrancando === l.id ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : r.es_tronco ? (
                  <Sprout className="h-6 w-6" aria-hidden />
                ) : (
                  <DomainIcon domain={r.slug} size={44} />
                )}
              </span>
              <span className="mt-2.5 font-display text-body font-bold leading-tight">{nombre}</span>
              <span className="mb-3 mt-0.5 line-clamp-2 text-caption leading-snug text-muted-foreground">
                {l ? l.titulo_es : t('temaHecho')}
              </span>
              <ProgressBar value={total ? hechas / total : 0} color={color} height={5} className="mt-auto" />
            </button>
            <Link
              href={`/aprender/${r.slug}`}
              prefetch={false}
              aria-label={t('verTemario', { tema: nombre })}
              className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <List className="h-4 w-4" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
