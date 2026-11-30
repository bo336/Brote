'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Share2, X } from 'lucide-react';

import { RANK_BY_TIER } from '@/lib/ranks';
import { formatWhole } from '@/lib/impact';
import { scriptFor, type CeremonyScript } from '@/lib/world/ceremony';
import { discoveriesAt, type Discovery } from '@/lib/world/game/discoveries';
import { IMPACT_PROVENANCE } from '@/lib/world/config';
import type { ImpactTotals } from '@/lib/world/types';
import { cn } from '@/lib/utils/cn';
import { composeTierUpCard, shareCard, type ShareMeta } from '../share/ShareCard';
import { useSessionStore } from '../state/useSessionStore';

/**
 * The tier-up ceremony's cards.
 *
 * Beats 4, 5 and 6 (`08-WORLD-AND-PROGRESSION.md` §5): the rank name with one
 * Spanish line tying it to something the player actually did, the new verb
 * taught in one sentence, and the share card.
 *
 * **Nothing else is on this screen.** No upsell, no interstitial, no "next
 * goal", no streak nag (anti-pattern 10). The skip control is the only other
 * thing here, and it is deliberately quiet: it has to be findable without
 * competing with the thing it would skip.
 */
interface TierUpOverlayProps {
  /** The live WebGL canvas, for the "after" half of the card. */
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  totals: ImpactTotals;
  worldIndex: number;
  biomeName: string;
  growth: number;
  goal: number;
  streakDays?: number;
  /**
   * Marks a ceremony celebrated. "Seguir jugando" ends whatever is still queued
   * behind the one on screen, and those have to be marked too or they replay
   * on the next visit.
   */
  onCelebrated?: (script: CeremonyScript) => void;
}

