# Cómo se publica el juego

En el repo se trabaja con los archivos sueltos. Al subir un cambio a `main`, `.github/workflows/publicar.yml` arma una copia en `_sitio/` y publica esa.

| Archivo | Qué hace |
| --- | --- |
| `armar.mjs` | Copia lo que se publica (`api`, `data`, `engine`, `guardado`, `interfaz`, `interfazCruda`), junta cada trabajador con lo que importa en un archivo y escribe la lista con la huella de cada archivo. El registro y las pruebas no se publican. |
| `guardia.js` | Guarda los archivos en el equipo (service worker). Al abrir una página pregunta la versión: si es otra, baja solo lo que cambió. Sin internet, abre con lo guardado. |
| `registrar.js` | Pone en marcha la guardia. `armar.mjs` lo agrega a cada página: en `interfaz/` no hay que tocar nada. |
| `probar.mjs` | La prueba en un navegador: errores, cantidad de pedidos, sin internet y versión nueva. |

- La página del juego (`JUEGO` en `armar.mjs`, hoy `interfaz/prototipos/juego-01`) se guarda entera: sus archivos y las carpetas de las pantallas que importa. Las demás páginas guardan lo que se abre. **Si el juego cambia de carpeta, se cambia ahí.**
- Un trabajador se encuentra solo si se llama `trabajador.js` o si se abre con `new Worker(new URL('...', import.meta.url))`. Adentro, `import.meta.url` sigue dando la dirección del archivo original.
- Probar en la PC: `npm install --no-save esbuild playwright`, `npx playwright install chromium` y `node publicacion/probar.mjs`.
