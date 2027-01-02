// Las noches de la semana que arma otro por el jugador, el profe (planDelProfe.js) o el centro de Mirandela (semanaDelCentro.js), desde la v0.91.0: van con
// hobbies gratis, porque lo pago nunca entra solo en un plan. Juntarse con amigos se sugiere, con su precio, y lo decide el jugador. Funciones puras.

import { DIAS, HOBBIES } from '../../data/actividades.js';
import { PRECIOS } from '../../data/economia.js';
import { CONSEJOS } from '../../data/consejos.js';
import { PLAN_DEL_PROFE, SUGERENCIAS_DEL_PLAN } from '../../data/planDelProfe.js';
import { nochesDeHobby } from '../semana.js';
import { hobbyDeSiempre, motivoPorLaEdad } from './vida.js';
import { crearPresupuesto, precio } from '../economia/cuenta.js';
import { tieneFamilia } from './hogar.js';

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
 * Con pareja o hijos, la semana que arma otro lleva un momento en familia, que alcanza para que la relación no se enfríe (data/hogar.js): si ya no hay uno
 * puesto, va en la primera noche o tarde de hobby o libre, empezando por el fin de semana. Cambia `plantilla`.
 * @returns {boolean} si lo puso
 */
export function ponerLaFamilia(partida, plantilla) {
  if (!tieneFamilia(partida) || DIAS.some((dia) => Object.values(plantilla[dia]).some((a) => a?.tipo === 'familia'))) return false;
  for (const dia of ['domingo', 'sabado', 'viernes', 'miercoles', 'lunes', 'martes', 'jueves']) {
    const franja = ['noche', 'tarde'].find((f) => ['hobby', 'libre'].includes(plantilla[dia][f]?.tipo));
    if (franja) { plantilla[dia][franja] = { tipo: 'familia' }; return true; }
  }
  return false;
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
