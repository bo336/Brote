'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Payload } from '@/lib/academia/modelo';
import { corto, frases, ideas } from '@/lib/academia/corto';

/**
 * La voz de la Academia: la del propio teléfono (Web Speech API).
 *
 * No cuesta nada, no manda ningún texto a un servidor nuestro y anda en los
 * navegadores comunes. Si el aparato no tiene una voz en español, el botón no
 * aparece: una voz inglesa leyendo castellano es peor que nada.
 */

/** Lo que una voz lee mal, escrito como se dice. */
export function pronunciable(texto: string): string {
  return texto
    .replace(/CO₂e?|CO2e?/g, 'dióxido de carbono')
    .replace(/\bkWh\b/g, 'kilovatios hora')
    .replace(/\bkW\b/g, 'kilovatios')
    .replace(/m³/g, ' metros cúbicos')
    .replace(/m²/g, ' metros cuadrados')
    .replace(/\bkm²/g, 'kilómetros cuadrados')
    .replace(/≈/g, 'más o menos')
    .replace(/\{\{\d+\}\}/g, ', espacio en blanco, ')
    .replace(/["«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Qué se dice de cada paso: la idea corta, o la consigna y cómo se responde. */
export function guion(p: Payload, instruccion: string | null): string {
  if (p.tipo === 'teoria') return `${p.titulo}. ${ideas(p.cuerpo).join(' ')}`;
  if (p.tipo === 'ejemplo') return `${p.titulo}. ${corto(p.planteo)}`;
  const partes = [p.enunciado];
  if (p.tipo === 'vf') partes.push(p.afirmacion, '¿Verdadero o falso?');
  if (p.tipo === 'completar') partes.push(p.texto);
  if (instruccion) partes.push(instruccion);
  if (p.tipo === 'opcion') partes.push(...p.opciones.map((o) => `${o.texto}.`));
  return partes.join(' ');
}

function vozEspanola(): SpeechSynthesisVoice | null {
  const v = window.speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith('es'));
  const orden = ['es-ar', 'es-419', 'es-uy', 'es-mx', 'es-us'];
  const puesto = (x: SpeechSynthesisVoice) => {
    const i = orden.indexOf(x.lang.toLowerCase().replace('_', '-'));
    return i < 0 ? orden.length : i;
  };
  return v.sort((a, b) => puesto(a) - puesto(b))[0] ?? null;
}

export function useVoz() {
  const [disponible, setDisponible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const s = window.speechSynthesis;
    // Las voces llegan tarde en Chrome y en Android.
    const mirar = () => setDisponible(!!vozEspanola());
    mirar();
    s.addEventListener?.('voiceschanged', mirar);
    return () => {
      s.removeEventListener?.('voiceschanged', mirar);
      s.cancel();
    };
  }, []);

  const callar = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const decir = useCallback((texto: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voz = vozEspanola();
    if (!voz) return;
    const s = window.speechSynthesis;
    s.cancel();
    // De a una frase: Chrome corta un texto largo a los quince segundos.
    for (const f of frases(pronunciable(texto))) {
      const u = new SpeechSynthesisUtterance(f);
      u.voice = voz;
      u.lang = voz.lang;
      s.speak(u);
    }
  }, []);

  return { disponible, decir, callar };
}
