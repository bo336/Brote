'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { HelpCircle, MessageCircle, Newspaper, Users, X } from 'lucide-react';
import { AvisoPlataforma } from '@/components/legal/AvisoPlataforma';

const CLAVE = 'brote.plaza.explicada';

/**
 * Qué es la Plaza, para quien nunca usó una red con muro. La primera vez se ve
 * entera; al cerrarla queda en una línea, que la vuelve a abrir. El aviso de
 * plataforma está siempre a la vista, abierta o cerrada.
 */
export function QueEsLaPlaza() {
  const t = useTranslations('feed.queEs');
  // `null` hasta leer el navegador: así no aparece y desaparece en cada visita.
  const [abierta, setAbierta] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      setAbierta(localStorage.getItem(CLAVE) !== '1');
    } catch {
      setAbierta(false);
    }
  }, []);

  function cerrar() {
    setAbierta(false);
    try {
      localStorage.setItem(CLAVE, '1');
    } catch {
      /* sin almacenamiento: se vuelve a mostrar la próxima vez */
    }
  }

  const puntos = [
    { Icon: Newspaper, texto: t('leer') },
    { Icon: MessageCircle, texto: t('contar') },
    { Icon: Users, texto: t('seguir') },
  ];

  return (
    <section aria-label={t('titulo')}>
      {abierta ? (
        <div className="rounded-card border border-primary/25 bg-primary/[0.06] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-h3 font-bold leading-tight">{t('titulo')}</h2>
              <p className="mt-1 text-small leading-relaxed text-muted-foreground">{t('bajada')}</p>
            </div>
            <button
              type="button"
              onClick={cerrar}
              aria-label={t('cerrar')}
              className="press -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {puntos.map(({ Icon, texto }) => (
              <li key={texto} className="flex items-start gap-2.5 text-small leading-snug">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>{texto}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={cerrar} className="press mt-3 min-h-[44px] text-small font-semibold text-primary">
            {t('entendido')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAbierta(true)}
          className="press inline-flex min-h-[36px] items-center gap-1.5 text-small font-semibold text-primary"
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
          {t('titulo')}
        </button>
      )}
      <AvisoPlataforma donde="plaza" className="mt-1.5" />
    </section>
  );
}
