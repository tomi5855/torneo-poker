// Juega torneos enteros contra la base de datos y comprueba permisos, sobres y cuentas. npm test
import assert from 'node:assert/strict';
import { base, llama, ORG } from './servidor.js';
const falla = (p, re) => assert.rejects(p, e => (assert.match(e.message, re), true));
const suma = a => a.reduce((x, y) => x + y, 0);
// La mitad de 1 € (cuatro de ellos, bolos = 0), uno de 80, dos de 25 y el resto de 5.
const reparto = n => { const u = Math.floor(n / 2), t = [80, 25, 25].slice(0, n - u); return [...t, ...Array(n - u - t.length).fill(5), ...Array(u - Math.min(4, u)).fill(1), ...Array(Math.min(4, u)).fill(0)]; };

for (const N of [2, 5, 9, 14, 22, 30]) {
  const db = await base(), llaves = [], an = (f, a) => llama(db, f, a), org = (f, a) => llama(db, f, a, ORG);
  let d;
  const guarda = async (q, cambio) => { d = await org('leer'); const e = d.estado; cambio(e); d = await org('guardar', { p_version: d.version, p_estado: e, p_que: q }); assert(!d.conflicto, q); return d.estado; };
  for (let i = 0; i < N; i++) llaves.push((await an('apuntarse', { p_nombre: 'Jug' + i })).llave);
  await falla(an('apuntarse', { p_nombre: 'JÚG0' }), N === 30 ? /plazas/ : /ya hay alguien/i);
  if (N === 30) await falla(an('apuntarse', { p_nombre: 'Otro' }), /plazas/);
  d = await an('leer'); assert.equal(d.org, false); assert.equal(d.deshacer, null);
  if (Date.now() < Date.parse('2026-12-28T00:00+01:00')) assert.equal(d.secretos, null);
  assert((await org('leer')).secretos.premios);
  // Un curioso no puede leer lo privado ni escribir
  for (const q of ['select * from privado.sobres', 'select * from privado.llaves', 'select privado.vacio()', `update public.torneo set version = 9`, `insert into privado.organizadores values (gen_random_uuid())`])
    await falla(db.transaction(async t => { await t.exec('set local role anon'); await t.query(q); }), /permission denied/);
  for (const f of ['deshacer', 'reiniciar']) { await falla(an(f), /permission denied/); await falla(llama(db, f, {}, '00000000-0000-0000-0000-000000000009'), /organizadores/); }
  await falla(llama(db, 'guardar', { p_version: 0, p_estado: {}, p_que: '' }, '00000000-0000-0000-0000-000000000009'), /organizadores/);

  await guarda('sorteo', e => { e.pre.forEach(p => p.paid = true); e.P = e.pre.map((p, i) => ({ name: p.n, st: 20000, t: 1 + i % Math.ceil(N / 9), s: 1, o: i, pos: 0, by: null, am: null, rb: 0, paid: false })); e.ent = N; });
  // Dos organizadores a la vez: el segundo no pisa
  const v = (await org('leer')); await guarda('recompra de Jug0', e => { e.ent++; e.P[0].rb++; });
  assert((await org('guardar', { p_version: v.version, p_estado: v.estado, p_que: 'x' })).conflicto);
  // Reloj: el servidor avanza solo desde el nivel 1 al descanso y cierra las recompras
  await guarda('reloj', e => { e.run = true; e.end = Date.now() + 60000; });
  assert.equal((await an('al_dia')).estado.lv, 0);
  await db.query(`update public.torneo set estado = estado || jsonb_build_object('end', $1::bigint)`, [Date.now() - 3 * 900000 - 1000]);
  let e = (await an('al_dia')).estado; assert.equal(e.lv, 4); assert(e.closed); assert(e.end > Date.now());
  assert.equal(e.env.length, N - 1); assert.deepEqual(e.quedan, reparto(N - 1));
  assert(!JSON.stringify(e.env).includes('"a"'), 'el importe de un sobre cerrado ha salido');
  await falla(an('apuntarse', { p_nombre: 'Tarde' }), /cerradas/);
  // Última mano: una recompra en el descanso no cambia los sobres
  e = await guarda('recompra', e => { e.ent++; }); assert.deepEqual(e.quedan, reparto(N - 1));
  d = await org('deshacer'); assert.deepEqual(d.estado.quedan, reparto(N - 1)); assert(d.estado.run, 'deshacer no para el reloj');
  await guarda('reloj', e => { e.lv = 5; e.end = Date.now() + 900000; });

  const bote = suma(reparto(N - 1)); let abiertos = 0;
  for (let i = N - 1; i > 0; i--) {
    await guarda('salida', e => { e.P[i].pos = i + 1; e.P[i].by = [i - 1]; });
    const libre = (await an('leer')).estado.env.findIndex(x => !x.o);
    if (N > 2) await falla(an('abrir_sobre', { p_victima: i, p_sobre: libre, p_llaves: [llaves[i]] }), /no te toca/);
    d = await an('abrir_sobre', { p_victima: i, p_sobre: libre, p_llaves: [llaves[i - 1]] }); abiertos += d.importe;
    assert.equal(abiertos + suma(d.estado.quedan), bote);
    await falla(an('abrir_sobre', { p_victima: i, p_sobre: 0, p_llaves: [llaves[i - 1]] }), /ya está abierto/);
    if (i === N - 1 && N > 2) { // deshacer un sobre y volver a abrirlo
      d = await org('deshacer'); assert.equal(suma(d.estado.quedan), bote); assert.equal(d.estado.P[i].am, null);
      abiertos = (await org('abrir_sobre', { p_victima: i, p_sobre: libre, p_llaves: [] })).importe;
      await falla(an('abrir_sobre', { p_victima: i - 1, p_sobre: libre, p_llaves: [] }), /no existe/);
    }
  }
  assert.equal(abiertos, bote); assert.equal(d.estado.quedan.length, 0);
  // Deshacer no borra a quien se apuntó después
  await org('reiniciar'); await guarda('apuntar a mano', e => { e.pre = e.pre.slice(0, 1); e.pre.push({ n: 'Mano', paid: false }); });
  await an('apuntarse', { p_nombre: 'Nuevo' }); d = await org('deshacer');
  assert(!d.estado.pre.some(p => p.n === 'Mano')); if (N < 30) assert(d.estado.pre.some(p => p.n === 'Nuevo')); assert.equal(d.estado.P.length, 0);
  console.log('✓', N, 'jugadores, sobres', bote, '€ cuadrados');
  await db.close();
}
