// De un item de Mosaic a una fila de `news`, y qué cambiar en la base en cada
// corrida (docs/NOTICIAS.md §3).
//
// Archivo puro, sin imports: lo usa `refresh-news` (Deno) y lo prueban los tests
// de Node (`lib/noticias/__tests__/mosaic.test.ts`). La foto se pasa como función
// para que el mismo `imagenSegura` de siempre decida qué URL se guarda.

export interface MosaicItem {
  id: string;
  url: string;
  title: string;
  summary: string | null;
  language: string;
  source: { name: string; domain: string; country: string | null };
  image: string | null;
  published_at: string;
  topics: string[];
  main_topic?: string | null;
  angle: string | null;
  score: number;
  story: { id: string; sources: number } | null;
  added_at?: string;
  expires_at: string;
}

/** Las columnas de `news` que escribe la sincronización. */
export interface FilaNoticia {
  provider: 'mosaic';
  source: string;
  source_url: string;
  original_title: string;
  title_es: string;
  summary_es: string | null;
  image_url: string | null;
  domain_tags: string[];
  interest_score: number;
  published_at: string;
  expires_at: string;
  active: boolean;
  mosaic_id: string;
  story_id: string | null;
  story_sources: number;
  angle: string | null;
  language: string;
  source_domain: string | null;
  source_country: string | null;
}

/** Lo que hace falta saber de una fila que ya está en la base. */
export interface FilaExistente {
  id: string;
  source_url: string;
  story_id: string | null;
  provider: string;
  active: boolean;
  para_chicos: boolean;
  mosaic_feeds: string[];
  published_at: string | null;
  domain_tags: string[];
  image_url: string | null;
  interest_score: number;
  angle: string | null;
  story_sources: number | null;
  expires_at: string | null;
}

export type Patch = Partial<FilaNoticia> & { mosaic_feeds?: string[]; para_chicos?: boolean };

export interface Plan {
  nuevas: (FilaNoticia & { mosaic_feeds: string[]; para_chicos: boolean })[];
  cambios: { id: string; patch: Patch }[];
  descartadas: Record<string, number>;
}

export const ANGULOS = ['problem', 'solution', 'innovation', 'policy', 'science', 'community', 'business'];

/**
 * El "interés" de siempre (0–100), que el ranking de la Plaza ya usa.
 *
 * Parte del `score` de Mosaic (qué tan de lleno habla del tema, qué tan confiable
 * es el medio, qué tan fresca) y le suma lo que Brote ya premiaba antes con su
 * heurística: inventos, soluciones y ciencia arriba; la catástrofe pura abajo.
 * Una historia que cubren muchos medios suma un poco.
 */
export function puntajeInteres(score: number, angle: string | null, medios: number | null): number {
  const base = Math.round((Number.isFinite(score) ? score : 0.5) * 100);
  const porAngulo: Record<string, number> = {
    innovation: 12,
    solution: 10,
    science: 6,
    community: 6,
    policy: -4,
    business: -6,
    problem: -8,
  };
  let p = base + (angle ? porAngulo[angle] ?? 0 : 0);
  const m = medios ?? 1;
  if (m >= 3) p += 4;
  if (m >= 6) p += 3;
  return Math.max(0, Math.min(100, Math.round(p)));
}

/**
 * Un parte del tiempo no es una noticia ambiental ("Clima: temperatura y
 * probabilidad de lluvia para Cali este 22 de diciembre"). Mosaic los saca con
 * `excludeWords`, pero cambian la fórmula seguido: esto mira la forma del título.
 */
const PARTE_DEL_TIEMPO =
  /(pron[oó]stico (del|para)|(previsi[oó]n(es)?|predicci[oó]n) (del clima|del tiempo|meteorol|para)|temperatura,? (y )?(probabilidad|lluvias?)|conoce el clima|(clima|tiempo) (en|de|para) .{2,40} (hoy|mañana|este (lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|\d))|as[ií] (ser[aá]|estar[aá]) el (clima|tiempo)|a qu[eé] hora (llega|llueve))/i;
