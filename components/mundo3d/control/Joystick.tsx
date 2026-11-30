'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils/cn';

import { HAPTIC_MS, JOYSTICK } from '@/lib/world/config';
import { useAcostado, useTactil } from '../hud/useMedia';
import { clearStickInput, setStickInput } from './useInput';
import { useSessionStore } from '../state/useSessionStore';

/**
 * The floating-origin joystick. Hand-rolled, ~120 lines
 * (`18-DECISIONS.md` T8): nipplejs manipulates the DOM and fights React, and
 * ecctrl drags Rapier WASM in for a game that needs no physics.
 *
 * **Floating origin is the single highest-impact input rule.** The stick spawns
 * wherever the thumb lands inside the activation zone, which removes "find the
 * stick without looking" entirely. Nothing is drawn until you touch it.
 *
 * Pointer Events with `setPointerCapture`, tracking `pointerId`, so a second
 * finger — an interaction tap — never hijacks the stick, and capture survives
 * the thumb sliding outside the zone.
 */
interface JoystickProps {
  /** Disabled during a ceremony or while a sheet is open. */
  enabled?: boolean;
  /** Fires once when the stick crosses the run threshold. */
  onRun?: () => void;
}

interface StickState {
  pointerId: number;
  originX: number;
  originY: number;
}

/** Set while a stick is mounted: lets go of its thumb, which turned out to be half of a pinch. */
let dropStick: (() => void) | null = null;

/** The camera's pinch takes the stick's thumb (`useCameraDrag`). */
export function yieldStick(): void {
  dropStick?.();
}

export function Joystick({ enabled = true, onRun }: JoystickProps) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<StickState | null>(null);
  const wasRunningRef = useRef(false);
  // Only the visible knob is React state, and only while a thumb is down.
  const [visual, setVisual] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const zone = useAcostado() ? JOYSTICK.acostado : JOYSTICK;
  const touch = useTactil();

  useEffect(() => {
    dropStick = () => {
      if (!stateRef.current) return;
      stateRef.current = null;
      wasRunningRef.current = false;
      clearStickInput();
      setVisual(null);
    };
    return () => {
      dropStick = null;
    };
  }, []);

  const write = useCallback(
    (clientX: number, clientY: number, origin: StickState) => {
      const dx = clientX - origin.originX;
      const dy = clientY - origin.originY;
      const distance = Math.hypot(dx, dy);
      const clamped = Math.min(distance, JOYSTICK.maxRadiusPx);
      const magnitude = clamped / JOYSTICK.maxRadiusPx;

      if (magnitude < JOYSTICK.deadZone) {
        // Below the dead zone this is thumb tremor. Under 8% you get drift;
        // over 15% the first millimetre feels dead.
        setStickInput(0, 0, 0, true);
        setVisual({ x: origin.originX, y: origin.originY, dx: 0, dy: 0 });
        return;
      }

      const nx = dx / (distance || 1);
      const ny = dy / (distance || 1);
      useSessionStore.getState().markControl('move');
      // Screen down is world forward: the camera looks along -Z.
      setStickInput(nx, ny, magnitude, true);

      const running = magnitude >= JOYSTICK.runThreshold;
      if (running && !wasRunningRef.current) {
        onRun?.();
        // A haptic tick at the threshold is how you feel the gear change.
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(HAPTIC_MS);
          } catch {
            /* vibration is a nicety, never a requirement */
          }
        }
      }
      wasRunningRef.current = running;
      setVisual({ x: origin.originX, y: origin.originY, dx: nx * clamped, dy: ny * clamped });
    },
    [onRun],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // A mouse has WASD for a stick; a click in the corner is a camera drag.
      if (!enabled || stateRef.current || e.pointerType === 'mouse') return;
      const origin: StickState = { pointerId: e.pointerId, originX: e.clientX, originY: e.clientY };
      stateRef.current = origin;
      e.currentTarget.setPointerCapture(e.pointerId);
      write(e.clientX, e.clientY, origin);
    },
    [enabled, write],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const origin = stateRef.current;
      // Track the id: a second finger elsewhere must not move this stick.
      if (!origin || e.pointerId !== origin.pointerId) return;
      write(e.clientX, e.clientY, origin);
    },
    [write],
  );

  const release = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const origin = stateRef.current;
    if (!origin || e.pointerId !== origin.pointerId) return;
    stateRef.current = null;
    wasRunningRef.current = false;
    clearStickInput();
    // No return animation: the input damps to zero in ~150 ms and the stick
    // simply stops being drawn.
    setVisual(null);
  }, []);

  return (
    <div
      ref={zoneRef}
      // **Disabled means invisible to touch, not just inert.** The zone is the
      // bottom-left 45% × 55% of the screen; while a ceremony card or a sheet
      // sat there it still swallowed every tap, so on a phone the card's
      // buttons could not be pressed and the island could not be left — the
      // bug report of 2026-11-29. The early return in `onPointerDown` made it
      // ignore the touch; it did not let the touch through.
      className={cn('joystick-zone absolute bottom-0 left-0 touch-none', enabled ? 'pointer-events-auto' : 'pointer-events-none')}
      style={{
        width: `${zone.zoneWidthPct * 100}%`,
        height: `${zone.zoneHeightPct * 100}%`,
        // The iOS home indicator sits exactly where a left thumb rests.
        paddingBottom: `max(env(safe-area-inset-bottom), ${JOYSTICK.safeAreaMinPx}px)`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      aria-hidden
    >
      {/* Where the left thumb goes, drawn faintly while nobody is touching: a
          stick that only exists once touched is one a new player never finds.
          The real one still appears wherever the thumb lands. */}
      {!visual && enabled && touch && (
        <span
          className="pointer-events-none absolute flex items-center justify-center rounded-full border-2 border-white/30 bg-brote-ink/15"
          style={{
            width: JOYSTICK.maxRadiusPx * 2,
            height: JOYSTICK.maxRadiusPx * 2,
            left: 'calc(var(--hud-l, 16px) + 16px)',
            bottom: 'calc(var(--hud-b, 16px) + 8px)',
          }}
        >
          <span
            className="rounded-full bg-white/35"
            style={{ width: JOYSTICK.maxRadiusPx * 0.75, height: JOYSTICK.maxRadiusPx * 0.75 }}
          />
        </span>
      )}
      {visual && (
        <>
          <span
            className="pointer-events-none fixed rounded-full border border-white/40 bg-white/10"
            style={{
              width: JOYSTICK.maxRadiusPx * 2,
              height: JOYSTICK.maxRadiusPx * 2,
              left: visual.x - JOYSTICK.maxRadiusPx,
              top: visual.y - JOYSTICK.maxRadiusPx,
            }}
          />
          <span
            className="pointer-events-none fixed rounded-full bg-white/70"
            style={{
              width: JOYSTICK.maxRadiusPx * 0.75,
              height: JOYSTICK.maxRadiusPx * 0.75,
              left: visual.x + visual.dx - JOYSTICK.maxRadiusPx * 0.375,
              top: visual.y + visual.dy - JOYSTICK.maxRadiusPx * 0.375,
            }}
          />
        </>
      )}
    </div>
  );
}
