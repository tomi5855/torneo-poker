// Comprueba contra el Supabase de verdad que los cambios llegan al instante. Apunta a «Prueba RT»: bórralo luego en Mando.
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
const c = await readFile(new URL('../web/config.js', import.meta.url), 'utf8'), [url, clave] = [...c.matchAll(/: '([^']+)'/g)].map(m => m[1]);
const sb = createClient(url, clave); let t0;
sb.channel('torneo').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'torneo' }, () => { console.log('aviso recibido en', Date.now() - t0, 'ms'); process.exit(0); })
  .subscribe(async s => { console.log(s); if (s === 'SUBSCRIBED' && !t0) { await new Promise(r => setTimeout(r, 2500)); t0 = Date.now(); const { data, error } = await sb.rpc('apuntarse', { p_nombre: 'Prueba RT' }); console.log(error?.message || 'apuntado, versión ' + data.version); } });
setTimeout(() => { console.log('sin aviso en 20 s'); process.exit(1); }, 20000);
