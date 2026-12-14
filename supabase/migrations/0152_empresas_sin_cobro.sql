-- ════════════════════════════════════════════════════════════════════════════
-- Brote — 0152 — Abrir una tienda o empresa sin pasar por Mercado Pago.
--
-- Para pruebas, y para ofrecerle publicar gratis a negocios conocidos al empezar
-- (que vean cómo queda antes de pagar). Lo decide una sola persona: la dueña de
-- Brote, desde Panel → Todas las empresas. Nadie más puede darlo ni verlo.
--
-- CÓMO NO SE VE. La marca vive en su propia tabla, sin ninguna política de
-- lectura y con los permisos de `anon` y `authenticated` quitados: ninguna
-- consulta de la app la alcanza, ni la de la propia empresa. Sólo la leen las
-- funciones de la base. La empresa no recibe ningún aviso. Para ella, el alta
-- se ve igual que cuando el cobro está apagado: aceptar los términos y abrir.
--
-- QUÉ SALTEA. Sólo el pago: vincular Mercado Pago y la suscripción. Siguen
-- haciendo falta todo lo demás (revisión del equipo, tienda completa,
-- compromisos con foto, prueba verde y términos aceptados).
--
-- Sin esta marca nada cambia: las funciones se comportan igual que antes.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.negocios_sin_cobro (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  nota        text,
  otorgado_por uuid,
  created_at  timestamptz not null default now()
);
alter table public.negocios_sin_cobro enable row level security;
revoke all on public.negocios_sin_cobro from public, anon, authenticated;

create or replace function public.brote_biz_sin_cobro(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from negocios_sin_cobro where business_id = p_business);
$$;
revoke all on function public.brote_biz_sin_cobro(uuid) from public, anon, authenticated;

-- "Tiene suscripción al día": ahora también si el equipo la dejó sin cobro. De
-- acá cuelgan la escritura (publicar), los límites del plan, los avisos de
-- cobro y la prueba que vence de las empresas del modelo anterior.
create or replace function public.brote_biz_activo(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from business_subscriptions
                  where business_id = p_business and status in ('activa', 'en_gracia'))
      or brote_biz_sin_cobro(p_business);
$$;

