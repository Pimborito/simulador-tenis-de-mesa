// El centro de alto rendimiento del club propio (v0.129.0; las reglas están en engine/club/altoRendimiento.js y cómo se entrena, en
// engine/club/entrenarEnAltoRendimiento.js). Los precios van en pesos de 2026 y son supuestos. Lo que gana un alumno se midió antes de programarlo: entrenar más y mejor da
// alrededor de medio punto de nivel el primer año y casi nada a los cinco, porque el techo es el mismo; con el techo un 5 % más alto son casi 3 puntos a los cinco años.

export const ALTO_RENDIMIENTO = {
  requisitos: { mesas: 8, mejora: 'gimnasio', prestigio: 40 },
  apertura: 60000000, // la obra, las mesas de competencia, el piso y los equipos de medición
  costoSemanal: 115000, // sparrings, cuerpo técnico y médico: unos 6 millones por año, de la caja del club
  recuperoAlCerrar: 0.3, // qué parte de lo que cuesta abrirlo hoy se recupera al cerrarlo o al vender el club
  lugares: 6,
  edades: [12, 16], // para entrar; una vez adentro se quedan hasta que el entrenador los saque
  /** Lo que gana el techo de un alumno, en total y en cuántas semanas de entrenamiento. No lo pierde aunque se vaya. */
  techo: { extra: 0.05, semanas: 104 },
  /** Sus semanas: todas las tardes de lunes a viernes en el club, el sábado a la mañana físico y el domingo video. */
  entrenamiento: { sparringMinimo: 65, profeMinimo: 85, edadParaElVideo: 14 },
  semanasSinPagarParaCerrar: 4, // seguidas, con la caja del club en rojo: esas semanas no hay entrenamiento
};
