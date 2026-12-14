'use client';

import { createClient } from '@/lib/supabase/client';
import type { FeedItem } from '@/lib/api/feed';
import { compressImage } from '@/lib/utils/image-compress';

export interface AdminSetting {
  value: boolean | number | string;
  description: string | null;
}

export interface AdminDashboard {
  ok: boolean;
  error?: string;
  settings: Record<string, AdminSetting>;
  stats: Record<string, number>;
}

/**
 * Lo que se le pasa a `p_pass`. El panel ya no usa contraseña: lo abre la sesión
 * de la cuenta del dueño y la base lo verifica en cada llamada (0136).
 */
export const CUENTA = 'cuenta';

export async function adminDashboard(pass: string): Promise<AdminDashboard> {
  const { data, error } = await createClient().rpc('admin_dashboard', { p_pass: pass });
  if (error) return { ok: false, error: error.message, settings: {}, stats: {} };
  return data as AdminDashboard;
}

export async function adminSetSetting(
  pass: string,
  key: string,
  value: boolean | number | string,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_set_setting', {
    p_pass: pass,
    p_key: key,
    p_value: value,
  });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

export async function adminSetSimulatedCount(
  pass: string,
  target: number,
): Promise<{ ok: boolean; error?: string; count?: number }> {
  const { data, error } = await createClient().rpc('admin_set_simulated_count', {
    p_pass: pass,
    p_target: target,
  });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string; count?: number };
}

export interface ModerationQueueItem {
  id: string;
  reason: string;
  note: string | null;
  status: 'open' | 'upheld' | 'dismissed';
  created_at: string;
  resolved_at: string | null;
  resolution: string | null;
  reports: number;
  post: FeedItem | null;
  post_hidden: boolean | null;
  author: {
    id: string;
    username: string | null;
    display_name: string | null;
    trust_score: number | null;
    suspended_until: string | null;
    upheld_30d: number;
  } | null;
}

/**
 * The report queue. The passphrase goes with every call, not just the first —
 * a tab left open on a shared screen should not be a standing key.
 */
export async function adminModerationQueue(
  pass: string,
  status: 'open' | 'upheld' | 'dismissed' = 'open',
): Promise<ModerationQueueItem[]> {
  const { data, error } = await createClient().rpc('admin_moderation_queue', {
    p_pass: pass,
    p_status: status,
  });
  if (error) throw error;
  return (data ?? []) as ModerationQueueItem[];
}

export async function adminModerate(
  pass: string,
  reportId: string,
  action: 'hide' | 'restore' | 'dismiss',
  note?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_moderate', {
    p_pass: pass,
    p_report_id: reportId,
    p_action: action,
    p_note: note ?? null,
  });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

// ── Pruebas (0119, 0122) ────────────────────────────────────────────────────

export interface CuentaPrueba {
  email: string;
  usuario: string | null;
  nombre: string | null;
  tipo: 'kid' | 'teen' | 'adult';
  rango: string;
  tier: number;
  liga: number;
  negocios: { nombre: string; objetivo: string }[];
}

type Res<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Turn an account the owner created (email with a "+") into a test account of a given type and rank. */
export async function adminCuentaPrueba(
  pass: string,
  email: string,
  tipo: 'kid' | 'teen' | 'adult',
  tier: number,
  negocio: 'ninguno' | 'vender' | 'mejorar' | 'ambos',
  liga?: number,
): Promise<Res<{ usuario: string | null; rango: string }>> {
  const { data, error } = await createClient().rpc('admin_cuenta_prueba', {
    p_pass: pass,
    p_email: email,
    p_tipo: tipo,
    p_tier: tier,
    p_negocio: negocio,
    ...(liga ? { p_liga: liga } : {}),
  });
  if (error) return { ok: false, error: error.message };
  return data as Res<{ usuario: string | null; rango: string }>;
}

export interface DemoResumen {
  visible: boolean;
  jugadores: number;
  tiendas: number;
  productos: number;
  proyectos: number;
}

export async function adminDemoResumen(pass: string): Promise<Res<DemoResumen>> {
  const { data, error } = await createClient().rpc('admin_demo_resumen', { p_pass: pass });
  if (error) return { ok: false, error: error.message };
  return data as Res<DemoResumen>;
}

