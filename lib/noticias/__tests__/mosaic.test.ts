import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DOMAINS } from '../../domains';
import { imagenSegura } from '../../imagen-segura';
import { ANGULOS as ANGULOS_APP, etiquetaAngulo, textoMedios } from '../angulos';
import { FEEDS_BROTE, TEMAS, TEMAS_CHICOS, firmaFeed } from '../../../supabase/functions/_shared/mosaic-feeds';
import {
  ANGULOS,
  desdeVentana,
  filaDesdeItem,
  planificar,
  puntajeInteres,
  type FilaExistente,
  type MosaicItem,
  esParteDelTiempo,
} from '../../../supabase/functions/_shared/mosaic-mapeo';

/**
 * Las noticias de la Plaza salen de Mosaic (docs/NOTICIAS.md). Lo que estos tests
 * cuidan es que nada de lo que el motor viejo garantizaba se pierda: link real y
 * único, título y resumen del medio, foto válida o ninguna, temas de los 13,
 * una nota por historia, chicos sólo por su feed, y que lo que Mosaic descarta
 * se apague.
 */

const AHORA = Date.parse('2026-12-12T12:00:00Z');
const temas = new Set(TEMAS.map((t) => t.slug));

function item(over: Partial<MosaicItem> = {}): MosaicItem {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    url: 'https://www.lanacion.com.ar/nota-1',
    title: 'Sequía: el río Paraná en mínimos históricos',
    summary: 'La bajante afecta la toma de agua de varias ciudades.',
    language: 'es',
    source: { name: 'La Nación', domain: 'lanacion.com.ar', country: 'AR' },
    image: 'https://cdn.lanacion.com.ar/foto.jpg',
    published_at: '2026-12-11T13:02:00.000Z',
    topics: ['agua', 'ciencia'],
    main_topic: 'agua',
    angle: 'problem',
    score: 0.74,
    story: { id: 'aaaaaaaa-0000-0000-0000-000000000001', sources: 5 },
    added_at: '2026-12-11T15:07:12.000Z',
    expires_at: '2027-01-10T13:02:00.000Z',
    ...over,
  };
}

function existente(over: Partial<FilaExistente> = {}): FilaExistente {
  return {
    id: 'row-1',
    source_url: 'https://www.lanacion.com.ar/nota-1',
    story_id: 'aaaaaaaa-0000-0000-0000-000000000001',
    provider: 'mosaic',
    active: true,
    para_chicos: false,
    mosaic_feeds: ['brote-ambiente'],
    published_at: '2026-12-11T13:02:00.000Z',
    domain_tags: ['agua', 'ciencia'],
    image_url: 'https://cdn.lanacion.com.ar/foto.jpg',
    interest_score: puntajeInteres(0.74, 'problem', 5),
    angle: 'problem',
    story_sources: 5,
    expires_at: '2027-01-10T13:02:00.000Z',
    ...over,
  };
}

const base = { imagen: imagenSegura, temas, ahora: AHORA };

test('los feeds cubren exactamente los 13 temas de Brote', () => {
  assert.deepEqual(TEMAS.map((t) => t.slug).sort(), DOMAINS.map((d) => d.slug).sort());
  const ambiente = FEEDS_BROTE.find((f) => !f.chicos)!;
  assert.equal(ambiente.topics.length, 13);
  for (const t of TEMAS) {
    assert.ok(t.keywords.length >= 4 && t.keywords.length <= 40, `${t.slug}: 4-40 palabras`);
    assert.ok(t.description.length <= 400);
    assert.match(t.slug, /^[a-z0-9_-]{1,40}$/);
  }
});

test('el feed de chicos: sólo temas de chicos, filtro de Mosaic y ángulos amables', () => {
  const chicos = FEEDS_BROTE.find((f) => f.chicos)!;
  assert.deepEqual(chicos.topics.map((t) => t.slug).sort(), [...TEMAS_CHICOS].sort());
  assert.equal(chicos.options.safety, 'kids');
  assert.ok(!chicos.options.angles!.includes('problem'));
  assert.ok(!chicos.options.angles!.includes('policy'));
});

test('lo que Mosaic acepta: límites de la API', () => {
  for (const f of FEEDS_BROTE) {
    assert.match(f.slug, /^[a-z0-9-]{2,60}$/);
    assert.ok(f.name.length <= 120);
    assert.ok(f.request.length >= 10 && f.request.length <= 1200, `${f.slug}: pedido de ${f.request.length}`);
    assert.ok(f.topics.length <= 30);
    assert.ok(f.options.focus.length <= 100);
    assert.ok(f.options.excludeWords.length <= 60);
    assert.ok(f.options.expiryDays >= 1 && f.options.expiryDays <= 30);
    assert.ok(f.options.dailyLimit >= 1 && f.options.dailyLimit <= 200);
    assert.deepEqual(f.options.languages, ['es']);
  }
  // Como antes: unas 40 notas por día y 30 días en la Plaza.
  const ambiente = FEEDS_BROTE.find((f) => !f.chicos)!;
  assert.equal(ambiente.options.dailyLimit, 40);
  assert.equal(ambiente.options.expiryDays, 30);
  assert.notEqual(firmaFeed(FEEDS_BROTE[0]!), firmaFeed(FEEDS_BROTE[1]!));
});

