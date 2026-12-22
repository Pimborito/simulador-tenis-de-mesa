// Dónde cae una pelota en la mesa y con qué cara se pega (v0.77): datos para que la interfaz dibuje, sin efecto en el partido.
// La zona de un golpe (`derecha`, `medio`, `reves`) es relativa a quien recibe: derecha es el lado de su derecha (la cara con la que pega esa
// pelota) y revés el de su revés. Un zurdo tiene su derecha del lado contrario al de un diestro, así que para ubicar la pelota en la mesa hace
// falta la mano de quien recibe. Todo son funciones puras: no gastan azar y no tocan a los jugadores.

/** La mano de un jugador (`diestra` o `zurda`); lo que no la tenga se toma como diestro. */
export const manoDe = (jugador) => (jugador?.mano === 'zurda' ? 'zurda' : 'diestra');

/**
 * De qué lado de la mesa cae una pelota, visto desde el extremo del usuario mirando al rival (la cámara queda siempre atrás del usuario).
 * @param {string} zona 'derecha' | 'medio' | 'reves'
 * @param {string} manoDelQueRecibe 'diestra' | 'zurda'
 * @param {boolean} recibeElUsuario
 * @returns {'izquierda'|'centro'|'derecha'}
 */
export function ladoEnLaMesa(zona, manoDelQueRecibe, recibeElUsuario) {
  if (zona !== 'derecha' && zona !== 'reves') return 'centro';
  // El lado de su cuerpo: la derecha de un diestro y el revés de un zurdo caen del lado derecho de quien recibe.
  const ladoDelCuerpo = (zona === 'derecha') === (manoDelQueRecibe !== 'zurda') ? 'derecha' : 'izquierda';
  if (recibeElUsuario) return ladoDelCuerpo;
  return ladoDelCuerpo === 'derecha' ? 'izquierda' : 'derecha'; // el rival mira para el otro lado
}

/**
 * La cara con la que se pega un golpe: la de la pelota que le llegó (la zona del golpe anterior). `null` en el saque, que no recibe nada.
 * `cambioDeLado` es cierto cuando la pelota llegó al medio (al codo): hay que elegir cara y rinde menos.
 * @param {Array<{ zona?: string }>} golpes los golpes del punto en orden
 * @param {number} indice el golpe que se mira
 * @returns {{ cara: 'derecha'|'reves'|'medio'|null, cambioDeLado: boolean }}
 */
export function caraDelGolpe(golpes, indice) {
  const llegada = indice > 0 ? golpes[indice - 1]?.zona ?? null : null;
  return { cara: llegada, cambioDeLado: llegada === 'medio' };
}
