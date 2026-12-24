// Servidor local: sirve la web e imita a Supabase con una base de datos de verdad en memoria (PGlite).
// npm run local → http://localhost:4173 · organizador de prueba: org@prueba.test / prueba
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const raiz = new URL('..', import.meta.url);
export const ORG = '00000000-0000-0000-0000-000000000001';

export async function base() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create publication supabase_realtime;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.uid', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;`);
  const esquema = await readFile(new URL('supabase/esquema.sql', raiz), 'utf8');
  await db.exec(esquema); await db.exec(esquema); // dos veces: tiene que ser repetible
  await db.exec(`insert into privado.organizadores values ('${ORG}');
    insert into privado.ajustes values ('secretos', '{"desde":"2026-12-28T00:00:00+01:00","premios":[[27,[50,30,20]],[999,[40,30,20,10]]],"sobres":[0.3,0.15,0.08,0.08]}')`);
  // Si está el fichero con el reparto real, se usa ese.
  try { await db.exec(await readFile(new URL('supabase/secretos.sql', raiz), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  return db;
}
export const llama = (db, fn, args = {}, uid = '') => db.transaction(async t => {
  await t.query(`select set_config('prueba.uid', $1, true)`, [uid]);
  await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
  const k = Object.keys(args), v = Object.values(args).map((x, i) => k[i] === 'p_estado' ? JSON.stringify(x) : x);
  return (await t.query(`select public.${fn}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')}) r`, v)).rows[0].r;
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const db = await base(), puerto = +process.env.PORT || 4173, tipos = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg' };
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  http.createServer(async (q, s) => {
    const u = new URL(q.url, 'http://x'), json = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
    let cuerpo = ''; for await (const c of q) cuerpo += c;
    try {
      if (u.pathname === '/config.js') { s.writeHead(200, { 'content-type': tipos.js }); return s.end(`window.CONFIG={url:location.origin,clave:'local',cada:1000}`); }
      if (u.pathname === '/auth/v1/token') {
        const c = JSON.parse(cuerpo); if (c.email !== 'org@prueba.test' || c.password !== 'prueba') return json(400, { msg: 'Invalid login credentials' });
        const exp = Math.floor(Date.now() / 1000) + 86400, user = { id: ORG, aud: 'authenticated', email: c.email };
        return json(200, { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ORG, exp })}.${b64('x')}`, token_type: 'bearer', expires_in: 86400, expires_at: exp, refresh_token: 'r', user });
      }
      if (u.pathname.startsWith('/auth/')) return json(200, {});
      const fn = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
      if (fn) {
        let uid = ''; try { uid = JSON.parse(Buffer.from(q.headers.authorization.split('.')[1], 'base64url')).sub || ''; } catch {}
        try { return json(200, await llama(db, fn, cuerpo ? JSON.parse(cuerpo) : {}, uid)); } catch (e) { return json(400, { message: e.message }); }
      }
      const f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1); if (!/^[\w-]+\.\w+$/.test(f)) return json(404, {});
      const d = await readFile(new URL('web/' + f, raiz)); s.writeHead(200, { 'content-type': tipos[f.split('.').pop()] }); s.end(d);
    } catch { json(404, {}); }
  }).listen(puerto, '127.0.0.1', () => console.log('http://localhost:' + puerto));
}
