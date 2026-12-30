-- Sobres: la mitad de 1 €, uno de 80, dos de 25 y el resto de 5. Igual que envelopes() en app.js. El bote no influye.
create or replace function privado.importes(bote int, n int) returns int[] language plpgsql volatile set search_path = '' as $$
declare unos int := n / 2; arriba int[];
begin
  if n < 1 then return '{}'; end if;
  arriba := ('{80,25,25}'::int[])[1:least(3, n - unos)];
  return arriba || array_fill(5, array[n - unos - cardinality(arriba)]) || array_fill(1, array[unos]);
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
  select coalesce(sum(x), 0) into bote from unnest(privado.importes(0, quedan)) x;
  select count(*), coalesce(sum(importe), 0) into hay, suma from privado.sobres;
  if hay <> quedan or suma <> bote then
    delete from privado.sobres where true;
    insert into privado.sobres (n, importe)
      select row_number() over (order by gen_random_uuid()) - 1, x from unnest(privado.importes(bote, quedan)) x;
  end if;
  return e;
end $$;

