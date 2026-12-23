-- 0155 · La Academia corta.
--
-- Pedido: lecciones cortas, de todos los días, con mucha menos lectura, y poder
-- elegir un tema y empezar sin pasar antes por lo básico. Este archivo cambia
-- CÓMO se arma y qué está abierto; no toca ni un paso del currículum:
--
--   · una lección pasa de unos 17 pasos a unos 10 (unos 3 minutos);
--   · ninguna rama pide el tronco;
--   · el desafío de una unidad abierta se puede dar de entrada, y aprobarlo
--     completa la unidad;
--   · la próxima lección sugerida sale de los intereses, no del tronco.
--
-- Todo es `create or replace` sobre las funciones de 0111: mismas firmas, mismos
-- permisos. El progreso de nadie se toca.

create or replace function ac_estado_unidades(p_uid uuid, p_acc text)
returns table (
  unidad_id uuid, rama_slug text, orden smallint, abierta boolean, completa boolean,
  hechas int, total int, fuerza real, estado text, falta text
)
language sql stable security definer set search_path = public as $fn$
  with u as (
    select u.id, u.rama_slug, u.orden, u.titulo_es, u.requiere_tronco,
           exists (select 1 from ac_user_unidad x where x.user_id = p_uid and x.unidad_id = u.id) as completa
    from ac_unidades u
    where u.status = 'aprobado' and u.age_groups @> array[p_acc]
  ),
  lec as (
    select l.unidad_id, count(*)::int as total,
           count(*) filter (where ul.completada_at is not null)::int as hechas
    from ac_lecciones l
    left join ac_user_leccion ul on ul.leccion_id = l.id and ul.user_id = p_uid
    where l.status = 'aprobado'
    group by l.unidad_id
  ),
  mem as (
    select l.unidad_id,
           avg(m.mastery * ac_retrievability(m.last_seen, m.half_life))::real as fuerza
    from ac_user_memoria m
    join (select distinct grupo, leccion_id from ac_pasos where status = 'aprobado'
            and tipo not in ('teoria','ejemplo')) p on p.grupo = m.grupo
    join ac_lecciones l on l.id = p.leccion_id
    where m.user_id = p_uid
    group by l.unidad_id
  ),
  seq as (
    select u.*,
           lag(u.completa) over (partition by u.rama_slug order by u.orden) as prev_completa,
           lag(u.titulo_es) over (partition by u.rama_slug order by u.orden) as prev_titulo
    from u
  ),
  calc as (
    select s.id, s.rama_slug, s.orden, s.completa,
           coalesce(lec.hechas, 0) as hechas, coalesce(lec.total, 0) as total,
           mem.fuerza,
           -- 0155: el tronco ya no cierra ninguna rama. Se elige un tema y se
           -- empieza; "lo básico" queda como una rama más, recomendada.
           coalesce(s.prev_completa, true) as abierta,
           case when s.prev_completa is false then 'unidad:' || s.prev_titulo end as falta
    from seq s
    left join lec on lec.unidad_id = s.id
    left join mem on mem.unidad_id = s.id
  )
  select c.id, c.rama_slug, c.orden, (c.abierta or c.completa), c.completa, c.hechas, c.total,
         c.fuerza,
         case
           -- Lo que se sabía y se está secando. Solo pasa en unidades
           -- completas: es el aviso de "regalo", no un castigo.
           when c.completa and coalesce(c.fuerza, 1) < 0.5 then 'repasar'
           when c.completa then 'completa'
           when c.abierta and c.hechas > 0 then 'en_curso'
           when c.abierta then 'disponible'
           else 'bloqueada'
         end,
         case when c.abierta or c.completa then null else c.falta end
  from calc c;
$fn$;

