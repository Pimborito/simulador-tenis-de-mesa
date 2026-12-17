// Los partidos en vivo del usuario (v0.49): cuáles se juegan punto a punto y cuánto se le muestra.
// Los números del motor de partido y del banco del entrenador están en data/entrenador.js (EN_VIVO, COUCHEO, PRESENCIA).

import { PRESENCIA } from './entrenador.js';

export const PARTIDO_EN_VIVO = {
  /** Cuáles partidos se juegan en vivo: ninguno (todo de corrido), solo los de los eventos importantes o todos. */
  modos: ['ninguno', 'importantes', 'todos'],
  modoPorDefecto: 'importantes',
  /** Los eventos importantes son los mismos en que el entrenador sigue a sus alumnos desde el banco. */
  importantes: PRESENCIA.importantes,
  /** Cuántos de los últimos puntos se le cuentan al usuario en cada decisión. */
  ultimosPuntos: 10,
  /** Cuántas tendencias del rival que ya descubrió se le muestran (las más marcadas). */
  tendenciasMaximas: 3,
  /** Los nombres de las zonas de la mesa. */
  zonas: { derecha: 'Derecha', medio: 'Al medio', reves: 'Revés' },
  /**
   * Cuánto interviene el jugador en el punto (v0.59): `clave` pide el saque, la recepción y la tercera bola (como siempre) y `todo`
   * pide además cada golpe suyo del peloteo. En los dos casos el resto lo juega la IA con su plan.
   */
  intervenciones: ['clave', 'todo'],
  intervencionPorDefecto: 'clave',
  /** Tope de decisiones por partido (red de seguridad: un partido largo no pide más que esto, el resto lo juega la IA). */
  decisionesMaximas: 600,
};
