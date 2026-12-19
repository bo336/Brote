// Los feeds que Brote le pide a Mosaic (docs/NOTICIAS.md).
//
// Archivo puro, sin imports: lo usa `refresh-news` (Deno) y lo compilan los tests
// de Node (`lib/noticias/__tests__`). Cambiar algo acá alcanza: en la próxima
// corrida `refresh-news` ve que la configuración cambió y la manda a Mosaic.
//
// Dos feeds y no uno, por los chicos. El filtro `safety: "kids"` de Mosaic sólo
// saca sexo, violencia gráfica, muertes, autolesiones, drogas y apuestas: deja
// catástrofes y política, que Brote no le muestra a un chico. Así que hay un feed
// propio para chicos (temas de naturaleza y ciencia, ángulos curiosos o
// positivos) y, encima, la base aplica la lista de Brote (0151). Lo que no llega
// por ese feed nunca es para chicos.

export interface TemaMosaic {
  slug: string;
  label: string;
  description: string;
  keywords: string[];
}

export type Angulo = 'problem' | 'solution' | 'innovation' | 'policy' | 'science' | 'community' | 'business';

export interface FeedBrote {
  slug: string;
  name: string;
  request: string;
  /** Si sus noticias pueden llegar a cuentas de chicos (después del filtro de la base). */
  chicos: boolean;
  topics: TemaMosaic[];
  options: {
    languages: string[];
    regions: string[];
    regionsOnly: boolean;
    dailyLimit: number;
    expiryDays: number;
    minScore: number;
    safety: 'standard' | 'kids';
    requireImage: boolean;
    angles?: Angulo[];
    focus: string[];
    excludeWords: string[];
  };
}

