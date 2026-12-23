// Comunidad — el barrio, la escuela, el trabajo, el edificio: lo que se hace con otros.
import { d, c, nada, medida, por } from '../dsl.mjs';

const dom = 'comunidad';

export default [
  // ── Del día ────────────────────────────────────────────────────────────────
  d('recoge-un-poco-de-basura-que-viste-en-la-calle', 'Levantá basura de la calle y tirala al cesto', {
    dom, e: 'easy', i: 'medium', min: 5, lugar: 'calle', adulto: true,
    corto: 'Levantar lo que ves rompe la señal de que ahí se puede tirar.',
    desc: 'Una botella, un paquete o una colilla en la vereda terminan en la alcantarilla y en el río con la primera lluvia. Levantar unas cuantas cosas camino a algún lado (con una bolsa o guantes) mejora tu cuadra y contagia.',
    pasos: ['Llevá una bolsa (y guantes, si tenés).', 'Levantá lo que veas en tu camino: botellas, paquetes, latas.', 'Tiralo al cesto o separá lo reciclable.'],
    
    tags: ['basura', 'barrio', 'chicos'],
  }),

  // ── Catálogo ───────────────────────────────────────────────────────────────
  c('organiza-o-sumate-a-una-limpieza-del-barrio', 'Sumate a una limpieza de la plaza, el arroyo o el barrio', {
    dom, e: 'medium', i: 'high', min: 120, formato: 'social', edad: 'kta', adulto: true, lugar: 'naturaleza', cool: 720,
    corto: 'Un espacio limpio se mantiene limpio mucho más tiempo.',
    desc: 'Escuelas, clubes, ONG y vecinos organizan jornadas de limpieza en plazas, costas y arroyos; el Día Mundial de la Limpieza es en septiembre. Sumarte una mañana es dejar un lugar mejor y conocer gente del barrio que se ocupa.',
    pasos: ['Buscá una jornada en tu municipio, escuela u organizaciones (o armala con amigos).', 'Llevá guantes, bolsas y agua.', 'Separá lo reciclable y contá cuántas bolsas juntaron.'],
    
    tags: ['basura', 'grupo', 'barrio'],
  }),
  c('organiza-un-cafe-de-reparacion-comunitario', 'Organizá una jornada de reparación en el barrio', {
    dom, e: 'hard', i: 'high', min: 180, formato: 'social', edad: 'a', rango: 'plantula', cool: 2160,
    corto: 'La mayoría de lo que se tira sólo necesita un tornillo, una costura o una soldadura.',
    desc: 'Un "café de reparación" junta vecinos que saben arreglar (ropa, electrodomésticos, bicis, muebles) con vecinos que traen cosas rotas. Se arregla gratis, se aprende y se evita tirar.',
    pasos: ['Conseguí un lugar (club, biblioteca, centro comunitario).', 'Sumá a vecinos que sepan arreglar cosas.', 'Difundí el día y armá mesas por tipo de arreglo.'],
    ef: nada(), tags: ['arreglo', 'grupo', 'barrio'],
  }),
  c('arma-una-biblioteca-de-herramientas-o-de-semilla', 'Armá una biblioteca de herramientas o de semillas', {
    dom, e: 'hard', i: 'high', min: 180, formato: 'social', edad: 'a', rango: 'plantula', frec: 'one_time',
    corto: 'Una sola máquina puede servir a veinte casas.',
    desc: 'En un edificio, un club o una biblioteca popular, una caja de herramientas compartidas (taladro, escalera, pinza) o un banco de semillas evita que cada casa compre lo que usa una vez por año.',
    pasos: ['Elegí un lugar y una persona responsable.', 'Juntá herramientas o semillas donadas y armá un registro de préstamos.', 'Difundilo entre vecinos.'],
    ef: nada(), tags: ['prestar', 'grupo', 'semillas'],
  }),
  c('com-reportar-basural', 'Reportá un basural o un microbasural', {
    dom, e: 'easy', i: 'high', min: 15, formato: 'social', edad: 'ta', lugar: 'calle', cool: 720,
    corto: 'Denunciarlo suele ser lo que hace que se limpie.',
    desc: 'Los basurales a cielo abierto y los microbasurales en esquinas y baldíos contaminan, atraen roedores y se queman. Reportarlos al municipio con la ubicación y una foto, y volver a insistir, es lo que más funciona para que se limpien.',
    pasos: ['Sacá una foto y anotá la ubicación exacta.', 'Reportalo al municipio por su app, web o teléfono.', 'Guardá el número de reclamo y volvé a preguntar si no se resuelve.'],
    ef: nada(), fuente: 'basurales-ar', tags: ['basura', 'barrio', 'participacion'],
  }),
  c('com-ayudar-vecino-reciclar', 'Ayudá a alguien de tu edificio o tu cuadra a separar', {
    dom, e: 'easy', i: 'high', min: 15, formato: 'social', edad: 'ta', cool: 720,
    corto: 'Mucha gente no separa porque no sabe cómo ni dónde llevarlo.',
    desc: 'Explicarle a un vecino qué va en cada bolsa, qué día pasa el camión o dónde está el punto verde, con buena onda y sin sermón, suma una casa más que separa todos los días.',
    pasos: ['Elegí a alguien con quien tengas confianza.', 'Contale cómo separás vos y dónde lo llevás.', 'Pasale la lista de días o puntos verdes.'],
    ef: nada(), tags: ['reciclaje', 'barrio', 'compartir'],
  }),
  c('com-adopta-una-plaza', 'Adoptá una plaza o un cantero', {
    dom, e: 'medium', i: 'medium', min: 60, formato: 'social', edad: 'kta', adulto: true, lugar: 'naturaleza', cool: 2160,
    corto: 'Un espacio con alguien a cargo se mantiene; uno de todos se abandona.',
    desc: 'Con vecinos o con tu escuela, hacerse cargo de un cantero, un árbol o un rincón de la plaza (regarlo, limpiarlo, plantar nativas, avisar al municipio cuando algo se rompe) lo transforma. Muchos municipios tienen programas de padrinazgo.',
    pasos: ['Elegí un cantero o rincón descuidado cerca.', 'Averiguá si el municipio tiene un programa de padrinazgo.', 'Armá un grupo y turnos para cuidarlo.'],
    ef: nada(), tags: ['plaza', 'barrio', 'grupo'],
  }),
  c('hace-voluntariado-en-restauracion-de-habitats', 'Hacé voluntariado en una reserva natural', {
    dom, e: 'medium', i: 'high', min: 240, formato: 'social', edad: 'ta', lugar: 'naturaleza', cool: 720,
    corto: 'Restaurar es más lento que conservar, pero recupera lo que ya se perdió.',
    desc: 'Muchas reservas urbanas y provinciales reciben voluntarios para plantar nativas, sacar invasoras, limpiar costas o guiar visitas. Es aprender de quienes saben y ver el resultado con el tiempo.',
    pasos: ['Buscá reservas o parques cerca que reciban voluntarios.', 'Anotate en una jornada.', 'Llevá ropa cómoda, guantes y agua.'],
    ef: nada(), fuente: 'vida-silvestre', tags: ['voluntariado', 'reserva', 'nativas'],
  }),
];
