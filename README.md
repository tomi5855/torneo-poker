# Torneo de póker

Web del torneo del miércoles 30 de diciembre de 2026: inscripción, reloj, sorteo de mesas, eliminaciones y sobres sorpresa.
HTML, CSS y JavaScript sin framework ni compilación, con Supabase detrás.

## Probarla en tu ordenador

```
npm install
npm run local
```

Abre http://localhost:4173. No necesita Supabase: lleva una base de datos de prueba en memoria, que se borra al parar.
Para entrar como organizador: botón del pie de página, `org@prueba.test` / `prueba`.
Con `http://localhost:4173/?ensayo#mando` salen los botones para rellenar jugadores y reiniciar.
Para ver a la vez a un jugador, abre también http://127.0.0.1:4173 (el navegador la trata como otro móvil).

`npm test` juega torneos de 2 a 30 personas contra la base de datos y comprueba permisos, sobres y cuentas.

## Qué hay

| Fichero | Qué es |
|---|---|
| `web/index.html`, `web/estilos.css` | Textos, estructura y aspecto |
| `web/app.js` | Pantallas, reglas del torneo y conexión con los datos |
| `web/reglas.js` | Textos de las reglas y qué mano gana |
| `web/config.js` | Dirección y clave pública de Supabase |
| `web/supabase.js` | Librería oficial de Supabase, sin tocar |
| `supabase/esquema.sql` | Tablas, permisos y funciones del servidor |
| `pruebas/` | Servidor local y prueba automática |

## Cómo funciona

- Todo lo público está en una fila de `torneo` (JSON y número de versión). Todos los móviles la escuchan.
- Los organizadores cambian `S` en su navegador y `guardar()` lo sube. Si otro ha cambiado algo antes, se rechaza y se repite.
- Los importes de los sobres cerrados están en una tabla privada: no llegan nunca al navegador. Los abre `abrir_sobre()`.
- Cada jugador recibe una llave al apuntarse, guardada en su móvil. Si cambia de móvil, le abre el sobre un organizador.
- El reloj guarda la hora a la que acaba el nivel, con la hora del servidor. No depende de que nadie tenga la web abierta.
- El reparto de premios y sobres es sorpresa hasta el 28: está en un fichero que no se sube (`supabase/secretos.sql`).

## Cambios

La web es https://worldpokerseriesvalencia.vercel.app. Lo que entra en `main` lo publica Vercel solo, en segundos.
Pasa `npm test` antes de subir: Vercel no espera a las pruebas. Durante el torneo, mejor no subir nada.
La dirección antigua (tomi5855.github.io/torneo-poker) solo redirige a la nueva.
Si tocas `esquema.sql`, hay que volver a ejecutarlo en Supabase. El repositorio es público: ninguna clave secreta va aquí.