create or replace function ac_estado_lecciones(p_uid uuid, p_unidad uuid, p_abierta boolean)
returns table (leccion_id uuid, orden smallint, estado text, mejor_score smallint, intentos smallint)
language sql stable security definer set search_path = public as $fn$
  with l as (
    select l.id, l.orden, l.tipo, ul.completada_at is not null as hecha,
           coalesce(ul.mejor_score, 0)::smallint as mejor_score,
           coalesce(ul.intentos, 0)::smallint as intentos
    from ac_lecciones l
    left join ac_user_leccion ul on ul.leccion_id = l.id and ul.user_id = p_uid
    where l.unidad_id = p_unidad and l.status = 'aprobado'
  ), s as (
    select l.*, lag(l.hecha) over (order by l.orden) as prev_hecha from l
  )
  select s.id, s.orden,
         case
           when s.hecha then 'completa'
           when p_abierta and coalesce(s.prev_hecha, true) then 'disponible'
           -- 0155: quien ya sabe el tema puede ir directo al desafío.
           when p_abierta and s.tipo = 'desafio' then 'disponible'
           else 'bloqueada'
         end,
         s.mejor_score, s.intentos
  from s;
$fn$;

create or replace function academia_mapa()
returns jsonb language plpgsql volatile security definer set search_path = public as $fn$
declare
  v_uid uuid := auth.uid(); v_acc text; v_estado jsonb; v_ramas jsonb; v_eu jsonb;
  v_sig jsonb; v_motivo text; v_unidad uuid; v_leccion record; v_intereses text[];
  v_repaso int; v_stats jsonb;
