// El centro de alto rendimiento del club propio (v0.129.0 y v0.130.0; las reglas están en engine/club/altoRendimiento.js y cómo se entrena, en
// engine/club/entrenarEnAltoRendimiento.js). Los precios van en pesos de 2026 y son supuestos: el centro existe para gastar lo que a un dueño le sobra, y los sueldos de sus
// entrenadores se ajustaron midiendo para eso. Lo que gana un chico se midió antes de programarlo: entrenar más y mejor da alrededor de medio punto de nivel el primer año y casi
// nada a los cinco, porque el techo es el mismo; con el techo un 5 % más alto son casi 3 puntos a los cinco años.

export const ALTO_RENDIMIENTO = {
  requisitos: { mesas: 8, mejora: 'gimnasio', prestigio: 40 },
  apertura: 60000000, // la obra, las mesas de competencia, el piso y los equipos de medición
  costoSemanal: 115000, // sparrings, médico y material: unos 6 millones por año, sin el entrenador
  recuperoAlCerrar: 0.3, // qué parte de lo que cuesta abrirlo hoy se recupera al cerrarlo o al vender el club
  edades: [12, 16], // para entrar; los fijos se quedan hasta que el dueño los saque y los de la clínica, hasta pasarse de edad
  lugares: 6, // los fijos, para los chicos del club
  /** La clínica abierta: chicos de otros clubes que van rotando. */
  clinica: {
    anotados: 8, porSemana: 2, cadaCuantasSemanas: 4, // cada uno viene, como mucho, una semana de cada cuatro
    kmMaximos: 35,
    interesados: 12, semanasDeLaLista: 4, // cuántos se ofrecen a la vez y cada cuánto cambian
    reclutar: 0.1, // lo que suma a la chance de que después acepte venir al club: ya lo conocen
  },
  /** Lo que gana el techo de un chico con el mejor entrenador, en total y en cuántas semanas de entrenamiento. No lo pierde aunque se vaya. */
  techo: { extra: 0.05, semanas: 104 },
  /** El entrenador del centro: siempre hay uno. `aprovecha` es la parte de `techo` a la que llegan los chicos con él, y la velocidad; `nivel`, el de las sesiones como mínimo. */
  entrenadores: {
    enFormacion: { nombre: 'En formación', nivel: 60, aprovecha: 0.5, sueldoSemanal: 77000 },
    conExperiencia: { nombre: 'Con experiencia', nivel: 72, aprovecha: 0.75, sueldoSemanal: 173000 },
    elite: { nombre: 'De élite', nivel: 85, aprovecha: 1, sueldoSemanal: 365000 },
  },
  semanasDeIndemnizacion: 4, // de sueldo, al cambiar de entrenador
  /** Sus semanas: todas las tardes de lunes a viernes en el club, el sábado a la mañana físico y el domingo video. */
  entrenamiento: { sparringMinimo: 65, edadParaElVideo: 14 },
  semanasSinPagarParaCerrar: 4, // seguidas, con la caja del club en rojo: esas semanas no hay entrenamiento
};
