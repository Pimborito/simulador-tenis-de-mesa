// Cómo se llega a cada pelota, cuánta presión lleva encima cada uno y cuánto se arriesga con un golpe. Todo sale del motor (engine/partido/aprieto.js): acá solo se pasa a lo que se
// dibuja, que no se escribe.

import { CALIBRACION, probabilidadError } from '../../../engine/partido/punto.js';
import { ajusteDelAprieto, loQueCuesta } from '../../../engine/partido/aprieto.js';
import { alRecibir } from '../../../engine/partido/posicion.js';

/** Desde cuánto se llega justo y desde cuánto exigido. La segunda es la del motor: si se falla desde ahí, el punto es del que pegó. */
const JUSTO = 0.45; const EXIGIDO = CALIBRACION.umbralGanador;
/** Cómo llega el que recibe un golpe: 0 cómodo, 1 justo, 2 exigido. `posicion`: la suya, al pegarle. */
export function comoLlega({ calidad, pelota }, posicion) { const cuesta = loQueCuesta(calidad, pelota, posicion); return cuesta >= EXIGIDO ? 2 : cuesta >= JUSTO ? 1 : 0; }

const APRETADO = [0.35, 0.8, 1.3];
/** Cuánta presión junta quien está en esa posición, de 0 a 3. */
export const cuantaPresion = ({ aprieto = 0 }) => APRETADO.filter((a) => aprieto >= a).length;

const ESCALONES = [0.12, 0.2, 0.32, 0.45];
let nivel = 50;
/** El nivel del jugador, para calcular lo que arriesga. */
export const ponerNivel = (n) => { nivel = n; };
/**
 * Lo que se arriesga con un golpe, de 1 a 5: cada cuánto lo falla un jugador de su nivel con esa pelota y la presión que trae. No cuenta si el golpe le queda bien o mal a esa
 * pelota, porque eso lo dice la lectura. El saque no trae: casi no se falla.
 */
export function riesgoDe(golpe, recibido, posicion) {
  if (!recibido) return 0;
  const { calidad, pelota } = recibido; const ajuste = ajusteDelAprieto({ jugador: { estilo: 'allround' }, pos: posicion, pelota, calidad, golpe, habilidad: nivel });
  return 1 + ESCALONES.filter((e) => probabilidadError(nivel, calidad, golpe.riesgo, ajuste) >= e).length;
}

/** Dónde va a jugar la pelota el que la está esperando, con las cuentas del motor. Sin las ayudas la decisión no lo trae (pedido anotado). `piernas`: las suyas. */
export const dondeLaJuega = ({ posicionRival, pelota, calidad }, piernas) => alRecibir(posicionRival, { atributos: { piernas } }, pelota, calidad);
