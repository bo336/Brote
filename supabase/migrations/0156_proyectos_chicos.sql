-- ════════════════════════════════════════════════════════════════════════════
-- Brote — 0156 — Los chicos muestran su proyecto (de casa o de la escuela).
--
-- Hasta acá una cuenta de chico no podía publicar nada. Ahora puede mostrar un
-- proyecto ambiental que hizo, con estas garantías, todas del lado del servidor:
--
-- 1. UNA PERSONA ADULTA APRUEBA CADA UNO. Primero da un permiso aparte del de la
--    cuenta (nombre, vínculo, versión, fecha) y elige una clave de 4 números.
--    Sin esa clave no entra ningún proyecto a la base: hasta entonces el
--    borrador vive sólo en el teléfono. El permiso se retira cuando sea, sin
--    clave, y se lleva todos los proyectos y sus fotos.
-- 2. UNA PERSONA DEL EQUIPO LO MIRA ANTES. Nada se ve hasta que alguien lo
--    aprueba desde /panel. No interviene ninguna IA.
-- 3. SIN DATOS QUE IDENTIFIQUEN. No hay campo de nombre, escuela, barrio ni
--    fecha del lugar. El texto se rechaza si trae teléfonos, correos, enlaces,
--    usuarios, nombres propios de escuelas o calles. La foto pierde sus
--    metadatos (GPS) en el teléfono y va a un espacio privado, con una ruta al
--    azar que no dice de quién es.
-- 4. SIN CONTACTO. Se publica sin autor. No hay comentarios, ni reacciones, ni
--    perfil, ni forma de responder. Lo ven sólo otras cuentas de chicos.
-- 5. DENUNCIAR Y BORRAR ES FÁCIL. La primera denuncia lo esconde y vuelve a la
--    cola. Borrar es inmediato: se va la fila y se va la foto.
--
-- Marco: Ley 25.326 (consentimiento, finalidad, minimización, supresión), Ley
-- 26.061 y arts. 26 y 53 del Código Civil y Comercial (intimidad e imagen de
-- niñas y niños). Se siguieron también los criterios de COPPA y del art. 8 GDPR.
-- ════════════════════════════════════════════════════════════════════════════

-- ── Tablas: nadie las toca directo ──────────────────────────────────────────

create table if not exists public.chicos_permisos (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  nombre     text not null check (char_length(nombre) between 2 and 80),
  vinculo    text not null check (vinculo in ('madre_padre', 'tutor', 'otro_familiar')),
  version    text not null,
  sal        text not null,
  clave_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.chicos_proyectos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  titulo      text not null check (char_length(titulo) between 4 and 60),
  que_hicimos text not null check (char_length(que_hicimos) between 20 and 400),
  tema        text not null,
  lugar       text not null check (lugar in ('casa', 'escuela')),
  estado      text not null default 'en_revision' check (estado in ('en_revision', 'publicado', 'rechazado')),
  motivo      text check (motivo in ('se_ve_gente', 'datos_personales', 'se_ve_el_lugar', 'no_es_ambiental', 'no_se_entiende', 'otro')),
  denunciado  boolean not null default false,
  -- La versión del permiso con la que la persona adulta aprobó ESTE proyecto.
  permiso_version text not null,
  created_at  timestamptz not null default now(),
  revisado_at timestamptz,
  revisado_por uuid references public.profiles (id) on delete set null
);
create index if not exists idx_chicos_proyectos_estado on public.chicos_proyectos (estado, created_at desc);
create index if not exists idx_chicos_proyectos_user on public.chicos_proyectos (user_id, created_at desc);

