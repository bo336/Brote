import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { JOYSTICK, GUIDE } from '../config';
import { debeSoltarGiro } from '../../giro';
import { ACOSTADO_MEDIA, esAcostado } from '../orientacion';

test('a phone held sideways is landscape and short; nothing else is', () => {
  for (const [w, h] of [[568, 320], [667, 375], [800, 312], [844, 390], [932, 430]] as const) {
    assert.ok(esAcostado(w, h), `${w}x${h}`);
    assert.ok(!esAcostado(h, w), `${h}x${w} is upright`);
  }
  // Tablets and laptops keep the ordinary layout.
  for (const [w, h] of [[1024, 768], [1280, 720], [1920, 1080]] as const) {
    assert.ok(!esAcostado(w, h), `${w}x${h}`);
  }
  assert.match(ACOSTADO_MEDIA, /orientation: landscape.*max-height: 540px/);
});

test('sideways the goal pin has room to move, and the stick leaves the right half to the camera', () => {
  // The smallest sideways screen: a phone with the browser's address bar showing.
  const h = 312;
  assert.ok(h - GUIDE.acostado.pinEdgeBottomPx - GUIDE.acostado.pinEdgeTopPx > 120);
  assert.ok(JOYSTICK.acostado.zoneWidthPct < 0.5);
  // A thumb halfway up the screen is on the stick.
  assert.ok(1 - JOYSTICK.acostado.zoneHeightPct < 0.4);
});

test('el manifest no fija la orientación: manda el teléfono', () => {
  // Con "portrait" la app instalada no gira; con "any" Android puede ignorar el
  // bloqueo de rotación. Sin la clave se respeta lo que elija cada persona.
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public', 'manifest.webmanifest'), 'utf-8'));
  assert.equal('orientation' in manifest, false);
});

test('una app instalada en Android suelta la rotación vieja; el navegador y el iPhone no', () => {
  const base = { instalada: true, android: true, hayLock: true };
  assert.equal(debeSoltarGiro(base), true);
  assert.equal(debeSoltarGiro({ ...base, instalada: false }), false);
  assert.equal(debeSoltarGiro({ ...base, android: false }), false);
  assert.equal(debeSoltarGiro({ ...base, hayLock: false }), false);
});
