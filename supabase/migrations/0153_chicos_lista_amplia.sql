-- ════════════════════════════════════════════════════════════════════════════
-- Brote — 0153 — La lista de noticias para chicos, ahora que el pool es amplio.
--
-- Hasta 0151 una nota era para chicos sólo si venía de seis medios elegidos, y la
-- lista de palabras (0146) era la segunda red. Con el feed de chicos de Mosaic el
-- pool es mucho más ancho y la lista pasa a ser la red principal: en la primera
-- tanda se coló una nota sobre casos de tuberculosis bovina en personas, otra
-- sobre migrantes rescatados en el mar, una de una macrogranja y una del precio
-- de un combustible. Se suman salud, migración, granjas industriales, precios y
-- partes del tiempo a lo que NO es para chicos. Nada más cambia.
-- ════════════════════════════════════════════════════════════════════════════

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
               || '|el tiempo hoy|pron[óo]stico|previsi[óo]n|meteorol|estado del tiempo'
               || '|tubercul|sanidad|salud |contagi|infecci|zoonos|brote de|hospital|casos de|s[ií]ntoma|vacuna|medicament'
               || '|inmigra|migrante|refugiad|patera|naufrag|ahog|macrogranja|purin|cerdos|matadero|frigor[ií]fic'
               || '|cu[áa]nto cuesta|tarifa|combustible|di[ée]sel|nafta|gasoil|v-power|shell |petrolera)')
    from t;
$$;
revoke all on function public.brote_news_texto_chicos(text, text, text[]) from public, anon, authenticated;

-- Las notas ya guardadas se vuelven a evaluar con la lista nueva.
select public.brote_tag_kid_safe_news();