-- Una ruta al azar por foto. Si la fila queda sin dueño o sin proyecto, el
-- archivo sobra y el panel lo borra (desde SQL no se puede: 0068).
create table if not exists public.chicos_fotos (
  ruta        text primary key,
  user_id     uuid references public.profiles (id) on delete set null,
  proyecto_id uuid unique references public.chicos_proyectos (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_chicos_fotos_user on public.chicos_fotos (user_id);

create table if not exists public.chicos_denuncias (
  proyecto_id uuid not null references public.chicos_proyectos (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  motivo      text not null check (motivo in ('se_ve_gente', 'datos_personales', 'feo', 'otro')),
  created_at  timestamptz not null default now(),
  primary key (proyecto_id, user_id)
);
create index if not exists idx_chicos_denuncias_user on public.chicos_denuncias (user_id);
create index if not exists idx_chicos_proyectos_revisor on public.chicos_proyectos (revisado_por);

alter table public.chicos_permisos  enable row level security;
alter table public.chicos_proyectos enable row level security;
alter table public.chicos_fotos     enable row level security;
alter table public.chicos_denuncias enable row level security;
revoke all on public.chicos_permisos, public.chicos_proyectos, public.chicos_fotos, public.chicos_denuncias
  from public, anon, authenticated;

-- ── Reglas ──────────────────────────────────────────────────────────────────

create or replace function public.brote_chicos_version()
returns text language sql immutable set search_path = public as $$ select '2026-12-23'::text $$;

-- Qué tiene el texto que no puede salir. ESPEJO de `motivoTexto` en
-- lib/chicos/reglas.ts: las mismas expresiones, letra por letra (lo compara un
-- test). Es la primera barrera, no la única: después mira una persona.
create or replace function public.brote_chicos_texto_motivo(p text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if p ~ '[^\s@]*@[^\s@]+' then return 'contacto'; end if;
  if p ~* '(https?:|www\.|\.com|\.ar|\.net|\.org)' then return 'contacto'; end if;
  if p ~* '(whatsapp|instagram|tiktok|facebook|telegram|discord|roblox|snapchat)' then return 'contacto'; end if;
  if p ~ '([0-9][ .()-]*){7,}' then return 'contacto'; end if;
  if p ~ '([Mm]e llamo|[Mm]i nombre es|[Ss]oy [A-ZÁÉÍÓÚÑ]|[Mm]i apellido)' then return 'nombre'; end if;
  if p ~ '([Ee]scuela|[Cc]olegio|[Ii]nstituto|[Jj]ard[ií]n) ([Nn][°º.]|[Nn]ro|[0-9]|[A-ZÁÉÍÓÚÑ]|"|“)' then return 'lugar'; end if;
  if p ~ '([Cc]alle|[Aa]venida|[Aa]v\.|[Pp]asaje|[Bb]arrio) ([0-9]|[A-ZÁÉÍÓÚÑ])' then return 'lugar'; end if;
  if p ~* '(vivo en |mi direcci[oó]n)' then return 'lugar'; end if;
  if brote_matches_blocklist(p) then return 'palabra'; end if;
  return null;
end $$;

create or replace function public.brote_chicos_es_chico()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(brote_account_type(auth.uid()), 'adult') = 'kid';
$$;

create or replace function public.brote_chicos_clave_ok(p_uid uuid, p_clave text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from chicos_permisos
                  where user_id = p_uid
                    and clave_hash = encode(sha256(convert_to(sal || coalesce(p_clave, ''), 'UTF8')), 'hex'));
$$;

-- ── El permiso de la persona adulta ─────────────────────────────────────────

create or replace function public.chicos_permiso_dar(p_nombre text, p_vinculo text, p_clave text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_nombre text := btrim(coalesce(p_nombre, '')); v_sal text := gen_random_uuid()::text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  if not brote_chicos_es_chico() then return jsonb_build_object('ok', false, 'error', 'no_es_chico'); end if;
  if char_length(v_nombre) not between 2 and 80 then return jsonb_build_object('ok', false, 'error', 'nombre'); end if;
  if coalesce(p_vinculo, '') not in ('madre_padre', 'tutor', 'otro_familiar') then
    return jsonb_build_object('ok', false, 'error', 'vinculo');
  end if;
  if coalesce(p_clave, '') !~ '^[0-9]{4}$' then return jsonb_build_object('ok', false, 'error', 'clave'); end if;
  -- Ya hay un permiso: cambiar la clave desde acá la volvería inútil. Primero se
  -- retira (y se borra todo), después se da de nuevo.
  insert into chicos_permisos (user_id, nombre, vinculo, version, sal, clave_hash)
  values (v_uid, v_nombre, p_vinculo, brote_chicos_version(), v_sal,
          encode(sha256(convert_to(v_sal || p_clave, 'UTF8')), 'hex'))
  on conflict (user_id) do nothing;
  if not found then return jsonb_build_object('ok', false, 'error', 'ya_hay'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Retirarlo borra todo lo publicado. Devuelve las fotos para que el teléfono las
-- borre; las que no pueda, las borra el panel.
create or replace function public.chicos_permiso_retirar()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_fotos jsonb;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  delete from chicos_proyectos where user_id = v_uid;
  delete from chicos_permisos where user_id = v_uid;
  select coalesce(jsonb_agg(ruta), '[]'::jsonb) into v_fotos from chicos_fotos where user_id = v_uid;
  return jsonb_build_object('ok', true, 'fotos', v_fotos);
end $$;

-- ── Mandar, ver, denunciar, borrar ──────────────────────────────────────────

-- Reserva la ruta de una foto. Pide la clave: sin la persona adulta no se sube nada.
create or replace function public.chicos_foto_reservar(p_clave text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_ruta text := gen_random_uuid()::text || '.jpg';
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  if not brote_chicos_es_chico() then return jsonb_build_object('ok', false, 'error', 'no_es_chico'); end if;
  if not brote_rate_limit('chicos_clave:' || v_uid, 15, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'demasiadas');
  end if;
  if not brote_chicos_clave_ok(v_uid, p_clave) then return jsonb_build_object('ok', false, 'error', 'clave'); end if;
  insert into chicos_fotos (ruta, user_id) values (v_ruta, v_uid);
  return jsonb_build_object('ok', true, 'ruta', v_ruta);
end $$;

create or replace function public.chicos_proyecto_mandar(
  p_titulo text, p_que text, p_tema text, p_lugar text, p_foto text, p_clave text, p_revisado boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid(); v_id uuid; v_motivo text;
  v_titulo text := regexp_replace(btrim(coalesce(p_titulo, '')), '\s+', ' ', 'g');
  v_que text := regexp_replace(btrim(coalesce(p_que, '')), '\s+', ' ', 'g');
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  if not brote_chicos_es_chico() then return jsonb_build_object('ok', false, 'error', 'no_es_chico'); end if;
  if not brote_rate_limit('chicos_clave:' || v_uid, 15, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'demasiadas');
  end if;
  if not brote_chicos_clave_ok(v_uid, p_clave) then return jsonb_build_object('ok', false, 'error', 'clave'); end if;
  if p_revisado is not true then return jsonb_build_object('ok', false, 'error', 'revisado'); end if;
  if char_length(v_titulo) not between 4 and 60 then return jsonb_build_object('ok', false, 'error', 'titulo'); end if;
  if char_length(v_que) not between 20 and 400 then return jsonb_build_object('ok', false, 'error', 'que'); end if;
  if coalesce(p_lugar, '') not in ('casa', 'escuela') then return jsonb_build_object('ok', false, 'error', 'lugar'); end if;
  if not exists (select 1 from domains where slug = p_tema) then return jsonb_build_object('ok', false, 'error', 'tema'); end if;
  v_motivo := coalesce(brote_chicos_texto_motivo(v_titulo), brote_chicos_texto_motivo(v_que));
  if v_motivo is not null then return jsonb_build_object('ok', false, 'error', 'texto', 'motivo', v_motivo); end if;
  if (select count(*) from chicos_proyectos where user_id = v_uid and created_at > now() - interval '24 hours') >= 3 then
    return jsonb_build_object('ok', false, 'error', 'tope');
  end if;
  if p_foto is not null then
    perform 1 from chicos_fotos where ruta = p_foto and user_id = v_uid and proyecto_id is null for update;
    if not found then return jsonb_build_object('ok', false, 'error', 'foto'); end if;
  end if;

  insert into chicos_proyectos (user_id, titulo, que_hicimos, tema, lugar, permiso_version)
  values (v_uid, v_titulo, v_que, p_tema, p_lugar, (select version from chicos_permisos where user_id = v_uid))
  returning id into v_id;
  if p_foto is not null then update chicos_fotos set proyecto_id = v_id where ruta = p_foto; end if;

  perform brote_avisar_admins('chicos_proyecto', 'Un proyecto de chicos espera revisión',
    'Miralo antes de que se publique: sin caras, sin nombres, sin datos del lugar.', '/panel/chicos');
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.chicos_mis_proyectos()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ok', auth.uid() is not null,
    'permiso', exists (select 1 from chicos_permisos where user_id = auth.uid()),
    'proyectos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'titulo', p.titulo, 'que', p.que_hicimos, 'tema', p.tema, 'lugar', p.lugar,
               'estado', p.estado, 'motivo', p.motivo, 'foto', f.ruta, 'created_at', p.created_at)
               order by p.created_at desc)
        from chicos_proyectos p left join chicos_fotos f on f.proyecto_id = p.id
       where p.user_id = auth.uid()), '[]'::jsonb));
$$;

-- Lo publicado, para otras cuentas de chicos. Sin autor, y la fecha va sólo con
-- el mes: no hace falta más.
create or replace function public.chicos_galeria(p_limite int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not brote_chicos_es_chico() then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', t.id, 'titulo', t.titulo, 'que', t.que_hicimos, 'tema', t.tema, 'lugar', t.lugar,
             'mes', to_char(t.created_at, 'YYYY-MM'), 'foto', t.ruta, 'mio', t.user_id = auth.uid())
             order by t.revisado_at desc)
      from (select p.*, f.ruta from chicos_proyectos p left join chicos_fotos f on f.proyecto_id = p.id
             where p.estado = 'publicado'
               and not exists (select 1 from chicos_denuncias d where d.proyecto_id = p.id and d.user_id = auth.uid())
             order by p.revisado_at desc
             limit greatest(1, least(coalesce(p_limite, 30), 60))) t), '[]'::jsonb);
