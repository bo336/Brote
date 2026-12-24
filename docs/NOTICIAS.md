# Noticias de la Plaza (Mosaic)

Desde la migración 0151, las noticias de la Plaza salen de **Mosaic**, tu API de
noticias (`https://newspaper-bo336s-projects.vercel.app/api/v1`). Antes salían de 14
RSS fijos y Gemini reescribía cada nota.

## Cómo funciona

```
Mosaic (busca en cientos de medios, cada ~3 h)
   │  tres feeds: brote-ambiente, brote-ideas y brote-chicos
   ▼
refresh-news (función de Supabase, cada hora a los :10)
   │  pide sólo lo que cambió (ETag); una vez por día relee todo
   ▼
tabla news  ──trigger──▶  ¿es para chicos?  ──trigger──▶  feed_posts (la Plaza)
                                                              │
                                    feed_timeline_v2 ordena para cada persona
```

- **Una sola lista para toda la app**, como antes. Lo personal sigue siendo el orden:
  `feed_timeline_v2` (qué tan nueva, tus temas, si ya la viste, que no se repita el
  mismo medio). Ahora además el **interés** de cada nota sale del puntaje de Mosaic y
  de su ángulo (un invento o una solución suben; un problema baja) y de cuántos medios
  contaron la misma historia.
- **Una nota por historia.** Si cinco medios cuentan lo mismo, entra una, y la tarjeta
  dice "5 medios".
- **Título y resumen del medio**, sin reescribir: lo que prometen los Términos (título,
  resumen corto, medio y link). La foto pasa por la misma regla de siempre.
- **Chicos.** Una nota es para chicos si llegó por el feed `brote-chicos` (con el filtro
  de chicos de Mosaic y sólo ángulos de invento, solución, ciencia o comunidad) **y**
  además pasa la lista de Brote de siempre (nada de muerte, violencia, política,
  economía ni desastres). Las dos cosas.
- **Lo que Mosaic saca, sale.** Si Mosaic revisa una nota y la descarta, o vence (30
  días), se apaga en la Plaza en la corrida siguiente.
- **Las conversaciones se quedan.** Una noticia con comentarios, reacciones o
  guardados ya no se borra a los 60 días: sale de la Plaza pero se sigue pudiendo abrir.
- **Relevo.** Cuando hay 60 notas de Mosaic activas, las que trajeron los RSS viejos
  se apagan solas.

## Lo que tenés que hacer una vez

1. En Mosaic, `/admin/api`: crear un cliente **Brote** y una clave con los permisos
   `feeds:read` y `feeds:write`.
2. Guardar la clave en Supabase, como secreto de funciones (no va nunca en la app):

   ```powershell
   npx supabase secrets set MOSAIC_API_KEY=msk_live_xxx --project-ref swdwulouasdnyorfhrjt
   ```

3. Aplicar la migración 0151 y publicar la función `refresh-news`.
4. La primera corrida crea los dos feeds en Mosaic (hasta un minuto cada uno, uno por
   corrida). Las primeras notas son provisorias y Mosaic puede cambiarlas en su
   siguiente tanda (~3 h).

Sin la clave la función no toca nada: la Plaza se queda con lo que tenía y el panel
muestra el error.

## Dónde mirar

**Panel → Salud → Noticias (Mosaic)**: última corrida, si salió bien, cuántas notas hay
(de Mosaic y del sistema viejo), cuántas son para chicos, cuántas llegaron en 24 h, y
el error de cada feed tal cual lo dio Mosaic.

## Cambiar qué noticias llegan

Todo está en `supabase/functions/_shared/mosaic-feeds.ts`: los 13 temas con sus
palabras, el pedido en castellano de cada feed, países (`AR`, `UY` primero), cuántas
por día (40 y 15), palabras que tienen que aparecer (`focus`) y palabras prohibidas.

Al publicar la función, la siguiente corrida le manda los cambios a Mosaic. Si cambia
el **pedido** (`request`), Mosaic no deja editarlo: el feed se borra y se crea de nuevo.

## Revisión del 2026-12-23

Medido en la base viva, comparando con el sistema viejo:

- **Anda bien.** 23 corridas en 24 h, todas 200; 40 notas nuevas por día; 596 activas
  de 35 medios, todas con tema y todas publicadas en la Plaza; 82 % con foto (las demás
  muestran la ilustración del tema); 60 visibles para chicos.
- **Lo que faltaba y se corrigió.** (1) Se colaban partes del tiempo ("Clima: temperatura y
  probabilidad de lluvia para Cali"): ahora se descartan por la forma del título además de
  por palabras. (2) Casi no había guías prácticas, consumo responsable ni comunidad, que el
  sistema viejo premiaba: nuevo feed `brote-ideas` (12 por día).
- **Lo único que el viejo hacía y éste no:** traducir medios en inglés con IA. Fue a propósito:
  sólo salía bien en el 7 % de las notas.

## Lo que no hace (a propósito)

- No le manda a Mosaic nada de las personas (`/events`): Brote ordena solo, y así no
  sale ningún dato de chicos ni adolescentes.
- No hay RSS de respaldo: si Mosaic se cae, la Plaza se queda con lo que tenía hasta
  que vuelva (las notas duran 30 días).