begin
  if v_uid is null then raise exception 'No autenticado' using errcode = 'P0001'; end if;
  if not ac_setting_bool('academia_enabled', true) then
    return jsonb_build_object('ok', false, 'error', 'pausa',
      'mensaje', 'La Academia está en pausa por un momento.');
  end if;

  select coalesce(account_type::text, 'adult'), coalesce(interests, '{}')
    into v_acc, v_intereses from profiles where id = v_uid;
  v_estado := academia_estado();

  select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) into v_eu
    from ac_estado_unidades(v_uid, v_acc) e;

  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', r.slug, 'nombre_es', r.nombre_es, 'bajada_es', r.bajada_es,
           'es_tronco', r.es_tronco, 'sort_order', r.sort_order,
           'unidades', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', u.id, 'slug', u.slug, 'orden', u.orden, 'nivel', u.nivel,
                      'titulo_es', u.titulo_es, 'bajada_es', u.bajada_es,
                      'estado', e.estado, 'falta', e.falta,
                      'hechas', e.hechas, 'total', e.total,
                      'fuerza', round(coalesce(e.fuerza, 0)::numeric, 3),
                      'lecciones', coalesce((
                        select jsonb_agg(jsonb_build_object(
                                 'id', el.leccion_id, 'orden', el.orden,
                                 'tipo', l.tipo, 'estado', el.estado,
                                 'titulo_es', l.titulo_es, 'minutos', l.minutos,
                                 'mejor_score', el.mejor_score)
                               order by el.orden)
                        from ac_estado_lecciones(v_uid, u.id, e.abierta) el
                        join ac_lecciones l on l.id = el.leccion_id), '[]'::jsonb))
                    order by u.orden)
             from ac_unidades u join ac_eu(v_eu) e on e.unidad_id = u.id
             where u.rama_slug = r.slug), '[]'::jsonb))
         order by r.sort_order), '[]'::jsonb)
    into v_ramas
  from ac_ramas r
  where exists (select 1 from ac_eu(v_eu) e where e.rama_slug = r.slug);

  -- ── La próxima sesión que conviene hacer, y por qué.
  -- 1) Seguir la última unidad que se tocó, si sigue a medias.
  select l.unidad_id into v_unidad
    from ac_intentos i join ac_lecciones l on l.id = i.leccion_id
    join ac_eu(v_eu) e on e.unidad_id = l.unidad_id and e.estado in ('en_curso','disponible')
   where i.user_id = v_uid
   order by i.started_at desc limit 1;
  if v_unidad is not null then v_motivo := 'continuar'; end if;

  -- 2) Un tema que le interesa. Antes iba primero el tronco: para quien vino a
  --    aprender de energía, eran tres unidades de espera.
  if v_unidad is null and coalesce(array_length(v_intereses, 1), 0) > 0 then
    select e.unidad_id into v_unidad from ac_eu(v_eu) e
      join ac_ramas r on r.slug = e.rama_slug
     where e.rama_slug = any(v_intereses) and e.estado in ('en_curso','disponible')
     order by (e.estado = 'en_curso') desc, e.orden, r.sort_order
     limit 1;
    if v_unidad is not null then v_motivo := 'interes'; end if;
  end if;

  -- 3) Lo básico, si no contó qué le interesa.
  if v_unidad is null then
    select e.unidad_id into v_unidad from ac_eu(v_eu) e
     where e.rama_slug = 'tronco' and e.estado in ('en_curso','disponible')
     order by e.orden limit 1;
    if v_unidad is not null then v_motivo := 'tronco'; end if;
  end if;

  -- 4) La primera abierta.
  if v_unidad is null then
    select e.unidad_id into v_unidad from ac_eu(v_eu) e
      join ac_ramas r on r.slug = e.rama_slug
     where e.estado in ('en_curso','disponible')
     order by (e.estado = 'en_curso') desc, e.orden, r.sort_order
     limit 1;
    if v_unidad is not null then v_motivo := 'siguiente'; end if;
  end if;

  if v_unidad is not null then
    select l.id, l.slug, l.titulo_es, l.bajada_es, l.orden, l.tipo, l.minutos into v_leccion
      from ac_estado_lecciones(v_uid, v_unidad, true) el
      join ac_lecciones l on l.id = el.leccion_id
     where el.estado = 'disponible'
     order by el.orden limit 1;
    if found then
      select jsonb_build_object(
               'motivo', v_motivo,
               'unidad', jsonb_build_object('id', u.id, 'slug', u.slug, 'titulo_es', u.titulo_es,
                                            'rama_slug', u.rama_slug, 'orden', u.orden),
               'leccion', jsonb_build_object('id', v_leccion.id, 'slug', v_leccion.slug,
                                             'titulo_es', v_leccion.titulo_es,
                                             'bajada_es', v_leccion.bajada_es,
                                             'orden', v_leccion.orden, 'tipo', v_leccion.tipo,
                                             'minutos', v_leccion.minutos))
        into v_sig
        from ac_unidades u where u.id = v_unidad;
    end if;
  end if;

  -- ── Cuánto hay para repasar: grupos que se están olvidando.
  select count(*) into v_repaso
    from ac_user_memoria m
   where m.user_id = v_uid and m.last_seen < now() - interval '12 hours'
     and ac_retrievability(m.last_seen, m.half_life) < 0.85
     and exists (select 1 from ac_pasos p where p.grupo = m.grupo and p.status = 'aprobado'
                   and p.repasable and p.age_groups @> array[v_acc]);

  select jsonb_build_object(
           'unidades_completas', count(*) filter (where e.completa),
           'unidades_total', count(*),
           'lecciones_completas', coalesce(sum(e.hechas), 0),
           'lecciones_total', coalesce(sum(e.total), 0),
           'para_repasar', v_repaso,
           'ramas_abiertas', count(distinct e.rama_slug) filter (where e.abierta and e.rama_slug <> 'tronco'))
    into v_stats from ac_eu(v_eu) e;

  return jsonb_build_object(
    'ok', true,
    'ramas', v_ramas,
    'siguiente', v_sig,
    'repaso', v_repaso,
    'stats', v_stats,
    'pro', v_estado -> 'pro',
    'savia', v_estado -> 'savia',
    'racha', v_estado -> 'racha',
    'semillas_hoy', v_estado -> 'semillas_hoy',
    'semillas_tope', v_estado -> 'semillas_tope',
    'semillas_saldo', v_estado -> 'semillas_saldo');
end $fn$;

create or replace function ac_componer(p_uid uuid, p_acc text, p_intento uuid,
                                       p_leccion ac_lecciones, p_tipo text)
returns int language plpgsql volatile security definer set search_path = public as $fn$
declare
  v_autor uuid[] := '{}'; v_autor_grad boolean[] := '{}'; v_din uuid[] := '{}';
  v_rep uuid[] := '{}'; v_grupos text[] := '{}';
  v_unidad ac_unidades%rowtype; v_nrep int; v_meta int := 0;
  v_max int;
  v_final uuid[] := '{}'; v_final_rep boolean[] := '{}'; v_final_grad boolean[] := '{}';
  v_n_grad int; v_marcas int[]; v_ri int := 1; v_g int := 0; i int; v_bar jsonb;
  r record;