end $$;

-- Una sola denuncia alcanza para esconderlo hasta que lo mire una persona.
create or replace function public.chicos_proyecto_denunciar(p_id uuid, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  if not brote_chicos_es_chico() then return jsonb_build_object('ok', false, 'error', 'no_es_chico'); end if;
  if coalesce(p_motivo, '') not in ('se_ve_gente', 'datos_personales', 'feo', 'otro') then
    return jsonb_build_object('ok', false, 'error', 'motivo');
  end if;
  if not brote_rate_limit('chicos_denuncia:' || v_uid, 10) then return jsonb_build_object('ok', false, 'error', 'demasiadas'); end if;
  if not exists (select 1 from chicos_proyectos where id = p_id and estado = 'publicado') then
    return jsonb_build_object('ok', true);
  end if;
  insert into chicos_denuncias (proyecto_id, user_id, motivo) values (p_id, v_uid, p_motivo) on conflict do nothing;
  if found then
    update chicos_proyectos set estado = 'en_revision', denunciado = true where id = p_id;
    perform brote_avisar_admins('chicos_denuncia', 'Denunciaron un proyecto de chicos',
      'Ya está escondido. Miralo y decidí si vuelve o se saca.', '/panel/chicos');
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.chicos_proyecto_borrar(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_ruta text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  select f.ruta into v_ruta from chicos_fotos f join chicos_proyectos p on p.id = f.proyecto_id
   where p.id = p_id and p.user_id = v_uid;
  delete from chicos_proyectos where id = p_id and user_id = v_uid;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_encontrado'); end if;
  return jsonb_build_object('ok', true, 'fotos', case when v_ruta is null then '[]'::jsonb else jsonb_build_array(v_ruta) end);
end $$;

-- Las fotos propias, para borrarlas antes de cerrar la cuenta.
create or replace function public.chicos_mis_fotos()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(ruta), '{}') from chicos_fotos where user_id = auth.uid();
$$;

-- ── El panel ────────────────────────────────────────────────────────────────

create or replace function public.admin_chicos(p_pass text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not admin_check(p_pass) then return jsonb_build_object('ok', false, 'error', 'Sin acceso'); end if;
  return jsonb_build_object(
    'ok', true,
    'permisos', (select count(*) from chicos_permisos),
    'proyectos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', t.id, 'titulo', t.titulo, 'que', t.que_hicimos, 'tema', t.tema, 'lugar', t.lugar,
               'estado', t.estado, 'motivo', t.motivo, 'denunciado', t.denunciado, 'foto', t.ruta,
               'created_at', t.created_at, 'revisado_at', t.revisado_at,
               'denuncias', (select coalesce(jsonb_agg(d.motivo), '[]'::jsonb) from chicos_denuncias d where d.proyecto_id = t.id))
               order by (t.estado = 'en_revision') desc, t.denunciado desc, t.created_at)
        from (select p.*, f.ruta from chicos_proyectos p left join chicos_fotos f on f.proyecto_id = p.id
               order by (p.estado = 'en_revision') desc, p.created_at desc limit 200) t), '[]'::jsonb),
    -- Archivos que ya no son de nadie: el panel los borra al abrirse.
    'sobrantes', coalesce((
      select jsonb_agg(s.ruta) from (
        select f.ruta from chicos_fotos f left join chicos_proyectos p on p.id = f.proyecto_id
         where f.user_id is null or p.estado = 'rechazado'
            or (f.proyecto_id is null and f.created_at < now() - interval '1 hour')
         limit 200) s), '[]'::jsonb));
