// Las noches de la semana que arma otro por el jugador, el profe (planDelProfe.js) o el centro de Mirandela (semanaDelCentro.js), desde la v0.91.0: van con
// hobbies gratis, porque lo pago nunca entra solo en un plan. Juntarse con amigos se sugiere, con su precio, y lo decide el jugador. Funciones puras.

import { DIAS, HOBBIES } from '../../data/actividades.js';
import { PRECIOS } from '../../data/economia.js';
import { CONSEJOS } from '../../data/consejos.js';
import { PLAN_DEL_PROFE, SUGERENCIAS_DEL_PLAN } from '../../data/planDelProfe.js';
import { nochesDeHobby } from '../semana.js';
import { hobbyDeSiempre, motivoPorLaEdad } from './vida.js';
import { crearPresupuesto, precio } from '../economia/cuenta.js';

const GRATIS = Object.keys(HOBBIES).filter((hobby) => !PRECIOS.hobby[hobby]);

/** Las noches de siempre del usuario (ver `nochesDeHobby`), con las pagas cambiadas por el hobby gratis que menos se repite en la semana. */
export function nochesGratis(usuario) {
  const noches = nochesDeHobby(hobbyDeSiempre(usuario));
  const gratis = GRATIS.filter((hobby) => !motivoPorLaEdad(usuario, { tipo: 'hobby', hobby }));
  const veces = (hobby) => DIAS.filter((dia) => noches[dia] === hobby).length;
  for (const dia of DIAS) if (PRECIOS.hobby[noches[dia]]) noches[dia] = gratis.reduce((menos, hobby) => (veces(hobby) < veces(menos) ? hobby : menos));
  return noches;
}

/**
 * Las salidas con amigos que le sugieren: una y, si lo ven estresado, otra. Solo en noches de hobby y mientras alcance la plata para todas.
 * @returns {Array<{ clave, dia, franja, actividad, texto }>} como las demás sugerencias del plan
 */
export function sugerirSalidas(partida, plantilla, estres) {
  const S = PLAN_DEL_PROFE.salidas;
  const estresado = estres >= CONSEJOS.umbrales.estres;
  const presupuesto = crearPresupuesto(partida.economia);
  const costo = precio(partida.economia, PRECIOS.hobby.amigos);
  return S.noches.slice(0, estresado ? S.conEstres : S.normal)
    .filter((dia) => plantilla[dia].noche.tipo === 'hobby' && plantilla[dia].noche.hobby !== 'amigos' && presupuesto.pedir(costo))
    .map((dia) => ({ clave: 'amigos', dia, franja: 'noche', actividad: { tipo: 'hobby', hobby: 'amigos' }, texto: SUGERENCIAS_DEL_PLAN[estresado ? 'amigosConEstres' : 'amigos'] }));
}
