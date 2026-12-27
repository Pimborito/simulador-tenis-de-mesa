// Junta la prueba en una carpeta que se abre sola, sin el resto del repo. Uso: node armar.mjs <carpeta de salida>
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const aca = new URL('.', import.meta.url).pathname; const salida = process.argv[2]; if (!salida) throw new Error('Falta la carpeta de salida');
rmSync(salida, { recursive: true, force: true }); mkdirSync(salida, { recursive: true });
execFileSync('npx', ['-y', 'esbuild@0.25.0', 'js/principal.js', 'estilos.css', '--bundle', '--minify', '--format=esm', `--outdir=${salida}`, '--external:imagenes/*', '--loader:.woff=dataurl', '--loader:.woff2=dataurl', '--log-level=warning'], { cwd: aca, stdio: 'inherit' });
for (const que of ['imagenes', 'sonidos']) cpSync(`${aca}${que}`, `${salida}/${que}`, { recursive: true, filter: (f) => !f.endsWith('.md') });
cpSync(`${aca}index.html`, `${salida}/index.html`);
