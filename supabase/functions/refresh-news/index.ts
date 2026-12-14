// refresh-news v5 — las noticias de la Plaza salen de Mosaic (docs/NOTICIAS.md).
//
// Antes: 14 RSS fijos, 4 notas por medio y por corrida, y Gemini reescribiendo
// título y resumen (que en la práctica fallaba casi siempre: 80 de 1.177 notas
// en un mes). Ahora Mosaic busca en cientos de medios, deja una nota por
// historia, la etiqueta con los 13 temas de Brote, le da un ángulo y un puntaje,
// verifica la foto, y entrega el título y el resumen del propio medio: lo que
// prometen los Términos (título, resumen corto, medio y link).
//
// Lo que no cambió: todo vive en la tabla `news`. Al guardarse, la base decide si
// es para chicos (0145/0151) y la publica en la Plaza (`feed_sync_news`), y el
// ranking, la búsqueda, el detalle y las conversaciones siguen igual.
//
// Cada corrida (pg_cron, cada hora):
//   1. Si la configuración de un feed cambió (`_shared/mosaic-feeds.ts`), se la
//      manda a Mosaic (como mucho una creación por corrida: tarda hasta 60 s).
//   2. Lee lo vivo de cada feed. Con el ETag de la vez anterior, Mosaic contesta
//      304 hasta su próxima tanda (~3 h) y no se baja nada. Una vez por día lee
//      todo; el resto, los últimos días.
//   3. Inserta lo nuevo, suma al otro feed lo que ya estaba, y apaga lo que Mosaic
//      sacó (revisó y descartó, o venció).
//   4. Deja el resultado y cualquier error en `app_state.news_sync`, que el panel
//      muestra en Salud.
//
// Cualquiera con la clave pública puede llamar a esta función (pg_cron la usa
// así). Por eso no corre dos veces en 15 minutos salvo que la llame el servidor
// con la clave de servicio: llamarla de más no gasta la cuota de Mosaic.

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, json } from '../_shared/cors.ts';
import { imagenSegura } from '../_shared/imagen.ts';
import { FEEDS_BROTE, TEMAS, firmaFeed, type FeedBrote } from '../_shared/mosaic-feeds.ts';
import { desdeVentana, planificar, type FilaExistente, type MosaicItem } from '../_shared/mosaic-mapeo.ts';
import { asegurarFeed, leerItems, MosaicError } from '../_shared/mosaic.ts';

const MIN_ENTRE_CORRIDAS = 15 * 60_000;
const CANDADO = 4 * 60_000;
const LECTURA_COMPLETA_CADA = 24 * 3_600_000;
const DIAS_VENTANA = 3;
/** Con esta cantidad de notas de Mosaic activas, las del sistema viejo se apagan. */
const RELEVO_RSS = 60;

const COLS_EXISTENTE =
  'id, source_url, story_id, provider, active, para_chicos, mosaic_feeds, published_at, domain_tags, image_url, interest_score, angle, story_sources, expires_at';

interface EstadoFeed {
  config?: string;
  accion?: string;
  etag?: string | null;
  since?: string | null;
  full_at?: string | null;
  status?: string;
  ok_at?: string;
  error?: string | null;
  ultima?: Record<string, unknown>;
}

interface EstadoSync {
  ultima_corrida?: string;
  ultimo_ok?: string;
  corriendo_desde?: string | null;
  ok?: boolean;
  error?: string | null;
  feeds?: Record<string, EstadoFeed>;
  totales?: Record<string, number>;
}

const temas = new Set(TEMAS.map((t) => t.slug));

function mensaje(e: unknown): string {
  if (e instanceof MosaicError) return `${e.code}: ${e.message}${e.requestId ? ` (request ${e.requestId})` : ''}`;
  return e instanceof Error ? e.message : String(e);
}

async function guardarEstado(admin: SupabaseClient, estado: EstadoSync) {
  await admin
    .from('app_state')
    .upsert({ key: 'news_sync', value: estado, is_public: false, updated_at: new Date().toISOString() }, { onConflict: 'key' });
}

