// Digital — pantallas, celular, nube y aparatos que duran.
import { d, c, elec, nada } from '../dsl.mjs';

const dom = 'digital';

export default [
  // ── Del día ────────────────────────────────────────────────────────────────
  d('dig-no-imprimas', 'Resolvelo sin imprimir', {
    dom, e: 'easy', i: 'low', min: 1, edad: 'ta', rut: true,
    corto: 'Casi todo lo que se imprime se lee una vez y se tira.',
    desc: 'Entradas, pasajes, facturas, apuntes: hoy casi todo se puede mostrar en el celu o firmar digitalmente. Si hay que imprimir, a doble faz y en borrador.',
    pasos: ['Antes de imprimir, preguntate si lo podés leer o mostrar en pantalla.', 'Si hace falta, imprimí doble faz y en modo borrador.'],
    ef: { r: 0.02, c: 0.02 }, tags: ['papel', 'trabajo', 'escuela'], hereda: ['res-no-imprimir'],
  }),

  // ── Catálogo ───────────────────────────────────────────────────────────────
  c('alarga-la-vida-de-tu-celular-un-ano-mas', 'Cuidá tu celular para que dure un año más', {
    dom, e: 'easy', i: 'high', min: 15, edad: 'ta', frec: 'one_time', ahorra: true,
    corto: 'Fabricar un celular emite más que años de usarlo.',
    desc: 'Casi toda la huella de un celular se genera al fabricarlo. Una funda, un vidrio templado, cuidar la batería y liberar espacio pueden estirar su vida un año o más, que es de lo más efectivo que se puede hacer en lo digital.',
    pasos: ['Ponele funda y vidrio templado.', 'Cuidá la batería: evitá el calor y las cargas toda la noche.', 'Si anda lento, liberá espacio antes de pensar en cambiarlo.'],
    ef: { c: 1.2 }, fuente: 'ewaste-monitor', tags: ['celular', 'bateria'], hereda: ['dig-alargar-vida-celular'],
  }),
  c('dig-cambia-bateria', 'Cambiá la batería del celular en vez del celular', {
    dom, e: 'medium', i: 'high', min: 60, formato: 'salida', edad: 'ta', costo: 'bajo', ahorra: true, cool: 8760,
    corto: 'Si lo que falla es la batería, el resto del teléfono tiene años por delante.',
    desc: 'Una batería que no dura el día es la razón más común para cambiar de celular, y casi siempre se puede reemplazar en un service por una fracción del precio de uno nuevo.',
    pasos: ['Revisá la "salud de la batería" en la configuración.', 'Pedí presupuesto en un service de confianza.', 'Si conviene, cambiala y seguí usando tu celular.'],
    ef: { c: 20, r: 0.2 }, tags: ['celular', 'bateria', 'arreglo'],
    mercado: ['reparacion-y-reuso', 'electronica', 'Técnicos que cambian la batería y reparan celulares. Estos negocios están en el programa de Brote.'],
  }),
  c('activa-los-modos-de-ahorro-de-energia', 'Activá el ahorro de energía y el apagado automático', {
    dom, e: 'easy', i: 'low', min: 10, edad: 'kta', frec: 'one_time',
    corto: 'La compu, la tele y la consola pueden apagarse solas cuando nadie las usa.',
    desc: 'La compu, el monitor, la tele y las consolas tienen modos de ahorro y apagado automático que vienen desactivados. Configurarlos una vez ahorra horas de consumo sin que tengas que acordarte.',
    pasos: ['En la compu, configurá que la pantalla se apague a los 5 minutos y que se suspenda a los 15.', 'En la tele y la consola, activá el apagado automático.'],
    ef: elec(1), tags: ['compu', 'tele', 'stand-by'],
  }),
  c('dig-dona-compu-vieja', 'Doná una compu o un celular que todavía funciona', {
    dom, e: 'easy', i: 'high', min: 30, formato: 'social', edad: 'ta', cool: 2160,
    corto: 'Lo que para vos quedó viejo, para una escuela o un estudiante puede ser su herramienta.',
    desc: 'Una notebook, una tablet o un celular que ya no usás pero funcionan pueden servirle a una escuela, una biblioteca popular, un centro comunitario o un estudiante. Es un aparato que sigue en uso en vez de juntar polvo.',
    pasos: ['Borrá tus datos y restaurá a fábrica.', 'Buscá una escuela, biblioteca u organización que reciba equipos.', 'Entregalo con su cargador.'],
    ef: { c: 5 }, tags: ['donar', 'compu', 'celular', 'escuela'],
  }),
];