-- Lo que le falta a una tienda para abrir: sin cobro, no se pide Mercado Pago
-- (la suscripción ya queda cubierta por `brote_biz_activo`).
create or replace function public.brote_vendedor_faltantes(p_business uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare b businesses%rowtype; f text[] := '{}';
begin
  select * into b from businesses where id = p_business;
  if b.id is null then return array['no_existe']; end if;
  -- Sin la aprobación del equipo no se empieza nada de lo demás.
  if b.status <> 'approved' then return array['revision']; end if;
  if b.categoria_principal is null or b.provincia is null
     or (b.whatsapp is null and b.sitio_web is null and b.instagram is null) then
    f := f || 'tienda'::text;
  end if;
  if (select count(*) from tienda_compromisos where business_id = p_business and estado <> 'rechazado') < 2
     or not exists (select 1 from tienda_compromisos where business_id = p_business and estado <> 'rechazado' and foto_path is not null) then
    f := f || 'compromiso'::text;
  end if;
  if b.prueba_verde_at is null then f := f || 'prueba'::text; end if;
  if brote_vendedor_mp_requerido() and not brote_biz_sin_cobro(p_business) and b.mp_vinculado_at is null then
    f := f || 'mercado_pago'::text;
  end if;
  if not brote_terminos_aceptados(p_business) then f := f || 'terminos'::text; end if;
  if brote_vendedor_cobro() and not brote_biz_activo(p_business) then f := f || 'suscripcion'::text; end if;
  return f;
end $$;

-- Una empresa del modelo "mejorar" sin cobro tiene el plan que hoy tiene todo el
-- mundo con el cobro apagado: Raíz.
create or replace function public.brote_negocio_plan(p_business uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when (select modelo from businesses where id = p_business) = 'vendedor' then 'vendedor'
    when brote_biz_sin_cobro(p_business) then 'raiz'
    when not brote_biz_cobro_activo() then 'raiz'
    else coalesce((select s.plan::text from business_subscriptions s
                    where s.business_id = p_business and s.status in ('activa','en_gracia')
                    order by s.created_at desc limit 1), 'semilla')
  end;
$$;

-- Lo que ve la tienda en su alta: sin cobro, la pantalla no pide vincular ni
-- pagar (igual que con el cobro apagado para todos).
create or replace function public.vendedor_estado(p_business uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare b businesses%rowtype; s business_subscriptions%rowtype; v_falta text[]; v_libre boolean;
begin
  if not brote_is_member(p_business) then return null; end if;
  select * into b from businesses where id = p_business;
  select * into s from business_subscriptions
   where business_id = p_business and status in ('activa','en_gracia','pendiente')
   order by created_at desc limit 1;
  v_falta := brote_vendedor_faltantes(p_business);
  v_libre := brote_biz_sin_cobro(p_business);

  return jsonb_build_object(
    'id', b.id, 'slug', b.slug, 'status', b.status, 'modelo', b.modelo, 'rol', brote_biz_role(p_business),
    'abierta', b.status = 'approved' and b.activa_at is not null, 'activa_at', b.activa_at,
    'falta', to_jsonb(v_falta),
    'tienda', jsonb_build_object(
      'nombre_comercial', b.nombre_comercial, 'tipo_vendedor', b.tipo_vendedor,
      'categoria_principal', b.categoria_principal, 'provincia', b.provincia, 'ciudad', b.ciudad,
      'descripcion', b.descripcion, 'whatsapp', b.whatsapp, 'sitio_web', b.sitio_web,
      'instagram', b.instagram, 'contacto_preferido', b.contacto_preferido,
      'cuit', b.cuit, 'razon_social', b.razon_social, 'logo_url', b.logo_url),
    'compromisos', coalesce((select jsonb_agg(jsonb_build_object('practica', c.practica, 'estado', c.estado,
                               'foto_path', c.foto_path, 'nota', c.nota) order by c.created_at)
                             from tienda_compromisos c where c.business_id = p_business), '[]'::jsonb),
    'prueba_verde_at', b.prueba_verde_at,
    'mp', jsonb_build_object('vinculado', b.mp_vinculado_at is not null, 'nickname', b.mp_nickname,
                             'vinculado_at', b.mp_vinculado_at,
                             'requerido', brote_vendedor_mp_requerido() and not v_libre),
    'terminos', jsonb_build_object('version', brote_terminos_version(), 'aceptados', brote_terminos_aceptados(p_business)),
    'cobro', brote_vendedor_cobro() and not v_libre,
    'precio', brote_vendedor_precio(),
    'suscripcion', case when s.id is null then null else jsonb_build_object(
      'status', s.status, 'monto', s.monto, 'moneda', s.moneda, 'periodo_fin', s.periodo_fin,
      'gracia_fin', s.gracia_fin, 'desde', s.created_at) end);
end $$;

-- Lo que ve la empresa en su plan.
create or replace function public.negocio_plan_estado(p_business uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare b businesses%rowtype; s business_subscriptions%rowtype; v_plan biz_plan; v_libre boolean;
begin
  if not brote_is_member(p_business) then return null; end if;
  select * into b from businesses where id = p_business;
  select * into s from business_subscriptions
   where business_id = p_business and status in ('activa','en_gracia','pendiente')
   order by created_at desc limit 1;
  v_plan := brote_biz_plan(p_business);
  v_libre := brote_biz_sin_cobro(p_business);

  return jsonb_build_object(
    'modelo', b.modelo,
    'cobro_activo', (case when b.modelo = 'vendedor' then brote_vendedor_cobro() else brote_biz_cobro_activo() end) and not v_libre,
    'plan', v_plan,
    'limites', brote_biz_limites(v_plan),
    'uso', brote_biz_uso(p_business),
    'escritura', brote_biz_escritura(p_business),
    'fundador', b.fundador,
    'prueba_fin', b.prueba_fin,
    'en_prueba', brote_biz_en_prueba(p_business),
    'rol', brote_biz_role(p_business),
    'mp', jsonb_build_object('vinculado', b.mp_vinculado_at is not null, 'nickname', b.mp_nickname),
    'suscripcion', case when s.id is null then null else jsonb_build_object(
      'plan', s.plan, 'status', s.status, 'monto', s.monto, 'moneda', s.moneda,
      'precio_bloqueado', s.precio_bloqueado, 'periodo_fin', s.periodo_fin, 'gracia_fin', s.gracia_fin,
      'desde', s.created_at) end,
    'precio_vendedor', brote_vendedor_precio(),
    'precios', jsonb_build_object(
      'semilla', brote_biz_precio('semilla'), 'raiz', brote_biz_precio('raiz'),
      'bosque', brote_biz_precio('bosque'), 'moneda', 'ARS'));
end $$;

-- ── Panel: todas las empresas, y el interruptor ─────────────────────────────

create or replace function public.admin_empresas_todas(p_pass text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not admin_check(p_pass) then return jsonb_build_object('ok', false, 'error', 'Sin acceso'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((
    select jsonb_agg(x order by x.created_at desc) from (
      select b.id, b.slug, b.nombre_comercial as nombre, b.objetivo, b.modelo, b.status::text as status,
             b.created_at, b.activa_at, (b.mp_vinculado_at is not null) as mp,
             (b.slug like 'demo-%') as demo,
             (select coalesce(p.display_name, p.username::text)
                from business_members m join profiles p on p.id = m.user_id
               where m.business_id = b.id
               order by (m.role::text = 'owner') desc, m.joined_at limit 1) as duenio,
             (select s.status::text from business_subscriptions s
               where s.business_id = b.id order by s.created_at desc limit 1) as suscripcion,
             (select count(*) from listings l where l.business_id = b.id and l.status = 'publicado') as publicados,
             case when b.modelo = 'vendedor' then to_jsonb(brote_vendedor_faltantes(b.id)) else '[]'::jsonb end as falta,
             exists (select 1 from negocios_sin_cobro n where n.business_id = b.id) as sin_cobro,
             (select n.nota from negocios_sin_cobro n where n.business_id = b.id) as sin_cobro_nota
        from businesses b) x), '[]'::jsonb));
end $$;
revoke all on function public.admin_empresas_todas(text) from public, anon;
grant execute on function public.admin_empresas_todas(text) to authenticated;

create or replace function public.admin_empresa_sin_cobro(p_pass text, p_id uuid, p_activar boolean, p_nota text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not admin_check(p_pass) then return jsonb_build_object('ok', false, 'error', 'Sin acceso'); end if;
  if not exists (select 1 from businesses where id = p_id) then
    return jsonb_build_object('ok', false, 'error', 'No existe la empresa');
  end if;
  if p_activar then
    insert into negocios_sin_cobro (business_id, nota, otorgado_por)
    values (p_id, nullif(btrim(coalesce(p_nota, '')), ''), auth.uid())
    on conflict (business_id) do update
      set nota = excluded.nota, otorgado_por = excluded.otorgado_por;
  else
    delete from negocios_sin_cobro where business_id = p_id;
  end if;
  return jsonb_build_object('ok', true, 'sin_cobro', p_activar);
end $$;
revoke all on function public.admin_empresa_sin_cobro(text, uuid, boolean, text) from public, anon;
grant execute on function public.admin_empresa_sin_cobro(text, uuid, boolean, text) to authenticated;