begin
  if p_leccion.id is not null then
    select * into v_unidad from ac_unidades where id = p_leccion.unidad_id;

    -- 0155 · Sesión corta. Cada lección tiene escritos unos catorce pasos: se
    -- sirven todas las ideas (la pantalla las muestra en una frase) y sólo unos
    -- pocos ejercicios, repartidos entre ellas. Primero los que esta persona no
    -- vio, después los que le salieron mal; y entre iguales, los que se
    -- resuelven más rápido. Los que quedan afuera aparecen al rehacerla, en la
    -- práctica y en el desafío.
    v_max := case p_tipo when 'desafio' then ac_setting_int('academia_ejercicios_desafio', 7)
                         else ac_setting_int('academia_ejercicios_leccion', 6) end;
    for r in
      with base as (
        select distinct on (p.orden) p.id, p.grupo, p.tipo, p.orden
          from ac_pasos p
         where p.leccion_id = p_leccion.id and p.status = 'aprobado' and p.age_groups @> array[p_acc]
         order by p.orden, random()
      ), bloques as (
        select b.*, count(*) filter (where b.tipo = 'teoria') over (order by b.orden) as bloque
          from base b
      ), puestos as (
        select b.id, b.bloque, b.tipo,
               row_number() over (partition by b.bloque order by
                 case when m.grupo is null then 0 when m.ultimo_correcto is false then 1 else 2 end,
                 case when b.tipo in ('opcion','vf','completar','emparejar','clasificar') then 0
                      when b.tipo in ('multiple','ordenar','ranking','estimar') then 1 else 2 end,
                 random()) as k
          from bloques b
          left join ac_user_memoria m on m.user_id = p_uid and m.grupo = b.grupo
         where b.tipo not in ('teoria','ejemplo')
      ), elegidos as (
        select x.id, x.tipo from puestos x order by x.k, x.bloque limit greatest(3, v_max)
      )
      select b.id, b.grupo, b.tipo
        from bloques b
       where b.tipo = 'teoria'
          or b.id in (select e.id from elegidos e)
          -- El ejemplo resuelto sólo hace falta si hay una cuenta para hacer.
          or (b.tipo = 'ejemplo' and exists (select 1 from elegidos e where e.tipo = 'numero'))
       order by b.orden
    loop
      v_autor := v_autor || r.id;
      v_autor_grad := v_autor_grad || (r.tipo not in ('teoria','ejemplo'));
      v_grupos := v_grupos || r.grupo;
    end loop;
  end if;

  -- Relleno adaptativo: la práctica mezcla toda la unidad; el desafío suma
  -- los más difíciles. Primero lo que salió mal la última vez, después lo más
  -- débil, y al azar entre iguales para no servir siempre lo mismo.
  if p_tipo in ('practica','desafio') then
    v_meta := case when p_tipo = 'practica' then 7 else 2 end;
    select coalesce(array_agg(x.id order by x.dificultad, x.rnd), '{}') into v_din from (
      select g.id, g.dificultad, g.rnd from (
        select distinct on (p.grupo) p.id, p.grupo, p.dificultad,
               coalesce(m.mastery, 0) as mas, m.ultimo_correcto, random() as rnd
          from ac_pasos p
          join ac_lecciones l on l.id = p.leccion_id and l.unidad_id = p_leccion.unidad_id
                              and l.tipo = 'leccion' and l.status = 'aprobado'
          left join ac_user_memoria m on m.user_id = p_uid and m.grupo = p.grupo
         where p.status = 'aprobado' and p.age_groups @> array[p_acc]
           and p.tipo not in ('teoria','ejemplo')
           and not (p.grupo = any(v_grupos))
         order by p.grupo, random()
      ) g
      order by (case when p_tipo = 'desafio' and g.dificultad >= 3 then 0 else 1 end),
               (case when g.ultimo_correcto is false then 0 else 1 end),
               g.mas, g.rnd
      limit v_meta
    ) x;
    select v_grupos || coalesce(array_agg(p.grupo), '{}') into v_grupos
      from ac_pasos p where p.id = any(v_din);
  end if;

  -- Repaso espaciado. Nada visto en las últimas 12 horas: repasar lo que se
  -- acaba de aprender no es repasar, es repetir.
  v_nrep := case p_tipo when 'repaso' then 8 else 1 end;
  select coalesce(array_agg(c.id order by c.prioridad), '{}') into v_rep from (
    select z.id,
           z.fuerza
             - (case when v_unidad.id is not null and z.u_slug = any(v_unidad.repasa) then 0.35 else 0 end)
             - (case when v_unidad.id is not null and z.rama_slug = v_unidad.rama_slug then 0.15 else 0 end)
             - (case when z.ultimo_correcto is false then 0.2 else 0 end)
             + random() * 0.2 as prioridad
    from (
      select distinct on (p.grupo) p.id, p.grupo, u.slug as u_slug, u.rama_slug,
             m.mastery * ac_retrievability(m.last_seen, m.half_life) as fuerza, m.ultimo_correcto
        from ac_user_memoria m
        join ac_pasos p on p.grupo = m.grupo and p.status = 'aprobado' and p.repasable
                       and p.tipo not in ('teoria','ejemplo') and p.age_groups @> array[p_acc]
        join ac_lecciones l on l.id = p.leccion_id and l.status = 'aprobado'
        join ac_unidades u on u.id = l.unidad_id and u.status = 'aprobado'
                          and u.age_groups @> array[p_acc]
       where m.user_id = p_uid and m.last_seen < now() - interval '12 hours'
         and (p_leccion.id is null or l.id <> p_leccion.id)
         and not (p.grupo = any(v_grupos))
       order by p.grupo, random()
    ) z
    order by 2
    limit v_nrep
  ) c;

  -- ── El orden final.
  if p_tipo = 'repaso' then
    -- Intercalado entre ramas: un repaso es justamente una prueba diferida, y
    -- alternar temas es lo que mejor la aprovecha.
    select coalesce(array_agg(y.id order by y.k, y.rama_slug), '{}') into v_final from (
      select p.id, u.rama_slug,
             row_number() over (partition by u.rama_slug order by random()) as k
        from ac_pasos p join ac_lecciones l on l.id = p.leccion_id
        join ac_unidades u on u.id = l.unidad_id
       where p.id = any(v_rep)
    ) y;
    for i in 1..coalesce(array_length(v_final, 1), 0) loop
      v_final_rep := v_final_rep || true;
      v_final_grad := v_final_grad || true;
    end loop;
  else
    -- Escritos + relleno, y los repasos repartidos en la segunda mitad: al
    -- 45 %, 70 % y 90 % de los pasos que se corrigen. Nunca al principio (la
    -- sesión arranca enseñando) y nunca dos seguidos.
    v_autor := v_autor || v_din;
    for i in 1..coalesce(array_length(v_din, 1), 0) loop
      v_autor_grad := v_autor_grad || true;
    end loop;
    select count(*) into v_n_grad from unnest(v_autor_grad) x where x;
    v_marcas := array[greatest(2, round(v_n_grad * 0.45)::int),
                      greatest(3, round(v_n_grad * 0.70)::int),
                      greatest(4, round(v_n_grad * 0.90)::int)];

    for i in 1..coalesce(array_length(v_autor, 1), 0) loop
      v_final := v_final || v_autor[i];
      v_final_rep := v_final_rep || false;
      v_final_grad := v_final_grad || v_autor_grad[i];
      if v_autor_grad[i] then
        v_g := v_g + 1;
        while v_ri <= coalesce(array_length(v_rep, 1), 0)
              and v_ri <= 3 and v_g >= v_marcas[v_ri] and v_g < v_n_grad loop
          v_final := v_final || v_rep[v_ri];
          v_final_rep := v_final_rep || true;
          v_final_grad := v_final_grad || true;
          v_ri := v_ri + 1;
          exit;   -- uno por posición: nunca dos repasos seguidos
        end loop;
      end if;
    end loop;
  end if;

  -- ── Las entregas. Una fila por paso, con su permutación propia.
  for i in 1..coalesce(array_length(v_final, 1), 0) loop
    select ac_barajar_paso(p.payload_publico, p.tipo, null) into v_bar
      from ac_pasos p where p.id = v_final[i];
    insert into ac_intento_pasos (intento_id, orden, paso_id, graduable, perm, repaso)
    values (p_intento, i, v_final[i], v_final_grad[i],
            coalesce((select array_agg(e::smallint) from jsonb_array_elements_text(v_bar -> 'perm') e),
                     '{}'::smallint[]),
            v_final_rep[i]);
  end loop;

  return coalesce(array_length(v_final, 1), 0);