test('un item se guarda con el título y el resumen del medio, sin reescribir', () => {
  const f = filaDesdeItem(item(), base);
  assert.ok(!('descartada' in f));
  if ('descartada' in f) return;
  assert.equal(f.title_es, 'Sequía: el río Paraná en mínimos históricos');
  assert.equal(f.original_title, f.title_es);
  assert.equal(f.summary_es, 'La bajante afecta la toma de agua de varias ciudades.');
  assert.equal(f.source, 'La Nación');
  assert.equal(f.source_url, 'https://www.lanacion.com.ar/nota-1');
  assert.deepEqual(f.domain_tags, ['agua', 'ciencia']);
  assert.equal(f.provider, 'mosaic');
  assert.equal(f.story_sources, 5);
  assert.equal(f.source_domain, 'lanacion.com.ar');
});

test('foto: la misma regla de siempre (un video no es una foto)', () => {
  const f = filaDesdeItem(item({ image: 'https://player.vimeo.com/video/1' }), base);
  assert.ok(!('descartada' in f) && f.image_url === null);
  const g = filaDesdeItem(item({ image: 'http://x.com/a.jpg' }), base);
  assert.ok(!('descartada' in g) && g.image_url === 'https://x.com/a.jpg');
});

test('lo que no entra: sin link, otro idioma, sin tema de Brote, vencida', () => {
  assert.deepEqual(filaDesdeItem(item({ url: 'javascript:x' }), base), { descartada: 'sin_link' });
  assert.deepEqual(filaDesdeItem(item({ language: 'en' }), base), { descartada: 'idioma' });
  assert.deepEqual(filaDesdeItem(item({ topics: ['otra_cosa'] }), base), { descartada: 'sin_tema' });
  assert.deepEqual(filaDesdeItem(item({ expires_at: '2026-12-01T00:00:00Z' }), base), { descartada: 'vencida' });
  assert.deepEqual(filaDesdeItem(item({ title: '   ' }), base), { descartada: 'sin_titulo' });
});

test('interés: inventos y soluciones arriba, la catástrofe abajo, como antes', () => {
  assert.ok(puntajeInteres(0.6, 'innovation', 1) > puntajeInteres(0.6, 'problem', 1));
  assert.ok(puntajeInteres(0.6, 'solution', 1) > puntajeInteres(0.6, 'policy', 1));
  assert.ok(puntajeInteres(0.6, null, 6) > puntajeInteres(0.6, null, 1));
  assert.equal(puntajeInteres(1, 'innovation', 9), 100);
  assert.equal(puntajeInteres(0, 'problem', 1), 0);
  for (const a of ANGULOS) assert.ok(a in ANGULOS_APP, `${a} sin etiqueta en la app`);
});

test('una historia es una sola fila: el otro feed se suma a la que ya está', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-chicos',
    chicos: true,
    // Mosaic eligió otra nota de la misma historia para el feed de chicos.
    items: [item({ id: '2', url: 'https://www.clarin.com/otra', source: { name: 'Clarín', domain: 'clarin.com', country: 'AR' } })],
    existentes: [existente()],
    completo: true,
    desde: null,
  });
  assert.equal(plan.nuevas.length, 0);
  assert.deepEqual(plan.cambios, [{ id: 'row-1', patch: { mosaic_feeds: ['brote-ambiente', 'brote-chicos'], para_chicos: true } }]);
});

test('dos notas de la misma historia en una misma lectura: entra una', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [item(), item({ id: '2', url: 'https://www.clarin.com/otra' })],
    existentes: [],
    completo: true,
    desde: null,
  });
  assert.equal(plan.nuevas.length, 1);
  assert.equal(plan.descartadas.misma_historia, 1);
  assert.deepEqual(plan.nuevas[0]!.mosaic_feeds, ['brote-ambiente']);
  assert.equal(plan.nuevas[0]!.para_chicos, false);
});

