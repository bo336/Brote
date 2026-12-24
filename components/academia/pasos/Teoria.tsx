'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Calculator, ChevronDown } from 'lucide-react';
import { EscenaAnimada } from '@/components/academia/EscenaAnimada';
import { ideas } from '@/lib/academia/corto';
import { elegirEscena } from '@/lib/academia/escenas';
import type { PayloadEjemplo, PayloadTeoria } from '@/lib/academia/modelo';
import { cn } from '@/lib/utils/cn';
import { Grafico } from './piezas';

/**
 * Las tarjetas que enseñan: un dibujo que se mueve, un título y una idea en una
 * o dos frases (`ideas`). El texto completo, la lista y la nota están detrás de
 * "Saber más": para contestar alcanza con lo que se ve. Los gráficos sí se
 * muestran siempre, porque hay preguntas que se contestan mirándolos.
 */
export function Teoria({ payload, color, rama }: { payload: PayloadTeoria; color: string; rama: string }) {
  const t = useTranslations('arbol');
  const [abierto, setAbierto] = useState(false);
  const claves = ideas(payload.cuerpo);
  const hayDetalle = payload.cuerpo.join(' ') !== claves.join(' ') || !!payload.lista?.length || !!payload.nota;
  return (
    <article className="aparece">
      <EscenaAnimada escena={elegirEscena(rama, payload.titulo, claves.join(' '))} color={color} className="h-44 sm:h-56" />
      <h2 className="mt-5 text-balance font-display text-h1 font-extrabold leading-tight">{payload.titulo}</h2>

      {payload.destacado ? (
        <div className="mt-4 flex items-center gap-3 rounded-card p-4" style={{ backgroundColor: `${color}1f` }}>
          <span className="tnum shrink-0 font-display text-display-l font-extrabold leading-none">{payload.destacado.valor}</span>
          <span className="text-small leading-snug">{payload.destacado.texto}</span>
        </div>
      ) : null}

      {!abierto ? (
        <div className="mt-3 space-y-3">
          {claves.map((p, i) => (
            <p key={i} className="max-w-prose text-[1.125rem] leading-relaxed">
              {p}
            </p>
          ))}
        </div>
      ) : (
        <div className="mt-3 space-y-3.5">
          {payload.cuerpo.map((p, i) => (
            <p key={i} className="max-w-prose text-body leading-relaxed">
              {p}
            </p>
          ))}
          {payload.lista?.length ? (
            <ul className="space-y-2">
              {payload.lista.map((x, i) => (
                <li key={i} className="flex items-start gap-2.5 text-small leading-relaxed">
                  <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          ) : null}
          {payload.nota ? <p className="text-small italic leading-relaxed text-muted-foreground">{payload.nota}</p> : null}
        </div>
      )}

      {payload.datos ? (
        <div className="mt-4">
          <Grafico datos={payload.datos} color={color} />
        </div>
      ) : null}

      {hayDetalle ? (
        <button
          type="button"
          onClick={() => setAbierto((x) => !x)}
          aria-expanded={abierto}
          className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-small font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {abierto ? t('leerMenos') : t('saberMas')}
          <ChevronDown className={cn('h-4 w-4 transition-transform', abierto && 'rotate-180')} aria-hidden />
        </button>
      ) : null}
    </article>
  );
}

/**
 * Un ejemplo resuelto: el planteo, cada paso numerado y el resultado. Es lo
 * que se muestra antes del primer cálculo de una sesión, así nadie tiene que
 * adivinar el método en el momento de ser evaluado.
 */
export function Ejemplo({ payload, color }: { payload: PayloadEjemplo; color: string }) {
  const t = useTranslations('arbol');
  return (
    <article>
      <p className="eyebrow flex items-center gap-1.5" style={{ color }}>
        <Calculator className="h-3.5 w-3.5" aria-hidden />
        {t('ejemploResuelto')}
      </p>
      <h2 className="mt-1.5 text-balance font-display text-h1 font-extrabold leading-tight">{payload.titulo}</h2>
      <p className="mt-3 max-w-prose rounded-card bg-surface-2 p-4 text-body leading-relaxed">{payload.planteo}</p>
      {payload.datos ? (
        <div className="mt-4">
          <Grafico datos={payload.datos} color={color} />
        </div>
      ) : null}
      <ol className="mt-4 space-y-3">
        {payload.pasos.map((p, i) => (
          <li key={i} className="flex items-start gap-3">
            <span
              className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-small font-extrabold text-white"
              style={{ backgroundColor: color }}
              aria-hidden
            >
              {i + 1}
            </span>
            <p className="min-w-0 flex-1 pt-0.5 text-body leading-relaxed">
              <span className="sr-only">{t('pasoN', { n: i + 1 })}: </span>
              {p}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-card border-2 p-4 text-body font-semibold leading-relaxed" style={{ borderColor: color }}>
        {payload.resultado}
      </p>
    </article>
  );
}
