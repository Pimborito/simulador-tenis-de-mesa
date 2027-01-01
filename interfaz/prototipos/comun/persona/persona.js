// La persona del juego: se arma con piezas sacadas en Blender (cuerpo, cabeza, pelo de atrás y de adelante, anteojos) y acá se les ponen los colores. La usan todas las pantallas que la muestran.
// Las piezas salieron todas con el mismo encuadre, así que apiladas encajan. Se sacaron con piel media, pelo castaño y ropa gris; `curvas.json` dice de qué color queda cada luz con los demás.

// Pintar lleva su tiempo, así que lo hace `pintor.js` en un trabajador aparte; acá se le pide y se muestra lo que manda.
export { enElCuerpo } from './edad.js';

let pintor; const pedidos = new Map(); let numero = 0;
function pedir(mensaje) {
  pintor ??= Object.assign(new Worker(new URL('./pintor.js', import.meta.url), { type: 'module' }), {
    onmessage({ data: { id, dato, motivo } }) { const { listo, mal } = pedidos.get(id); pedidos.delete(id); if (motivo) mal(new Error(motivo)); else listo(dato); },
    onerror() { for (const { mal } of pedidos.values()) mal(new Error('No se pudo pintar a la persona.')); pedidos.clear(); },
  });
  const id = ++numero; return new Promise((listo, mal) => { pedidos.set(id, { listo, mal }); pintor.postMessage({ ...mensaje, id }); });
}

let clubes;
/** Baja las medidas, los colores y la lámina de las piezas en chico. Devuelve los colores de la remera de cada club. */
export function preparar() { clubes ??= pedir({ que: 'preparar' }).catch((e) => { clubes = null; throw e; }); return clubes; }

// Al sacar uno del medio su dirección deja de servir: tienen que entrar todos los que se ven juntos (los alumnos de un entrenador).
const retratos = new Map(); const RETRATOS_GUARDADOS = 60;
/** La foto de una persona ya pintada, como dirección de imagen: para ponerla en un `<img>` las veces que haga falta. Lo mismo que pide `pintarPersona`. */
export async function retratoDe(quien, como) {
  const cual = JSON.stringify([quien, como]);
  if (!retratos.has(cual)) {
    const pintado = (async () => { const lienzo = document.createElement('canvas'); await pintarPersona(lienzo, quien, como); return URL.createObjectURL(await new Promise((listo) => { lienzo.toBlob(listo, 'image/webp', 0.92); })); })();
    pintado.catch(() => retratos.delete(cual)); retratos.set(cual, pintado);
    if (retratos.size > RETRATOS_GUARDADOS) { const [viejo, direccion] = retratos.entries().next().value; retratos.delete(viejo); direccion.then(URL.revokeObjectURL, () => {}); }
  }
  return retratos.get(cual);
}

/**
 * La persona en su lugar de una pantalla, a su edad: sentada en su cama de la habitación o atrás del escritorio de la oficina, o parada en el patio de la escuelita. El pelo de atrás, el cuerpo, la cabeza y, sentada, la cabeza con los ojos cerrados. Cada parte, `{ foto: ImageBitmap, lugar: [x, y, ancho, alto] }` de 0 a 1 sobre su foto.
 * @param {{ aspecto: object, sexo: 'm'|'f', edad?: number, ropa: [string, string] }} quien @param {'celular'|'pc'} vista @param {'cuarto'|'oficina'|'patio'} [lugar] dónde está
 */
export const sentada = (quien, vista, lugar = 'cuarto') => pedir({ que: 'sentada', quien, como: { vista, lugar } });

const aca = (ruta) => new URL(ruta, import.meta.url).href;
/** Los archivos que hacen falta para pintar a cualquiera sentado, con una forma de pantalla (en la oficina o en el patio, con el lugar adelante: `oficina-celular`, `patio-pc`). */
export async function archivosSentados(vista) {
  const carpeta = `sentado/${vista}/`; const { piezas, sombras } = await (await fetch(aca(`${carpeta}medidas.json`))).json();
  return [`${carpeta}medidas.json`, 'sentado/curvas.json', ...[...Object.keys(piezas).flatMap((p) => (p === 'anteojos' ? [p] : [p, `${p}-clases`])), ...Object.keys(sombras).map((s) => `sombra-${s}`)].map((p) => `${carpeta}piezas/${p}.webp`)].map(aca);
}

/** Los archivos que hacen falta para pintar a cualquiera, con el gesto de siempre. */
export async function archivos() {
  const { piezas, sombras } = await (await fetch(aca('medidas.json'))).json();
  const conClases = Object.keys(piezas).filter((p) => !p.startsWith('cabeza-') || p.endsWith('-sonriente')).flatMap((p) => (p === 'anteojos' ? [p] : [p, `${p}-clases`]));
  return ['medidas.json', 'curvas.json', 'chicas.webp', 'chicas-clases.webp', ...[...conClases, ...Object.keys(sombras).map((s) => `sombra-${s}`)].map((p) => `piezas/${p}.webp`)].map(aca);
}

/** Los dos colores de la remera de un club: la tela y el detalle. */
export async function ropaDe(club) {
  const deClubes = await preparar(); if (!club?.identidad) return deClubes[club?.id] ?? deClubes.tmr;
  const { COLORES } = await import('../identidad/colores.js'); const [tela, , detalle] = club.identidad.camiseta.colores; return [tela, detalle].map((c) => COLORES[c][1].slice(1));
}

/**
 * Dibuja a la persona en `lienzo`, que toma la medida del encuadre. Si ya la tiene dibujada no hace nada, y si mientras tanto se pide otra en el mismo lienzo, gana la última.
 * @param {HTMLCanvasElement} lienzo
 * @param {{ aspecto: object, sexo: 'm'|'f', ropa: [string, string], gesto?: 'neutral'|'sonriente'|'concentrado', mano?: 'diestra'|'zurda', edad?: number, entrenador?: boolean }} quien `aspecto` y `mano`, con las claves del motor; sin `edad`, la figura joven; `entrenador`: de pantalón largo y con la planilla
 * @param {{ encuadre?: 'entero'|'busto'|'cara', enChico?: boolean }} [como] `enChico`: con la lámina chica, que ya está bajada
 */
export async function pintarPersona(lienzo, { aspecto, sexo, ropa, gesto = 'sonriente', mano = 'diestra', edad, entrenador = false }, { encuadre = 'busto', enChico = false } = {}) {
  const quien = { aspecto, sexo, ropa, gesto, mano, edad, entrenador }; const como = { encuadre, enChico }; const cual = JSON.stringify([Object.entries(aspecto).sort(), sexo, ropa, gesto, mano, edad, entrenador, como]);
  if (lienzo.cual === cual) return true;
  lienzo.cual = cual; lienzo.lugar ??= ++numero;
  try {
    const foto = await pedir({ lugar: lienzo.lugar, quien, como }); if (!foto) return false; if (lienzo.cual !== cual) { foto.close(); return false; }
    lienzo.width = foto.width; lienzo.height = foto.height; lienzo.getContext('2d').drawImage(foto, 0, 0); foto.close(); return true;
  } catch (error) { if (lienzo.cual === cual) lienzo.cual = null; throw error; }
}
