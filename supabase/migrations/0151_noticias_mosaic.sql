-- ════════════════════════════════════════════════════════════════════════════
-- Brote — 0151 — Las noticias de la Plaza salen de Mosaic (docs/NOTICIAS.md).
--
-- `refresh-news` v5 deja de leer 14 RSS y de pedirle a Gemini que reescriba:
-- trae de Mosaic una nota por historia, con el título y el resumen del propio
-- medio, los temas de Brote, un ángulo, un puntaje y la foto ya verificada. La
-- tabla `news` sigue siendo la única fuente de la Plaza; esto le suma lo que
-- trae Mosaic y arregla cinco cosas que el motor viejo dejaba mal:
--
-- 1. COLUMNAS NUEVAS. De dónde vino (`provider`), el id de Mosaic, en qué feeds
--    está, la historia y cuántos medios la cubren, el ángulo, idioma, dominio y
--    país del medio, cuándo vence, y si llegó por el feed para chicos.
--
-- 2. NOTICIAS PARA CHICOS. Antes una nota era para chicos sólo si venía de seis
--    medios elegidos. Ahora también si llegó por el feed de Mosaic para chicos
--    (`para_chicos`). En los dos casos, después, la misma lista de Brote de
--    siempre (temas de naturaleza o ciencia, algo curioso o positivo, nada de
--    muerte, violencia, política, economía ni conflictos). La regla de los seis
--    medios queda sólo para las notas viejas de RSS: una nota de Mosaic de
--    "Ecoticias" que no pasó por el feed de chicos no es para chicos.
--
-- 3. UNA NOTA OCULTA NO VUELVE SOLA. `feed_sync_news` destapaba la publicación
--    en cada UPDATE de la noticia; si se había ocultado por una denuncia, la
--    próxima actualización la volvía a mostrar. Ahora sólo se destapa cuando la
--    noticia pasa de apagada a activa.
--
-- 4. LAS CONVERSACIONES NO SE BORRAN. La limpieza de los 60 días borraba la
--    noticia y, en cascada, sus comentarios, reacciones y guardados. Ahora una
--    noticia con conversación se queda (apagada: fuera de la Plaza), y se puede
--    seguir abriendo desde un guardado o un enlace compartido.
--
-- 5. BÚSQUEDA. También por el resumen y por el medio, no sólo por el título.
--
-- Además, `brote-refresh-news` pasa de cada 8 horas a cada hora: Mosaic tiene
-- notas nuevas cada ~3 h y, con el ETag, preguntar de más no cuesta nada.
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1 · Columnas ────────────────────────────────────────────────────────────

alter table public.news
  add column if not exists provider       text        not null default 'rss',
  add column if not exists mosaic_id      uuid,
  add column if not exists mosaic_feeds   text[]      not null default '{}',
  add column if not exists story_id       uuid,
  add column if not exists story_sources  integer,
  add column if not exists angle          text,
  add column if not exists language       text,
  add column if not exists source_domain  text,
  add column if not exists source_country text,
  add column if not exists expires_at     timestamptz,
  add column if not exists para_chicos    boolean     not null default false;

