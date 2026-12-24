// Arma en `_sitio/` lo que se publica en GitHub Pages. El repo no cambia: se trabaja con los archivos sueltos y acá sale una copia con
//  - cada trabajador (los `trabajador.js` y los que se abren con `new Worker(new URL(...))`) junto con todo lo que importa, en un solo archivo;
//  - la lista de archivos con su huella (`archivos.json`) y la versión (`version.json`), que es lo que usa `guardia.js` para guardar el juego en el equipo;
//  - en cada página, la línea que carga `registrar.js`.
// Uso: node publicacion/armar.mjs [versión]   (necesita esbuild: npm install --no-save esbuild). Lo corre .github/workflows/publicar.yml.

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { build } from 'esbuild';

const RAIZ = resolve(import.meta.dirname, '..');
const SITIO = join(RAIZ, '_sitio');
const CARPETAS = ['api', 'data', 'engine', 'guardado', 'interfaz', 'interfazCruda'];
const JUEGO = 'interfaz/prototipos/juego-01'; // la página del juego: lo suyo se guarda entero para abrir sin internet
const SE_ABRE = /\.(js|css|html|webp|png|jpg|svg|gz|json|woff2?|ogg|mp3|m4a|wav)$/;
const version = process.argv[2] ?? String(Date.now());

const enSitio = (archivo) => relative(SITIO, archivo).split(sep).join('/');
const archivosDe = (carpeta) => readdirSync(carpeta, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));

/** Los archivos que se abren como trabajador. */
function trabajadores(archivos) {
  const lista = new Set(archivos.filter((a) => a.endsWith(`${sep}trabajador.js`) && /onmessage|atender\(/.test(readFileSync(a, 'utf8'))));
  for (const a of archivos.filter((x) => x.endsWith('.js'))) {
    for (const [, ruta] of readFileSync(a, 'utf8').matchAll(/new Worker\(\s*new URL\('([^']+)',\s*import\.meta\.url\)/g)) lista.add(resolve(dirname(a), ruta));
  }
  // `comun/trabajador.js` y los parecidos los importan otros trabajadores: no se abren solos, así que quedan como están.
  const importados = new Set([...lista].flatMap((a) => [...readFileSync(a, 'utf8').matchAll(/from '(\.[^']+)'/g)].map(([, ruta]) => resolve(dirname(a), ruta))));
  return [...lista].filter((a) => existsSync(a) && !importados.has(a));
}

/** Al juntar, `import.meta.url` pasa a ser la del archivo junto: en los de adentro se escribe la que tenían. */
const conSuDireccion = (entrada) => ({
  name: 'con-su-direccion',
  setup(armado) {
    armado.onLoad({ filter: /\.js$/ }, ({ path }) => {
      const contents = readFileSync(path, 'utf8');
      if (path === entrada || !contents.includes('import.meta.url')) return { contents, loader: 'js' };
      const desde = relative(dirname(entrada), path).split(sep).join('/');
      return { contents: contents.replaceAll('import.meta.url', `new URL(${JSON.stringify(desde)}, import.meta.url).href`), loader: 'js' };
    });
  },
});

/** Los archivos que importa una entrada, sin escribir nada. */
async function loQueImporta(entrada) {
  const { metafile } = await build({ entryPoints: [entrada], bundle: true, write: false, metafile: true, format: 'esm', target: 'es2022', logLevel: 'error', absWorkingDir: SITIO });
  return Object.keys(metafile.inputs);
}

rmSync(SITIO, { recursive: true, force: true });
mkdirSync(SITIO);
for (const c of CARPETAS) cpSync(join(RAIZ, c), join(SITIO, c), { recursive: true });
for (const a of ['guardia.js', 'registrar.js']) cpSync(join(RAIZ, 'publicacion', a), join(SITIO, a));
writeFileSync(join(SITIO, '.nojekyll'), '');

const copiados = archivosDe(SITIO);
const paraJuntar = trabajadores(copiados);

// Lo del juego: lo que importan su página y su trabajador, y todo lo que se abre de las carpetas de esas pantallas.
const delJuego = new Set((await loQueImporta(join(SITIO, JUEGO, 'principal.js'))).concat(`${JUEGO}/trabajador.js`));
const pantallas = new Set([...delJuego].filter((a) => a.startsWith('interfaz/prototipos/')).map((a) => a.split('/').slice(0, 3).join('/')));
for (const a of copiados.map(enSitio)) if (SE_ABRE.test(a) && !/\/(pruebas?|fuentes|herramientas)\//.test(a) && [...pantallas].some((p) => a.startsWith(`${p}/`))) delJuego.add(a);

// Primero se juntan todos desde los archivos sueltos y recién ahí se escriben, así ninguno parte de otro ya junto.
const juntos = await Promise.all(paraJuntar.map(async (entrada) => {
  const r = await build({ entryPoints: [entrada], bundle: true, write: false, format: 'esm', target: 'es2022', minify: true, legalComments: 'none', logLevel: 'error', plugins: [conSuDireccion(entrada)] });
  return [entrada, r.outputFiles[0].contents];
}));
for (const [entrada, contenido] of juntos) writeFileSync(entrada, contenido);

for (const pagina of archivosDe(SITIO).filter((a) => a.endsWith('.html'))) {
  const html = readFileSync(pagina, 'utf8');
  if (!html.includes('</head>')) continue;
  const ruta = relative(dirname(pagina), join(SITIO, 'registrar.js')).split(sep).join('/');
  const esElJuego = enSitio(pagina).startsWith(`${JUEGO}/`);
  writeFileSync(pagina, html.replace('</head>', `<script type="module" src="${ruta}"${esElJuego ? ' data-guardar-todo' : ''}></script>\n</head>`));
}

const archivos = {};
for (const a of archivosDe(SITIO).sort()) if (SE_ABRE.test(a)) archivos[enSitio(a)] = createHash('sha256').update(readFileSync(a)).digest('hex').slice(0, 12);
delete archivos['guardia.js']; // la actualiza el navegador
const juego = [...delJuego].filter((a) => archivos[a]).sort();
writeFileSync(join(SITIO, 'archivos.json'), JSON.stringify({ version, archivos, juego }));
writeFileSync(join(SITIO, 'version.json'), JSON.stringify({ version }));

const peso = juego.reduce((t, a) => t + readFileSync(join(SITIO, a)).length, 0);
console.log(`Versión ${version}: ${Object.keys(archivos).length} archivos. Trabajadores juntos: ${juntos.length} (${juntos.map(([a, c]) => `${enSitio(a)} ${Math.round(c.length / 1024)} KB`).join(', ')}).`);
console.log(`El juego guardado entero: ${juego.length} archivos, ${(peso / 1048576).toFixed(1)} MB.`);
