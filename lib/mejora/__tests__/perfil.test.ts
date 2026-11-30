import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { DOSSIER_VACIO } from '../dossier';
import { objetivosPorReglas } from '../generador';
import { palanca } from '../palancas';
import {
  RESPUESTA_NO_APLICA,
  bloqueLibre,
  bloquesDelNegocio,
  nombreDelEspacio,
} from '../perfil';
import type { Dossier, Lugar, NegocioParaMejora, Ofrece } from '../tipos';

/**
 * El dossier por tipo de negocio (2026-11-30). El dueño: "muchas preguntas del
 * dossier no aplican a la mayoría de los negocios", y los objetivos salían
 * genéricos. Estos casos fijan las dos cosas: a quién se le pregunta qué, y que
 * lo que no aplica tampoco vuelva como objetivo.
 */

const RUBROS = [
  'gastronomia',
  'comercio-minorista',
  'produccion-alimentos',
  'indumentaria-textil',
  'belleza-cuidado-personal',
  'servicios-profesionales',
  'logistica-transporte',
  'hoteleria-turismo',
  'agro-vivero-huerta',
  'limpieza-higiene',
  'hogar-construccion',
  'reparacion-reuso',
];

function negocio(rubro: string): NegocioParaMejora {
  return {
    id: '00000000-0000-0000-0000-0000000000aa',
    nombre_comercial: 'Negocio',
    rubro,
    tamano: '2-10',
    ciudad: 'CABA',
    provincia: 'Buenos Aires',
    descripcion: null,
  };
}

/** El dossier que deja el formulario: perfil elegido y "no aplica" guardados. */
function dossierDe(rubro: string, ofrece: Ofrece | null, lugar: Lugar | null, extra: Partial<Dossier> = {}): Dossier {
  const d: Dossier = {
    ...DOSSIER_VACIO,
    ...extra,
    operacion: { ...DOSSIER_VACIO.operacion, ofrece, lugar, ...(extra.operacion ?? {}) },
  };
  for (const b of ['energia', 'agua', 'logistica'] as const) {
    if (!bloquesDelNegocio(d, rubro).includes(b)) {
      (d as unknown as Record<string, unknown>)[b] = { ...DOSSIER_VACIO[b], ...RESPUESTA_NO_APLICA[b] };
    }
  }
  return d;
}

test('un estudio contable en un cowork no ve agua, energía ni logística', () => {
  const d = dossierDe('servicios-profesionales', 'servicios', 'cowork');
  assert.deepEqual(bloquesDelNegocio(d, 'servicios-profesionales'), [
    'operacion',
    'residuos',
    'insumos',
    'ya_hecho',
    'restricciones',
  ]);
});

test('una panadería con local ve los ocho bloques', () => {
  const d = dossierDe('gastronomia', 'fabrica', 'local');
  assert.equal(bloquesDelNegocio(d, 'gastronomia').length, 8);
});

test('logística siempre ve su bloque de flota, aunque venda un servicio', () => {
  const d = dossierDe('logistica-transporte', 'servicios', 'local');
  assert.ok(bloquesDelNegocio(d, 'logistica-transporte').includes('logistica'));
});

test('ningún rubro de servicios sin agua ve el bloque de agua', () => {
  for (const rubro of ['servicios-profesionales', 'comercio-minorista', 'indumentaria-textil', 'reparacion-reuso']) {
    const d = dossierDe(rubro, null, null);
    assert.ok(!bloquesDelNegocio(d, rubro).includes('agua'), rubro);
  }
});

test('un "no aplica" automático cuenta como libre; una respuesta real no', () => {
  assert.equal(bloqueLibre(RESPUESTA_NO_APLICA.agua), true);
  assert.equal(bloqueLibre({ es_relevante: null, medicion: null }), true);
  assert.equal(bloqueLibre({ es_relevante: true }), false);
});

test('lo que no aplica no vuelve como objetivo', () => {
  // Un estudio en un cowork: nada de luz del local, agua ni proveedores de mercadería.
  const cowork = objetivosPorReglas(dossierDe('servicios-profesionales', 'servicios', 'cowork'), negocio('servicios-profesionales'));
  assert.ok(cowork.length >= 3, `solo ${cowork.length} objetivos`);
  for (const g of cowork) {
    assert.notEqual(g.dominio, 'agua', g.titulo);
    assert.ok(!['medir-energia', 'iluminacion-led', 'apagado-programado', 'proveedores-locales', 'residuo-organico'].includes(g.palanca_slug ?? ''), g.titulo);
  }
  // Limpieza a domicilio: sin factura de luz propia.
  const limpieza = objetivosPorReglas(dossierDe('limpieza-higiene', 'servicios', 'movil'), negocio('limpieza-higiene'));
  for (const g of limpieza) assert.notEqual(g.palanca_slug, 'medir-energia', g.titulo);
});

test('cada rubro recibe al menos un objetivo propio del rubro', () => {
  for (const rubro of RUBROS) {
    const objetivos = objetivosPorReglas(dossierDe(rubro, null, null), negocio(rubro));
    assert.ok(objetivos.length >= 3, `${rubro}: ${objetivos.length} objetivos`);
    const propios = objetivos.filter((g) => !palanca(g.palanca_slug)?.rubros.includes('*'));
    assert.ok(propios.length >= 1, `${rubro} solo recibe transversales: ${objetivos.map((g) => g.titulo).join(' | ')}`);
  }
});

test('ningún título le dice "el local" a una oficina', () => {
  const d = dossierDe('servicios-profesionales', 'servicios', 'oficina');
  assert.equal(nombreDelEspacio(d, 'servicios-profesionales'), 'la oficina');
  assert.equal(nombreDelEspacio(dossierDe('reparacion-reuso', null, null), 'reparacion-reuso'), 'el taller');
});

test('los ejemplos de cada campo existen para los doce rubros, en los dos idiomas', () => {
  // Desde la raíz del repo: el test corre compilado en `.test-out/`.
  const leer = (f: string) => JSON.parse(readFileSync(join(process.cwd(), 'messages', f), 'utf-8'));
  const es = leer('es.json');
  const en = leer('en.json');
  for (const m of [es, en]) {
    const ej = m.negocio.mejora.dossier.ejemplos;
    for (const rubro of RUBROS) {
      for (const campo of ['que_produce', 'volumen', 'equipos', 'que_tiran', 'principales', 'como_llega']) {
        assert.ok(typeof ej[rubro]?.[campo] === 'string' && ej[rubro][campo].length > 0, `${rubro}.${campo}`);
      }
    }
  }
});
