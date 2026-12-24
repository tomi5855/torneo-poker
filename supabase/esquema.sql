-- Base de datos del torneo. Se pega entera en Supabase: SQL Editor > New query > Run.
-- Es repetible: volver a ejecutarla no borra el torneo.
--
-- Idea general:
--   · public.torneo      una sola fila con lo que puede ver todo el mundo (jsonb + número de versión).
--   · privado.*          lo que nadie puede leer desde la web: importes de los sobres, llaves, historial.
--   · public.funciones   la única forma de cambiar algo. Cada una comprueba quién llama.

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table if not exists public.torneo (
  id int primary key check (id = 1),
  version bigint not null default 0,
  estado jsonb not null
);
create table if not exists privado.organizadores (user_id uuid primary key);
create table if not exists privado.llaves (clave text primary key, llave text not null);
create table if not exists privado.sobres (n int primary key, importe int not null, abierto boolean not null default false);
create table if not exists privado.ajustes (clave text primary key, valor jsonb not null);
create table if not exists privado.historial (
  id bigserial primary key,
  creado timestamptz not null default clock_timestamp(),
  que text not null,
  estado jsonb not null,
  sobres jsonb not null
);

create or replace function privado.vacio() returns jsonb language sql immutable set search_path = '' as $$
  select '{"P":[],"pre":[],"ent":0,"lv":0,"sec":900,"run":false,"end":0,"closed":false,"env":[],"quedan":[],"cnt":false,"first":false,"pact":null,"dr":0,"log":[]}'::jsonb
$$;
insert into public.torneo values (1, 0, privado.vacio()) on conflict do nothing;

alter table public.torneo enable row level security;
drop policy if exists "todos miran" on public.torneo;
create policy "todos miran" on public.torneo for select to anon, authenticated using (true);
revoke all on public.torneo from anon, authenticated;
grant select on public.torneo to anon, authenticated;
do $$ begin
  alter publication supabase_realtime add table public.torneo;
exception when duplicate_object then null; end $$;

-- ───────── Piezas internas ─────────

create or replace function privado.ahora() returns bigint language sql volatile set search_path = '' as $$
  select (extract(epoch from clock_timestamp()) * 1000)::bigint
$$;

create or replace function privado.clave(t text) returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(normalize(t, NFD), '[\u0300-\u036f]', '', 'g'))
$$;

create or replace function privado.es_org() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.organizadores where user_id = (select auth.uid()))
$$;

create or replace function privado.apunta(e jsonb, t text) returns jsonb language sql volatile set search_path = '' as $$
  select jsonb_set(e, '{log}', (
    select coalesce(jsonb_agg(x order by o), '[]') from (
      select jsonb_build_array(to_char(clock_timestamp() at time zone 'Europe/Madrid', 'FMHH24:MI'), t) x, 0::bigint o
      union all
      select value, ordinality from jsonb_array_elements(e->'log') with ordinality where ordinality < 80
    ) q))
$$;

-- Lo que se enseña de los sobres: el importe, solo si está abierto. Y los que quedan, ordenados (sin decir cuál es cuál).
create or replace function privado.con_sobres(e jsonb) returns jsonb language sql volatile set search_path = '' as $$
  select e || jsonb_build_object(
    'env', coalesce((select jsonb_agg(case when abierto or jsonb_typeof(e->'pact') = 'object'
              then jsonb_build_object('o', 1, 'a', importe) else '{"o":0}'::jsonb end order by n) from privado.sobres), '[]'),
    'quedan', coalesce((select jsonb_agg(importe order by importe desc) from privado.sobres where not abierto), '[]'))
$$;

-- Reparte el dinero: uno grande, uno mediano, dos buenos y el resto pequeños, en múltiplos de 5.
create or replace function privado.importes(bote int, n int) returns int[] language plpgsql volatile set search_path = '' as $$
declare arriba int[] := '{}'; m int; resto int; base int; extra int;
begin
  if n < 1 then return '{}'; end if;
  if n > 5 then
    select array_agg((round(bote * v::numeric / 5) * 5)::int order by o) into arriba
      from privado.ajustes, jsonb_array_elements_text(valor->'sobres') with ordinality x(v, o) where clave = 'secretos';
    if arriba is null then raise exception 'Faltan los ajustes secretos'; end if;
  end if;
  m := n - cardinality(arriba);
  if cardinality(arriba) > 0 then
    arriba[1] := arriba[1] - greatest(0, 5 * m - (bote - (select sum(x) from unnest(arriba) x)));
  end if;
  resto := bote - coalesce((select sum(x) from unnest(arriba) x), 0);
  base := resto / m / 5 * 5;
  extra := (resto - base * m) / 5;
  return arriba || array(select base + case when i <= extra then 5 else 0 end from generate_series(1, m) i);
end $$;