test('lo que Mosaic sacó se apaga; lo que sigue en el otro feed, no', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [],
    existentes: [
      existente({ id: 'solo', mosaic_feeds: ['brote-ambiente'] }),
      existente({ id: 'ambos', source_url: 'https://b', story_id: null, mosaic_feeds: ['brote-ambiente', 'brote-chicos'] }),
      existente({ id: 'vieja', provider: 'rss', mosaic_feeds: [] }),
    ],
    completo: true,
    desde: null,
  });
  const porId = Object.fromEntries(plan.cambios.map((c) => [c.id, c.patch]));
  assert.deepEqual(porId.solo, { mosaic_feeds: [], active: false });
  assert.deepEqual(porId.ambos, { mosaic_feeds: ['brote-chicos'] });
  assert.equal(porId.vieja, undefined);
});

test('salir del feed de chicos le saca el permiso de chicos', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-chicos',
    chicos: true,
    items: [],
    existentes: [existente({ mosaic_feeds: ['brote-ambiente', 'brote-chicos'], para_chicos: true })],
    completo: true,
    desde: null,
  });
  assert.deepEqual(plan.cambios[0]!.patch, { mosaic_feeds: ['brote-ambiente'], para_chicos: false });
});

test('si la lista vino cortada, no se apaga nada', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [],
    existentes: [existente()],
    completo: false,
    desde: null,
  });
  assert.equal(plan.cambios.length, 0);
});

test('con `since`, sólo se revisa lo publicado dentro de la ventana', () => {
  const desde = desdeVentana(AHORA, 3);
  assert.equal(desde, '2026-12-09T00:00:00.000Z');
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [],
    existentes: [existente({ id: 'vieja', published_at: '2026-12-01T00:00:00Z' }), existente({ id: 'nueva' })],
    completo: true,
    desde,
  });
  assert.deepEqual(plan.cambios.map((c) => c.id), ['nueva']);
});

test('un link que trajo el RSS viejo pasa a Mosaic con el título del medio', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [item()],
    existentes: [existente({ provider: 'rss', story_id: null, mosaic_feeds: [], active: false })],
    completo: true,
    desde: null,
  });
  const p = plan.cambios[0]!.patch;
  assert.equal(p.provider, 'mosaic');
  assert.equal(p.title_es, 'Sequía: el río Paraná en mínimos históricos');
  assert.equal(p.active, true);
  assert.deepEqual(p.mosaic_feeds, ['brote-ambiente']);
});

test('una nota igual no genera escrituras', () => {
  const plan = planificar({
    ...base,
    feed: 'brote-ambiente',
    chicos: false,
    items: [item()],
    existentes: [existente()],
    completo: true,
    desde: null,
  });
  assert.deepEqual(plan.cambios, []);
  assert.deepEqual(plan.nuevas, []);
});

test('etiquetas de la app', () => {
  assert.equal(etiquetaAngulo('innovation'), 'Invento');
  assert.equal(etiquetaAngulo('problem'), null);
  assert.equal(etiquetaAngulo(null), null);
  assert.equal(textoMedios(1), null);
  assert.equal(textoMedios(4), '4 medios');
});

test('refresh-news usa Mosaic y ya no lee RSS ni reescribe con Gemini', () => {
  let dir = __dirname;
  while (!fs.existsSync(path.join(dir, 'package.json'))) dir = path.dirname(dir);
  const src = fs.readFileSync(path.join(dir, 'supabase/functions/refresh-news/index.ts'), 'utf8');
  assert.ok(src.includes("from '../_shared/mosaic.ts'"));
  assert.ok(!src.includes('geminiJSON'));
  assert.ok(!src.includes('XMLParser'));
  assert.ok(src.includes('imagenSegura'));
});

test('los partes del tiempo no entran; las noticias que hablan de temperatura sí', () => {
  for (const t of [
    'Clima: temperatura y probabilidad de lluvia para Cali este 22 de diciembre',
    'Las últimas previsiones para Mérida: temperatura, lluvias y viento este 12 de diciembre',
    'Conoce el clima de este 22 de diciembre en Medellín',
    'Tijuana: el pronóstico del clima para este 14 de diciembre',
    'Predicción del clima: estas son las temperaturas en Mazatlán',
  ]) assert.ok(esParteDelTiempo(t), t);
  for (const t of [
    'Los árboles pueden bajar la temperatura callejera en 110 ciudades',
    'El Niño eleva la temperatura del mar en Galápagos',
    'Resiste las altas temperaturas y la sequía: una planta para el jardín',
    '5 funciones clave del océano para mantener estable el clima',
  ]) assert.ok(!esParteDelTiempo(t), t);
});

test('el feed de ideas cubre los temas flojos y nunca es para chicos', () => {
  const f = FEEDS_BROTE.find((x) => x.slug === 'brote-ideas')!;
  for (const t of ['consumo', 'comunidad', 'ciencia']) assert.ok(f.topics.some((x) => x.slug === t), t);
  assert.equal(f.chicos, false);
  assert.ok(f.options.focus.length <= 100 && f.options.excludeWords.length <= 60);
});
