'use client';

import { useEffect } from 'react';
import { BookMarked, LayoutGrid, Settings2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { balance } from '@/lib/world/game/state';
import { useSessionStore } from '../../state/useSessionStore';
import { useGameStore } from '../useGameStore';
import { useGameUi, type IslaTab } from '../useGameUi';
import { Camino } from './isla/Camino';
import { Guia } from './isla/Guia';
import { Misiones } from './isla/Misiones';
import { Mochila } from './isla/Mochila';
import { Tienda } from './isla/Tienda';

/**
 * "Tu isla" — everything the game keeps, one tap from the wallet or the
 * mission card: missions, the backpack and the shed, the shop, the field guide,
 * and the path of discoveries. The census (Bitácora), arranging and settings
 * are one more tap, from the header.
 */
const TABS: IslaTab[] = ['misiones', 'mochila', 'tienda', 'guia', 'camino'];

export function IslaSheet() {
  const t = useTranslations('mundo.juego');
  const screen = useGameUi((s) => s.screen);
  const open = useGameUi((s) => s.open);
  const close = useGameUi((s) => s.close);
  const state = useGameStore((s) => s.state);
  const isOpen = screen?.kind === 'isla';
  // Escape closes it, like every other screen of the game.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);
  if (screen?.kind !== 'isla' || !state) return null;
  const tab = screen.tab;
  const go = (hud: 'bitacora' | 'placement' | 'settings') => {
    close();
    useSessionStore.getState().setHud(hud);
  };

  const tool = 'flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-brote-cream';

  // Upright: header, a row of tabs, the content. Sideways: the same pieces as a
  // rail on the left, so the content gets the whole height.
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto_minmax(0,1fr)] bg-brote-ink/95 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-sm [grid-template-areas:'head_tools'_'tabs_tabs'_'body_body'] acostado:grid-cols-[11rem_minmax(0,1fr)] acostado:grid-rows-[auto_minmax(0,1fr)_auto] acostado:[grid-template-areas:'head_body'_'tabs_body'_'tools_body']">
      <header className="min-w-0 pb-2 pl-5 pt-[max(env(safe-area-inset-top),20px)] [grid-area:head] acostado:pb-0.5 acostado:pl-3 acostado:pt-1.5">
        <h2 className="font-display text-h2 font-bold text-brote-cream acostado:text-body acostado:leading-tight">{t('isla.titulo')}</h2>
        <p className="tnum truncate text-caption text-brote-sun">{t('isla.saldo', { n: balance(state) })}</p>
      </header>
      <div className="flex items-center gap-1.5 pb-2 pr-[4.25rem] pt-[max(env(safe-area-inset-top),20px)] [grid-area:tools] acostado:justify-between acostado:px-3 acostado:pb-1.5 acostado:pt-0.5">
        <button type="button" onClick={() => go('bitacora')} aria-label={t('isla.bitacora')} className={tool}>
          <BookMarked className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => go('placement')} aria-label={t('isla.acomodar')} className={tool}>
          <LayoutGrid className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => go('settings')} aria-label={t('isla.ajustes')} className={tool}>
          <Settings2 className="h-5 w-5" aria-hidden />
        </button>
      </div>
      {/* Always the same corner, upright or sideways. */}
      <button type="button" onClick={close} aria-label={t('cerrar')} className="absolute right-[max(env(safe-area-inset-right),1rem)] top-[max(env(safe-area-inset-top),20px)] z-10 flex h-11 w-11 items-center justify-center rounded-full bg-brote-cream text-brote-ink acostado:top-[var(--hud-t)]">
        <X className="h-5 w-5" aria-hidden />
      </button>
      <nav className="flex gap-0.5 overflow-x-auto px-3 pb-3 [grid-area:tabs] sm:gap-1 sm:px-4 acostado:min-h-0 acostado:flex-col acostado:gap-px acostado:overflow-y-auto acostado:px-2 acostado:pb-0" aria-label={t('isla.secciones')}>
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => open({ kind: 'isla', tab: id })}
            aria-current={tab === id ? 'page' : undefined}
            className={`min-h-[44px] shrink-0 rounded-full px-3 text-[13px] font-semibold transition-colors sm:px-4 acostado:max-h-12 acostado:min-h-[36px] acostado:flex-1 acostado:rounded-2xl acostado:text-left acostado:text-[14px] ${tab === id ? 'bg-brote-green text-white' : 'text-brote-cream/75 hover:bg-white/10'}`}
          >
            {t(`isla.tabs.${id}`)}
          </button>
        ))}
      </nav>
      <div className="min-h-0 touch-pan-y overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),24px)] [grid-area:body] acostado:border-l acostado:border-white/10 acostado:pr-16 acostado:pt-[var(--hud-t)]">
        <div className="mx-auto max-w-xl">
          {tab === 'misiones' && <Misiones />}
          {tab === 'mochila' && <Mochila />}
          {tab === 'tienda' && <Tienda />}
          {tab === 'guia' && <Guia />}
          {tab === 'camino' && <Camino />}
        </div>
      </div>
    </div>
  );
}
