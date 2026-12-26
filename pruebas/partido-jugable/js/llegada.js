// Cómo se llega a cada pelota y cuánto se arriesga con ella. Los dos datos salen de lo mismo: lo buena que es la pelota que llega (la `calidad` del golpe del otro). No cambia el
// partido, solo lo que se ve; se dibuja y no se escribe.

import { CALIBRACION, probabilidadError } from '../../../engine/partido/punto.js';
import { NIVEL } from './partido.js';

/** Desde qué calidad se llega justo y desde cuál exigido. La segunda es la del motor: si se falla desde ahí, el punto es del que pegó. */
const JUSTO = 0.45; const EXIGIDO = CALIBRACION.umbralGanador;

/** Cómo llega el que recibe un golpe: 0 cómodo, 1 justo, 2 exigido. */
export const comoLlega = ({ calidad = 0 }) => (calidad >= EXIGIDO ? 2 : calidad >= JUSTO ? 1 : 0);

const ESCALONES = [0.12, 0.2, 0.32, 0.45];
/**
 * Lo que se arriesga con un golpe, de 1 a 5: cada cuánto lo falla un jugador como los de la prueba con una pelota así de buena. No cuenta si el golpe le queda bien o mal a esa
 * pelota, porque eso lo dice la lectura. El saque no trae: casi no se falla.
 */
export const riesgoDe = ({ riesgo }, recibido) => (recibido ? 1 + ESCALONES.filter((e) => probabilidadError(NIVEL, recibido.calidad, riesgo) >= e).length : 0);