export const esParteDelTiempo = (titulo: string): boolean => PARTE_DEL_TIEMPO.test(titulo);

/** La fila que corresponde a un item, o el motivo por el que no entra. */
export function filaDesdeItem(
  it: MosaicItem,
  opts: { imagen: (u: string | null | undefined) => string | null; temas: ReadonlySet<string>; ahora: number },
): FilaNoticia | { descartada: string } {
  const url = String(it?.url ?? '').trim();
  if (!/^https?:\/\//i.test(url)) return { descartada: 'sin_link' };
  const titulo = String(it.title ?? '').replace(/\s+/g, ' ').trim();
  if (!titulo) return { descartada: 'sin_titulo' };
  if (esParteDelTiempo(titulo)) return { descartada: 'parte_del_tiempo' };
  if (it.language && it.language !== 'es') return { descartada: 'idioma' };
  const temas = Array.from(new Set((it.topics ?? []).filter((t) => opts.temas.has(t)))).slice(0, 3);
  if (temas.length === 0) return { descartada: 'sin_tema' };
  const vence = Date.parse(it.expires_at);
  if (Number.isFinite(vence) && vence <= opts.ahora) return { descartada: 'vencida' };
  const publicada = Date.parse(it.published_at);
  const resumen = it.summary ? it.summary.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
  const medios = it.story?.sources ?? 1;
  const angulo = it.angle && ANGULOS.includes(it.angle) ? it.angle : null;
  return {
    provider: 'mosaic',
    source: (it.source?.name || it.source?.domain || 'Medio').slice(0, 120),
    source_url: url,
    original_title: titulo,
    title_es: titulo.slice(0, 300),
    summary_es: resumen || null,
    image_url: opts.imagen(it.image),
    domain_tags: temas,
    interest_score: puntajeInteres(it.score, angulo, medios),
    published_at: new Date(Number.isFinite(publicada) ? publicada : opts.ahora).toISOString(),
    expires_at: new Date(Number.isFinite(vence) ? vence : opts.ahora + 30 * 86_400_000).toISOString(),
    active: true,
    mosaic_id: it.id,
    story_id: it.story?.id ?? null,
    story_sources: medios,
    angle: angulo,
    language: it.language || 'es',
    source_domain: it.source?.domain ?? null,
    source_country: it.source?.country ?? null,
  };
}

function iguales(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/**
 * Qué escribir en la base para un feed, dado lo que Mosaic tiene vivo y lo que
 * ya hay.
 *
 * - Una historia es una sola fila: si otro medio de la misma historia ya está
 *   (por el otro feed, o porque Mosaic eligió otra nota), se suma a esa fila.
 * - Un link que ya estaba del sistema viejo pasa a ser de Mosaic con su título
 *   original.
 * - `completo`: la lista vino entera (todas las páginas). Sólo entonces lo que
 *   este feed tenía y ya no aparece —dentro de la ventana pedida— se le quita;
 *   si no queda en ningún feed, se apaga. Así se van las notas que Mosaic
 *   descarta después de revisarlas.
 */
export function planificar(args: {
  feed: string;
  chicos: boolean;
  items: MosaicItem[];
  existentes: FilaExistente[];
  completo: boolean;
  /** Desde cuándo pidió la lista (`since`); null = todo lo vivo. */
  desde: string | null;
  imagen: (u: string | null | undefined) => string | null;
  temas: ReadonlySet<string>;
  ahora: number;
}): Plan {
  const { feed, chicos } = args;
  const porUrl = new Map<string, FilaExistente>();
  const porHistoria = new Map<string, FilaExistente>();
  for (const e of args.existentes) {
    porUrl.set(e.source_url, e);
    if (e.story_id && !porHistoria.has(e.story_id)) porHistoria.set(e.story_id, e);
  }

  const nuevas: Plan['nuevas'] = [];
  const nuevasPorUrl = new Map<string, Plan['nuevas'][number]>();
  const nuevasPorHistoria = new Map<string, Plan['nuevas'][number]>();
  const patches = new Map<string, Patch>();
  const tocadas = new Set<string>();
  const descartadas: Record<string, number> = {};

  const parche = (id: string): Patch => {
    let p = patches.get(id);
    if (!p) {
      p = {};
      patches.set(id, p);
    }
    return p;
  };

  for (const it of args.items) {
    const fila = filaDesdeItem(it, { imagen: args.imagen, temas: args.temas, ahora: args.ahora });
    if ('descartada' in fila) {
      descartadas[fila.descartada] = (descartadas[fila.descartada] ?? 0) + 1;
      continue;
    }

    const porLink = porUrl.get(fila.source_url);
    const ex = porLink ?? (fila.story_id ? porHistoria.get(fila.story_id) : undefined);

    if (!ex) {
      const ya = nuevasPorUrl.get(fila.source_url) ?? (fila.story_id ? nuevasPorHistoria.get(fila.story_id) : undefined);
      if (ya) {
        descartadas.misma_historia = (descartadas.misma_historia ?? 0) + 1;
        continue;
      }
      const n = { ...fila, mosaic_feeds: [feed], para_chicos: chicos };
      nuevas.push(n);
      nuevasPorUrl.set(n.source_url, n);
      if (n.story_id) nuevasPorHistoria.set(n.story_id, n);
      continue;
    }

    tocadas.add(ex.id);
    const p = parche(ex.id);
    const feeds = Array.from(new Set([...(p.mosaic_feeds ?? ex.mosaic_feeds ?? []), feed]));
    if (!iguales([...feeds].sort(), [...(ex.mosaic_feeds ?? [])].sort())) p.mosaic_feeds = feeds;
    if (chicos && !ex.para_chicos) p.para_chicos = true;
    if (!ex.active) p.active = true;

    if (porLink && ex.provider !== 'mosaic') {
      // La misma nota que trajo el sistema viejo: pasa a Mosaic, con el título del medio.
      Object.assign(p, fila);
    } else if (porLink) {
      // Una nota confirmada no cambia, pero lo que Brote calcula de ella sí puede.
      const campos = ['domain_tags', 'image_url', 'interest_score', 'angle', 'story_sources', 'expires_at', 'story_id'] as const;
      for (const c of campos) {
        if (!iguales((fila as unknown as Record<string, unknown>)[c], (ex as unknown as Record<string, unknown>)[c])) {
          (p as Record<string, unknown>)[c] = (fila as unknown as Record<string, unknown>)[c];
        }
      }
    }
  }

  if (args.completo) {
    const desde = args.desde ? Date.parse(args.desde) : null;
    for (const e of args.existentes) {
      if (tocadas.has(e.id) || e.provider !== 'mosaic' || !(e.mosaic_feeds ?? []).includes(feed)) continue;
      const pub = e.published_at ? Date.parse(e.published_at) : NaN;
      if (desde !== null && !(pub >= desde)) continue;
      const p = parche(e.id);
      const feeds = (e.mosaic_feeds ?? []).filter((f) => f !== feed);
      p.mosaic_feeds = feeds;
      if (chicos && e.para_chicos) p.para_chicos = false;
      if (feeds.length === 0 && e.active) p.active = false;
    }
  }

  const cambios = Array.from(patches.entries())
    .filter(([, p]) => Object.keys(p).length > 0)
    .map(([id, patch]) => ({ id, patch }));
  return { nuevas, cambios, descartadas };
}

/** Medianoche UTC de hace `dias` días: un `since` que no cambia en todo el día (el ETag sirve). */
export function desdeVentana(ahora: number, dias: number): string {
  const d = new Date(ahora - dias * 86_400_000);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}
