'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Shovel } from 'lucide-react';
import { useCupoProyectos } from '@/hooks/use-liga';
import { useSession } from '@/stores/session';
import { cn } from '@/lib/utils/cn';

/**
 * La invitación a armar un proyecto con gente del barrio, en la Plaza, el
 * Mercado y la Academia. Cada lugar propone uno distinto y concreto.
 *
 * Dice sólo lo que la persona puede hacer: si organiza (adulta y con cupo esta
 * semana, según el servidor) la lleva a crearlo; si no, a sumarse a los que
 * hay. A una cuenta de chico la invita a mostrar el suyo (0156), nunca a un
 * encuentro en persona con gente que no conoce.
 */
export function InvitarProyecto({
  donde,
  className,
}: {
  donde: 'plaza' | 'mercado' | 'academia';
  className?: string;
}) {
  const t = useTranslations('proyectos.invitar');
  const tipo = useSession((s) => s.profile?.accountType);
  const cupo = useCupoProyectos();
  const chico = tipo === 'kid';
  if (!tipo || (!chico && cupo.isLoading)) return null;

  const puede = tipo === 'adult' && (cupo.data?.libres ?? 0) > 0;
  const texto = chico ? 'chicos' : donde;
  return (
    <Link
      href={chico ? '/proyectos/chicos' : puede ? '/proyectos/nuevo' : '/acciones?tab=proyectos'}
      prefetch={false}
      className={cn(
        'press group flex items-center gap-3.5 rounded-card border border-lugar-proyectos/30 bg-lugar-proyectos/[0.08] p-4 transition-shadow duration-200 hover:shadow-lift',
        className,
      )}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lugar-proyectos text-white dark:text-brote-ink">
        <Shovel className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-body font-bold leading-snug">{t(`${texto}.titulo`)}</span>
        <span className="mt-0.5 block text-small leading-snug text-muted-foreground">{t(`${texto}.cuerpo`)}</span>
        <span className="mt-1.5 inline-flex items-center gap-1 text-small font-semibold text-lugar-proyectos">
          {t(chico ? 'mostrar' : puede ? 'crear' : 'sumarse')}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
    </Link>
  );
}