/** Los 13 temas de Brote (`lib/domains.ts`), con lo que le sirve a Mosaic para etiquetar. */
export const TEMAS: TemaMosaic[] = [
  {
    slug: 'residuos',
    label: 'Residuos y Reciclaje',
    description: 'Basura, reciclaje, plásticos, compost, economía circular, reutilización y vertederos',
    keywords: ['residuos', 'reciclaje', 'reciclar', 'reciclado', 'basura', 'plástico', 'plásticos', 'compost', 'compostaje', 'vertedero', 'economía circular', 'envases'],
  },
  {
    slug: 'agua',
    label: 'Agua',
    description: 'Agua dulce: ríos, sequías, inundaciones, agua potable, cuencas, acuíferos, riego y humedales',
    keywords: ['agua', 'río', 'ríos', 'sequía', 'inundación', 'inundaciones', 'cuenca', 'acuífero', 'agua potable', 'riego', 'humedal', 'humedales'],
  },
  {
    slug: 'energia',
    label: 'Energía y CO₂',
    description: 'Energía y emisiones: renovables, solar, eólica, electricidad, eficiencia energética, baterías, hidrógeno y CO₂',
    keywords: ['energía', 'solar', 'eólica', 'renovable', 'renovables', 'electricidad', 'eficiencia energética', 'batería', 'baterías', 'hidrógeno', 'emisiones', 'carbono'],
  },
  {
    slug: 'movilidad',
    label: 'Movilidad',
    description: 'Transporte y movilidad: bicicleta, transporte público, autos eléctricos, trenes, ciudades caminables y vuelos',
    keywords: ['movilidad', 'transporte', 'bicicleta', 'bicicletas', 'ciclovía', 'tren', 'trenes', 'colectivo', 'subte', 'auto eléctrico', 'vehículo eléctrico', 'peatonal'],
  },
  {
    slug: 'plantas',
    label: 'Plantas y Verde Urbano',
    description: 'Árboles, bosques, plantas, reforestación, verde urbano, huertas y jardines',
    keywords: ['árbol', 'árboles', 'bosque', 'bosques', 'planta', 'plantas', 'reforestación', 'selva', 'huerta', 'jardín', 'semillas', 'arbolado'],
  },
  {
    slug: 'animales',
    label: 'Animales y Vida Silvestre',
    description: 'Fauna y biodiversidad: especies, conservación, animales silvestres, aves, insectos y extinción',
    keywords: ['animal', 'animales', 'fauna', 'especie', 'especies', 'biodiversidad', 'aves', 'abejas', 'insectos', 'conservación', 'silvestre', 'ballena'],
  },
  {
    slug: 'alimentacion',
    label: 'Alimentación',
    description: 'Alimentación y agricultura sostenible: agroecología, cultivos, desperdicio de alimentos, dietas y ganadería',
    keywords: ['alimentación', 'alimentos', 'agricultura', 'agroecología', 'cultivo', 'cultivos', 'cosecha', 'desperdicio de alimentos', 'ganadería', 'dieta', 'orgánico', 'granja'],
  },
  {
    slug: 'consumo',
    label: 'Consumo Responsable',
    description: 'Consumo responsable: moda sostenible, reparación, segunda mano, etiquetado, obsolescencia y compras conscientes',
    keywords: ['consumo', 'consumo responsable', 'moda', 'textil', 'reparar', 'reparación', 'segunda mano', 'etiquetado', 'obsolescencia', 'reutilizar'],
  },
  {
    slug: 'digital',
    label: 'Digital y Tecnología',
    description: 'Tecnología y ambiente: huella de la inteligencia artificial, centros de datos, residuos electrónicos e innovación verde',
    keywords: ['tecnología', 'digital', 'inteligencia artificial', 'centro de datos', 'centros de datos', 'residuos electrónicos', 'electrónica', 'innovación', 'satélite', 'sensores'],
  },
  {
    slug: 'comunidad',
    label: 'Comunidad',
    description: 'Acción comunitaria: voluntariado, vecinos, cooperativas, escuelas, activismo y organizaciones ambientales',
    keywords: ['comunidad', 'voluntarios', 'voluntariado', 'vecinos', 'barrio', 'cooperativa', 'activistas', 'escuela', 'escuelas', 'organizaciones'],
  },
  {
    slug: 'agua_azul',
    label: 'Océanos y Ríos',
    description: 'Océanos, mares, costas y ríos: vida marina, corales, pesca, playas y contaminación del mar',
    keywords: ['océano', 'océanos', 'mar', 'mares', 'costa', 'costas', 'marino', 'marina', 'coral', 'arrecife', 'pesca', 'playa'],
  },
  {
    slug: 'aire_suelo',
    label: 'Aire y Suelo',
    description: 'Aire y suelo: calidad del aire, contaminación, smog, erosión, desertificación y suelos sanos',
    keywords: ['aire', 'calidad del aire', 'contaminación', 'smog', 'suelo', 'suelos', 'erosión', 'desertificación', 'tierra', 'polvo'],
  },
  {
    slug: 'ciencia',
    label: 'Ciencia Ciudadana',
    description: 'Ciencia y descubrimientos ambientales: investigaciones, estudios, ciencia ciudadana, universidades y el CONICET',
    keywords: ['ciencia', 'científicos', 'investigación', 'investigadores', 'estudio', 'descubrimiento', 'universidad', 'conicet', 'ciencia ciudadana', 'hallazgo'],
  },
];

/** Los temas de las noticias para chicos (los mismos que exige la base, 0145). */
export const TEMAS_CHICOS = ['animales', 'plantas', 'ciencia', 'agua_azul', 'residuos', 'alimentacion', 'energia'];

/**
 * Palabras del tema "ambiente": cada noticia tiene que nombrar al menos una. Es
 * lo que impide que "Alimentación" traiga el precio del pan o "Digital" un
 * celular nuevo. Coinciden al principio de una palabra, sin acentos.
 */
