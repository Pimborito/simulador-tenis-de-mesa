// Faltar a la fecha del equipo (la Liga o el play-off de la Copa) para ir a un torneo abierto del mismo fin de semana (v0.95.0).
// Lo usa engine/carrera/faltaAlEquipo.js.

export const FALTA_AL_EQUIPO = {
  /** Lo que baja la relación con el profe por faltar: a una fecha común, a un play-off y, además, por cada falta anterior que todavía recuerda. */
  relacion: { fecha: -4, playoff: -8, porCadaAnterior: -3 },
  /** Cuántas semanas se acuerda el club de una falta. */
  memoriaEnSemanas: 52,
  motivos: {
    sinEquipo: 'Este fin de semana no se juega la Liga ni el play-off de la Copa, o no estás en la lista',
    sinTorneo: 'Primero anotate al torneo al que querés ir: si no, tenés que jugar con tu equipo',
  },
  avisos: {
    gano: 'Faltaste a la {competencia} y {equipo} ganó sin vos.',
    perdio: 'Faltaste a la {competencia} y {equipo} perdió sin vos.',
    variasSeries: 'Faltaste a la {competencia}: {equipo} ganó {ganadas} y perdió {perdidas} sin vos.',
    primera: 'A tu profe no le gustó.',
    deNuevo: 'Tu profe está perdiendo la paciencia: ya van {faltas} faltas en el último año.',
  },
};