export async function adminCuentasPrueba(pass: string): Promise<Res<{ cuentas: CuentaPrueba[] }>> {
  const { data, error } = await createClient().rpc('admin_cuentas_prueba', { p_pass: pass });
  if (error) return { ok: false, error: error.message };
  return data as Res<{ cuentas: CuentaPrueba[] }>;
}

export async function adminCuentaPruebaBorrar(pass: string, email: string): Promise<Res<object>> {
  const { data, error } = await createClient().rpc('admin_cuenta_prueba_borrar', { p_pass: pass, p_email: email });
  if (error) return { ok: false, error: error.message };
  return data as Res<object>;
}

export interface ErrorMundo {
  kind: string;
  message: string;
  info: Record<string, unknown>;
  at: string;
  usuario: string | null;
}

/** What failed when the world did not open on someone's phone (0119). */
export async function adminMundoErrores(pass: string): Promise<Res<{ resumen: Record<string, number>; filas: ErrorMundo[] }>> {
  const { data, error } = await createClient().rpc('admin_mundo_errores', { p_pass: pass, p_limit: 60 });
  if (error) return { ok: false, error: error.message };
  return data as Res<{ resumen: Record<string, number>; filas: ErrorMundo[] }>;
}

// ── Acciones (0125) ─────────────────────────────────────────────────────────

export interface FilaAccionPanel {
  slug: string;
  titulo: string;
  dominio?: string;
  total?: number;
  hoy_no?: number;
  no_aplica?: number;
  ya_lo_hago?: number;
  no_me_gusta?: number;
  ofrecida?: number;
  hecha?: number;
  tasa?: number;
}

export interface PanelAcciones {
  reglas: import('@/lib/acciones/reglas').Reglas;
  reglas_guardadas: Record<string, unknown>;
  catalogo: { dominio: string; dia: number; catalogo: number; chicos: number; con_contexto: number; de_temporada: number }[];
  cambiadas: FilaAccionPanel[];
  ofrecidas: { menos_hechas: FilaAccionPanel[]; mas_hechas: FilaAccionPanel[]; sets: number; cambios: number };
  contexto: { personas: number; respondieron: number; claves: Record<string, number> };
  caminos: { slug: string; titulo: string; terminados: number }[];
}

/** Cómo funcionan las acciones de verdad: catálogo, cambios, ofrecidas vs hechas, contexto. */
export async function adminAcciones(pass: string): Promise<Res<PanelAcciones>> {
  const { data, error } = await createClient().rpc('admin_acciones', { p_pass: pass });
  if (error) return { ok: false, error: error.message };
  return data as Res<PanelAcciones>;
}

/** Guarda las reglas del día (sólo claves conocidas, en rangos sanos). */
export async function adminAccionesReglasGuardar(
  pass: string,
  reglas: Record<string, unknown>,
): Promise<Res<{ reglas: PanelAcciones['reglas'] }>> {
  const { data, error } = await createClient().rpc('admin_acciones_reglas_guardar', { p_pass: pass, p_reglas: reglas });
  if (error) return { ok: false, error: error.message };
  return data as Res<{ reglas: PanelAcciones['reglas'] }>;
}

// ── Cuentas del panel (0127) ────────────────────────────────────────────────