end $fn$;

create or replace function academia_terminar(p_intento_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $fn$
declare
  v_uid uuid := auth.uid(); v_i ac_intentos%rowtype; v_l ac_lecciones%rowtype;
  v_u ac_unidades%rowtype; v_prof profiles%rowtype; v_acc text; v_pend int;
  v_n int; v_ok_n int; v_par real; v_score int; v_umbral int; v_aprobada boolean;
  v_correctas int; v_incorrectas int; v_repasados int;
  v_primer_clear boolean := false; v_unidad_completa boolean := false;
  v_ramas_abiertas boolean := false; v_hechas int; v_total int;
  v_xp int := 0; v_sem_quiere int := 0; v_sem int := 0; v_tope int; v_hoy int;
  v_local date; v_streak int; v_streak_inc boolean := false; v_ach jsonb;
  v_rama text; v_sig jsonb; v_accion jsonb; v_balance int; v_clave text;
  v_desbloqueada jsonb;
begin
  if v_uid is null then raise exception 'No autenticado' using errcode = 'P0001'; end if;
  select * into v_i from ac_intentos where id = p_intento_id;
  if not found or v_i.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'ajena', 'mensaje', 'Esa sesión no es tuya.');
  end if;
  if v_i.finished_at is not null then
    return jsonb_build_object('ok', false, 'error', 'cerrada', 'mensaje', 'Esa sesión ya está cerrada.');
  end if;

  -- Sin esto, "terminar" en el paso 1 sería una sesión perfecta.
  select count(*) into v_pend from ac_intento_pasos
   where intento_id = v_i.id and graduable and answered_at is null;
  if v_pend > 0 then
    return jsonb_build_object('ok', false, 'error', 'incompleta', 'pendientes', v_pend,
      'mensaje', 'Todavía te quedan pasos por responder.');
  end if;

  select * into v_prof from profiles where id = v_uid for update;
  v_acc := coalesce(v_prof.account_type::text, 'adult');
  v_local := ac_dia_local(v_uid);

  -- Puntaje sobre la PRIMERA vuelta, con crédito parcial. Los re-encolados son
  -- práctica: si contaran, equivocarse en todo y acertar la segunda vez sería
  -- una sesión perfecta.
  select count(*), count(*) filter (where correcto), coalesce(avg(coalesce(parcial, 0)), 0),
         count(*) filter (where repaso)
    into v_n, v_ok_n, v_par, v_repasados
    from ac_intento_pasos where intento_id = v_i.id and graduable and not requeue;
  v_score := case when v_n = 0 then 0 else round(100 * v_par)::int end;

  select count(*) filter (where correcto), count(*) filter (where not correcto)
    into v_correctas, v_incorrectas
    from ac_intento_pasos where intento_id = v_i.id and graduable and answered_at is not null;

  v_umbral := case when v_i.tipo = 'desafio' then ac_setting_int('academia_umbral_desafio', 75)
                   else ac_setting_int('academia_umbral_leccion', 60) end;
  v_aprobada := v_score >= v_umbral;

  -- XP: 10 por acierto de primera, 3 por error (equivocarse también es
  -- practicar) y 2 por arreglar un error re-encolado.
  v_xp := 10 * v_ok_n + 3 * (v_n - v_ok_n)
        + 2 * (select count(*) from ac_intento_pasos
                where intento_id = v_i.id and requeue and correcto)::int;

  if v_i.leccion_id is not null then
    select * into v_l from ac_lecciones where id = v_i.leccion_id;
    select * into v_u from ac_unidades where id = v_l.unidad_id;
    v_rama := v_u.rama_slug;

    select completada_at is null into v_primer_clear
      from ac_user_leccion where user_id = v_uid and leccion_id = v_l.id;
    v_primer_clear := coalesce(v_primer_clear, true) and v_aprobada;

    insert into ac_user_leccion (user_id, leccion_id, mejor_score, intentos, completada_at)
    values (v_uid, v_l.id, v_score, 1, case when v_aprobada then now() end)
    on conflict (user_id, leccion_id) do update set
      mejor_score = greatest(ac_user_leccion.mejor_score, excluded.mejor_score),
      intentos = ac_user_leccion.intentos + 1,
      completada_at = coalesce(ac_user_leccion.completada_at, excluded.completada_at),
      updated_at = now();

    -- 0155: aprobar el desafío es demostrar que se sabe la unidad. Quien fue
    -- directo la completa sin pasar por las lecciones. Quedan hechas sin
    -- premio propio: los puntos de cada una son por hacerlas.
    if v_l.tipo = 'desafio' and v_aprobada then
      insert into ac_user_leccion (user_id, leccion_id, mejor_score, intentos, completada_at)
      select v_uid, l.id, 0, 0, now() from ac_lecciones l
       where l.unidad_id = v_u.id and l.status = 'aprobado' and l.id <> v_l.id
      on conflict (user_id, leccion_id) do update set
        completada_at = coalesce(ac_user_leccion.completada_at, excluded.completada_at),
        updated_at = now();
    end if;

    if v_primer_clear then
      v_xp := v_xp + case v_l.tipo when 'desafio' then 80 when 'practica' then 50 else 30 end;
      v_sem_quiere := v_sem_quiere + case v_l.tipo when 'desafio' then 5 else 2 end
                    + case when v_score >= 90 then 1 else 0 end;
    end if;

    -- ¿Se completó la unidad? Todas sus sesiones hechas.
    select count(*), count(*) filter (where ul.completada_at is not null)
      into v_total, v_hechas
      from ac_lecciones l
      left join ac_user_leccion ul on ul.leccion_id = l.id and ul.user_id = v_uid
     where l.unidad_id = v_u.id and l.status = 'aprobado';

    if v_hechas = v_total and v_total > 0 then
      insert into ac_user_unidad (user_id, unidad_id) values (v_uid, v_u.id)
      on conflict do nothing;
      if found then
        v_unidad_completa := true;
        v_xp := v_xp + 150;
        v_sem_quiere := v_sem_quiere + 10;
        -- 0155: las ramas están abiertas desde el principio; `ramas_abiertas`
        -- queda en falso y el cliente festeja la rama que creció.
      end if;
    end if;
  elsif v_i.tipo = 'repaso' and v_score >= 80 then
    v_xp := v_xp + 25;
    v_sem_quiere := v_sem_quiere + 2;
  end if;

  -- ── Semillas, con tope diario y en silencio si hubo tiempos imposibles.
  if v_sem_quiere > 0 and v_i.banderas < 3 then
    v_tope := ac_setting_int('academia_semillas_dia', 15);
    select coalesce(sum(amount), 0) into v_hoy from semilla_ledger
     where user_id = v_uid and source = 'academia'
       and created_at >= (v_local::timestamp at time zone
             coalesce(nullif(v_prof.timezone, ''), 'America/Argentina/Buenos_Aires'));
    v_sem := least(v_sem_quiere, greatest(0, v_tope - v_hoy));
    if v_sem > 0 then
      v_clave := case when v_i.leccion_id is null then 'repaso:' || v_i.id::text
                      else 'leccion:' || v_i.leccion_id::text end;
      insert into ac_user_premios (user_id, clave, semillas) values (v_uid, v_clave, v_sem)
      on conflict (user_id, clave) do nothing;
      if found then
        perform brote_grant_semillas(v_uid, v_sem, 'academia', v_i.id::text,
          case when v_unidad_completa then 'Unidad completa en la Academia'
               when v_i.leccion_id is null then 'Repaso de la Academia'
               else 'Sesión de la Academia' end);
        insert into ac_uso_diario (user_id, dia_local, semillas) values (v_uid, v_local, v_sem)
        on conflict (user_id, dia_local) do update set semillas = ac_uso_diario.semillas + v_sem;
      else
        v_sem := 0;
      end if;
    end if;
  end if;

  -- ── XP y racha por los caminos que ya existen.
  if v_xp > 0 then
    update profiles set total_xp = total_xp + v_xp where id = v_uid;
    if v_rama is not null and v_rama <> 'tronco' then
      insert into user_domain_points (user_id, domain_slug, points) values (v_uid, v_rama, v_xp)
      on conflict (user_id, domain_slug) do update set points = user_domain_points.points + v_xp;
    end if;
  end if;

  if v_prof.last_streak_date is distinct from v_local then
    v_streak := case when v_prof.last_streak_date = v_local - 1 then v_prof.current_streak + 1 else 1 end;
    v_streak_inc := true;
    update profiles set current_streak = v_streak,
      longest_streak = greatest(longest_streak, v_streak), last_streak_date = v_local
     where id = v_uid;
  else
    v_streak := v_prof.current_streak;
  end if;

  v_ach := brote_award_achievements(v_uid);
  update ac_intentos set finished_at = now() where id = v_i.id;

  -- ── Qué sigue. Si la unidad se completó, lo que se abrió.
  if v_u.id is not null then
    if v_unidad_completa then
      select jsonb_build_object('slug', u.slug, 'titulo_es', u.titulo_es, 'rama_slug', u.rama_slug,
                                'estado', e.estado)
        into v_desbloqueada
        from ac_unidades u join ac_estado_unidades(v_uid, v_acc) e on e.unidad_id = u.id
       where u.rama_slug = v_u.rama_slug and u.orden > v_u.orden
       order by u.orden limit 1;
    end if;

    select jsonb_build_object('id', l.id, 'titulo_es', l.titulo_es, 'tipo', l.tipo, 'orden', l.orden)
      into v_sig
      from ac_estado_lecciones(v_uid, v_u.id, true) el join ac_lecciones l on l.id = el.leccion_id
     where el.estado = 'disponible'
     order by el.orden limit 1;
  end if;

  v_accion := ac_accion_para(v_uid, v_rama);
  select semillas into v_balance from profiles where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'tipo', v_i.tipo,
    'score', v_score, 'umbral', v_umbral, 'aprobada', v_aprobada,
    'correctas', v_ok_n, 'total', v_n, 'repasados', v_repasados,
    'xp', v_xp, 'semillas', v_sem, 'semillas_balance', coalesce(v_balance, 0),
    'primer_clear', v_primer_clear,
    'leccion', case when v_l.id is not null then jsonb_build_object(
      'id', v_l.id, 'titulo_es', v_l.titulo_es, 'tipo', v_l.tipo, 'orden', v_l.orden) end,
    'unidad', case when v_u.id is not null then jsonb_build_object(
      'id', v_u.id, 'slug', v_u.slug, 'titulo_es', v_u.titulo_es, 'rama_slug', v_u.rama_slug,
      'orden', v_u.orden, 'hechas', v_hechas, 'total', v_total, 'completa', v_unidad_completa) end,
    'unidad_desbloqueada', v_desbloqueada,
    'ramas_abiertas', v_ramas_abiertas,
    'siguiente', v_sig,
    'racha', v_streak, 'racha_sumo', v_streak_inc,
    'accion', v_accion,
    'nuevos_titulos', v_ach -> 'titles', 'nuevas_insignias', v_ach -> 'badges');
end $fn$;

-- Lo que dura una sesión ahora. Es lo que se muestra antes de empezar.
update ac_lecciones set minutos = case tipo when 'desafio' then 4 else 3 end
 where minutos is distinct from (case tipo when 'desafio' then 4 else 3 end)::smallint;

-- Los permisos ya eran éstos; se repiten porque son la frontera.
revoke all on function ac_estado_unidades(uuid, text) from public, anon, authenticated;
revoke all on function ac_estado_lecciones(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function ac_componer(uuid, text, uuid, ac_lecciones, text) from public, anon, authenticated;
revoke all on function academia_mapa() from public, anon;
revoke all on function academia_terminar(uuid) from public, anon;
grant execute on function academia_mapa() to authenticated;
grant execute on function academia_terminar(uuid) to authenticated;