const FOCO = [
  'ambient', 'climát', 'cambio climático', 'calentamiento global', 'sostenib', 'sustentab',
  'biodiversidad', 'ecosistemas', 'ecológic', 'contaminac', 'carbono', 'emisiones', 'renovable', 'solar',
  'eólic', 'eficiencia energética', 'reciclaj', 'recicl', 'residuos', 'basura', 'plástico', 'compost',
  'economía circular', 'agua', 'río', 'ríos', 'sequía', 'inundac', 'humedal', 'glaciar', 'océano', 'mares',
  'costas', 'marin', 'coral', 'bosque', 'selva', 'árbol', 'árboles', 'reforest', 'deforestac', 'fauna', 'flora',
  'especie', 'extinción', 'conservación', 'parques nacionales', 'reserva natural', 'agroecolog', 'huerta',
  'suelo', 'incendios forestales', 'bicicleta', 'ciclovía', 'transporte público', 'auto eléctrico',
  'autos eléctricos', 'vehículos eléctricos', 'movilidad sostenible', 'calidad del aire', 'smog',
  'naturaleza', 'animales', 'aves', 'abejas', 'polinizador', 'semillas', 'desperdicio de alimentos',
];

const EXCLUIR = [
  'condiciones climáticas', 'temperaturas que predominarán', 'pronóstico del tiempo', 'pronóstico extendido',
  'clima para mañana', 'previsión meteorológica', 'estado del tiempo', 'horóscopo', 'cupones', 'código de descuento', 'promo code',
];

export const FEEDS_BROTE: FeedBrote[] = [
  {
    slug: 'brote-ambiente',
    name: 'Brote · Plaza',
    request:
      'Noticias ambientales para una app argentina de hábitos sostenibles: agua, energía, movilidad, árboles y ' +
      'plantas, animales y biodiversidad, alimentación sostenible, residuos y reciclaje, océanos y ríos, aire y ' +
      'suelo, acción comunitaria, ciencia, consumo responsable y tecnología. Primero Argentina y Uruguay, después ' +
      'el resto de Latinoamérica y el mundo en español. Queremos problemas, soluciones, innovaciones e inventos, ' +
      'guías prácticas, ciencia y políticas públicas, con más lugar para lo que una persona puede hacer y para las ' +
      'buenas noticias que para la catástrofe pura. Nada de pronósticos del tiempo, deportes ni espectáculos.',
    chicos: false,
    topics: TEMAS,
    options: {
      languages: ['es'],
      regions: ['AR', 'UY'],
      regionsOnly: false,
      dailyLimit: 40,
      expiryDays: 30,
      minScore: 0.3,
      safety: 'standard',
      requireImage: false,
      focus: FOCO,
      excludeWords: EXCLUIR,
    },
  },
  {
    slug: 'brote-chicos',
    name: 'Brote · Plaza para chicos',
    request:
      'Noticias de naturaleza y ciencia que un chico de 8 a 12 años disfruta leer: animales y plantas que se ' +
      'descubren o se recuperan, océanos, inventos ecológicos, reciclaje creativo, energía limpia, huertas y ' +
      'comida, experimentos y curiosidades de la ciencia, y chicos o comunidades que cuidan el ambiente. Primero ' +
      'Argentina y Uruguay. Sólo historias curiosas o positivas: nada de muertes, violencia, enfermedades, ' +
      'catástrofes, política, economía, juicios ni conflictos.',
    chicos: true,
    topics: TEMAS.filter((t) => TEMAS_CHICOS.includes(t.slug)),
    options: {
      languages: ['es'],
      regions: ['AR', 'UY'],
      regionsOnly: false,
      dailyLimit: 15,
      expiryDays: 30,
      minScore: 0.35,
      safety: 'kids',
      requireImage: false,
      angles: ['innovation', 'solution', 'science', 'community'],
      focus: FOCO,
      excludeWords: [...EXCLUIR, 'muerte', 'muertos', 'murió', 'guerra', 'elecciones', 'impuesto', 'juicio'],
    },
  },
];

/** Lo que se compara para saber si hay que mandarle a Mosaic una configuración nueva. */
export function firmaFeed(f: FeedBrote): string {
  return JSON.stringify({ name: f.name, request: f.request, topics: f.topics, options: f.options });
}