export async function adminPendientes(pass: string): Promise<Record<string, number> | null> {
  const { data, error } = await createClient().rpc('admin_pendientes', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  const resto = { ...(data as Record<string, number>) };
  delete resto.ok;
  return resto;
}

export interface FilaSerie {
  dia: string;
  altas: number;
  activos: number;
  acciones: number;
}

export interface Analitica {
  ok: boolean;
  error?: string;
  hoy: string;
  dias: number;
  resumen: {
    usuarios: number;
    nuevos_hoy: number;
    nuevos_7d: number;
    nuevos_30d: number;
    onboarding: number;
    activos_hoy: number;
    activos_7d: number;
    activos_30d: number;
    con_avisos: number;
    app_instalada: number;
    brote_plus: number;
    acciones_hoy: number;
    acciones_7d: number;
    empresas_mejora: number;
    tiendas: number;
    empresas_en_alta: number;
  };
  serie: FilaSerie[];
  cohortes: { semana: string; tamano: number; retencion: (number | null)[] }[];
  embudo: {
    registrados: number;
    onboarding: number;
    primera_accion: number;
    volvio: number;
    siete_dias: number;
    racha_7: number;
  };
  secciones: { clave: string; usuarios_7d: number; usuarios_30d: number; vistas_7d: number }[];
  eventos: { clave: string; usuarios_7d: number; usuarios_30d: number; veces_30d: number }[];
  segmentos: {
    tipo: Record<string, number>;
    ciudad: { ciudad: string; usuarios: number }[];
    plataforma: Record<string, number>;
    sistema: Record<string, number>;
    navegador: Record<string, number>;
  };
  contenido: {
    acciones_top: { titulo: string; dominio: string; veces: number; personas: number }[];
    dominios: Record<string, number>;
    academia_sesiones_7d: number;
    academia_personas_7d: number;
    plaza_publicaciones_7d: number;
    plaza_autores_7d: number;
    plaza_reacciones_7d: number;
    mercado_clics_7d: number;
    mercado_impresiones_7d: number;
    mundo_jugadores_7d: number;
    proyectos_sumados_7d: number;
  };
  rachas: { cero: number; de_1_a_2: number; de_3_a_6: number; de_7_a_29: number; de_30_mas: number };
  niveles: Record<string, number>;
  avisos_7d: Record<string, number>;
  recientes: {
    id: string;
    username: string | null;
    display_name: string | null;
    alta_at: string;
    account_type: string;
    city: string | null;
    onboarding: boolean;
    acciones: number;
    ultimo_dia: string | null;
  }[];
}

export async function adminAnalitica(pass: string, dias = 30): Promise<Analitica | null> {
  const { data, error } = await createClient().rpc('admin_analitica', { p_pass: pass, p_dias: dias });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as Analitica;
}

export interface UsuarioAnalitica {
  id: string;
  username: string | null;
  display_name: string | null;
  email: string;
  alta_at: string;
  account_type: string;
  city: string | null;
  plan: string;
  es_prueba: boolean;
  onboarding: boolean;
  racha: number;
  nivel: string;
  puntos: number;
  ultima_vez: string | null;
  plataforma: string | null;
  sistema: string | null;
  instalada: boolean | null;
  avisos: boolean;
  dias_activos_30d: number;
  acciones_30d: number;
  secciones_30d: Record<string, number>;
  negocios: number;
}

export async function adminAnaliticaUsuarios(
  pass: string,
  q: string,
  orden: 'recientes' | 'activos' | 'inactivos',
  limite = 50,
): Promise<UsuarioAnalitica[] | null> {
  const { data, error } = await createClient().rpc('admin_analitica_usuarios', {
    p_pass: pass,
    p_q: q || null,
    p_orden: orden,
    p_limite: limite,
  });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return ((data as { usuarios?: UsuarioAnalitica[] }).usuarios ?? []) as UsuarioAnalitica[];
}

// ── Avisos (0129) ───────────────────────────────────────────────────────────

export interface EstadoAvisos {
  ok: boolean;
  claves: boolean;
  clave_origen: 'generada' | 'secretos' | null;
  dispositivos: number;
  personas_con_avisos: number;
  pendientes: number;
  vencidas: number;
  enviadas_24h: number;
  fallidas_24h: number;
  omitidas_24h: number;
  por_categoria_7d: Record<string, number>;
}

export async function adminAvisosEstado(pass: string): Promise<EstadoAvisos | null> {
  const { data, error } = await createClient().rpc('admin_avisos_estado', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as EstadoAvisos;
}

// ── Suscripciones (0131) ────────────────────────────────────────────────────

export interface PrecioCotizado {
  usd?: number;
  ars: number | null;
  tipo_cambio?: number | null;
  fecha?: string | null;
}

export interface PanelSuscripciones {
  ok: boolean;
  ajustes: Record<string, { value: boolean | number | string; description: string | null }>;
  tipo_cambio: { venta: number; fecha: string } | null;
  precios: {
    plus_mes: PrecioCotizado;
    plus_anio: PrecioCotizado;
    tienda: PrecioCotizado;
    semilla: number | null;
    raiz: number | null;
    bosque: number | null;
  };
  plus: {
    activas: number;
    anuales: number;
    pendientes: number;
    pausadas: number;
    bajas_30d: number;
    con_beneficio: number;
    ingreso_mes_ars: number;
  };
  negocios: Record<string, { activas: number; en_gracia: number; pendientes: number; bajas_30d: number; ingreso_mes_ars: number }>;
  eventos_sin_procesar: number;
  ultimas: { producto: 'plus' | 'tienda' | 'empresa'; estado: string; monto: number | null; cuando: string; quien: string | null; detalle: string }[];
}

export async function adminSuscripciones(pass: string): Promise<PanelSuscripciones | null> {
  const { data, error } = await createClient().rpc('admin_suscripciones', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as PanelSuscripciones;
}

// ── Publicidad (0134) ───────────────────────────────────────────────────────

export interface AnuncioPanel {
  id: string;
  nombre: string;
  anunciante: string;
  titulo: string;
  texto: string | null;
  imagen_url: string | null;
  cta: string;
  url_destino: string;
  ubicaciones: string[];
  provincias: string[];
  publico: 'adultos' | 'todos';
  desde: string;
  hasta: string | null;
  peso: number;
  tope_impresiones: number | null;
  activo: boolean;
  notas: string | null;
  vigente: boolean;
  impresiones: number;
  clics: number;
  impresiones_7d: number;
}

export interface PanelPublicidad {
  ok: true;
  activa: boolean;
  config: unknown;
  metricas: {
    ubicacion: string;
    proveedor: 'adsense' | 'directo';
    pedidos_hoy: number | null;
    pedidos_30d: number;
    llenos_30d: number;
    vacios_30d: number;
  }[];
  serie: { dia: string; pedidos: number; llenos: number }[];
  anuncios: AnuncioPanel[];
}

export async function adminPublicidad(pass: string): Promise<PanelPublicidad | null> {
  const { data, error } = await createClient().rpc('admin_publicidad', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as PanelPublicidad;
}

/** `activa` o `config` en null = no se tocan. */
export async function adminPublicidadConfig(
  pass: string,
  activa: boolean | null,
  config: unknown | null,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_publicidad_config', {
    p_pass: pass,
    p_activa: activa,
    p_config: config,
  });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

export async function adminAnuncioGuardar(
  pass: string,
  anuncio: Partial<AnuncioPanel>,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const { data, error } = await createClient().rpc('admin_anuncio_guardar', { p_pass: pass, p_anuncio: anuncio });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; id?: string; error?: string };
}

/** Sube la imagen de un anuncio directo (sólo cuentas del panel, 0134). */
export async function subirImagenAnuncio(archivo: File): Promise<string> {
  const supabase = createClient();
  const blob = await compressImage(archivo, 1200, 0.85);
  const ruta = `${new Date().getFullYear()}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from('anuncios').upload(ruta, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return supabase.storage.from('anuncios').getPublicUrl(ruta).data.publicUrl;
}

// ── Analítica ampliada, salud y personas (0138) ─────────────────────────────

export interface AnaliticaExtra {
  ok: true;
  comparado: Record<
    | 'activos_hoy' | 'activos_ayer' | 'activos_7d' | 'activos_7d_prev' | 'activos_30d' | 'activos_30d_prev'
    | 'nuevos_7d' | 'nuevos_7d_prev' | 'nuevos_30d' | 'nuevos_30d_prev'
    | 'acciones_hoy' | 'acciones_ayer' | 'acciones_7d' | 'acciones_7d_prev',
    number
  >;
  pegajosidad: { dau_promedio: number; mau: number; porcentaje: number };
  contabilidad: { semana: string; nuevos: number; retenidos: number; recuperados: number; perdidos: number }[];
  retencion: Record<'d1' | 'd7' | 'd30', { base: number; vuelven: number }>;
  horarios: { dow: number; hora: number; n: number }[];
  profundidad: { vistas_por_persona_dia: number; secciones_por_persona_dia: number };
  acciones_por_activo_7d: number | null;
  academia: {
    empezadas: number;
    terminadas: number;
    personas: number;
    aciertos_pct: number | null;
    por_tipo: { tipo: string; respuestas: number; aciertos_pct: number }[];
    abandonos: { slug: string; titulo: string; empezadas: number; sin_terminar: number; respondidas_prom: number; ultimo_tipo: string | null }[];
  };
  avisos: { enviados_7d: number; abiertos_7d: number; activaron_30d: number; rechazaron_30d: number };
  negocio: { plus_vieron_30d: number; plus_iniciaron_30d: number; plus_activas: number; mrr_ars: number };
  comunidad: { proyectos_activos: number; proyectos_creados_30d: number; sumados_30d: number; publicaciones_30d: number; seguimientos_30d: number };
  en_riesgo: { n: number; rachas_perdidas: number; lista: { id: string; nombre: string; usuario: string | null; ultimo: string; dias: number; racha: number }[] };
  mas_activos: { id: string; nombre: string; usuario: string | null; dias: number; acciones: number; racha: number }[];
}

export async function adminAnaliticaExtra(pass: string, dias = 30): Promise<AnaliticaExtra | null> {
  const { data, error } = await createClient().rpc('admin_analitica_extra', { p_pass: pass, p_dias: dias });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as AnaliticaExtra;
}

export interface PanelSalud {
  ok: true;
  base: { bytes: number; tope_bytes: number; tablas: { tabla: string; bytes: number; filas: number }[] };
  crons: { nombre: string; horario: string; activo: boolean; ultimo_at: string | null; ultimo_estado: string | null; ultimo_error: string | null; fallos_24h: number }[];
  llamadas_24h: { total?: number; fallidas?: number };
  avisos: { claves: boolean; dispositivos: number; pendientes: number; vencidas: number; enviadas_24h: number; fallidas_24h: number };
  noticias: { ultima_at: string | null; activas: number };
  tipo_cambio: { venta: number; fecha: string } | null;
  errores: { hoy: number; semana: number; lista: { mensaje: string; ruta: string | null; veces: number; ultimo_at: string }[] };
  mundo_errores_24h: number;
  accesos: { ultimo_tuyo: string | null; intentos_30d: number; intentos: { at: string; quien: string }[] };
}

export async function adminSalud(pass: string): Promise<PanelSalud | null> {
  const { data, error } = await createClient().rpc('admin_salud', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as PanelSalud;
}

/** Cómo anda la sincronización con Mosaic (0151, `app_state.news_sync`). */
export interface NoticiasEstado {
  ok: true;
  sync: {
    ultima_corrida?: string;
    ultimo_ok?: string;
    ok?: boolean;
    error?: string | null;
    feeds?: Record<string, { status?: string; ok_at?: string; error?: string | null; full_at?: string | null; ultima?: Record<string, unknown> }>;
  };
  activas: number;
  activas_mosaic: number;
  activas_rss: number;
  para_chicos: number;
  ultimas_24h: number;
  con_foto: number;
}

/** Null también si 0151 todavía no está aplicada: la sección simplemente no aparece. */
export async function adminNoticiasEstado(pass: string): Promise<NoticiasEstado | null> {
  const { data, error } = await createClient().rpc('admin_noticias_estado', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as NoticiasEstado;
}

export interface FichaPersona {
  ok: true;
  persona: {
    id: string; usuario: string | null; nombre: string | null; email: string | null; tipo: string; ciudad: string | null; barrio: string | null;
    alta_at: string; onboarding: boolean; plan: string; plan_hasta: string | null; es_plus: boolean; es_prueba: boolean;
    suspendida_hasta: string | null; puntos: number; semillas: number; nivel: string; racha: number; racha_max: number; es_admin: boolean;
  };
  rango: { tier: number; nombre: string; color: string };
  uso: { primera_vez: string; ultima_vez: string; plataforma: string | null; sistema: string | null; navegador: string | null; instalada: boolean } | null;
  totales: { acciones: number; acciones_30d: number; dias_activos_30d: number; lecciones: number; publicaciones: number; proyectos: number; dispositivos: number; reportes_recibidos: number };
  secciones_30d: Record<string, number>;
  actividad_30d: { dia: string; activo: boolean; acciones: number }[];
  ultimas_acciones: { titulo: string; tema: string; at: string; puntos: number }[];
  negocios: { id: string; nombre: string; estado: string; rol: string }[];
}

export async function adminPersona(pass: string, id: string): Promise<FichaPersona | null> {
  const { data, error } = await createClient().rpc('admin_persona', { p_pass: pass, p_user: id });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as FichaPersona;
}

export async function adminPersonaAccion(
  pass: string,
  id: string,
  accion: 'suspender' | 'levantar' | 'dar_plus' | 'quitar_plus',
  dias?: number,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_persona_accion', { p_pass: pass, p_user: id, p_accion: accion, p_dias: dias ?? null });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

// ── Proyectos (0137) ────────────────────────────────────────────────────────

export interface ReglasProyectos {
  cupos: Record<string, number>;
  gracia_dias: number;
  jornadas_semana?: number;
}

export interface ProyectoPanel {
  id: string; title: string; status: string; city: string | null; neighborhood: string | null; domain_slug: string | null;
  event_date: string | null; created_at: string; min_rango: number; pausado_at: string | null; organizador_bajo_desde: string | null;
  max_participants: number | null; organizador: string | null; organizador_usuario: string | null; organizador_rango: string | null;
  personas: number; jornadas: number;
}

export interface PanelProyectos {
  ok: true;
  reglas: ReglasProyectos;
  rangos: { tier: number; nombre: string; color: string }[];
  resumen: { activos: number; en_pausa: number; en_gracia: number; completados: number; participaciones: number; sumados_7d: number; jornadas_30d: number };
  proyectos: ProyectoPanel[];
}

export async function adminProyectos(pass: string): Promise<PanelProyectos | null> {
  const { data, error } = await createClient().rpc('admin_proyectos', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as PanelProyectos;
}

export async function adminProyectoAccion(pass: string, id: string, accion: 'pausar' | 'reanudar' | 'cerrar' | 'cancelar'): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_proyecto_accion', { p_pass: pass, p_id: id, p_accion: accion });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

export async function adminProyectosReglas(pass: string, reglas: ReglasProyectos): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_proyectos_reglas_guardar', { p_pass: pass, p_reglas: reglas });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

// ── Arrepentimiento y baja (0147) ───────────────────────────────────────────

export interface PedidoConsumidorPanel {
  id: string;
  codigo: string;
  tipo: 'arrepentimiento' | 'baja';
  servicio: 'brote_plus' | 'tienda' | 'empresa' | 'anuncio' | 'otro';
  nombre: string;
  email: string;
  referencia: string | null;
  mensaje: string | null;
  estado: 'recibida' | 'en_proceso' | 'resuelta' | 'rechazada';
  resolucion: string | null;
  detalle: Record<string, unknown>;
  creada: string;
  resuelta: string | null;
  abierta: boolean;
  con_sesion: boolean;
  cuenta_id: string | null;
  cuenta_nombre: string | null;
  cuenta_tipo: string | null;
  plus: { estado: string; alta: string; monto: number | null; dias: number } | null;
  negocios: { id: string; nombre: string; plan: string; estado: string }[];
}

export interface PanelConsumidor {
  ok: boolean;
  reembolso_auto: boolean;
  abiertas: number;
  filas: PedidoConsumidorPanel[];
}

export async function adminConsumidor(pass: string): Promise<PanelConsumidor | null> {
  const { data, error } = await createClient().rpc('admin_consumidor', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return data as PanelConsumidor;
}

export async function adminConsumidorResolver(
  pass: string,
  codigo: string,
  estado: 'en_proceso' | 'resuelta' | 'rechazada',
  resolucion: string,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await createClient().rpc('admin_consumidor_resolver', {
    p_pass: pass,
    p_codigo: codigo,
    p_estado: estado,
    p_resolucion: resolucion,
  });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; error?: string };
}

/** Una empresa o tienda registrada, como la ve el panel (0152). */
export interface EmpresaFila {
  id: string;
  slug: string;
  nombre: string;
  /** Lo que quiere hacer: vender en el Mercado, mejorar su impacto, o las dos cosas. */
  objetivo: 'vender' | 'mejorar' | 'ambos' | string;
  modelo: 'vendedor' | 'empresa' | 'legacy' | string;
  status: string;
  created_at: string;
  activa_at: string | null;
  mp: boolean;
  demo: boolean;
  duenio: string | null;
  suscripcion: string | null;
  publicados: number;
  falta: string[];
  sin_cobro: boolean;
  sin_cobro_nota: string | null;
}

export async function adminEmpresasTodas(pass: string): Promise<EmpresaFila[] | null> {
  const { data, error } = await createClient().rpc('admin_empresas_todas', { p_pass: pass });
  if (error || !data || (data as { ok?: boolean }).ok === false) return null;
  return (data as { items: EmpresaFila[] }).items;
}

/** Deja a una empresa abrir y publicar sin Mercado Pago (o se lo quita). Sólo la dueña de Brote. */
export async function adminEmpresaSinCobro(pass: string, id: string, activar: boolean, nota?: string): Promise<boolean> {
  const { data, error } = await createClient().rpc('admin_empresa_sin_cobro', {
    p_pass: pass,
    p_id: id,
    p_activar: activar,
    p_nota: nota ?? null,
  });
  return !error && (data as { ok?: boolean } | null)?.ok === true;
}