function trozos<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

/** Las filas que pueden verse afectadas: por link, por historia y las que el feed ya tenía en la ventana. */
async function existentes(admin: SupabaseClient, slug: string, items: MosaicItem[], desde: string | null): Promise<FilaExistente[]> {
  const porId = new Map<string, FilaExistente>();
  const sumar = (rows: FilaExistente[] | null) => {
    for (const r of rows ?? []) porId.set(r.id, { ...r, mosaic_feeds: r.mosaic_feeds ?? [] });
  };
  const urls = Array.from(new Set(items.map((i) => i.url).filter(Boolean)));
  const historias = Array.from(new Set(items.map((i) => i.story?.id).filter((x): x is string => !!x)));
  for (const t of trozos(urls, 40)) {
    const { data, error } = await admin.from('news').select(COLS_EXISTENTE).in('source_url', t);
    if (error) throw error;
    sumar(data as FilaExistente[]);
  }
  for (const t of trozos(historias, 80)) {
    const { data, error } = await admin.from('news').select(COLS_EXISTENTE).in('story_id', t);
    if (error) throw error;
    sumar(data as FilaExistente[]);
  }
  let q = admin.from('news').select(COLS_EXISTENTE).eq('provider', 'mosaic').contains('mosaic_feeds', [slug]);
  if (desde) q = q.gte('published_at', desde);
  const { data, error } = await q.limit(5000);
  if (error) throw error;
  sumar(data as FilaExistente[]);
  return Array.from(porId.values());
}

