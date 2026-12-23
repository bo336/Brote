/**
 * Qué dibujo animado acompaña a una idea.
 *
 * Mira las palabras de la tarjeta y, si ninguna dice nada, usa el de la rama.
 * El orden importa: va de lo más específico a lo más general.
 */
export type Escena =
  | 'canilla' | 'lluvia' | 'mar' | 'sol' | 'molino' | 'lampara' | 'humo' | 'tachos'
  | 'brote' | 'arbol' | 'ave' | 'plato' | 'bici' | 'casa' | 'gente' | 'pantalla'
  | 'datos' | 'planeta' | 'bolsa';

const PISTAS: [RegExp, Escena][] = [
  [/panel(es)? solar|energ[ií]a solar|termotanque solar|\bsol\b/i, 'sol'],
  [/e[oó]lic|turbina|molino|\bviento/i, 'molino'],
  [/compost|lombri|semilla|germin|huerta|brot/i, 'brote'],
  [/recicl|residuo|basura|envase|pl[aá]stico|tacho|relleno sanitario/i, 'tachos'],
  [/bicicleta|\bbici|\bauto\b|autos|colectivo|\btren|transporte|pedale/i, 'bici'],
  [/ducha|canilla|inodoro|agua potable|grifo/i, 'canilla'],
  [/lluvia|cuenca|\br[ií]o|acu[ií]fero|sequ[ií]a|inundaci/i, 'lluvia'],
  [/oc[eé]ano|\bmar\b|marin|pesca|\bpez|peces|coral/i, 'mar'],
  [/bosque|[aá]rbol|desmonte|nativ|\bselva/i, 'arbol'],
  [/\bave\b|aves|p[aá]jaro|insect|abeja|fauna|animal|especie/i, 'ave'],
  [/comida|aliment|carne|verdura|dieta|cocin|cosecha/i, 'plato'],
  [/l[aá]mpara|\bled\b|electricidad|enchufe|\bkwh\b|heladera|consumo el[eé]ctrico/i, 'lampara'],
  [/humo|chimenea|contaminaci[oó]n del aire|emision|di[oó]xido|combusti/i, 'humo'],
  [/clima|calentamiento|planeta|\btierra\b|efecto invernadero|mundial/i, 'planeta'],
  [/\bcasa\b|vivienda|hogar|edificio|calefacci/i, 'casa'],
  [/celular|internet|pantalla|digital|dispositivo|nube\b/i, 'pantalla'],
  [/dato|gr[aá]fico|medir|medici|experimento|porcentaje|hip[oó]tesis/i, 'datos'],
  [/comprar|etiqueta|producto|ropa|consumidor/i, 'bolsa'],
  [/vecin|barrio|comunidad|participa|juntos|\bley\b/i, 'gente'],
];

const POR_RAMA: Record<string, Escena> = {
  tronco: 'planeta',
  agua: 'canilla',
  energia: 'lampara',
  residuos: 'tachos',
  movilidad: 'bici',
  plantas: 'arbol',
  animales: 'ave',
  alimentacion: 'plato',
  consumo: 'bolsa',
  digital: 'pantalla',
  comunidad: 'gente',
  agua_azul: 'mar',
  aire_suelo: 'humo',
  ciencia: 'datos',
};

export function escenaDeRama(rama: string): Escena {
  return POR_RAMA[rama] ?? 'planeta';
}

/** El título pesa más que el cuerpo: se mira primero. */
export function elegirEscena(rama: string, titulo: string, cuerpo = ''): Escena {
  for (const texto of [titulo, cuerpo]) {
    for (const [re, e] of PISTAS) if (re.test(texto)) return e;
  }
  return escenaDeRama(rama);
}
