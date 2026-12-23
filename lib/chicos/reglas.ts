/**
 * Los proyectos de los chicos (0156): qué se puede escribir y qué no.
 *
 * La regla que vale es la de Postgres (`brote_chicos_texto_motivo`); esto es su
 * espejo, para avisar mientras se escribe en vez de rebotar al final. Las
 * expresiones son las mismas, letra por letra: lo compara un test.
 */

export const TITULO_MIN = 4;
export const TITULO_MAX = 60;
export const QUE_MIN = 20;
export const QUE_MAX = 400;
export const POR_DIA = 3;

export type Lugar = 'casa' | 'escuela';
export type MotivoTexto = 'contacto' | 'nombre' | 'lugar' | 'palabra';
export type EstadoProyecto = 'en_revision' | 'publicado' | 'rechazado';
export const MOTIVOS_RECHAZO = [
  'se_ve_gente',
  'datos_personales',
  'se_ve_el_lugar',
  'no_es_ambiental',
  'no_se_entiende',
  'otro',
] as const;
export type MotivoRechazo = (typeof MOTIVOS_RECHAZO)[number];
export const MOTIVOS_DENUNCIA = ['se_ve_gente', 'datos_personales', 'feo', 'otro'] as const;
export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number];

/** `i`: sin distinguir mayúsculas (el `~*` de Postgres). */
export const PATRONES: { motivo: MotivoTexto; re: string; i?: boolean }[] = [
  { motivo: 'contacto', re: String.raw`[^\s@]*@[^\s@]+` },
  { motivo: 'contacto', re: String.raw`(https?:|www\.|\.com|\.ar|\.net|\.org)`, i: true },
  { motivo: 'contacto', re: '(whatsapp|instagram|tiktok|facebook|telegram|discord|roblox|snapchat)', i: true },
  { motivo: 'contacto', re: String.raw`([0-9][ .()-]*){7,}` },
  { motivo: 'nombre', re: '([Mm]e llamo|[Mm]i nombre es|[Ss]oy [A-ZÁÉÍÓÚÑ]|[Mm]i apellido)' },
  { motivo: 'lugar', re: '([Ee]scuela|[Cc]olegio|[Ii]nstituto|[Jj]ard[ií]n) ([Nn][°º.]|[Nn]ro|[0-9]|[A-ZÁÉÍÓÚÑ]|"|“)' },
  { motivo: 'lugar', re: String.raw`([Cc]alle|[Aa]venida|[Aa]v\.|[Pp]asaje|[Bb]arrio) ([0-9]|[A-ZÁÉÍÓÚÑ])` },
  { motivo: 'lugar', re: '(vivo en |mi direcci[oó]n)', i: true },
];

export function motivoTexto(texto: string): MotivoTexto | null {
  const t = texto.replace(/\s+/g, ' ').trim();
  return PATRONES.find((p) => new RegExp(p.re, p.i ? 'i' : '').test(t))?.motivo ?? null;
}

export const limpio = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Qué falta para poder pasar a la persona adulta. */
export function faltaPara(b: { titulo: string; que: string; tema: string | null; lugar: Lugar | null }):
  | 'titulo' | 'que' | 'tema' | 'lugar' | 'texto' | null {
  const titulo = limpio(b.titulo);
  const que = limpio(b.que);
  if (!b.lugar) return 'lugar';
  if (!b.tema) return 'tema';
  if (titulo.length < TITULO_MIN || titulo.length > TITULO_MAX) return 'titulo';
  if (que.length < QUE_MIN || que.length > QUE_MAX) return 'que';
  if (motivoTexto(titulo) || motivoTexto(que)) return 'texto';
  return null;
}
