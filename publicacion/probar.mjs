// Prueba lo publicado en un navegador: arma el sitio, lo sirve como GitHub Pages (10 minutos de caché) y mira que todas las páginas abran sin errores, que el
// juego pida pocos archivos, que ande sin internet y que una versión nueva se vea al abrir.
// Uso: node publicacion/probar.mjs   (necesita esbuild y playwright con Chromium; PLAYWRIGHT dice dónde está si no es una dependencia).
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright').then((m) => m.default ?? m);
const RAIZ = resolve(import.meta.dirname, '..');
const SITIO = join(RAIZ, '_sitio');
const PREFIJO = '/simulador-tenis-de-mesa/';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.gz': 'application/gzip' };
const armar = (version) => execFileSync('node', [join(RAIZ, 'publicacion/armar.mjs'), version]);

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`${cond ? 'ok ' : 'MAL'} ${texto}`); };

let pedidos = [];
const servidor = createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  pedidos.push(pathname);
  const archivo = join(SITIO, decodeURIComponent(pathname.slice(PREFIJO.length)), pathname.endsWith('/') ? 'index.html' : '');
  if (!pathname.startsWith(PREFIJO) || !existsSync(archivo) || !statSync(archivo).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(readFileSync(archivo));
}).listen(0);
const base = `http://localhost:${servidor.address().port}${PREFIJO}`;
const JUEGO = `${base}interfaz/prototipos/juego-01/`;

armar('uno');
const navegador = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const contexto = await navegador.newContext({ viewport: { width: 412, height: 915 } });

/** Abre una página, espera a que se quede quieta y devuelve lo que falló y cuánto pidió. */
async function visitar(url, { quieta = 1500 } = {}) {
  const pagina = await contexto.newPage();
  const fallas = [];
  pagina.on('pageerror', (e) => fallas.push(e.message));
  pagina.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) fallas.push(`${m.text()} ${m.location().url}`); });
  pedidos = [];
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForTimeout(quieta);
  return { pagina, fallas, texto: await pagina.evaluate(() => document.body.innerText.trim()) };
}
/** Espera a que la guardia termine de guardar el juego entero. */
async function guardarTodo(pagina) {
  return pagina.evaluate(async () => {
    const { juego } = await (await fetch(new URL('archivos.json', document.querySelector('script[data-guardar-todo]').src))).json();
    for (let i = 0; i < 240; i++) {
      const cuantos = (await (await caches.open('una-vida-de-mesa')).keys()).length;
      if (cuantos > juego.length) return cuantos;
      await new Promise((r) => { setTimeout(r, 250); });
    }
    return 0;
  });
}

console.log('1. El juego');
{
  const { pagina, fallas, texto } = await visitar(JUEGO);
  const sueltos = pedidos.filter((p) => /\/(engine|data)\//.test(p));
  verificar(!fallas.length && texto.length > 20 && !/Preparando|No se pudo/.test(texto), `abre sin errores${fallas.length ? `: ${fallas[0]}` : ''}`);
  verificar(sueltos.length < 30, `el motor va junto: solo ${sueltos.length} archivos sueltos de engine y data, los que usa la pantalla`);
  verificar(await guardarTodo(pagina) > 0, 'queda guardado entero en el equipo');
  await pagina.close();
  const otra = await visitar(JUEGO);
  verificar(!otra.fallas.length && pedidos.filter((p) => !/favicon|version\.json|guardia\.js/.test(p)).length === 0, `al volver a abrirlo no baja nada (${pedidos.length} pedidos)`);
  await otra.pagina.close();
}

console.log('\n2. Sin internet');
{
  await contexto.setOffline(true);
  servidor.closeAllConnections();
  for (const pantalla of ['', '?pantalla=crear']) {
    const { pagina, fallas, texto } = await visitar(`${JUEGO}${pantalla}`, { quieta: 3000 });
    verificar(!fallas.filter((f) => !/version\.json|INTERNET|guardia/.test(f)).length && texto.length > 20 && !/No se pudo/.test(texto), `abre ${pantalla || 'la portada'}: "${texto.slice(0, 40).replace(/\s+/g, ' ')}"${fallas.length ? ` (${fallas[0].slice(0, 120)})` : ''}`);
    await pagina.close();
  }
  await contexto.setOffline(false);
}

console.log('\n3. Una versión nueva');
{
  armar('dos');
  const estilo = join(SITIO, 'interfaz/prototipos/juego-01/paso.css');
  writeFileSync(estilo, `${readFileSync(estilo, 'utf8')}\nbody { --version-de-prueba: nueva; }`);
  const lista = JSON.parse(readFileSync(join(SITIO, 'archivos.json'), 'utf8'));
  lista.archivos['interfaz/prototipos/juego-01/paso.css'] = 'otrahuella';
  writeFileSync(join(SITIO, 'archivos.json'), JSON.stringify(lista));
  const { pagina, fallas } = await visitar(JUEGO);
  const ve = await pagina.evaluate(() => getComputedStyle(document.body).getPropertyValue('--version-de-prueba').trim());
  const bajo = pedidos.filter((p) => !/favicon|version\.json|archivos\.json|guardia\.js/.test(p));
  verificar(ve === 'nueva' && !fallas.length, 'se ve apenas se abre, sin recargar');
  verificar(bajo.length === 1, `y solo baja lo que cambió (${bajo.map((p) => p.split('/').at(-1)).join(', ')})`);
  await pagina.close();
}

console.log('\n4. Las demás páginas');
{
  armar('tres');
  const paginas = readdirSync(SITIO, { recursive: true }).filter((a) => a.endsWith('index.html') && !a.includes('juego-01'));
  for (const a of paginas) {
    const { pagina, fallas } = await visitar(`${base}${a.replace('index.html', '')}`, { quieta: 2500 });
    verificar(!fallas.length, `${a}${fallas.length ? `: ${fallas[0].slice(0, 200)}` : ''}`);
    await pagina.close();
  }
}

await navegador.close();
servidor.close();
console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