do $$ begin
  alter table public.news add constraint news_provider_valido check (provider in ('rss', 'mosaic'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.news add constraint news_angle_valido
    check (angle is null or angle in ('problem', 'solution', 'innovation', 'policy', 'science', 'community', 'business'));
exception when duplicate_object then null; end $$;

create index if not exists idx_news_story        on public.news (story_id) where story_id is not null;
create index if not exists idx_news_mosaic_feeds on public.news using gin (mosaic_feeds);
create index if not exists idx_news_expira       on public.news (expires_at) where active and provider = 'mosaic';

-- ── 2 · Noticias para chicos ────────────────────────────────────────────────

-- El texto y los temas: la lista de 0146, tal cual, separada de "de dónde vino".
create or replace function public.brote_news_texto_chicos(p_title text, p_summary text, p_tags text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with t as (select lower(coalesce(p_title, '') || ' ' || coalesce(p_summary, '')) as x)
  select coalesce(p_tags && array['animales', 'plantas', 'ciencia', 'agua_azul', 'residuos', 'alimentacion', 'energia'], false)
     -- Algo curioso o positivo: un descubrimiento, un invento, un animal, cómo se hace algo.
     and t.x ~ ('(descubr|invent|ingenios|crean |crea un|cre[oó] |desarroll|dise[ñn]a|nuev[oa]s? |nacen|naci[oó]|nacimiento'
               || '|regres|vuelve|vuelven|recuper|proteg|cuida|salv[aó]|rescat|aprend|curios|sab[ií]as|c[óo]mo se|c[óo]mo hacer'
               || '|por qu[eé]|qu[eé] es|truco|casero|reutiliz|recicl|huerta|compost|semilla|abeja|tortuga|ballena|ping[üu]in'
               || '|delf[ií]n|mariposa|p[áa]jaro|aves? |colibr|zorro|ciervo|nutria|oso |lobo|hongo|r[ée]cord|primera vez|solar|bici)')
     -- Nada de muerte, violencia, enfermedad, miedo, política, economía ni conflictos.
     and t.x !~ ('(muert|muer[eo]|mueren|muri[oó]|morir|fallec|v[ií]ctim|tragedia|cat[áa]str|desastre|masacre|guerra|conflict'
               || '|asesin|suicid|violaci|violent|matanza|mata[rn]? |matan|extermin|herid|desaparec|desaparici|caz[ao]|cazador'
               || '|furtiv|esqueleto|cad[áa]ver|sangr|d[ée]biles?|golpe|ataque|atac|arma|bomba|explos|accident|maltrat|abus'
               || '|tr[áa]fic|contraband|sacrific|incendi|fuego|llamas|quema|arras|calcin|terremoto|sismo|temblor|tsunami'
               || '|hurac[áa]n|tornado|inundaci|temporal|granizo|alerta|evacua|desaloj|emergencia|damnificad|c[áa]ncer|enferm'
               || '|epidemia|pandemia|malaria|dengue|bacteria|legionel|virus|par[áa]sit|pulgas|plaga|obesidad|adelgaz|hambre'
               || '|desnutric|droga|alcohol|tabaco|t[óo]xic|veneno|canc[ée]r|pesticida|colaps|devasta|extinci|amenaz|peligr'
               || '|riesgo|vulnerab|crisis|sequ[ií]a|aridez|calor extremo|olas? de calor|emisiones|petr[óo]le|miner[ií]a|deforest'
               || '|destru|contamin|pol[ií]tic|gobierno|ministr|minister|presiden|elecci|congreso|parlament|ley |leyes|legal|tribunal'
               || '|juicio|demanda|denuncia|ofensiva|cumbre|cop ?[0-9]|onu|la oms|pacto|pactan|permiso|impuesto|millones|millonari'
               || '|euros|d[óo]lares|dinero|presupuest|gasto |gastos |cobrar|ayudas |subvenci|billeter|ha vendido|vendi[oó] '
               || '|derechos de desarrollo|consulta previa|candidatura|empresa|industri|negocio|precio|inversi|financ|banco|ocde'
               || '|comisi[óo]n europea|uni[óo]n europea|socios|reclam|protest|critic|rechaz|pol[ée]mic|esc[áa]ndalo|fraude'
               || '|multa|sanci|cementerio|difunt|obituario|calientan|preocup|ya no tiene|diezm|fracking|tormenta que'
               || '|el tiempo hoy|pron[óo]stico)')
    from t;
$$;
revoke all on function public.brote_news_texto_chicos(text, text, text[]) from public, anon, authenticated;

-- La de siempre (cuatro argumentos), para quien la llame: medio elegido + texto.
create or replace function public.brote_news_is_kid_safe(p_title text, p_summary text, p_tags text[], p_source text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(p_source = any (brote_news_fuentes_chicos()), false)
     and brote_news_texto_chicos(p_title, p_summary, p_tags);
$$;
revoke all on function public.brote_news_is_kid_safe(text, text, text[], text) from public, anon, authenticated;

-- La que decide ahora: llegó por el feed de chicos de Mosaic, o es una nota vieja
-- de un medio elegido; y en los dos casos, la lista de Brote.
create or replace function public.brote_news_apta_chicos(
  p_title text, p_summary text, p_tags text[], p_source text, p_para_chicos boolean, p_provider text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (coalesce(p_para_chicos, false)
          or (coalesce(p_provider, 'rss') = 'rss' and coalesce(p_source = any (brote_news_fuentes_chicos()), false)))
     and brote_news_texto_chicos(p_title, p_summary, p_tags);
$$;
revoke all on function public.brote_news_apta_chicos(text, text, text[], text, boolean, text) from public, anon, authenticated;

create or replace function public.brote_news_al_guardar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.summary_es := nullif(btrim(regexp_replace(coalesce(new.summary_es, ''),
                      '^\s*Elige a .{1,80}? como fuente preferida en Google\s*', '', 'i')), '');
  new.age_groups := case when brote_news_apta_chicos(new.title_es, new.summary_es, new.domain_tags, new.source,
                                                     new.para_chicos, new.provider)
                         then array['kid', 'teen', 'adult'] else array['teen', 'adult'] end;
  return new;
end $$;
revoke all on function public.brote_news_al_guardar() from public, anon, authenticated;

drop trigger if exists news_al_guardar on public.news;
create trigger news_al_guardar
  before insert or update of title_es, summary_es, domain_tags, source, para_chicos, provider on public.news
  for each row execute function public.brote_news_al_guardar();

create or replace function public.brote_tag_kid_safe_news()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_n int;
begin
  update news
     set age_groups = case when brote_news_apta_chicos(title_es, summary_es, domain_tags, source, para_chicos, provider)
                           then array['kid', 'teen', 'adult'] else array['teen', 'adult'] end
   where active
     and ('kid' = any (age_groups))
         is distinct from brote_news_apta_chicos(title_es, summary_es, domain_tags, source, para_chicos, provider);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.brote_tag_kid_safe_news() from public, anon, authenticated;

-- ── 3 · Una publicación oculta no vuelve sola ───────────────────────────────

create or replace function public.feed_sync_news()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_volvio boolean := true;
begin
  if tg_op = 'UPDATE' then v_volvio := not coalesce(old.active, false); end if;
  if new.active then
    insert into feed_posts (kind, news_id, domain_tags, age_groups, created_at)
    values ('news', new.id, coalesce(new.domain_tags, '{}'), coalesce(new.age_groups, '{teen,adult}'),
            coalesce(new.published_at, now()))
    on conflict (news_id) where kind = 'news'
    do update set domain_tags = excluded.domain_tags,
                  age_groups  = excluded.age_groups,
                  -- Sólo se destapa si la noticia vuelve de estar apagada: lo que
                  -- moderación ocultó sigue oculto.
                  hidden      = case when v_volvio then false else feed_posts.hidden end;
  else
    update feed_posts set hidden = true where news_id = new.id and kind = 'news';
  end if;
  return new;
end $$;
revoke all on function public.feed_sync_news() from public, anon, authenticated;

-- ── 4 · Las conversaciones no se borran ─────────────────────────────────────

create or replace function public.brote_news_con_charla(p_news uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from feed_posts f
     where f.news_id = p_news and f.kind = 'news'
       and (f.reply_count > 0 or f.like_count > 0 or f.dislike_count > 0 or coalesce(f.repost_count, 0) > 0
            or exists (select 1 from feed_saves s where s.post_id = f.id)));
$$;
-- La usa la política de lectura, así que la puede ejecutar quien lea `news`.
-- Sólo contesta sí o no.
revoke all on function public.brote_news_con_charla(uuid) from public;
grant execute on function public.brote_news_con_charla(uuid) to anon, authenticated;

create or replace function public.brote_news_retention()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_n int;
begin
  delete from news n
   where n.fetched_at < now() - interval '60 days'
     and not brote_news_con_charla(n.id);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.brote_news_retention() from public, anon, authenticated;

-- Se lee lo activo, y lo apagado que tiene conversación (desde un guardado o un
-- enlace). La regla de los chicos no cambia.
drop policy if exists "read news" on public.news;
create policy "read news" on public.news for select
  using ((active = true or brote_news_con_charla(id))
         and ('kid' = any (age_groups)
              or coalesce((select brote_account_type((select auth.uid()))), 'adult') <> 'kid'));

-- ── 5 · Búsqueda ────────────────────────────────────────────────────────────

create or replace function public.search_news(p_q text, p_limit integer default 20)
returns jsonb
language sql
stable
security definer
set search_path = public
as $fn$
  with me as (select coalesce(account_type::text, 'adult') as age from profiles where id = auth.uid()),
       q as (select btrim(coalesce(p_q, '')) as t),
  hits as (
    select n.id, n.title_es, n.summary_es, n.image_url, n.source, n.source_url,
           n.published_at, n.domain_tags,
           (n.title_es ilike '%' || q.t || '%') as en_titulo
    from news n, q, me
    where length(q.t) >= 2
      and n.active
      and me.age = any(n.age_groups)
      and (n.title_es ilike '%' || q.t || '%'
           or n.summary_es ilike '%' || q.t || '%'
           or n.source ilike '%' || q.t || '%')
    order by (n.title_es ilike '%' || q.t || '%') desc, n.published_at desc
    limit greatest(1, least(50, coalesce(p_limit, 20)))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'title_es', title_es, 'summary_es', summary_es,
      'image_url', image_url, 'source', source, 'source_url', source_url,
      'published_at', published_at, 'domain_tags', domain_tags)
    order by en_titulo desc, published_at desc), '[]'::jsonb)
  from hits;
$fn$;
revoke all on function public.search_news(text, integer) from public, anon;
grant execute on function public.search_news(text, integer) to authenticated;

-- ── 6 · La tarjeta de la Plaza sabe el ángulo y cuántos medios la cubren ────

create or replace function public.feed_item_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $function$
  select jsonb_build_object(
    'id', f.id, 'kind', f.kind::text, 'created_at', f.created_at, 'edited_at', f.edited_at,
    'body', f.body, 'image_url', f.image_url, 'domain_tags', coalesce(f.domain_tags,'{}'),
    'like_count', f.like_count, 'dislike_count', f.dislike_count,
    'reply_count', f.reply_count, 'repost_count', coalesce(f.repost_count,0),
    'hidden', f.hidden,
    'my_reaction', (select r.value from feed_reactions r where r.post_id = f.id and r.user_id = auth.uid()),
    'saved', exists (select 1 from feed_saves sv where sv.post_id = f.id and sv.user_id = auth.uid()),
    'reposted', exists (
      select 1 from feed_posts rp
      where rp.repost_of = f.id and rp.author_id = auth.uid() and not rp.hidden),
    'author', case when f.author_id is null then null else (
      select jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name,
        'avatar_url', p.avatar_url, 'pip_style', p.pip_style, 'rank_slug', p.current_rank_slug,
        'is_verified', p.is_verified, 'city', p.city, 'total_xp', p.total_xp,
        'is_following', exists (select 1 from follows fo where fo.follower_id = auth.uid() and fo.followee_id = p.id))
      from profiles p where p.id = f.author_id) end,
    'news', case when f.news_id is null then null else (
      select jsonb_build_object('id', n.id, 'title_es', n.title_es, 'summary_es', n.summary_es,
        'image_url', n.image_url, 'source', n.source, 'source_url', n.source_url,
        'published_at', n.published_at, 'angle', n.angle, 'story_sources', n.story_sources)
      from news n where n.id = f.news_id) end,
    'repost_of', case when f.repost_of is null then null else (
      select jsonb_build_object('id', o.id, 'body', o.body, 'image_url', o.image_url,
        'created_at', o.created_at,
        'author', (select jsonb_build_object('id', p2.id, 'username', p2.username,
                     'display_name', p2.display_name, 'pip_style', p2.pip_style,
                     'avatar_url', p2.avatar_url, 'rank_slug', p2.current_rank_slug)
                   from profiles p2 where p2.id = o.author_id))
      from feed_posts o where o.id = f.repost_of) end
  ) from feed_posts f where f.id = p_id;
$function$;

-- ── 7 · El panel ve cómo anda la sincronización ─────────────────────────────

create or replace function public.admin_noticias_estado(p_pass text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not admin_check(p_pass) then return jsonb_build_object('ok', false, 'error', 'Sin acceso'); end if;
  return jsonb_build_object(
    'ok', true,
    'sync', coalesce((select value from app_state where key = 'news_sync'), '{}'::jsonb),
    'activas', (select count(*) from news where active),
    'activas_mosaic', (select count(*) from news where active and provider = 'mosaic'),
    'activas_rss', (select count(*) from news where active and provider = 'rss'),
    'para_chicos', (select count(*) from news where active and 'kid' = any (age_groups)),
    'ultimas_24h', (select count(*) from news where fetched_at > now() - interval '24 hours'),
    'con_foto', (select count(*) from news where active and image_url is not null));
end $$;
revoke all on function public.admin_noticias_estado(text) from public, anon;
grant execute on function public.admin_noticias_estado(text) to authenticated;

-- ── 8 · Cada hora ───────────────────────────────────────────────────────────

do $$
declare v_job bigint;
begin
  select jobid into v_job from cron.job where jobname = 'brote-refresh-news';
  if v_job is not null then perform cron.alter_job(v_job, schedule := '10 * * * *'); end if;
exception when others then null;
end $$;
