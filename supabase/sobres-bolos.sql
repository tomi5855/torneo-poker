-- Cuatro sobres de 1 € pasan a ser partidas de bolos (importe 0). Se pega una vez en SQL Editor.
begin;
create or replace function privado.importes(bote int, n int) returns int[] language plpgsql volatile set search_path = '' as $$
declare unos int := n / 2; bolos int := least(4, n / 2); arriba int[];
begin
  if n < 1 then return '{}'; end if;
  arriba := ('{80,25,25}'::int[])[1:least(3, n - unos)];
  return arriba || array_fill(5, array[n - unos - cardinality(arriba)]) || array_fill(1, array[unos - bolos]) || array_fill(0, array[bolos]);
end $$;

create or replace function public.abrir_sobre(p_victima int, p_sobre int, p_llaves text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb; v jsonb; quien text; imp int;
begin
  select estado into e from public.torneo where id = 1 for update;
  e := privado.avanza(e);
  v := e->'P'->p_victima;
  if p_victima < 0 or v is null or jsonb_typeof(v->'by') is distinct from 'array' then raise exception 'Ese sobre no existe.'; end if;
  if jsonb_typeof(v->'am') = 'number' or jsonb_typeof(e->'pact') = 'object' then raise exception 'Ese sobre ya está abierto.'; end if;
  if not privado.es_org() and not exists (
    select 1 from jsonb_array_elements_text(v->'by') k
      join privado.llaves l on l.clave = privado.clave(e->'P'->k::int->>'name') where l.llave = any(p_llaves)
  ) then raise exception 'Este sobre no te toca a ti.'; end if;
  select string_agg(e->'P'->k::int->>'name', ' y ') into quien from jsonb_array_elements_text(v->'by') k;
  select importe into imp from privado.sobres where n = p_sobre and not abierto;
  if imp is null then raise exception 'Ese sobre ya lo ha cogido otro. Elige otro.'; end if;
  perform privado.foto('sobre de ' || quien, e);
  update privado.sobres set abierto = true where n = p_sobre;
  e := jsonb_set(e, array['P', p_victima::text, 'am'], to_jsonb(imp));
  e := privado.apunta(e, format('%s %s un sobre %s', quien, case when jsonb_array_length(v->'by') > 1 then 'abren' else 'abre' end,
    case when imp = 0 then 'con una partida de bolos' else 'de ' || imp || ' €' end));
  perform privado.escribe(e);
  return public.leer() || jsonb_build_object('importe', imp);
end $$;

-- Rehace los sobres ya creados, solo si no se ha abierto ninguno.
do $x$ declare e jsonb; begin
  select estado into e from public.torneo where id = 1 for update;
  if exists (select 1 from privado.sobres where abierto) then raise exception 'Ya hay sobres abiertos'; end if;
  perform privado.escribe(privado.cierra(privado.avanza(e)));
end $x$;
commit;
select estado->'quedan' as quedan, jsonb_array_length(estado->'env') as sobres, estado->'lv' as lv, estado->'run' as run,
  has_function_privilege('anon', 'public.abrir_sobre(int,int,text[])', 'execute') as anon_abre,
  has_function_privilege('anon', 'privado.importes(int,int)', 'execute') as anon_importes from public.torneo;
