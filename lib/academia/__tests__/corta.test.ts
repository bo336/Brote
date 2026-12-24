import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { corto, frases, hayMas, ideas } from '../corto';
import { elegirEscena, escenaDeRama } from '../escenas';
import { guion, pronunciable } from '../voz';

function raiz(): string {
  let dir = __dirname;
  while (!fs.existsSync(path.join(dir, 'package.json'))) dir = path.dirname(dir);
  return dir;
}

test('las frases no se cortan en números, siglas ni abreviaturas', () => {
  assert.equal(frases('La Ley 26.331 protege los bosques. En EE. UU. es distinto.').length, 2);
  assert.equal(frases('Papel, cartón, etc. También vidrio.').length, 1);
});

test('una tarjeta muestra una idea, y una segunda sólo si es breve', () => {
  const larga = 'Un parque eólico patagónico rinde casi el doble que uno de otras zonas del mundo por la fuerza del viento.';
  assert.deepEqual(ideas([`${larga} Y hay más para contar sobre eso.`]), [larga]);
  assert.equal(ideas([larga, 'El viento no se guarda.']).length, 2);
  assert.equal(ideas([larga, larga + larga]).length, 1);
  assert.deepEqual(ideas([]), []);
});

test('se sabe cuándo quedó algo sin mostrar', () => {
  assert.equal(hayMas('Una sola frase que ya está completa y no tiene nada más para agregar.'), false);
  const dos = 'La primera frase ya es bastante larga como para alcanzar por sí sola en la pantalla. La segunda queda detrás.';
  assert.equal(hayMas(dos), true);
  assert.ok(dos.startsWith(corto(dos)));
});

test('el dibujo sale de las palabras, y si no, de la rama', () => {
  assert.equal(elegirEscena('energia', 'Los paneles solares'), 'sol');
  assert.equal(elegirEscena('energia', 'La energía eólica'), 'molino');
  assert.equal(elegirEscena('movilidad', 'Una idea cualquiera'), 'bici');
  assert.equal(escenaDeRama('una-rama-nueva'), 'planeta');
});

test('la voz dice la consigna, las opciones y nunca los huecos crudos', () => {
  assert.equal(pronunciable('CO₂ y 3 kWh'), 'dióxido de carbono y 3 kilovatios hora');
  const g = guion(
    { tipo: 'completar', enunciado: 'Completá.', texto: 'La energía se {{0}}.', banco: [] },
    'Tocá una palabra.',
  );
  assert.ok(!pronunciable(g).includes('{{'));
  assert.ok(g.includes('Tocá una palabra.'));
});

test('0155: ninguna rama pide el tronco y las lecciones son cortas', () => {
  const sql = fs.readFileSync(path.join(raiz(), 'supabase/migrations/0155_academia_corta.sql'), 'utf8');
  const estado = sql.slice(sql.indexOf('function ac_estado_unidades'), sql.indexOf('function ac_estado_lecciones'));
  assert.ok(!estado.includes("'tronco:'"));
  assert.match(sql, /academia_ejercicios_leccion', 6/);
  assert.match(sql, /s\.tipo = 'desafio' then 'disponible'/);
});
