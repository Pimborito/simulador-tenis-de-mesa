// Junta la prueba en una carpeta que se abre sola, sin el resto del repo. Uso: node armar.mjs <carpeta de salida>
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { GRUPOS } from '../sonidos-del-partido/js/indice.js';

const aca = new URL('.', import.meta.url).pathname; const salida = process.argv[2]; if (!salida) throw new Error('Falta la carpeta de salida');
rmSync(salida, { recursive: true, force: true }); mkdirSync(salida, { recursive: true });
execFileSync('npx', ['-y', 'esbuild@0.25.0', 'js/principal.js', 'estilos.css', '--bundle', '--minify', '--format=esm', `--outdir=${salida}`, '--external:imagenes/*', '--loader:.woff=dataurl', '--loader:.woff2=dataurl', '--log-level=warning'], { cwd: aca, stdio: 'inherit' });
cpSync(`${aca}imagenes`, `${salida}/imagenes`, { recursive: true });
for (const { opciones } of Object.values(GRUPOS)) if (opciones.length === 1) cpSync(`${aca}../sonidos-del-partido/sonidos/${opciones[0].archivo}`, `${salida}/sonidos/${opciones[0].archivo}`); // los ya elegidos
cpSync(`${aca}index.html`, `${salida}/index.html`);
