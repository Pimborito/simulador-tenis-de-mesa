// Cómo se llega a cada pelota y cuánto se arriesga con ella. Las dos cosas salen de lo mismo: lo buena que es la pelota que llega (la `calidad` del golpe del otro) y lo que hubo que
// correr de costado para alcanzarla. No cambia el partido, solo lo que se ve; se dibuja y no se escribe.

import { CALIBRACION, probabilidadError } from '../../../engine/partido/punto.js';
import { POSICION } from '../../../data/posicion.js';
import { NIVEL } from './partido.js';

/** Desde cuánto se llega justo y desde cuánto exigido. La segunda es la del motor: si se falla desde ahí, el punto es del que pegó. */
const JUSTO = 0.45; const EXIGIDO = CALIBRACION.umbralGanador;
/** Lo que pesa correr de más, en la medida de la calidad: medido sobre 500 partidos, cruzarse de punta a punta hace fallar como una pelota 0,2 mejor. */
const POR_CORRER = 0.7;

/** Lo difícil que es la pelota para quien la va a jugar. `posicion`: la suya, al pegarle. */
const loQueCuesta = ({ calidad = 0, pelota }, { recorrido = 0 }) => calidad + POR_CORRER * Math.max(0, recorrido - POSICION.efecto.recorrido.referencia[pelota.zona]);

/** Cómo llega el que recibe un golpe: 0 cómodo, 1 justo, 2 exigido. */
export function comoLlega(golpe, posicion) { const cuesta = loQueCuesta(golpe, posicion); return cuesta >= EXIGIDO ? 2 : cuesta >= JUSTO ? 1 : 0; }

const ESCALONES = [0.12, 0.2, 0.32, 0.45];
/**
 * Lo que se arriesga con un golpe, de 1 a 5: cada cuánto lo falla un jugador como los de la prueba con una pelota así. No cuenta si el golpe le queda bien o mal a esa pelota, porque
 * eso lo dice la lectura. El saque no trae: casi no se falla.
 */
export const riesgoDe = ({ riesgo }, recibido, posicion) => (recibido ? 1 + ESCALONES.filter((e) => probabilidadError(NIVEL, loQueCuesta(recibido, posicion), riesgo) >= e).length : 0);
