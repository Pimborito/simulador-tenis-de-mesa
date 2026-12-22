// Desde dónde se mira: atrás y arriba del usuario. Pasa de metros a puntos del dibujo.

export const CUADRO = { ancho: 440, alto: 372 };
const OJO = { x: 0, y: -6.1, z: 4.5 };
const MIRA = { y: 0.12, z: 0.72 };
const ZOOM = 1050;
const CENTRO = { x: CUADRO.ancho / 2, y: 216 };

const largo = Math.hypot(MIRA.y - OJO.y, MIRA.z - OJO.z);
const [cos, sen] = [(MIRA.y - OJO.y) / largo, (MIRA.z - OJO.z) / largo];

/** @returns {{ x: number, y: number, escala: number }} `escala`: cuántos puntos del dibujo mide un metro a esa distancia */
export function proyectar({ x, y, z = 0 }) {
  const dy = y - OJO.y;
  const dz = z - OJO.z;
  const fondo = Math.max(0.3, dy * cos + dz * sen);
  const escala = ZOOM / fondo;
  return { x: CENTRO.x + x * escala, y: CENTRO.y - (dz * cos - dy * sen) * escala, escala };
}

export const puntos = (lista) => lista.map((p) => { const { x, y } = proyectar(p); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
