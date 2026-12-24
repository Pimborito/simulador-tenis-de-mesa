// Guarda en el equipo lo publicado (service worker). Cada archivo se guarda con su huella: el que no cambió sale del equipo y el que cambió se baja, así
// nunca se mezcla ni se muestra uno viejo. Al abrir una página se pregunta la versión; sin internet vale la última que se guardó.
// Lo que no está en la lista (`archivos.json`, ver armar.mjs) pasa de largo.

const RAIZ = new URL('./', self.location.href).href;
const DEPOSITO = 'una-vida-de-mesa';
const LISTA = `${RAIZ}archivos.json`;
const ESPERA = 4000; // si en este tiempo no contesta qué versión hay, se abre con la guardada
const A_LA_VEZ = 6;

let lista = null; // { version, archivos: { ruta: huella }, juego: [rutas] }
const abrir = () => caches.open(DEPOSITO);
const pedir = async (url, opciones) => { const r = await fetch(url, { cache: 'no-store', ...opciones }); if (!r.ok) throw new Error(`${r.status} en ${url}`); return r; };
const guardado = async () => (lista ??= await (await (await abrir()).match(LISTA))?.json() ?? null);

/** Se pone al día con lo publicado. Sin internet, queda la lista guardada. */
async function ponerseAlDia() {
  await guardado();
  try {
    const { version } = await (await pedir(`${RAIZ}version.json?t=${Date.now()}`, { signal: AbortSignal.timeout(ESPERA) })).json();
    if (lista?.version === version) return;
    const nueva = await (await pedir(`${LISTA}?v=${version}`)).json();
    const deposito = await abrir();
    await deposito.put(LISTA, new Response(JSON.stringify(nueva)));
    lista = nueva;
    const valen = new Set(Object.keys(nueva.archivos).map((ruta) => conHuella(ruta)).concat(LISTA));
    for (const pedido of await deposito.keys()) if (!valen.has(pedido.url)) await deposito.delete(pedido);
  } catch { /* sin internet, o a medio publicar: se sigue con lo que hay */ }
}

const conHuella = (ruta) => `${new URL(ruta.split('/').map(encodeURIComponent).join('/'), RAIZ).href}?v=${lista.archivos[ruta]}`;

/** La ruta en la lista de una dirección del sitio (una carpeta es su `index.html`), o null si no está. */
function rutaDe(url) {
  const { origin, pathname } = new URL(url);
  if (!`${origin}${pathname}`.startsWith(RAIZ)) return null;
  const ruta = decodeURIComponent(`${origin}${pathname}`.slice(RAIZ.length)).replace(/(^|\/)$/, '$1index.html');
  return lista?.archivos[ruta] ? ruta : null;
}

/** El archivo, del equipo o bajado y guardado. Va sin dirección propia, para que los módulos se ubiquen por la que pidieron. */
async function traer(ruta) {
  const deposito = await abrir();
  const clave = conHuella(ruta);
  const esta = await deposito.match(clave);
  if (esta) return esta;
  const bajado = await pedir(clave);
  const respuesta = new Response(await bajado.blob(), { headers: { 'content-type': bajado.headers.get('content-type') ?? 'application/octet-stream' } });
  await deposito.put(clave, respuesta.clone());
  return respuesta;
}

/** Un pedazo de un archivo (lo piden el sonido y el video). */
async function pedazo(respuesta, rango) {
  const todo = await respuesta.blob();
  const [, desde, hasta] = /bytes=(\d*)-(\d*)/.exec(rango) ?? [];
  const inicio = desde ? Number(desde) : Math.max(0, todo.size - Number(hasta || 0));
  const fin = desde && hasta ? Math.min(Number(hasta), todo.size - 1) : todo.size - 1;
  return new Response(todo.slice(inicio, fin + 1, todo.type), { status: 206, headers: { 'content-type': todo.type, 'content-range': `bytes ${inicio}-${fin}/${todo.size}`, 'accept-ranges': 'bytes' } });
}

async function contestar(pedido) {
  if (pedido.mode === 'navigate') await ponerseAlDia(); else await guardado();
  const ruta = rutaDe(pedido.url);
  // Una carpeta sin la barra final la acomoda el servidor; lo demás que no está en la lista también es suyo.
  if (!ruta) return fetch(pedido);
  try {
    const respuesta = await traer(ruta);
    const rango = pedido.headers.get('range');
    return rango ? await pedazo(respuesta, rango) : respuesta;
  } catch { return fetch(pedido); }
}

/** Guarda estas direcciones y, con `todo`, el juego entero. Lo que falla se vuelve a intentar la próxima vez que se abra. */
async function guardar({ direcciones, todo }) {
  await guardado();
  if (!lista) await ponerseAlDia();
  if (!lista) return;
  const faltan = [...new Set([...direcciones.map(rutaDe).filter(Boolean), ...(todo ? lista.juego : [])])];
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => { while (faltan.length) await traer(faltan.shift()).catch(() => {}); }));
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(ponerseAlDia().then(() => self.clients.claim())));
self.addEventListener('message', (e) => e.waitUntil(guardar(e.data)));
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && e.request.url.startsWith(RAIZ)) e.respondWith(contestar(e.request)); });