end $$;

create or replace function public.admin_chicos_resolver(p_pass text, p_id uuid, p_publicar boolean, p_motivo text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare p chicos_proyectos%rowtype;
begin
  if not admin_check(p_pass) then return jsonb_build_object('ok', false, 'error', 'Sin acceso'); end if;
  if p_publicar is null then return jsonb_build_object('ok', false, 'error', 'Falta la decisión'); end if;
  if not p_publicar and coalesce(p_motivo, '') not in
     ('se_ve_gente', 'datos_personales', 'se_ve_el_lugar', 'no_es_ambiental', 'no_se_entiende', 'otro') then
    return jsonb_build_object('ok', false, 'error', 'Elegí un motivo');
  end if;
  update chicos_proyectos
     set estado = case when p_publicar then 'publicado' else 'rechazado' end,
         motivo = case when p_publicar then null else p_motivo end,
         denunciado = false, revisado_at = now(), revisado_por = auth.uid()
   where id = p_id returning * into p;
  if p.id is null then return jsonb_build_object('ok', false, 'error', 'Ya no está: lo borraron'); end if;
  insert into notifications (user_id, type, title_es, body_es, data)
  values (p.user_id, 'system',
          case when p_publicar then '¡Tu proyecto ya se ve en Brote!' else 'Tu proyecto no se publicó' end,
          case when p_publicar then '«' || p.titulo || '» ya lo pueden ver otros chicos y chicas.'
               else 'Mirá por qué con una persona adulta. Podés mandar otro cuando quieras.' end,
          jsonb_build_object('url', '/proyectos/chicos'));
  return jsonb_build_object('ok', true);
end $$;

-- El panel (o el teléfono) borró los archivos: se olvida la ruta. Sólo las que sobran.
create or replace function public.chicos_fotos_olvidar(p_rutas text[])
returns void
language sql
security definer
set search_path = public
as $$
  delete from chicos_fotos f
   where f.ruta = any (p_rutas)
     and (f.user_id = auth.uid() or brote_es_admin(auth.uid()))
     and not exists (select 1 from chicos_proyectos p where p.id = f.proyecto_id and p.estado <> 'rechazado');
$$;

-- ── Las fotos: espacio privado ──────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chicos', 'chicos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.brote_chicos_foto_puede(p_ruta text, p_modo text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from chicos_fotos f left join chicos_proyectos p on p.id = f.proyecto_id
     where f.ruta = p_ruta
       and case p_modo
             when 'subir'  then f.user_id = auth.uid() and f.proyecto_id is null and brote_chicos_es_chico()
             when 'borrar' then f.user_id = auth.uid() or brote_es_admin(auth.uid())
             when 'ver'    then f.user_id = auth.uid() or brote_es_admin(auth.uid())
                                or (p.estado = 'publicado' and brote_chicos_es_chico())
             else false end);
$$;

drop policy if exists "chicos sube" on storage.objects;
create policy "chicos sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'chicos' and brote_chicos_foto_puede(name, 'subir'));
drop policy if exists "chicos ve" on storage.objects;
create policy "chicos ve" on storage.objects for select to authenticated
  using (bucket_id = 'chicos' and brote_chicos_foto_puede(name, 'ver'));
drop policy if exists "chicos borra" on storage.objects;
create policy "chicos borra" on storage.objects for delete to authenticated
  using (bucket_id = 'chicos' and brote_chicos_foto_puede(name, 'borrar'));

-- ── Lo rechazado no se guarda para siempre ──────────────────────────────────

create or replace function public.brote_chicos_limpiar()
returns integer language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from chicos_proyectos where estado = 'rechazado' and revisado_at < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $$;
select cron.schedule('brote-chicos-limpiar', '20 5 * * *', $$select public.brote_chicos_limpiar()$$);

-- ── Permisos ────────────────────────────────────────────────────────────────

revoke all on function
  public.brote_chicos_version(), public.brote_chicos_texto_motivo(text), public.brote_chicos_es_chico(),
  public.brote_chicos_clave_ok(uuid, text), public.brote_chicos_limpiar(),
  public.chicos_permiso_dar(text, text, text), public.chicos_permiso_retirar(), public.chicos_foto_reservar(text),
  public.chicos_proyecto_mandar(text, text, text, text, text, text, boolean), public.chicos_mis_proyectos(),
  public.chicos_galeria(int), public.chicos_proyecto_denunciar(uuid, text), public.chicos_proyecto_borrar(uuid),
  public.chicos_mis_fotos(), public.admin_chicos(text), public.admin_chicos_resolver(text, uuid, boolean, text),
  public.chicos_fotos_olvidar(text[]), public.brote_chicos_foto_puede(text, text)
  from public, anon, authenticated;
grant execute on function
  public.chicos_permiso_dar(text, text, text), public.chicos_permiso_retirar(), public.chicos_foto_reservar(text),
  public.chicos_proyecto_mandar(text, text, text, text, text, text, boolean), public.chicos_mis_proyectos(),
  public.chicos_galeria(int), public.chicos_proyecto_denunciar(uuid, text), public.chicos_proyecto_borrar(uuid),
  public.chicos_mis_fotos(), public.admin_chicos(text), public.admin_chicos_resolver(text, uuid, boolean, text),
  public.chicos_fotos_olvidar(text[]), public.brote_chicos_foto_puede(text, text)
  to authenticated;

-- ── La bandeja del panel (copia de 0147 + `proyectos_chicos`) ───────────────
create or replace function public.admin_pendientes(p_pass text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not admin_check(p_pass) then
    return jsonb_build_object('ok', false, 'error', 'Sin acceso');
  end if;
  return jsonb_build_object(
    'ok', true,
    'reportes_plaza', (select count(*) from content_reports where status = 'open'),
    'negocios',       (select count(*) from businesses where status in ('submitted','in_review') and revision_note is null),
    'desafios',       (select count(*) from empresa_desafio_inscripciones where estado = 'enviada'),
    'listados',       (select count(*) from listings l join businesses b on b.id = l.business_id
                        where l.status = 'pendiente' and b.slug not like 'demo-%'),
    'auditoria',      (select count(*) from listings where acelerada and auditado_at is null and status = 'publicado'),
    'reportes_mercado', (select count(*) from listing_reports where estado = 'abierto'),
    'objetivos',      (select count(*) from improvement_goals where status = 'en_revision'),
    'compromisos',    (select count(*) from tienda_compromisos c join businesses b on b.id = c.business_id
                        where c.estado = 'declarado' and c.foto_path is not null and b.status = 'approved'),
    'academia',       (select count(*) from ac_revision_cola where estado = 'pendiente'),
    'pagos_fallidos', (select count(*) from business_subscriptions where status = 'en_gracia')
                    + (select count(*) from subscriptions where status = 'paused')
                    + (select count(*) from pagos_eventos where procesado_at is null and recibido_at < now() - interval '10 minutes'),
    'proyectos_chicos', (select count(*) from chicos_proyectos where estado = 'en_revision'),
    'consumidor',     (select count(*) from consumidor_solicitudes where estado in ('recibida', 'en_proceso')),
    'errores_mundo_24h', (select count(*) from world_client_errors where created_at > now() - interval '24 hours'),
    'errores_app_24h', (select coalesce(sum(n), 0) from app_errores where ultimo_at > now() - interval '24 hours'));
end $$;

-- El texto que lee la persona adulta al autorizar la cuenta ahora cuenta esto:
-- cambia su versión (copia de 0145).
create or replace function public.cuenta_autorizacion_adulta(p_nombre text, p_vinculo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_nombre text := btrim(coalesce(p_nombre, ''));
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'no_autenticado'); end if;
  if coalesce(brote_account_type(v_uid), 'adult') <> 'kid' then
    return jsonb_build_object('ok', false, 'error', 'no_es_chico');
  end if;
  if char_length(v_nombre) not between 2 and 80 then return jsonb_build_object('ok', false, 'error', 'nombre'); end if;
  if coalesce(p_vinculo, '') not in ('madre_padre', 'tutor', 'otro_familiar') then
    return jsonb_build_object('ok', false, 'error', 'vinculo');
  end if;
  insert into autorizaciones_adultas (user_id, nombre, vinculo, version)
  values (v_uid, v_nombre, p_vinculo, '2026-12-23')
  on conflict (user_id) do update set nombre = excluded.nombre, vinculo = excluded.vinculo,
                                      version = excluded.version, created_at = now();
  return jsonb_build_object('ok', true);
end $$;
