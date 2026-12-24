'use client';

import { createClient } from '@/lib/supabase/client';
import type { EstadoProyecto, Lugar, MotivoDenuncia, MotivoRechazo } from '@/lib/chicos/reglas';

/**
 * Los proyectos de los chicos (0156). Todo pasa por RPCs: las tablas no se leen
 * directo y las fotos están en un espacio privado, con enlaces que vencen.
 */

const BUCKET = 'chicos';
const VENCE = 60 * 30;

export interface ProyectoChico {
  id: string;
  titulo: string;
  que: string;
  tema: string;
  lugar: Lugar;
  foto: string | null;
  /** Enlace firmado de la foto; `null` si no hay o no se pudo pedir. */
  fotoUrl: string | null;
}
export interface MiProyecto extends ProyectoChico {
  estado: EstadoProyecto;
  motivo: MotivoRechazo | null;
  created_at: string;
}
export interface ProyectoGaleria extends ProyectoChico {
  mes: string;
  mio: boolean;
}
export interface ProyectoRevision extends MiProyecto {
  denunciado: boolean;
  denuncias: MotivoDenuncia[];
  revisado_at: string | null;
}

export type Resultado = { ok: boolean; error?: string; motivo?: string };

async function rpc<T extends Resultado>(nombre: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await createClient().rpc(nombre, args);
  if (error || !data) return { ok: false, error: 'error' } as T;
  return data as T;
}

async function conFotos<T extends { foto: string | null }>(filas: T[]): Promise<(T & { fotoUrl: string | null })[]> {
  const rutas = filas.flatMap((f) => (f.foto ? [f.foto] : []));
  if (!rutas.length) return filas.map((f) => ({ ...f, fotoUrl: null }));
  const { data } = await createClient().storage.from(BUCKET).createSignedUrls(rutas, VENCE);
  const url = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return filas.map((f) => ({ ...f, fotoUrl: (f.foto && url.get(f.foto)) || null }));
}

/** Borra los archivos y, sólo si se borraron, olvida sus rutas. Lo que quede lo borra el panel. */
async function borrarArchivos(rutas: string[]): Promise<void> {
  if (!rutas.length) return;
  const supabase = createClient();
  const { error } = await supabase.storage.from(BUCKET).remove(rutas);
  if (!error) await supabase.rpc('chicos_fotos_olvidar', { p_rutas: rutas });
}

export async function misProyectos(): Promise<{ permiso: boolean; proyectos: MiProyecto[] }> {
  const r = await rpc<Resultado & { permiso: boolean; proyectos: Omit<MiProyecto, 'fotoUrl'>[] }>('chicos_mis_proyectos');
  if (!r.ok) throw new Error('chicos_mis_proyectos');
  return { permiso: r.permiso, proyectos: await conFotos(r.proyectos) };
}

export async function galeriaChicos(): Promise<ProyectoGaleria[]> {
  const { data, error } = await createClient().rpc('chicos_galeria', { p_limite: 40 });
  if (error) throw error;
  return conFotos((data ?? []) as Omit<ProyectoGaleria, 'fotoUrl'>[]);
}

export const darPermiso = (nombre: string, vinculo: string, clave: string) =>
  rpc<Resultado>('chicos_permiso_dar', { p_nombre: nombre.trim(), p_vinculo: vinculo, p_clave: clave });

export async function retirarPermiso(): Promise<Resultado> {
  const r = await rpc<Resultado & { fotos?: string[] }>('chicos_permiso_retirar');
  if (r.ok) await borrarArchivos(r.fotos ?? []).catch(() => undefined);
  return r;
}

/** `foto` ya viene recodificada: sin ubicación ni datos de la cámara. */
export async function mandarProyecto(p: {
  titulo: string;
  que: string;
  tema: string;
  lugar: Lugar;
  foto: Blob | null;
  clave: string;
}): Promise<Resultado> {
  let ruta: string | null = null;
  if (p.foto) {
    const r = await rpc<Resultado & { ruta?: string }>('chicos_foto_reservar', { p_clave: p.clave });
    if (!r.ok || !r.ruta) return r;
    ruta = r.ruta;
    const { error } = await createClient().storage.from(BUCKET).upload(ruta, p.foto, { contentType: 'image/jpeg' });
    if (error) return { ok: false, error: 'foto' };
  }
  const r = await rpc<Resultado>('chicos_proyecto_mandar', {
    p_titulo: p.titulo,
    p_que: p.que,
    p_tema: p.tema,
    p_lugar: p.lugar,
    p_foto: ruta,
    p_clave: p.clave,
    p_revisado: true,
  });
  if (!r.ok && ruta) await borrarArchivos([ruta]).catch(() => undefined);
  return r;
}

export async function borrarProyecto(id: string): Promise<Resultado> {
  const r = await rpc<Resultado & { fotos?: string[] }>('chicos_proyecto_borrar', { p_id: id });
  if (r.ok) await borrarArchivos(r.fotos ?? []).catch(() => undefined);
  return r;
}

export const denunciarProyecto = (id: string, motivo: MotivoDenuncia) =>
  rpc<Resultado>('chicos_proyecto_denunciar', { p_id: id, p_motivo: motivo });

/** Antes de cerrar la cuenta (`deleteMyAccount`): se van también estas fotos. */
export async function borrarMisFotosChicos(): Promise<void> {
  const { data } = await createClient().rpc('chicos_mis_fotos');
  await createClient().storage.from(BUCKET).remove((data as string[] | null) ?? []);
}

// ── El panel ────────────────────────────────────────────────────────────────

export async function adminChicos(pass: string): Promise<{ permisos: number; proyectos: ProyectoRevision[] }> {
  const r = await rpc<Resultado & { permisos: number; proyectos: Omit<ProyectoRevision, 'fotoUrl'>[]; sobrantes: string[] }>(
    'admin_chicos',
    { p_pass: pass },
  );
  if (!r.ok) throw new Error(r.error);
  // Lo que ya no es de nadie se borra al abrir el panel: desde SQL no se puede.
  await borrarArchivos(r.sobrantes ?? []).catch(() => undefined);
  const sobran = new Set(r.sobrantes ?? []);
  return {
    permisos: r.permisos,
    proyectos: await conFotos(r.proyectos.map((p) => (p.foto && sobran.has(p.foto) ? { ...p, foto: null } : p))),
  };
}

export async function adminChicosResolver(pass: string, p: ProyectoRevision, publicar: boolean, motivo?: MotivoRechazo): Promise<Resultado> {
  const r = await rpc<Resultado>('admin_chicos_resolver', { p_pass: pass, p_id: p.id, p_publicar: publicar, p_motivo: motivo ?? null });
  if (r.ok && !publicar && p.foto) await borrarArchivos([p.foto]).catch(() => undefined);
  return r;
}
