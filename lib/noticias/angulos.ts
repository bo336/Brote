/**
 * El "ángulo" que Mosaic le da a cada noticia (docs/NOTICIAS.md), en palabras de
 * Brote. `null` para lo que no conviene destacar: un "problema" no necesita
 * cartel, y "empresas" o "políticas" se leen solos.
 */
export type Angulo = 'problem' | 'solution' | 'innovation' | 'policy' | 'science' | 'community' | 'business';

export const ANGULOS: Record<Angulo, { etiqueta: string; destacar: boolean }> = {
  innovation: { etiqueta: 'Invento', destacar: true },
  solution: { etiqueta: 'Solución', destacar: true },
  science: { etiqueta: 'Ciencia', destacar: true },
  community: { etiqueta: 'Comunidad', destacar: true },
  policy: { etiqueta: 'Políticas', destacar: false },
  business: { etiqueta: 'Empresas', destacar: false },
  problem: { etiqueta: 'Problema', destacar: false },
};

/** La etiqueta para mostrar sobre la noticia, o null si no lleva. */
export function etiquetaAngulo(a: string | null | undefined): string | null {
  const x = a ? ANGULOS[a as Angulo] : undefined;
  return x?.destacar ? x.etiqueta : null;
}

/** "Lo cubrieron 5 medios", sólo cuando son varios. */
export function textoMedios(n: number | null | undefined): string | null {
  return n && n >= 2 ? `${n} medios` : null;
}
