import { BLOQUES, type BloqueClave, type Dossier, type Lugar, type Ofrece } from './tipos';

/**
 * Qué preguntas le tocan a cada negocio.
 *
 * El dossier era el mismo para todos: a un estudio contable se le preguntaba
 * por el agua del proceso, la flota y los kilos de harina (feedback del dueño,
 * 2026-11-30: "muchas preguntas no aplican a la mayoría de los negocios"). Dos
 * respuestas del primer paso —qué ofrecen y dónde trabajan— más el rubro deciden
 * qué bloques se muestran. Lo que no aplica no se pregunta: se guarda como
 * "no aplica", que es información (excluye las palancas que lo necesitan) y
 * cuenta para la completitud igual que una respuesta.
 *
 * Sin dependencias de React ni de Supabase: lo usan el formulario, el generador
 * y los tests.
 */

/** Rubros donde el agua es parte del trabajo, no solo el baño. */
export const RUBROS_CON_AGUA = [
  'gastronomia',
  'produccion-alimentos',
  'belleza-cuidado-personal',
  'hoteleria-turismo',
  'agro-vivero-huerta',
  'limpieza-higiene',
] as const;

/** Rubros con restos orgánicos propios (comida, poda, cáscaras). */
export const RUBROS_CON_ORGANICOS = [
  'gastronomia',
  'produccion-alimentos',
  'hoteleria-turismo',
  'agro-vivero-huerta',
] as const;

const OFRECE_POR_RUBRO: Record<string, Ofrece> = {
  gastronomia: 'fabrica',
  'comercio-minorista': 'revende',
  'produccion-alimentos': 'fabrica',
  'indumentaria-textil': 'fabrica',
  'belleza-cuidado-personal': 'servicios',
  'servicios-profesionales': 'servicios',
  'logistica-transporte': 'servicios',
  'hoteleria-turismo': 'servicios',
  'agro-vivero-huerta': 'fabrica',
  'limpieza-higiene': 'servicios',
  'hogar-construccion': 'fabrica',
  'reparacion-reuso': 'servicios',
};

const LUGAR_POR_RUBRO: Record<string, Lugar> = {
  'servicios-profesionales': 'oficina',
  'limpieza-higiene': 'movil',
};

/** Lo más probable para el rubro: arranca marcado y se cambia con un toque. */
export function ofreceSugerido(rubro: string): Ofrece {
  return OFRECE_POR_RUBRO[rubro] ?? 'revende';
}
export function lugarSugerido(rubro: string): Lugar {
  return LUGAR_POR_RUBRO[rubro] ?? 'local';
}

export function ofreceDe(d: Dossier, rubro: string): Ofrece {
  return d.operacion.ofrece ?? ofreceSugerido(rubro);
}
export function lugarDe(d: Dossier, rubro: string): Lugar {
  return d.operacion.lugar ?? lugarSugerido(rubro);
}

/** Tienen un lugar con su propia factura de luz. */
export function tieneEspacioPropio(lugar: Lugar | null | undefined): boolean {
  return lugar !== 'cowork' && lugar !== 'movil';
}

/** Un bloque se pregunta o no. */
export function aplicaBloque(b: BloqueClave, d: Dossier, rubro: string): boolean {
  const ofrece = ofreceDe(d, rubro);
  const lugar = lugarDe(d, rubro);
  if (b === 'agua') return (RUBROS_CON_AGUA as readonly string[]).includes(rubro);
  if (b === 'energia') return tieneEspacioPropio(lugar);
  if (b === 'logistica') return rubro === 'logistica-transporte' || ofrece !== 'servicios';
  return true;
}

/** Los bloques de este negocio, en orden. */
export function bloquesDelNegocio(d: Dossier, rubro: string): BloqueClave[] {
  return BLOQUES.filter((b) => aplicaBloque(b, d, rubro));
}

/**
 * Lo que se guarda en un bloque que no aplica. Cada valor es una respuesta
 * honesta (no hay agua relevante, no hay factura propia, no hay flota) y es lo
 * que `cumpleRequisitos` ya sabe leer para no proponer lo que no corresponde.
 */
export const RESPUESTA_NO_APLICA: Partial<Record<BloqueClave, Record<string, unknown>>> = {
  agua: { no_aplica: true, es_relevante: false },
  energia: { no_aplica: true, tiene_factura: false },
  logistica: { no_aplica: true, flota: 'no_aplica' },
};

/** ¿El bloque está sin contestar, o solo tiene un "no aplica" automático? */
export function bloqueLibre(valor: object | null | undefined): boolean {
  if (!valor) return true;
  if ((valor as { no_aplica?: boolean }).no_aplica === true) return true;
  return Object.values(valor).every((v) => v === null || v === undefined || v === '');
}

/** Si el bloque guardado es un "no aplica" automático. */
export function esNoAplica(valor: object | null | undefined): boolean {
  return !!valor && (valor as { no_aplica?: boolean }).no_aplica === true;
}

/**
 * Cómo llamar al lugar de trabajo en un título ("Cambiar la iluminación de
 * {{espacio}} a LED"). Antes era siempre "el local", también para una oficina.
 */
export function nombreDelEspacio(d: Dossier, rubro: string): string {
  const lugar = lugarDe(d, rubro);
  if (lugar === 'oficina' || lugar === 'cowork') return 'la oficina';
  if (lugar === 'casa') return 'tu espacio de trabajo';
  if (['hogar-construccion', 'reparacion-reuso', 'indumentaria-textil'].includes(rubro)) return 'el taller';
  if (rubro === 'agro-vivero-huerta') return 'el vivero';
  if (rubro === 'hoteleria-turismo') return 'el alojamiento';
  return 'el local';
}

/** Qué suelen tirar y qué suelen vender, cuando el dossier no lo dice. */
const POR_DEFECTO: Record<string, { materiales: string; producto: string }> = {
  gastronomia: { materiales: 'cartón y vidrio', producto: 'lo que más vendés' },
  'comercio-minorista': { materiales: 'cartón y film', producto: 'lo que más vendés' },
  'produccion-alimentos': { materiales: 'cartón y bolsas de insumos', producto: 'lo que más producís' },
  'indumentaria-textil': { materiales: 'retazos y cartón', producto: 'la prenda que más hacés' },
  'belleza-cuidado-personal': { materiales: 'envases y cartón', producto: 'el servicio más pedido' },
  'servicios-profesionales': { materiales: 'papel y cartón', producto: 'tu servicio principal' },
  'logistica-transporte': { materiales: 'cartón y film', producto: 'la carga más frecuente' },
  'hoteleria-turismo': { materiales: 'vidrio y plástico', producto: 'el desayuno' },
  'agro-vivero-huerta': { materiales: 'macetas y bolsas de sustrato', producto: 'lo que más producís' },
  'limpieza-higiene': { materiales: 'bidones y envases', producto: 'el producto que más usás' },
  'hogar-construccion': { materiales: 'recortes y escombro', producto: 'lo que más fabricás' },
  'reparacion-reuso': { materiales: 'plásticos y metales', producto: 'lo que más reparás' },
};

export function porDefecto(rubro: string): { materiales: string; producto: string } {
  return POR_DEFECTO[rubro] ?? { materiales: 'cartón y vidrio', producto: 'lo que más vendés' };
}