-- Cierra las recompras al llegar al descanso y crea los sobres. Mientras no se abra ninguno, los rehace si cambian las cuentas
-- (por ejemplo, la última mano antes de las 20:15 acaba en recompra ya en el descanso).
create or replace function privado.cierra(e jsonb) returns jsonb language plpgsql volatile set search_path = '' as $$
declare quedan int; bote int; hay int; suma int;
begin
  if not (e->>'closed')::boolean then
    if (e->>'lv')::int < 4 or jsonb_array_length(e->'P') = 0 then
      delete from privado.sobres where true;
      return e;
    end if;
    e := privado.apunta(e || '{"closed":true}', format('Cierran las recompras con %s entradas', e->>'ent'));
  end if;
  if exists (select 1 from privado.sobres where abierto) or jsonb_typeof(e->'pact') = 'object' then return e; end if;
  select count(*) - 1 into quedan from jsonb_array_elements(e->'P') p
    where (p->>'pos')::int = 0 or jsonb_typeof(p->'by') = 'array';
  bote := (e->>'ent')::int * 10;
  select count(*), coalesce(sum(importe), 0) into hay, suma from privado.sobres;
  if hay <> quedan or suma <> bote then
    delete from privado.sobres where true;
    insert into privado.sobres (n, importe)
      select row_number() over (order by gen_random_uuid()) - 1, x from unnest(privado.importes(bote, quedan)) x;
  end if;
  return e;
end $$;

-- Avanza los niveles que hayan vencido, con la hora del servidor.
create or replace function privado.avanza(e jsonb) returns jsonb language plpgsql volatile set search_path = '' as $$
declare lv int := (e->>'lv')::int; fin bigint := (e->>'end')::bigint; t bigint := privado.ahora();
  ciegas text[] := '{100 / 200,200 / 400,300 / 600,400 / 800,descanso,500 / 1.000,1.000 / 2.000,1.500 / 3.000,2.000 / 4.000,3.000 / 6.000,4.000 / 8.000,5.000 / 10.000,8.000 / 16.000,10.000 / 20.000,15.000 / 30.000,20.000 / 40.000}';
begin
  while (e->>'run')::boolean and fin <= t and lv < 15 loop
    lv := lv + 1; fin := fin + 900000;
    e := e || jsonb_build_object('lv', lv, 'end', fin, 'sec', 900);
    e := privado.apunta(e, case when lv = 4 then 'Empieza el descanso' else 'Ciegas ' || ciegas[lv + 1] end);
    e := privado.cierra(e);
  end loop;
  return e;
end $$;

create or replace function privado.foto(q text, e jsonb) returns void language sql volatile set search_path = '' as $$
  insert into privado.historial (que, estado, sobres)
    select coalesce(nullif(left(q, 80), ''), 'cambio'), e, coalesce((select jsonb_agg(to_jsonb(s)) from privado.sobres s), '[]');
  delete from privado.historial where id <= (select max(id) - 150 from privado.historial);
$$;

create or replace function privado.escribe(e jsonb) returns void language sql volatile set search_path = '' as $$
  update public.torneo set estado = privado.con_sobres(e), version = version + 1 where id = 1
$$;

-- ───────── Lo que puede llamar cualquiera ─────────

create or replace function public.leer() returns jsonb language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'version', version, 'estado', estado, 'ahora', privado.ahora(), 'org', privado.es_org(),
    'secretos', (select valor - 'desde' from privado.ajustes where clave = 'secretos'
                  and (privado.es_org() or now() >= (valor->>'desde')::timestamptz)),
    'deshacer', case when privado.es_org() then (select que from privado.historial order by id desc limit 1) end)
  from public.torneo where id = 1
$$;

-- El primero que ve el reloj a cero avisa; el servidor decide si toca.
create or replace function public.al_dia() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb; n jsonb;
begin
  select estado into e from public.torneo where id = 1 for update;
  n := privado.avanza(e);
  if n <> e then perform privado.escribe(n); end if;
  return public.leer();
end $$;

