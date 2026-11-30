/**
 * The phone held sideways — the comfortable way to play: a thumb on each side.
 * It gets its own arrangement of the HUD, because height is what runs out
 * (about 390 px, 310 with a browser's address bar).
 *
 * A tablet or a laptop in landscape is **not** this: they have height to spare
 * and keep the ordinary layout. No imports here, so `tailwind.config.ts` can
 * read the same media query the code does.
 */
export const ACOSTADO_MAX_ALTO_PX = 540;

/** The one definition, for CSS (the `acostado:` variant) and for `matchMedia`. */
export const ACOSTADO_MEDIA = `(orientation: landscape) and (max-height: ${ACOSTADO_MAX_ALTO_PX}px)`;

export function esAcostado(ancho: number, alto: number): boolean {
  return ancho > alto && alto <= ACOSTADO_MAX_ALTO_PX;
}
