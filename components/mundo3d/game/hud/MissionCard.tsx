'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useSessionStore } from '../../state/useSessionStore';
import { useMissionView } from '../scene/MissionGuide';
import { useGameUi } from '../useGameUi';

/**
 * The one next thing, under the back button: the current chapter of the story
 * (who asks, where), or today's mission, or simply what the island most needs.
 *
 * One card, never a list — the list is one tap away (the card opens the
 * missions tab). The beacon in the world shows where; the card says what,
 * how far along, and how far away.
 */
const SPRING = { type: 'spring', stiffness: 420, damping: 32 } as const;

export function MissionCard() {
  const t = useTranslations('mundo.juego');
  const view = useMissionView((s) => s.view);
  const distance = useSessionStore((s) => s.objective?.distanceM ?? null);
  if (!view) return null;
  const pct = view.progress ? Math.round((view.progress.done / Math.max(1, view.progress.total)) * 100) : null;
  const Icon = view.kind === 'daily' ? Sun : Compass;

  return (
    <div
      // Under the back button when upright; beside it, one short card, sideways —
      // there the left half below the top row belongs to the walking thumb.
      className="pointer-events-auto absolute left-[var(--hud-l)] top-[calc(var(--hud-t)+3.75rem)] max-w-[min(21rem,68vw)] acostado:left-[calc(var(--hud-l)+3.75rem)] acostado:top-[var(--hud-t)] acostado:w-max acostado:max-w-[min(19rem,38vw)]"
    >
      <AnimatePresence mode="wait">
        <motion.button
          type="button"
          key={view.id}
          onClick={() => useGameUi.getState().open({ kind: 'isla', tab: 'misiones' })}
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={SPRING}
          className="block w-full rounded-2xl bg-brote-ink/65 px-3.5 py-2.5 text-left text-white shadow-soft-lg backdrop-blur-md active:scale-[0.99] acostado:px-3 acostado:py-1.5"
          aria-label={t('mision', { title: view.title })}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-brote-sun">
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{view.eyebrow}</span>
          </p>
          <p className="mt-0.5 font-display text-[15px] font-semibold leading-snug acostado:mt-0 acostado:truncate acostado:text-[13.5px]">{view.title}</p>
          {/* The whole sentence is one tap away; sideways there is no room for it. */}
          {view.ask && <p className="mt-0.5 text-[12.5px] leading-snug text-white/80 acostado:hidden">{view.ask}</p>}
          {view.need && <p className="mt-1 text-[12px] font-semibold leading-snug text-brote-sun acostado:mt-0 acostado:truncate">{view.need}</p>}
          {(pct !== null || (distance ?? 0) > 6) && (
            <div className="mt-1.5 flex items-center gap-2.5 acostado:mt-0.5">
              {pct !== null && (
                <>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-brote-sun transition-[width] duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="tnum text-[11px] text-white/75">{view.progress!.done}/{view.progress!.total}</span>
                </>
              )}
              {(distance ?? 0) > 6 && <span className="tnum text-[11px] text-white/70">{Math.round(distance!)} m</span>}
            </div>
          )}
        </motion.button>
      </AnimatePresence>
    </div>
  );
}