create or replace function public.apuntarse(p_nombre text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb; nom text := regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'); ll text := gen_random_uuid()::text;
begin
  select estado into e from public.torneo where id = 1 for update;
  e := privado.avanza(e);
  if nom = '' or length(nom) > 14 then raise exception 'Escribe un nombre de 14 letras como mucho.'; end if;
  if (e->>'closed')::boolean then raise exception 'Las inscripciones ya están cerradas.'; end if;
  if jsonb_array_length(e->'pre') >= 30 then raise exception 'Ya no quedan plazas.'; end if;
  if exists (select 1 from jsonb_array_elements(e->'pre') p where privado.clave(p->>'n') = privado.clave(nom)) then
    raise exception 'Ya hay alguien con ese nombre. Añade la inicial del apellido.';
  end if;
  insert into privado.llaves values (privado.clave(nom), ll) on conflict (clave) do update set llave = excluded.llave;
  perform privado.escribe(jsonb_set(e, '{pre}', (e->'pre') || jsonb_build_object('n', nom, 'paid', false, 'w', true)));
  return public.leer() || jsonb_build_object('llave', ll, 'nombre', nom);
end $$;

-- Abre un sobre quien eliminó a ese jugador (con la llave de su móvil) o un organizador en su nombre.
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
  e := privado.apunta(e, format('%s %s un sobre de %s €', quien, case when jsonb_array_length(v->'by') > 1 then 'abren' else 'abre' end, imp));
  perform privado.escribe(e);
  return public.leer() || jsonb_build_object('importe', imp);
end $$;

-- ───────── Solo organizadores ─────────

create or replace function public.guardar(p_version bigint, p_estado jsonb, p_que text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb; n jsonb; ver bigint;
begin
  if not privado.es_org() then raise exception 'Solo para organizadores.'; end if;
  select estado, version into e, ver from public.torneo where id = 1 for update;
  n := privado.avanza(e);
  if n <> e then perform privado.escribe(n); return public.leer() || '{"conflicto":true}'; end if;
  if ver <> p_version then return public.leer() || '{"conflicto":true}'; end if;
  if not (p_estado ?& array['P','pre','ent','lv','sec','run','end','closed','log','pact']) or length(p_estado::text) > 200000 then
    raise exception 'Datos no válidos.';
  end if;
  perform privado.foto(p_que, e);
  perform privado.escribe(privado.cierra(privado.avanza(p_estado)));
  return public.leer();
end $$;

create or replace function public.deshacer() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb; h privado.historial; n jsonb; reloj text[] := '{lv,sec,run,end,closed}';
begin
  if not privado.es_org() then raise exception 'Solo para organizadores.'; end if;
  select estado into e from public.torneo where id = 1 for update;
  e := privado.avanza(e);
  select * into h from privado.historial order by id desc limit 1;
  if h.id is null then raise exception 'No hay nada que deshacer.'; end if;
  n := h.estado;
  if h.que like 'reloj%' or not (e->>'run')::boolean then
    -- Se vuelve al reloj de entonces, en pausa.
    if (n->>'run')::boolean then
      n := n || jsonb_build_object('run', false, 'sec', greatest(0, least(900,
        ceil(((n->>'end')::bigint - extract(epoch from h.creado) * 1000) / 1000)::int)));
    end if;
  else
    -- El reloj sigue: deshacer una eliminación no para la partida.
    n := n || (select jsonb_object_agg(k, e->k) from unnest(reloj) k);
  end if;
  -- Quien se haya apuntado solo desde entonces no se pierde.
  n := jsonb_set(n, '{pre}', (n->'pre') || coalesce((
    select jsonb_agg(p || '{"paid":false}') from jsonb_array_elements(e->'pre') p
      where p ? 'w' and not exists (select 1 from jsonb_array_elements(n->'pre') q where privado.clave(q->>'n') = privado.clave(p->>'n'))
        and not exists (select 1 from jsonb_array_elements(h.estado->'pre') q where q = p)), '[]'));
  delete from privado.sobres where true;
  insert into privado.sobres select (s->>'n')::int, (s->>'importe')::int, (s->>'abierto')::boolean from jsonb_array_elements(h.sobres) s;
  -- Los cerrados se vuelven a barajar, por si alguien llegó a ver uno.
  update privado.sobres s set importe = b.importe from
    (select x.n, row_number() over (order by x.n) r from privado.sobres x where not x.abierto) a
    join (select importe, row_number() over (order by gen_random_uuid()) r from privado.sobres where not abierto) b using (r)
    where s.n = a.n;
  delete from privado.historial where id = h.id;
  perform privado.escribe(privado.cierra(n));
  return public.leer() || jsonb_build_object('hecho', h.que);
end $$;

-- Para los ensayos: borra la partida y los jugadores de prueba; conserva a los inscritos de verdad.
create or replace function public.reiniciar() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e jsonb;
begin
  if not privado.es_org() then raise exception 'Solo para organizadores.'; end if;
  select estado into e from public.torneo where id = 1 for update;
  perform privado.foto('reloj: reinicio', e);
  delete from privado.sobres where true;
  perform privado.escribe(privado.vacio() || jsonb_build_object('pre', coalesce(
    (select jsonb_agg(p order by o) from jsonb_array_elements(e->'pre') with ordinality x(p, o) where not p ? 'x'), '[]')));
  return public.leer();
end $$;

-- ───────── Permisos ─────────
revoke all on all functions in schema privado from public, anon, authenticated;
revoke all on all tables in schema privado from public, anon, authenticated;
revoke all on function public.leer(), public.al_dia(), public.apuntarse(text), public.abrir_sobre(int, int, text[]),
  public.guardar(bigint, jsonb, text), public.deshacer(), public.reiniciar() from public, anon, authenticated;
grant execute on function public.leer(), public.al_dia(), public.apuntarse(text), public.abrir_sobre(int, int, text[]) to anon, authenticated;
grant execute on function public.guardar(bigint, jsonb, text), public.deshacer(), public.reiniciar() to authenticated;
