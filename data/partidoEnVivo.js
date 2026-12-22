// Los partidos en vivo del usuario (v0.49): cuáles se juegan punto a punto y cuánto se le muestra.
// Los números del motor de partido y del banco del entrenador están en data/entrenador.js (EN_VIVO, COUCHEO, PRESENCIA).

import { PRESENCIA } from './entrenador.js';

export const PARTIDO_EN_VIVO = {
  /** Desde qué afinidad con la pelota que llega un golpe se marca como `buena` o `mala` (entre medio es `normal`; ver engine/partido/efectividad.js). */
  condicionDeUso: { buena: 0.08, mala: -0.1 },
  /** Cuáles partidos se juegan en vivo: ninguno (todo de corrido), solo los de los eventos importantes o todos. */
  modos: ['ninguno', 'importantes', 'todos'],
  modoPorDefecto: 'importantes',
  /**
   * Si los dobles y el mixto del usuario también se juegan en vivo (v0.86.0). Arranca apagado: la interfaz lo prende con `ajustes` cuando su pantalla
   * de partido muestra a los cuatro jugadores.
   */
  doblesEnVivoPorDefecto: false,
  /**
   * Los eventos importantes: los mismos en que el entrenador sigue a sus alumnos desde el banco y, del jugador, lo que se juega fuera del
   * calendario local (v0.85.0): los torneos con la Selección, los selectivos, los WTT y mundiales, y las ligas de Europa.
   */
  importantes: [...PRESENCIA.importantes, 'continental', 'selectivo', 'internacional', 'ligaEuropa'],
  /** Cuántos de los últimos puntos se le cuentan al usuario en cada decisión. */
  ultimosPuntos: 10,
  /** Cuántas tendencias del rival que ya descubrió se le muestran (las más marcadas). */
  tendenciasMaximas: 3,
  /** Los nombres de las zonas de la mesa. */
  zonas: { derecha: 'Derecha', medio: 'Al medio', reves: 'Revés' },
  /**
   * Cuánto interviene el jugador (v0.60). Siempre elige el plan al empezar y, si se lesiona, si abandona; el resto lo juega la IA con
   * su plan salvo en lo que pide cada nivel: `fases` son los golpes que decide y, con `soloImportantes`, solo en los puntos importantes
   * (ver `esPuntoImportante` de `engine/partido/presion.js`).
   */
  intervenciones: {
    plan: { nombre: 'Solo el plan', texto: 'Elegís el plan del partido y la IA lo juega entero.', fases: [], soloImportantes: false },
    clave: { nombre: 'Saque, recepción y tercera', texto: 'Decidís el saque, la recepción y la tercera bola de cada punto.', fases: ['saque', 'recepcion', 'tercera'], soloImportantes: false },
    puntosImportantes: { nombre: 'Puntos importantes', texto: 'La IA juega sola y vos decidís cada golpe en los puntos importantes: los ajustados y los de set.', fases: ['saque', 'recepcion', 'tercera', 'peloteo'], soloImportantes: true },
    todo: { nombre: 'Todo el punto', texto: 'Decidís cada golpe tuyo.', fases: ['saque', 'recepcion', 'tercera', 'peloteo'], soloImportantes: false },
  },
  intervencionPorDefecto: 'clave',
  /**
   * Cuánto lee el juego el rival del usuario (v0.64.1): `lectura` multiplica lo que la IA rival aprende del partido y del usuario (techo de
   * adaptación, qué tan rápido lee saques y recepciones, el lado débil y cuánto recuerda de partidos anteriores). No toca sus atributos, ni
   * su nivel, ni al usuario cuando juega la IA por él; el mundo tampoco. `normal` es todo como siempre.
   */
  dificultades: {
    facil: { nombre: 'Fácil', texto: 'Los rivales leen poco tu juego y se adaptan menos.', lectura: 0.5 },
    normal: { nombre: 'Normal', texto: 'Los rivales juegan como siempre.', lectura: 1 },
    dificil: { nombre: 'Difícil', texto: 'Los rivales leen tu juego más rápido, se adaptan más y te recuerdan mejor.', lectura: 1.4 },
  },
  dificultadPorDefecto: 'normal',
  /** Tope de decisiones por partido (red de seguridad: un partido largo no pide más que esto, el resto lo juega la IA). */
  decisionesMaximas: 600,
};
