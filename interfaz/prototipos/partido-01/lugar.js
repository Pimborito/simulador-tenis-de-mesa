// De los datos del motor a metros de verdad. El origen es el pie de la red: `x` crece a la derecha del usuario, `y` se aleja de él y `z` sube.
// Funciones puras: no saben cómo se dibuja (ver camara.js y escena.js), así que sirven igual si algún día hay jugadores en 3D.

export const MESA = { ancho: 1.525, largo: 2.74, alto: 0.76, red: 0.1525 };
const BORDE = MESA.largo / 2;
const ALTURA_DEL_GOLPE = 1.02;
const PIQUE = { corta: 0.45, media: 0.86, larga: 1.2 }; // metros desde la red
const COSTADO = { izquierda: -1, centro: 0, derecha: 1 };

/** Hacia dónde queda la derecha de cada uno, visto desde el usuario. */
export const derechaDe = (quien, manos) => ((quien === 'usuario') === (manos[quien] === 'diestra') ? 1 : -1);

/** Dónde está parado: `posicion` es la de la API (distancia, lateral y equilibrio). */
export function lugarDe(quien, posicion, manos) {
  const lejos = BORDE - 0.3 + 1.65 * posicion.distancia;
  return { x: posicion.lateral * 0.72 * derechaDe(quien, manos), y: quien === 'usuario' ? -lejos : lejos, z: ALTURA_DEL_GOLPE, equilibrio: posicion.equilibrio };
}

const anguloDe = (pelota) => (pelota?.zonaFina?.startsWith('angulo') ? 0.64 : 0.42);

/** Dónde pica una pelota del lado de quien la recibe. */
function piqueDe(golpe) {
  const lado = golpe.quien === 'usuario' ? 1 : -1;
  return { x: COSTADO[golpe.ladoEnLaMesa] * anguloDe(golpe.pelota), y: lado * PIQUE[golpe.pelota.profundidad], z: MESA.alto };
}

/** Un tramo entre dos puntos con la comba justa para pasar la red. */
function tramo(desde, hasta, comba, peso) {
  let alto = comba;
  if (desde.y * hasta.y < 0) {
    const t = desde.y / (desde.y - hasta.y);
    const falta = MESA.alto + MESA.red + 0.04 - (desde.z + (hasta.z - desde.z) * t);
    alto = Math.max(alto, falta / (4 * t * (1 - t)));
  }
  return { desde, hasta, alto, peso };
}

/**
 * El recorrido de la pelota en un golpe.
 * @param {object} golpe el de la API
 * @param {object} desde el lugar de quien le pega
 * @param {object|null} hacia el lugar de quien la va a jugar; `null` si nadie llega (fue ganadora)
 * @returns {{ tramos: Array<{ desde, hasta, alto, peso }>, duracion: number }}
 */
export function recorridoDe(golpe, desde, hacia) {
  const lado = golpe.quien === 'usuario' ? 1 : -1;
  if (golpe.resultado === 'error') return { tramos: tramosDelError(golpe, desde, lado), duracion: 620 };
  const pique = piqueDe(golpe);
  const comba = { rasante: 0.05, media: 0.16, alta: 0.42 }[golpe.pelota.altura];
  const tramos = [];
  if (golpe.fase === 'saque') { // el saque pica primero del lado propio
    const propio = { x: desde.x + (pique.x - desde.x) * 0.35, y: -lado * (golpe.pelota.profundidad === 'larga' ? 1.1 : 0.7), z: MESA.alto };
    tramos.push(tramo(desde, propio, 0.03, 0.3), tramo(propio, pique, comba, 0.4));
  } else tramos.push(tramo(desde, pique, comba, 0.6));
  const sigue = hacia ?? { x: pique.x + (pique.x - desde.x) * 0.7, y: lado * (BORDE + 1.7), z: 0.75 };
  tramos.push(tramo(pique, { x: sigue.x, y: sigue.y, z: sigue.z }, 0.1, 0.35));
  return { tramos, duracion: 860 - 380 * golpe.pelota.velocidad };
}

function tramosDelError(golpe, desde, lado) {
  const x = COSTADO[golpe.ladoEnLaMesa ?? 'centro'] * 0.42;
  if (golpe.tipoDeError === 'largo') return [tramo(desde, { x: x * 1.5, y: lado * (BORDE + 0.75), z: 0.5 }, 0.3, 1)];
  if (golpe.tipoDeError === 'ancho') return [tramo(desde, { x: (Math.sign(x) || derechaSegun(desde)) * 1.15, y: lado * 0.95, z: 0.55 }, 0.18, 1)];
  const red = { x: desde.x + (x - desde.x) * 0.5, y: -lado * 0.03, z: MESA.alto + 0.09 };
  return [{ desde, hasta: red, alto: 0.05, peso: 0.7 }, { desde: red, hasta: { x: red.x, y: -lado * 0.3, z: MESA.alto + 0.02 }, alto: 0.03, peso: 0.3 }];
}
const derechaSegun = (desde) => (desde.x < 0 ? 1 : -1);

/** Dónde está la pelota en un momento del recorrido (`t` de 0 a 1). */
export function enElAire({ tramos }, t) {
  const total = tramos.reduce((n, x) => n + x.peso, 0);
  let resto = Math.min(1, Math.max(0, t)) * total;
  const actual = tramos.find((x, i) => { if (resto <= x.peso || i === tramos.length - 1) return true; resto -= x.peso; return false; });
  const u = Math.min(1, resto / actual.peso);
  const { desde: a, hasta: b, alto } = actual;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u + 4 * alto * u * (1 - u) };
}
