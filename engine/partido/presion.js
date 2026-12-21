// La presión de los puntos importantes (v0.64.1, etapa D paso 5). Ver PRESION en data/adaptacionIA.js.
// Define qué es un punto importante (lo comparten la IA y los partidos en vivo de la API) y cómo la cabeza débil empuja a la IA a tentarse:
// en esos puntos sube el peso de los golpes de riesgo y baja el de los seguros; según el estilo (v0.65.1) el atacante se tienta más y el
// defensor se achica (al revés: sube el de los seguros). No gasta azar. Solo actúa en el motor detallado.

import { PRESION } from '../../data/adaptacionIA.js';
import { proporcionDeAtributo } from '../../data/atributos.js';

/**
 * Un punto importante es uno ajustado o de set: los puntos clave del motor (desde 9-9, con 10 y a dos o menos, y desde 8-8 en el set
 * decisivo) y cualquier punto de set, con la ventaja que sea (10-3 también). Los puntos de partido son puntos de set, así que entran.
 * Desde la v0.78.0 también lo es el primero del set decisivo (0-0): todo el partido se define ahí.
 * Es aparte de `puntoClave` a propósito: ese cambia los nervios y las estadísticas de todos los partidos; esto decide cuándo el usuario
 * frena en los partidos en vivo y cuándo la cabeza pesa en lo que elige la IA.
 * @param {{ marcador: number[], puntoClave: boolean, setDecisivo?: boolean }} sit la situación del punto, con el marcador antes de jugarlo
 */
export function esPuntoImportante(sit) {
  if (sit.puntoClave) return true;
  const [a, b] = sit.marcador;
  if (sit.setDecisivo && a === 0 && b === 0) return true;
  return (a >= 10 && a > b) || (b >= 10 && b > a);
}

/**
 * Cuánto se tienta `jugador` en este punto: 0 si no es importante o si tiene la cabeza fría; con la cabeza en cero, el factor de su estilo
 * (`PRESION.estilos`: 1 el allround, más el atacante). Con signo negativo, como el del defensor, se achica en vez de tentarse.
 * @param {object} jugador
 * @param {object} sit la situación del punto
 */
export function tentacionBajoPresion(jugador, sit) {
  if (!esPuntoImportante(sit)) return 0;
  const frialdad = proporcionDeAtributo(jugador.atributos.cabeza);
  return Math.max(0, (PRESION.cabezaFria - frialdad) / PRESION.cabezaFria) * (PRESION.estilos[jugador.estilo] ?? 1);
}

/**
 * Mueve los pesos con que la IA elige un golpe: con tentación positiva los de más riesgo que el neutro pesan más y los de menos, menos;
 * con tentación negativa (se achica), al revés.
 * Modifica y devuelve `pesos`. En el motor rápido (`sit.detallado` falso) no hace nada.
 * @param {object} pesos { clave: peso }
 * @param {object} golpes el catálogo de esa fase ({ clave: { riesgo } })
 * @param {object} sit la situación del punto
 */
export function aplicarPresion(pesos, golpes, sit) {
  if (!sit.detallado) return pesos;
  const tentacion = tentacionBajoPresion(sit.propio, sit);
  if (tentacion === 0) return pesos;
  for (const clave in pesos) {
    const riesgo = golpes[clave]?.riesgo;
    if (riesgo === undefined) continue;
    const factor = 1 + PRESION.fuerza * tentacion * ((riesgo - PRESION.riesgoNeutro) / PRESION.riesgoNeutro);
    pesos[clave] *= factor < PRESION.pesoMinimo ? PRESION.pesoMinimo : factor;
  }
  return pesos;
}
