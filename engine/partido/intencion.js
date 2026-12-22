// La intención con que el usuario juega un golpe en el detalle simple (v0.91.0, números y textos en data/intenciones.js). Mueve los pesos con que la IA de su
// jugador elige el golpe: así la elección sigue siendo la de su estilo, su plan y lo que viene aprendiendo en el partido, inclinada hacia lo que pidió.
// Son las mismas reglas del motor detallado: no hay un partido simple aparte. Sin intención en la situación, la IA elige como siempre.

import { INTENCIONES, PESO_DEL_CONSEJO } from '../../data/intenciones.js';
import { PRESION } from '../../data/adaptacionIA.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from './efectividad.js';
import { ajusteDeRango, descubiertoPorZona } from './posicion.js';

/** Cómo le queda un golpe a la pelota que llega y a dónde está parado (0 en el saque: no llega ninguna). */
function conveniencia(clave, sit) {
  if (!sit.pelotaQueLlega) return 0;
  if (sit.saque) return efectividadDeRecepcion(clave, sit.pelotaQueLlega);
  return efectividadDeGolpe(clave, sit.pelotaQueLlega) + ajusteDeRango(clave, sit.posicion);
}

/**
 * Inclina los pesos hacia la intención. Modifica y devuelve `pesos`; no gasta azar.
 * @param {object} pesos { clave: peso }
 * @param {object} golpes el catálogo de esa fase ({ clave: { riesgo } })
 * @param {object} sit la situación del golpe, con `intencion` (clave de INTENCIONES) y `golpeAconsejado` (o `null`)
 */
export function aplicarIntencion(pesos, golpes, sit) {
  const I = INTENCIONES[sit.intencion];
  for (const clave in pesos) {
    pesos[clave] *= Math.exp(I.riesgo * (golpes[clave].riesgo - PRESION.riesgoNeutro) + I.afinidad * conveniencia(clave, sit)) * (clave === sit.golpeAconsejado ? PESO_DEL_CONSEJO : 1);
  }
  return pesos;
}

/** La zona que más hace correr al rival, si la intención es esa (`null` si no); con dos iguales, una al azar. */
export function zonaDeLaIntencion(sit, azar) {
  if (!INTENCIONES[sit.intencion]?.alHueco) return null;
  const d = descubiertoPorZona(sit.posicionRival);
  const mejor = Math.max(...Object.values(d));
  return azar.elegir(Object.keys(d).filter((zona) => d[zona] === mejor));
}