/** Can this device hand a picture to the share sheet? Otherwise it downloads. */
function puedeCompartirArchivos(): boolean {
  try {
    if (typeof navigator === 'undefined' || !navigator.canShare) return false;
    return navigator.canShare({ files: [new File([new Blob()], 'brote.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/** Enough to feel like a lot, few enough to read in five seconds. */
const DISCOVER_MAX = 8;
const KIND_COLOR: Record<Discovery['kind'], string> = {
  lugar: '#5B6CF0', planta: '#1FB57A', estacion: '#E9B949', objeto: '#C9A45C', especie: '#E8574B',
};

/** Where the site name on the card comes from. */
const SITE_LABEL = 'brote.app';

export function TierUpOverlay({
  canvasRef,
  totals,
  worldIndex,
  biomeName,
  growth,
  goal,
  streakDays,
  onCelebrated,
}: TierUpOverlayProps) {
  const t = useTranslations('mundo.tierup');
  const tVerb = useTranslations('mundo.verb');
  const tKind = useTranslations('mundo.juego.camino.kind');
  const ceremony = useSessionStore((s) => s.ceremony);
  const reducedMotion = useSessionStore((s) => s.reducedMotion);
  const skipCeremony = useSessionStore((s) => s.skipCeremony);
  const endCeremonies = useSessionStore((s) => s.endCeremonies);
  const [sharing, setSharing] = useState(false);
  const [compartido, setCompartido] = useState(false);
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  useEffect(() => setPuedeCompartir(puedeCompartirArchivos()), []);
  /** Read by the Escape handler, which must not re-bind on every beat. */
  const beatRef = useRef(ceremony.beat);
  beatRef.current = ceremony.beat;

  const request = ceremony.request;
  const script = useMemo(
    () => (request === null ? null : scriptFor(request, { reducedMotion })),
    [request, reducedMotion],
  );

  /**
   * The line, with its figure filled in.
   *
   * Two of the eleven carry a number, and both are `medido` — real litres and
   * real actions, straight from the impact aggregate. Nothing here is modelled,
   * so nothing here needs a range or an `estimado` badge; if that ever changes,
   * `IMPACT_PROVENANCE` is what says so and the badge has to come with it.
   */
  const line = useMemo(() => {
    if (!script) return '';
    // A world completing has no impact figure to cite: it counts actions, not
    // litres, and inventing one for symmetry would be exactly the kind of
    // decorative number `13-IMPACT-MIRROR.md` forbids.
    if (script.kind === 'world') return t('worldline', { n: script.tier });
    const key = script.lineKey as 't1';
    // **Plain counts, not formatted quantities.** The Spanish already carries
    // the unit — "de {litros} litros que no gastaste" — so `formatWater`, which
    // switches to m³ above a thousand, printed "96 m³ litros". El Mojón wants
    // the unit-switching formatter; a sentence with the word already in it
    // wants the number and nothing else.
    if (script.tier === 7) return t(key, { litros: formatWhole(totals.water_l) });
    if (script.tier === 8) return t(key, { acciones: formatWhole(totals.actions ?? 0) });
    return t(key);
  }, [script, t, totals]);

  const measured = script?.kind === 'tier' && (script.tier === 7 || script.tier === 8);

  const meta = useMemo<ShareMeta>(
    () => ({
      worldIndex,
      biomeName,
      growth,
      goal,
      streakDays,
      line,
      siteLabel: SITE_LABEL,
      beforeLabel: t('antes'),
      afterLabel: t('ahora'),
    }),
    [worldIndex, biomeName, growth, goal, streakDays, line, t],
  );

  const onShare = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || sharing) return;
    setSharing(true);
    try {
      const blob = await composeTierUpCard(canvas, ceremony.before, meta, 'portrait');
      // Cancelling the share sheet returns false: nothing to say, the card stays.
      if (blob && (await shareCard(blob, `brote-${script?.kind ?? ''}-${script?.tier ?? ''}.png`))) setCompartido(true);
    } finally {
      setSharing(false);
    }
  }, [canvasRef, ceremony.before, meta, script, sharing]);

  /**
   * "Seguir jugando": the island comes back, now. It used to be `nextCeremony`,
   * which started the NEXT queued ceremony instead of closing, so the button
   * read "Volver a la isla" and put you in another cutscene (2026-11-29).
   */
  const seguir = useCallback(() => {
    const rest = endCeremonies();
    for (const r of rest) onCelebrated?.(scriptFor(r, { reducedMotion }));
    setCompartido(false);
  }, [endCeremonies, onCelebrated, reducedMotion]);

  // Escape skips, the same as the button. A ceremony that cannot be dismissed
  // from a keyboard is a ceremony that traps somebody.
  useEffect(() => {
    if (request === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (beatRef.current === 'share' || beatRef.current === 'return') seguir();
      else skipCeremony();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, skipCeremony, seguir]);

  if (!script || request === null) return null;
  const found = script.kind === 'tier' ? discoveriesAt(script.tier, 1).slice(0, DISCOVER_MAX) : [];
  const rank = RANK_BY_TIER[script.tier];
  const beat = ceremony.beat;
  const heading = script.kind === 'world' ? t('worldtitle', { n: script.tier }) : t('title', { rank: rank?.name_es ?? '' });

  return (
    <div
      // Above every HUD layer: the joystick zone and the top-right counters
      // used to paint over this and take its taps on a phone (2026-11-29).
      className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-end pb-[var(--hud-b)] pl-[var(--hud-l)] pr-[var(--hud-r)] pt-[var(--hud-t)]"
      role="status"
      aria-live="polite"
    >
      {/* Skip. Present from the first frame and never in the way — one tap
          jumps to the end, and the card is still made (§5). */}
      {beat !== 'share' && beat !== 'return' && (
        <button
          type="button"
          onClick={skipCeremony}
          className="pointer-events-auto absolute right-[var(--hud-r)] top-[var(--hud-t)] min-h-[44px] rounded-pill bg-brote-ink/70 px-5 py-2.5 text-small font-semibold text-brote-cream backdrop-blur-sm"
        >
          {t('skip')}
        </button>
      )}

      {beat === 'title' && (
        <Card>
          {/* The one allowed gradient in the game, on the one word it is for. */}
          <h2 className="bg-gradient-to-r from-brote-green to-brote-lime bg-clip-text text-display text-transparent">
            {heading}
          </h2>
          <p className="mt-2 text-body text-brote-cream">{line}</p>
          {measured && (
            <span className="mt-3 inline-block rounded-pill bg-brote-green/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brote-lime">
              {IMPACT_PROVENANCE.water}
            </span>
          )}
        </Card>
      )}

      {beat === 'verb' && script.verbs[0] && (
        <Card>
          <p className="text-h2 text-brote-cream">
            {t('newverb', { verbo: tVerb(script.verbs[0]) })}
          </p>
        </Card>
      )}

      {beat === 'discover' && found.length > 0 && (
        <Card>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brote-lime">{t('descubriste')}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {found.map((d) => (
              <li key={`${d.kind}:${d.name}`} className="flex items-center gap-1.5 rounded-pill bg-white/10 px-3 py-1.5 text-caption text-brote-cream">
                <span className="h-2 w-2 rounded-full" style={{ background: d.color ?? KIND_COLOR[d.kind] }} />
                <span className="font-semibold">{d.name}</span>
                <span className="opacity-60">· {tKind(d.kind)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-body text-brote-cream/85">{t('descubristeLine')}</p>
        </Card>
      )}

      {(beat === 'share' || beat === 'return') && (
        <Card interactive>
          {/* What this card is, in one look: the rank reached, that the island
              is yours again, and ONE optional extra. It used to offer "Guardar
              el antes y después", "Guardar cuadrado" and "Volver a la isla":
              two "save" buttons that opened the phone's share sheet and a way
              back that did not close (2026-11-29). */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brote-lime">{t('listo.eyebrow')}</p>
              <h2 className="mt-1 font-display text-h2 font-bold leading-tight text-brote-cream">{heading}</h2>
            </div>
            <button
              type="button"
              onClick={seguir}
              aria-label={t('listo.cerrar')}
              className="pointer-events-auto -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brote-cream/80 transition-colors hover:bg-white/10 hover:text-brote-cream"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <p className="mt-1.5 text-small leading-relaxed text-brote-cream/80">
            {compartido ? t('listo.compartido') : puedeCompartir ? t('listo.cuerpoCompartir') : t('listo.cuerpoDescargar')}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={seguir}
              className="pointer-events-auto min-h-[48px] rounded-pill bg-brote-cream px-5 py-3 text-body font-bold text-brote-ink transition-transform active:scale-[0.98]"
            >
              {t('listo.seguir')}
            </button>
            <button
              type="button"
              onClick={() => void onShare()}
              disabled={sharing}
              className={cn(
                'pointer-events-auto flex min-h-[48px] items-center justify-center gap-2 rounded-pill border border-white/25 px-5 py-3 text-small font-semibold text-brote-cream transition-colors hover:bg-white/10',
                sharing && 'opacity-60',
              )}
            >
              {puedeCompartir ? <Share2 className="h-4 w-4" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
              {sharing ? t('listo.armando') : puedeCompartir ? t('listo.compartir') : t('listo.descargar')}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

/**
 * One card, one message. The ceremony never stacks two. The last card is
 * `interactive`: a tap in its padding lands on the card, not on the world
 * behind it (where it started a camera drag).
 */
function Card({ children, interactive = false }: { children: React.ReactNode; interactive?: boolean }) {
  return (
    <div
      className={cn(
        'mx-auto max-h-full w-full max-w-md rounded-2xl bg-brote-ink/85 p-5 backdrop-blur-sm acostado:mr-0 acostado:max-w-sm acostado:p-4',
        interactive && 'touch-pan-y overflow-y-auto overscroll-contain',
        interactive ? 'pointer-events-auto shadow-2xl' : 'pointer-events-none',
      )}
    >
      {children}
    </div>
  );
}
