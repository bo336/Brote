'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Backpack, ChevronsUp, HelpCircle, Minus, Plus, Sprout } from 'lucide-react';

import { useEffect } from 'react';

import { CAMERA, INTERACT, JOYSTICK } from '@/lib/world/config';
import { haptic } from '@/lib/utils/haptics';
import { ActionButton } from '../interaction/ActionButton';
import { Joystick } from '../control/Joystick';
import { requestJump } from '../control/useInput';
import { BotonPantallaCompleta } from './BotonPantallaCompleta';
import { usePlayerStore } from '../state/usePlayerStore';
import { record } from '@/lib/world/telemetry';
import { useSessionStore } from '../state/useSessionStore';
import { balance, bagCap, bagCount } from '@/lib/world/game/state';
import { useGameStore } from '../game/useGameStore';
import { useGameUi } from '../game/useGameUi';

/**
 * The HUD is **nearly empty**, and that is the design (`16-UI-AUDIO-A11Y.md` §1).
 *
 * Four elements during normal play and no fifth: the invisible joystick zone,
 * the action button when something is interactable, the exit affordance, and
 * the semillas counter. A game HUD covered in meters is the fastest way to make
 * this feel like an app again.
 *
 * **Not here:** XP, rank progress, streak, impact numbers, quest lists, a
 * minimap, notifications, any upsell. Those live in the app, at the Mojón, or
 * in the Bitácora.
 */
/** How long a locked-verb hint stays on screen. */
const HINT_MS = 2600;
/** A description is longer than a barrier's sentence, so it stays longer. */
const NOTE_MS = 4200;
/** Slack so a note cleared by its own timer never counts as a skip. */
const CLEAR_SLOP_MS = 250;
/** A visitor's line is the longest thing the world says, so it stays longest. */
const CAST_MS = 9000;
/** The jump button: a thumb-sized circle, stacked above the action button's slot. */
const JUMP_BUTTON_PX = 64;
const JUMP_BUTTON_LIFT_PX = 80;
/** The zoom pair, under the counter row. */
const ZOOM_BUTTON_PX = 44;
const ZOOM_BELOW_TOP_PX = 52;

