// Adónde hay que ir para jugar un torneo de afuera, según dónde vive el jugador (v0.134.0): decide lo que cuesta (COSTO_DEL_TORNEO de data/internacional/circuito.js).
// Quien vive en Europa sale de allá: lo de Europa le queda cerca, venir a la Argentina es volver a su casa y lo demás es otro continente.

import { viveAfuera } from '../jugador.js';

/** Si en esa fecha va a seguir viviendo en Europa (hasta que se le termina el contrato de hoy). */
export function viveAfueraEn(jugador, { anio, semana }) {
  if (!viveAfuera(jugador)) return false;
  const { hasta } = jugador.residencia;
  return anio < hasta.anio || (anio === hasta.anio && semana < hasta.semana);
}

/**
 * El destino de un torneo del calendario internacional.
 * @param {object} torneo { pais, sede }
 * @param {boolean} [desdeEuropa] si sale de Europa porque vive allá
 * @returns {string} una clave de COSTO_DEL_TORNEO
 */
export function destinoDelTorneo({ pais, sede }, desdeEuropa = false) {
  if (pais === 'argentina') return desdeEuropa ? 'aCasa' : 'local';
  if (desdeEuropa) return sede === 'europa' ? 'europa' : 'otroContinente';
  return sede === 'america' ? 'america' : 'otroContinente';
}
