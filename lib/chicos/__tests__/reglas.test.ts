import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faltaPara, motivoTexto, MOTIVOS_DENUNCIA, MOTIVOS_RECHAZO, PATRONES, QUE_MAX, QUE_MIN, TITULO_MAX, TITULO_MIN } from '../reglas';

const sql = readFileSync('supabase/migrations/0156_proyectos_chicos.sql', 'utf8');

test('las expresiones del teléfono son las mismas que las de la base, en el mismo orden', () => {
  let desde = 0;
  for (const p of PATRONES) {
    const linea = `if p ~${p.i ? '*' : ''} '${p.re}' then return '${p.motivo}'; end if;`;
    const i = sql.indexOf(linea, desde);
    assert.ok(i >= 0, `falta en 0156: ${linea}`);
    desde = i;
  }
});

test('los topes y los motivos son los de la base', () => {
  assert.ok(sql.includes(`char_length(titulo) between ${TITULO_MIN} and ${TITULO_MAX}`));
  assert.ok(sql.includes(`char_length(que_hicimos) between ${QUE_MIN} and ${QUE_MAX}`));
  assert.ok(sql.includes(`motivo in (${MOTIVOS_RECHAZO.map((m) => `'${m}'`).join(', ')})`));
  assert.ok(sql.includes(`motivo in (${MOTIVOS_DENUNCIA.map((m) => `'${m}'`).join(', ')})`));
});

test('lo que identifica o contacta no pasa', () => {
  const casos: [string, string][] = [
    ['Escribime a pepe@gmail.com', 'contacto'],
    ['Seguime en @reciclo_pepe', 'contacto'],
    ['Mirá www.mihuerta', 'contacto'],
    ['Estoy en Instagram', 'contacto'],
    ['Llamame al 11 5555-4444', 'contacto'],
    ['Me llamo Ana y planté un árbol', 'nombre'],
    ['Soy Tomás', 'nombre'],
    ['En la Escuela N° 12 juntamos tapitas', 'lugar'],
    ['En el colegio San Martín hicimos compost', 'lugar'],
    ['Limpiamos la calle Rivadavia', 'lugar'],
    ['Vivo en Quilmes', 'lugar'],
  ];
  for (const [t, m] of casos) assert.equal(motivoTexto(t), m, t);
});

test('un proyecto común pasa', () => {
  for (const t of [
    'En mi escuela no había tacho para el papel, así que hicimos uno con cajas.',
    'Juntamos 120 tapitas en dos semanas y las llevamos al hospital.',
    'Plantamos 3 lavandas en el jardín de casa y ahora vienen abejas.',
    'Limpiamos la calle con guantes y con mi familia. Soy fan de las plantas.',
    'Hicimos una compostera en un balde de 20 litros. Tarda 3 meses.',
  ]) assert.equal(motivoTexto(t), null, t);
});

test('dice qué falta, en el orden de la pantalla', () => {
  const b = { titulo: 'Compost', que: 'Hicimos una compostera en un balde con mi familia.', tema: 'residuos', lugar: 'casa' as const };
  assert.equal(faltaPara(b), null);
  assert.equal(faltaPara({ ...b, lugar: null }), 'lugar');
  assert.equal(faltaPara({ ...b, tema: null }), 'tema');
  assert.equal(faltaPara({ ...b, titulo: 'ab' }), 'titulo');
  assert.equal(faltaPara({ ...b, que: 'corto' }), 'que');
  assert.equal(faltaPara({ ...b, titulo: 'Soy Ana' }), 'texto');
});

test('nadie lee las tablas directo, y todas tienen RLS', () => {
  for (const t of ['chicos_permisos', 'chicos_proyectos', 'chicos_fotos', 'chicos_denuncias']) {
    assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`));
  }
  assert.match(sql, /revoke all on public\.chicos_permisos, public\.chicos_proyectos, public\.chicos_fotos, public\.chicos_denuncias\s+from public, anon, authenticated/);
  assert.ok(!/grant (select|insert|update|delete)/i.test(sql));
});

test('la galería no dice de quién es cada proyecto', () => {
  const g = sql.slice(sql.indexOf('function public.chicos_galeria'), sql.indexOf('function public.chicos_proyecto_denunciar'));
  assert.ok(!/username|display_name|'user_id'|'autor'|join profiles/.test(g));
});
