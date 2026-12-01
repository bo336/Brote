'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Smartphone } from 'lucide-react';

import { useSessionStore } from '../state/useSessionStore';
import { useMedia, useTactil } from './useMedia';

/**
 * "Turn the phone" — suggested once, on a phone held upright.
 *
 * Sideways is the comfortable way to play, so the world says so before the
 * how-to guide opens (which then shows already turned). **It is an invitation,
 * never a wall**, and it never turns or locks the screen: playing upright keeps
 * working, and the phone can be turned at any moment after. Closing it is not a
 * choice of orientation — it only stops the suggestion from showing again.
 */
const KEY = 'brote.mundo.vertical.v1';

function yaContestado(): boolean {
  try {
    return !!window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked: asking on every visit would be nagging.
    return true;
  }
}

export function GiraElTelefono() {
  const t = useTranslations('mundo.giro');
  const tactil = useTactil();
  // A phone, not a tablet: upright and narrow.
  const parado = useMedia('(orientation: portrait) and (max-width: 600px)');
  const setGiroPendiente = useSessionStore((s) => s.setGiroPendiente);
  const ready = useSessionStore((s) => s.ready);
  const hud = useSessionStore((s) => s.hud);
  const [contestado, setContestado] = useState(true);
  useEffect(() => setContestado(yaContestado()), []);

  const pendiente = tactil && parado && !contestado;
  // Held while the question stands, so the guide waits its turn.
  useEffect(() => {
    setGiroPendiente(pendiente);
    return () => setGiroPendiente(false);
  }, [pendiente, setGiroPendiente]);

  const contestar = () => {
    try {
      window.localStorage.setItem(KEY, '1');
    } catch {
      // Private mode: it simply asks again next time.
    }
    setContestado(true);
  };

  // Turning the phone is the answer.
  useEffect(() => {
    if (!tactil || contestado || parado) return;
    if (window.matchMedia('(orientation: landscape)').matches) contestar();
  }, [tactil, contestado, parado]);

  if (!pendiente || !ready || hud !== 'play') return null;

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-brote-ink/80 px-6 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="giro-titulo"
    >
      <div className="flex w-full max-w-sm flex-col items-center text-center text-brote-cream">
        <Smartphone className="h-16 w-16 animate-[girar_2.4s_ease-in-out_infinite] text-brote-lime motion-reduce:rotate-90 motion-reduce:animate-none" aria-hidden />
        <h2 id="giro-titulo" className="mt-5 font-display text-h1 font-bold">{t('titulo')}</h2>
        <p className="mt-2 text-small leading-relaxed text-brote-cream/80">{t('cuerpo')}</p>
        <p className="mt-2 text-caption leading-relaxed text-brote-cream/60">{t('traba')}</p>
        {/* Nothing here turns the screen: turning the phone is the "yes", and
            this card closes by itself when it happens. */}
        <div className="mt-6 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={contestar}
            className="min-h-[48px] rounded-pill border border-white/25 px-5 text-small font-semibold"
          >
            {t('quedarme')}
          </button>
        </div>
      </div>
      <style>{`@keyframes girar { 0%, 20% { transform: rotate(0deg) } 55%, 85% { transform: rotate(90deg) } 100% { transform: rotate(0deg) } }`}</style>
    </div>
  );
}
