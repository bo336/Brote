// Cliente de la API de Mosaic (v1). La clave vive sólo en los secretos de las
// funciones (`MOSAIC_API_KEY`); nunca llega a la app.
//
// Reintenta sólo 429 y 5xx, con espera creciente, como pide la guía de Mosaic
// (§6), y respeta `Retry-After` sin pasarse del tiempo que tiene la función.

import type { FeedBrote } from './mosaic-feeds.ts';
import type { MosaicItem } from './mosaic-mapeo.ts';

const BASE = (Deno.env.get('MOSAIC_API_URL') ?? 'https://newspaper-bo336s-projects.vercel.app/api/v1').replace(/\/$/, '');

export class MosaicError extends Error {
  constructor(public status: number, public code: string, message: string, public requestId: string | null) {
    super(message);
  }
}

function clave(): string {
  const k = Deno.env.get('MOSAIC_API_KEY');
  if (!k) throw new MosaicError(0, 'sin_clave', 'Falta el secreto MOSAIC_API_KEY en las funciones de Supabase.', null);
  return k;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function llamar(
  ruta: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number } = {},
): Promise<Response> {
  const k = clave();
  let ultimo: unknown = null;
  for (let intento = 0; intento < 4; intento++) {
    try {
      const res = await fetch(`${BASE}${ruta}`, {
        method: init.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${k}`,
          Accept: 'application/json',
          ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(init.headers ?? {}),
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        signal: AbortSignal.timeout(init.timeoutMs ?? 25_000),
      });
      if (res.status === 429 || res.status >= 500) {
        const ra = Number(res.headers.get('Retry-After'));
        ultimo = await aError(res);
        await esperar(Math.min(10_000, Number.isFinite(ra) && ra > 0 ? ra * 1000 : 1000 * 2 ** intento));
        continue;
      }
      return res;
    } catch (e) {
      if (e instanceof MosaicError) throw e;
      ultimo = e;
      await esperar(1000 * 2 ** intento);
    }
  }
  if (ultimo instanceof MosaicError) throw ultimo;
  throw new MosaicError(0, 'red', ultimo instanceof Error ? ultimo.message : 'Mosaic no respondió', null);
}

async function aError(res: Response): Promise<MosaicError> {
  let code = `http_${res.status}`;
  let msg = res.statusText || 'Error de Mosaic';
  let rid = res.headers.get('X-Request-Id');
  try {
    const j = await res.json();
    code = j?.error?.code ?? code;
    msg = j?.error?.message ?? msg;
    if (Array.isArray(j?.error?.details) && j.error.details.length) {
      msg += ' ' + j.error.details.map((d: { field?: string; message?: string }) => `${d.field}: ${d.message}`).join('; ');
    }
    rid = j?.error?.request_id ?? rid;
  } catch {
    /* sin cuerpo */
  }
  return new MosaicError(res.status, code, msg, rid);
}

async function datos<T>(res: Response): Promise<T> {
  if (!res.ok) throw await aError(res);
  const j = await res.json();
  return j.data as T;
}

export interface FeedMosaic {
  id: string;
  slug: string;
  request: string;
  status: 'building' | 'active' | 'paused' | 'failed';
  error: string | null;
  items_active?: number;
  refreshed_at: string | null;
}

/**
 * Deja el feed en Mosaic como lo describe Brote. Lo crea si no está; si cambió
 * el pedido lo vuelve a crear (la API no deja cambiarlo con PATCH); si no, le
 * manda temas y opciones.
 */
export async function asegurarFeed(f: FeedBrote): Promise<{ accion: 'creado' | 'recreado' | 'actualizado'; feed: FeedMosaic }> {
  const cuerpo = { name: f.name, slug: f.slug, request: f.request, topics: f.topics, options: f.options };
  const r = await llamar(`/feeds/${f.slug}`);
  if (r.status === 404) {
    const feed = await datos<FeedMosaic>(await llamar('/feeds', { method: 'POST', body: cuerpo, timeoutMs: 90_000 }));
    return { accion: 'creado', feed };
  }
  const actual = await datos<FeedMosaic>(r);
  if (actual.request !== f.request) {
    const del = await llamar(`/feeds/${f.slug}`, { method: 'DELETE' });
    if (!del.ok && del.status !== 404) throw await aError(del);
    const feed = await datos<FeedMosaic>(await llamar('/feeds', { method: 'POST', body: cuerpo, timeoutMs: 90_000 }));
    return { accion: 'recreado', feed };
  }
  const feed = await datos<FeedMosaic>(
    await llamar(`/feeds/${f.slug}`, {
      method: 'PATCH',
      body: { name: f.name, topics: f.topics, options: f.options, status: 'active' },
      timeoutMs: 90_000,
    }),
  );
  return { accion: 'actualizado', feed };
}

export interface Lectura {
  sinCambios: boolean;
  items: MosaicItem[];
  completo: boolean;
  etag: string | null;
  feed: { status?: string; refreshed_at?: string | null } | null;
}

/**
 * Todo lo vivo del feed (desde `since`, si se pide), página por página. Con el
 * ETag de la lectura anterior, Mosaic contesta 304 hasta su próxima corrida y no
 * se baja nada.
 */
export async function leerItems(slug: string, opts: { since: string | null; etag: string | null; maxPaginas?: number }): Promise<Lectura> {
  const items: MosaicItem[] = [];
  let cursor: string | null = null;
  let etag: string | null = null;
  let feed: Lectura['feed'] = null;
  const max = opts.maxPaginas ?? 20;
  for (let pagina = 0; pagina < max; pagina++) {
    const q = new URLSearchParams({ limit: '100', order: 'recent' });
    if (opts.since) q.set('since', opts.since);
    if (cursor) q.set('cursor', cursor);
    const res = await llamar(`/feeds/${slug}/items?${q}`, {
      headers: pagina === 0 && opts.etag ? { 'If-None-Match': opts.etag } : {},
    });
    if (pagina === 0 && res.status === 304) return { sinCambios: true, items: [], completo: true, etag: opts.etag, feed: null };
    if (!res.ok) throw await aError(res);
    if (pagina === 0) etag = res.headers.get('ETag');
    const j = await res.json();
    feed = j.feed ?? feed;
    items.push(...((j.data ?? []) as MosaicItem[]));
    cursor = j.next_cursor ?? null;
    if (!cursor) return { sinCambios: false, items, completo: true, etag, feed };
  }
  return { sinCambios: false, items, completo: false, etag: null, feed };
}
