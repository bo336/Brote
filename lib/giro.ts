/**
 * Soltar la rotación de una app ya instalada (2026-12-01).
 *
 * Hasta el 30/11 el manifest decía `orientation: portrait` (y un día `any`), y
 * Android lo graba en la app instalada (WebAPK) al instalarla. Sacar la línea del
 * manifest arregla las instalaciones nuevas, pero una copia vieja queda trabada
 * en vertical hasta que Chrome la actualice (cerrada, cargando y con Wi-Fi, sin
 * plazo) o se reinstale. La página sí se actualiza al abrir, así que ella suelta
 * la rotación: `screen.orientation.lock('any')` pisa lo que dejó el manifest.
 *
 * Costo asumido: en Android `any` gira con el sensor aun con el bloqueo de
 * rotación del teléfono puesto. Solo pasa en la app instalada, nunca en el
 * navegador, y el dueño pidió que "un usuario sea libre de girar cuando quiera".
 *
 * Sin React ni `window`: lo usa el componente y lo prueba un test.
 */
export interface EntornoGiro {
  /** Corre como app instalada (display-mode standalone / fullscreen). */
  instalada: boolean;
  /** Android: en iPhone el manifest no manda y no hay nada que soltar. */
  android: boolean;
  /** El navegador expone `screen.orientation.lock`. */
  hayLock: boolean;
}

export function debeSoltarGiro(e: EntornoGiro): boolean {
  return e.instalada && e.android && e.hayLock;
}