async function sincronizarFeed(
  admin: SupabaseClient,
  def: FeedBrote,
  est: EstadoFeed,
  opts: { ahora: number; completa: boolean },
): Promise<Record<string, unknown>> {
  const fullVieja = !est.full_at || opts.ahora - Date.parse(est.full_at) > LECTURA_COMPLETA_CADA;
  const completa = opts.completa || fullVieja;
  const since = completa ? null : desdeVentana(opts.ahora, DIAS_VENTANA);
  // El ETag es de una consulta exacta: sólo sirve si se repite el mismo `since`.
  const etag = !completa && est.since === since ? est.etag ?? null : null;

  const lectura = await leerItems(def.slug, { since, etag });
  if (lectura.sinCambios) return { sin_cambios: true };

  const plan = planificar({
    feed: def.slug,
    chicos: def.chicos,
    items: lectura.items,
    existentes: await existentes(admin, def.slug, lectura.items, since),
    completo: lectura.completo,
    desde: since,
    imagen: imagenSegura,
    temas,
    ahora: opts.ahora,
  });

  let insertadas = 0;
  for (const t of trozos(plan.nuevas, 50)) {
    const { error, count } = await admin
      .from('news')
      .upsert(t, { onConflict: 'source_url', ignoreDuplicates: true, count: 'exact' });
    if (error) throw error;
    insertadas += count ?? t.length;
  }
  let apagadas = 0;
  for (const c of plan.cambios) {
    const { error } = await admin.from('news').update(c.patch).eq('id', c.id);
    if (error) throw error;
    if (c.patch.active === false) apagadas++;
  }

  est.etag = lectura.completo ? lectura.etag : null;
  est.since = since;
  if (completa && lectura.completo) est.full_at = new Date(opts.ahora).toISOString();
  if (lectura.feed?.status) est.status = lectura.feed.status;

  return {
    leidas: lectura.items.length,
    completa,
    lista_entera: lectura.completo,
    nuevas: insertadas,
    cambiadas: plan.cambios.length - apagadas,
    quitadas: apagadas,
    descartadas: plan.descartadas,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const servicio = req.headers.get('Authorization') === `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`;
  const pedido = (await req.json().catch(() => ({}))) as { completa?: boolean };

  const ahora = Date.now();
  const { data: fila } = await admin.from('app_state').select('value').eq('key', 'news_sync').maybeSingle();
  const estado = ((fila?.value ?? {}) as EstadoSync) || {};
  estado.feeds ??= {};

  if (estado.corriendo_desde && ahora - Date.parse(estado.corriendo_desde) < CANDADO) {
    return json({ ok: true, salteada: 'ya_corriendo' });
  }
  if (!servicio && estado.ultima_corrida && ahora - Date.parse(estado.ultima_corrida) < MIN_ENTRE_CORRIDAS) {
    return json({ ok: true, salteada: 'reciente' });
  }
  estado.corriendo_desde = new Date(ahora).toISOString();
  await guardarEstado(admin, estado);

  const resultado: Record<string, unknown> = {};
  const errores: string[] = [];
  let creoUno = false;

  for (const def of FEEDS_BROTE) {
    const est: EstadoFeed = (estado.feeds[def.slug] ??= {});
    try {
      // 1. La configuración, si cambió.
      const firma = firmaFeed(def);
      if (est.config !== firma) {
        if (creoUno) {
          resultado[def.slug] = { espera: 'otro feed se creó en esta corrida' };
          continue;
        }
        const r = await asegurarFeed(def);
        if (r.accion !== 'actualizado') creoUno = true;
        est.config = firma;
        est.accion = `${r.accion} ${new Date().toISOString()}`;
        est.status = r.feed.status;
        est.etag = null;
        est.full_at = null;
        if (r.feed.status === 'failed') throw new MosaicError(0, 'feed_failed', r.feed.error ?? 'Mosaic no pudo armar el feed', null);
      }
      // 2 y 3. Leer y escribir.
      const r = await sincronizarFeed(admin, def, est, { ahora, completa: !!pedido.completa && servicio });
      resultado[def.slug] = r;
      est.ultima = r;
      est.ok_at = new Date().toISOString();
      est.error = null;
    } catch (e) {
      const m = mensaje(e);
      est.error = m;
      errores.push(`${def.slug}: ${m}`);
      resultado[def.slug] = { error: m };
      // Sin clave no tiene sentido probar el otro feed.
      if (e instanceof MosaicError && (e.code === 'sin_clave' || e.status === 401)) break;
    }
  }

  // Vencidas: lo que Mosaic da por vencido, y lo viejo del sistema anterior (30 días, como siempre).
  const iso = new Date(ahora).toISOString();
  await admin.from('news').update({ active: false }).eq('provider', 'mosaic').eq('active', true).lt('expires_at', iso);
  await admin.from('news').update({ active: false }).eq('active', true).lt('published_at', new Date(ahora - 30 * 86_400_000).toISOString());

  // El relevo: cuando Mosaic ya llenó la Plaza, lo que trajeron los RSS se apaga
  // (las que tienen conversación siguen pudiéndose abrir, 0151).
  const { count: activasMosaic } = await admin
    .from('news')
    .select('id', { count: 'exact', head: true })
    .eq('provider', 'mosaic')
    .eq('active', true);
  let rssApagadas = 0;
  if ((activasMosaic ?? 0) >= RELEVO_RSS) {
    const { count } = await admin
      .from('news')
      .update({ active: false }, { count: 'exact' })
      .eq('provider', 'rss')
      .eq('active', true);
    rssApagadas = count ?? 0;
  }

  estado.corriendo_desde = null;
  estado.ultima_corrida = new Date().toISOString();
  estado.ok = errores.length === 0;
  estado.error = errores.length ? errores.join(' · ').slice(0, 600) : null;
  if (estado.ok) estado.ultimo_ok = estado.ultima_corrida;
  estado.totales = { activas_mosaic: activasMosaic ?? 0, rss_apagadas: rssApagadas };
  await guardarEstado(admin, estado);

  return json({ ok: estado.ok, feeds: resultado, activas_mosaic: activasMosaic ?? 0, rss_apagadas: rssApagadas, error: estado.error }, estado.ok ? 200 : 502);
});