export function HUD({ onOpenBitacora }: {
  /**
   * Open the census. **The only thing this HUD opens.**
   *
   * `16-UI-AUDIO-A11Y.md` §1 permits four elements during play — joystick,
   * action button, back, semillas counter — and a settings gear and a placement
   * button used to sit here as a fifth and a sixth. Both are sheets, and §1
   * lists sheets as things you reach *through* something rather than as HUD.
   * They open from inside the Bitácora now, which the counter opens: everything
   * is one tap further away, and the HUD is four.
   */
  onOpenBitacora: () => void;
}) {
  const t = useTranslations('mundo');
  const tBitacora = useTranslations('mundo.bitacora');
  const tJuego = useTranslations('mundo.juego');
  const router = useRouter();
  // The WORLD's semillas and backpack — never the app's balance (`docs/MUNDO_JUEGO.md` §3.11).
  const game = useGameStore((s) => s.state);
  const semillas = game ? balance(game) : 0;
  const bagUsed = game ? bagCount(game.bag) : 0;
  const bagMax = game ? bagCap(game) : 0;
  const openIsla = () => useGameUi.getState().open({ kind: 'isla', tab: 'misiones' });
  const hud = useSessionStore((s) => s.hud);
  const lockedHint = useSessionStore((s) => s.lockedHint);
  const setLockedHint = useSessionStore((s) => s.setLockedHint);
  const note = useSessionStore((s) => s.note);
  const noteValues = useSessionStore((s) => s.noteValues);
  const castBeat = useSessionStore((s) => s.castBeat);
  const setCastBeat = useSessionStore((s) => s.setCastBeat);
  const setNote = useSessionStore((s) => s.setNote);
  const helpOpen = useSessionStore((s) => s.helpOpen);
  const setHelpOpen = useSessionStore((s) => s.setHelpOpen);
  const playing = hud === 'play';

  /**
   * A soft barrier says one sentence and then gets out of the way. Never a
   * modal, never a nag, and never an invisible wall with no explanation
   * (`10-CONTROLS-AND-CAMERA.md` §2.6).
   */
  useEffect(() => {
    if (!lockedHint) return;
    const id = setTimeout(() => setLockedHint(null), HINT_MS);
    return () => clearTimeout(id);
  }, [lockedHint, setLockedHint]);

  /** The day's beat clears itself too, after long enough to read it twice. */
  useEffect(() => {
    if (!castBeat) return;
    const id = setTimeout(() => setCastBeat(null), CAST_MS);
    return () => clearTimeout(id);
  }, [castBeat, setCastBeat]);

  /**
   * A description clears itself too, and gets longer to read than a barrier.
   *
   * **A learning beat that leaves early is a skip.** `12-LEARNING.md` §2 asks
   * for `learning_beat_shown` and `learning_beat_skipped`, and this is where
   * the second one happens: the note was replaced or the player walked into
   * something else before it had been on screen long enough to read. Above a
   * 20% skip rate the instruction is to shorten the copy, not to conclude
   * anything about whether people like learning.
   */
  useEffect(() => {
    if (!note) return;
    const isLearning = note.startsWith('fact.');
    const shownAt = Date.now();
    const id = setTimeout(() => setNote(null), NOTE_MS);
    return () => {
      clearTimeout(id);
      if (isLearning && Date.now() - shownAt < NOTE_MS - CLEAR_SLOP_MS) {
        record('learning_beat_skipped');
      }
    };
  }, [note, setNote]);

  /**
   * `Tab` opens the Bitácora on desktop (`16-UI-AUDIO-A11Y.md` §3). Bound only
   * while playing, so it cannot fight a sheet's own focus traversal — which is
   * the other thing `Tab` has to keep doing.
   */
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      openIsla();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, onOpenBitacora]);

  // Every edge comes from `--hud-*` (`globals.css`), which keeps controls out
  // from under the notch — on a side, when the phone is held sideways.
  const safeTop = { top: 'var(--hud-t)' };

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* The joystick zone: invisible until a thumb lands in it. */}
      <div className="pointer-events-auto">
        <Joystick enabled={playing} />
      </div>

      <button
        type="button"
        onClick={() => router.back()}
        aria-label={t('exit')}
        className="pointer-events-auto absolute left-[var(--hud-l)] flex items-center justify-center rounded-full bg-brote-ink/50 text-white backdrop-blur-sm transition-transform active:scale-95"
        style={{ ...safeTop, width: INTERACT.buttonMinPx, height: INTERACT.buttonMinPx }}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden />
      </button>

      {/* Hidden during a ceremony: it sat exactly over the ceremony's "Saltear"
          and, being later in the tree, took its taps (2026-11-29). */}
      {hud !== 'cutscene' && (
      <div
        className="absolute right-[var(--hud-r)] flex h-12 items-center gap-3"
        style={safeTop}
      >
        <BotonPantallaCompleta />
        {/* How to play, again — the help strip hides once every control is used. */}
        <button
          type="button"
          onClick={() => setHelpOpen(!helpOpen)}
          aria-label={t('guide.open')}
          // 44 px to the thumb (it was 32), the same 32 px circle to the eye.
          className="pointer-events-auto -m-1.5 flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brote-ink/45 text-white backdrop-blur-sm">
            <HelpCircle className="h-4 w-4" aria-hidden />
          </span>
        </button>
{/* Semillas: small, and it fades back after a gain.

            **It is also how the Bitácora opens.** `16-UI-AUDIO-A11Y.md` §1
            allows four elements on screen during play and a Bitácora button is
            not one of them — but the counter already is, and tapping the thing
            that counts what you have collected to see what you have collected
            costs no fifth element and needs no explaining. `Tab` does the same
            on desktop (§3). */}
        <button
          type="button"
          onClick={openIsla}
          aria-label={tJuego('isla.abrir')}
          className="tnum pointer-events-auto flex min-h-[44px] items-center gap-2.5 rounded-pill bg-brote-ink/45 px-3.5 py-2 text-caption font-bold text-white backdrop-blur-sm transition-transform active:scale-95"
        >
          <span className="flex items-center gap-1 text-brote-sun">
            <Sprout className="h-3.5 w-3.5" aria-hidden />
            {semillas}
          </span>
          <span className={`flex items-center gap-1 ${bagUsed >= bagMax && bagMax > 0 ? 'text-brote-coral' : ''}`}>
            <Backpack className="h-3.5 w-3.5" aria-hidden />
            {bagUsed}/{bagMax}
          </span>
        </button>
      </div>
      )}

      {/* Zoom, where anyone can find it. The 2026-09-16 playtest asked for zoom
          and never found the wheel, and on a phone a pinch fights the joystick.
          The owner's call over the four-element rule. */}
      {playing && (
        <div
          className="pointer-events-auto absolute right-[var(--hud-r)] flex flex-col items-center rounded-full bg-brote-ink/40 text-white backdrop-blur-sm"
          style={{ top: `calc(var(--hud-t) + ${ZOOM_BELOW_TOP_PX}px)` }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label={t('zoomIn')}
            onClick={() => useSessionStore.getState().zoom?.(1 / CAMERA.stepZoom)}
            className="flex items-center justify-center rounded-full transition-transform active:scale-90"
            style={{ width: ZOOM_BUTTON_PX, height: ZOOM_BUTTON_PX }}
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
          <span className="h-px w-5 bg-white/25" aria-hidden />
          <button
            type="button"
            aria-label={t('zoomOut')}
            onClick={() => useSessionStore.getState().zoom?.(CAMERA.stepZoom)}
            className="flex items-center justify-center rounded-full transition-transform active:scale-90"
            style={{ width: ZOOM_BUTTON_PX, height: ZOOM_BUTTON_PX }}
          >
            <Minus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {/* The day's visitor. Below the caption slot, never in it: it is the one
          thing on screen nobody asked for, so it never displaces something
          they did. */}
      {castBeat && !lockedHint && !note && (
        <p
          className="absolute inset-x-0 bottom-44 mx-auto w-fit max-w-[80%] rounded-2xl bg-brote-ink/60 px-4 py-2 text-center text-small text-brote-cream backdrop-blur-sm acostado:bottom-[5.5rem] acostado:max-w-[46%]"
          role="status"
        >
          <span className="font-semibold">{t(castBeat.nameKey)}: </span>
          {t(castBeat.key)}
        </p>
      )}

      {/* One line at a time. A soft barrier and a thing you just read share
          the slot, and the barrier wins — it is answering something you tried
          to do, which is more urgent than something you chose to read. */}
      {(lockedHint || note) && (
        <p
          className="absolute inset-x-0 bottom-32 mx-auto w-fit max-w-[80%] rounded-pill bg-brote-ink/70 px-4 py-2 text-center text-small text-white backdrop-blur-sm acostado:bottom-[var(--hud-b)] acostado:max-w-[44%] acostado:rounded-2xl"
          role="status"
        >
          {lockedHint ? t(`locked.${lockedHint === 'swim' ? 'swim' : 'climb'}`) : t(note!, noteValues)}
        </p>
      )}

      {playing && (
        <div className="pointer-events-auto">
          <ActionButton />
          {/* The jump, for a thumb. A keyboard has Space; a fine pointer never sees this. */}
          <button
            type="button"
            aria-label={t('controls.jump')}
            onPointerDown={(e) => {
              e.stopPropagation();
              haptic('light');
              requestJump();
            }}
            className="absolute right-[calc(var(--hud-r)+0.5rem)] flex touch-none items-center justify-center rounded-full border border-white/25 bg-brote-ink/45 text-white backdrop-blur-sm transition-transform active:scale-90 [@media(pointer:fine)]:hidden"
            style={{
              bottom: `calc(var(--hud-b) + ${JUMP_BUTTON_LIFT_PX}px)`,
              width: JUMP_BUTTON_PX,
              height: JUMP_BUTTON_PX,
            }}
          >
            <ChevronsUp className="h-6 w-6" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
