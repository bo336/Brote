
-- ── Los días de hoy en adelante sueltan lo que se dio de baja (salvo lo ya hecho) ──
update public.daily_sets ds
   set activity_ids = coalesce(array(
         select u.aid from unnest(ds.activity_ids) with ordinality u(aid, ord)
           join public.activities a on a.id = u.aid
          where a.active or exists (select 1 from public.activity_completions ac
                                     where ac.user_id = ds.user_id and ac.activity_id = u.aid and ac.local_date = ds.local_date)
          order by u.ord), '{}')
 where ds.local_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
   and exists (select 1 from public.activities a where a.id = any(ds.activity_ids) and not a.active);
-- Si a alguien no le quedó ninguna, el día se arma de nuevo cuando entre.
delete from public.daily_sets
 where local_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
   and cardinality(activity_ids) = 0 and not bonus_awarded;

-- ── Nada crea acciones solo ──
-- 1) Cerrar una jornada de proyecto ya no inserta una acción si falta.
create or replace function public.complete_project_session(p_project_id uuid, p_title text, p_attendee_ids uuid[] default null::uuid[], p_notes text default null::text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_uid uuid := auth.uid();
  v_proj projects%rowtype;
  v_ids uuid[];
  v_n int;
  v_points int;
  v_session uuid;
  v_activity uuid;
  v_uid_each uuid;
  v_today date;
  v_tope int := coalesce((brote_proyectos_reglas() ->> 'jornadas_semana')::int, 3);
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into v_proj from projects where id = p_project_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'El proyecto no existe'); end if;
  if v_proj.creator_id is distinct from v_uid then
    return jsonb_build_object('ok', false, 'error', 'Solo quien organiza puede cerrar una jornada');
  end if;
  if v_proj.pausado_at is not null then
    return jsonb_build_object('ok', false, 'error', 'El proyecto está en pausa: volvé a la liga que pide, o pasale la organización a alguien.');
  end if;
  if coalesce(trim(p_title), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Poné un nombre a la jornada');
  end if;
  if exists (select 1 from project_sessions s where s.project_id = p_project_id and s.held_at > now() - interval '20 hours') then
    return jsonb_build_object('ok', false, 'error', 'Este proyecto ya tuvo una jornada hoy. Se puede cerrar una por día.');
  end if;
  if (select count(*) from project_sessions s where s.organizer_id = v_uid and s.held_at > now() - interval '7 days') >= v_tope then
    return jsonb_build_object('ok', false, 'error', format('Se pueden cerrar hasta %s jornadas por semana.', v_tope));
  end if;

  if p_attendee_ids is null or array_length(p_attendee_ids, 1) is null then
    select coalesce(array_agg(pp.user_id), '{}') into v_ids
    from project_participants pp where pp.project_id = p_project_id;
  else
    select coalesce(array_agg(pp.user_id), '{}') into v_ids
    from project_participants pp
    where pp.project_id = p_project_id and pp.user_id = any(p_attendee_ids);
  end if;

  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n = 0 then return jsonb_build_object('ok', false, 'error', 'No hay participantes para acreditar'); end if;

  -- Single universal amount. No per-project override, no turnout multiplier.
  select coalesce((value #>> '{}')::int, 120) into v_points
  from app_settings where key = 'session_points_universal';
  v_points := greatest(1, coalesce(v_points, 120));

  select id into v_activity from activities where slug = 'accion-grupal-proyecto' and active limit 1;
  -- Ninguna función crea acciones: el catálogo se carga a mano (0154).
  if v_activity is null then
    return jsonb_build_object('ok', false, 'error', 'Falta la acción de jornadas en el catálogo. Avisanos y la cargamos.');
  end if;

  insert into project_sessions (project_id, organizer_id, title, notes, points_each, attendees)
  values (p_project_id, v_uid, trim(p_title), nullif(trim(coalesce(p_notes,'')), ''), v_points, v_n)
  returning id into v_session;

  insert into project_session_attendees (session_id, user_id)
  select v_session, u from unnest(v_ids) u on conflict do nothing;



  v_today := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  foreach v_uid_each in array v_ids loop
    insert into activity_completions (user_id, activity_id, activity_type, domain_slug,
                                      completed_at, local_date, points_awarded, status, note)
    values (v_uid_each, v_activity, 'catalog', 'comunidad', now(), v_today, v_points, 'honor',
            'Jornada: ' || trim(p_title));
    update profiles set total_xp = total_xp + v_points where id = v_uid_each;
    insert into notifications (user_id, type, title_es, body_es)
    values (v_uid_each, 'system', '¡Jornada acreditada! 🌱',
            format('Sumaste %s puntos por "%s".', v_points, trim(p_title)));
  end loop;

  return jsonb_build_object('ok', true, 'session_id', v_session, 'attendees', v_n, 'points_each', v_points);
end $function$;

-- 2) Afuera la capa de IA que elegía acciones (estaba sin usar).
drop function if exists public.get_my_recommendations();
delete from public.app_state where key like 'recs:%';

-- 3) Y la base lo impide: ni la app, ni una función de la nube, ni un cron
--    pueden dar de alta una acción. Sólo una persona, con una migración o
--    desde el editor de tablas de Supabase (que no entran por la API).
create or replace function public.activities_solo_a_mano()
returns trigger language plpgsql set search_path = public as $fn$
begin
  if session_user = 'authenticator' or coalesce(current_setting('application_name', true), '') ilike '%cron%' then
    raise exception 'Las acciones se cargan sólo a mano (docs/ACCIONES.md §9)';
  end if;
  return new;
end $fn$;
revoke all on function public.activities_solo_a_mano() from public, anon, authenticated;
drop trigger if exists activities_solo_a_mano on public.activities;
create trigger activities_solo_a_mano before insert on public.activities
  for each row execute function public.activities_solo_a_mano();
