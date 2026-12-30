---
name: subir-version
description: Usar al terminar un cambio del simulador (motor, datos, guardado o API) para probarlo, subir la versión, actualizar el registro y publicar con commit y push.
---

# Subir una versión del simulador

Procedimiento de cada versión. Antes de empezar, el cambio ya tiene que estar explicado al usuario y aprobado (regla del proyecto: nada se implementa sin aprobación). Todo en español.

## 1. Antes de tocar nada
- `git pull --rebase`. Leer **todos** los "Pedidos al motor" pendientes de `registro/cambios-interfaz-claude.md` (es del chat de interfaz, no se edita), también los viejos: resolverlos o decir en la respuesta final cuáles quedan y por qué. Ninguno se deja sin mencionar.
- Leer `registro/01-estado-actual.md`, `05-decisiones.md` y `07-pendientes.md`; antes de proponer algo, `06-descartado.md`.

## 2. Pruebas (siempre en este orden)

**Primero la prueba corta** (Román, 29/12/2026): `node --check`, la revisión de lo que se tocó y, si toca partidos o el mundo, la calibración; más `api-contrato` o `guardado` si cambió la API o el guardado. **Solo si la corta deja dudas** se hace una más larga, diciéndole cuál es la duda. Lo que simula años (`carreras`, `vidas`, las revisiones con años, `vidasSeguidas`) no se corre en el medio: se junta para la prueba larga. La lista que sigue dice cómo se corre cada una, no que haya que correrlas todas.

1. `node --check` de cada archivo tocado. **Y que el juego arme**, siempre, porque la interfaz usa funciones del motor: `npm install --no-save esbuild && node publicacion/armar.mjs prueba && rm -rf _sitio`. Si falla, no se sube.
2. Calibración: `node pruebas/calibracion.js 1000 > /tmp/cal_nueva.txt; diff /tmp/cal_base.txt /tmp/cal_nueva.txt`. Tiene que dar **IDENTICA** si el cambio no toca el mundo (motor rápido). Si `/tmp/cal_base.txt` no existe, generarla desde el commit anterior al cambio: `git worktree add /tmp/base <commit>` y correr ahí la calibración. Una diferencia solo es válida si el cambio la buscaba, y se anota en el registro.
3. Las revisiones de `pruebas/revisiones/` que toquen lo cambiado (cada archivo dice al principio qué mira y qué tiene que dar: líneas `ok`/`MAL` y `errores 0`). Si se toca el motor de partido: `golpes-ampliados`, `posicion`, `punto-detallado`, `partido-por-pasos`, `familias-y-errores`, `ia-lectura`, `recuerdo`. Si se toca la API: `api-contrato` (falla si `api/LEEME.md` está desactualizado), `api-pantallas`, `api-en-vivo`, `api-guardado`, `api-guardado-en-vivo`. Si se toca el guardado: `guardado`.
4. `node pruebas/carreras.js 3 7` (~1,5 min) y, si se tocó la carrera o algo que se acumula, `node pruebas/vidas.js 3` (~3-5 min). Comparar la velocidad por semana con la versión anterior (tabla de `registro/09-versiones.md`).
5. **Límite:** el tope de una llamada es de 10 minutos. Lo que tarde más (`vidasSeguidas`, carrera larga) va a GitHub Actions (`.github/workflows/`), nunca desde la sesión. Se necesita cuando se toca algo que se acumula con los años (economía, mundo, clubes, retiro y renacer, guardado). Si hace falta, decirle al usuario y ofrecer lanzarla; no lanzar nada por cuenta propia.
6. **Antes de proponer una prueba larga** (no después de que el usuario lo pida; pasó dos veces, el 21/12 y el 23/12/2026):
   - Buscar con qué versión fue la última y listar todo lo que se acumula con los años y se sumó desde entonces, más los pendientes que esperan una prueba larga.
   - Mirar punto por punto si `pruebas/seguimientoDeVidas.js` lo imprime. Lo que falte se agrega antes de proponerla.
   - Correrla corta (`node pruebas/vidasSeguidas.js 1 7 fundar 59`) y leer lo que sale. Si aparece un problema, contarlo y decir si conviene arreglarlo antes, con el motivo.
   - Recién ahí proponerla, diciendo qué va a mostrar, qué no puede mostrar y qué se decide con cada dato.
   - Una versión que suma algo que se acumula con los años agrega su medición a `seguimientoDeVidas.js` en esa misma versión.
7. Si una prueba da `MAL`: no aflojar la tolerancia; ver `afinar-balance`.

## 3. Versión y documentación
- Subir `version` en `package.json`. Si cambia la forma de la partida: subir `VERSION_PARTIDA` en `engine/carrera/partida.js` y sumar el paso en `guardado/migraciones.js` (con su prueba en `pruebas/revisiones/guardado.js`).
- Si cambia la API: `api/LEEME.md` (y `api/MAPA.md` si hace falta) y `registro/13-animaciones-del-punto.md` si hay datos nuevos para animar.
- Si la estructura cambia: el punto que corresponda de `CLAUDE.md`.
- Registro (carpeta `registro/`, es de Claude, va en el mismo commit que el código):
  - `01-estado-actual.md`: Etapa (versión), "Último paso hecho (fecha): vX… Antes: vY…" y una entrada nueva arriba en "Últimos cambios".
  - `09-versiones.md`: fila nueva arriba de la última.
  - `05-decisiones.md`: fila nueva arriba de todo (3 columnas: `| fecha | decisión | Vigente |`).
  - `07-pendientes.md`: tildar lo hecho con una línea de cómo se resolvió y sumar lo siguiente.
  - `04-mundo-real.md` solo si hay datos reales nuevos (nunca nombres de jugadores reales).
- El Doc de Claude viejo ya no se actualiza.

## 4. Commit y push
- Commit en español con lo que cambió y lo que dieron las pruebas, con `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -F -` y las líneas finales `Co-Authored-By` y `Claude-Session` que indique la sesión.
- `git pull --rebase` otra vez, y `git -c push.negotiate=true push`. Nunca `--force`; conflictos: conservar los dos trabajos.

## 5. Respuesta final (corta, para celular)
Qué quedó hecho y qué dieron las pruebas, los pedidos pendientes del chat de interfaz (todos, con su estado), y la pregunta de lo que sigue en un párrafo propio al final.
