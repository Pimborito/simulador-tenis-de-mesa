// Qué miran los clubes para ofrecerle a un entrenador ser su principal (v0.140.0, idea de Román; lo usa engine/entrenador/ofertas.js). No importa de qué club viene, sino cómo trabaja
// con sus alumnos, que se puede lograr en cualquiera; los más grandes piden más. Los niveles son los del club.

export const PUESTO_DE_PRINCIPAL = {
  /** De menor a mayor: hasta qué nivel llega cada tamaño y qué pide. `merito.mejora` es una de las formas de cumplir el mérito. */
  tamanos: {
    chico: { nombre: 'Club chico', nivelMenorA: 55, pide: { relacion: 65 } },
    mediano: { nombre: 'Club mediano', nivelMenorA: 70, pide: { relacion: 65, mejora: 5 } },
    grande: { nombre: 'Club grande', nivelMenorA: Infinity, pide: { relacion: 65, mejora: 5, curso: 1, merito: { mejora: 12 } } },
  },
  /** Al que ya es principal le piden menos relación: tiene de 25 a 35 alumnos y no llega a hablar con todos (medido: entre 55 y 78 de promedio; el ayudante, con 2, pasa de 75). */
  relacionDelPrincipal: -10,
  /** La mejora se mira en los que llegaron de chicos, hasta esta edad: los grandes ya casi no suben. */
  edadMaximaAlLlegar: 17,
  /** Los alumnos con menos semanas que estas no cuentan, para que uno nuevo no lo perjudique. */
  semanasParaContar: 26,
  /** En su propio club ya lo conocen: según cómo se lleva con el principal (puntos sobre o bajo lo normal) le piden un poco menos o un poco más. Nunca sacan el curso ni el mérito. */
  enSuClub: { desde: 10, bien: { relacion: -5, mejora: -1, merito: -2 }, mal: { relacion: 5, mejora: 1, merito: 3 } },
  /** Los títulos de alumnos que valen como mérito: los individuales, sin los del TMT ni el Interescuelas. */
  titulosQueValen: ['superSeries', 'grandSlam', 'grandSlamEliteB', 'grandSlamCampeonato', 'grandSlamChallenger', 'grandSlamQually', 'grandSlamPreQually'],
};

/** Lo que pide un club, para la pantalla. {n}: el número; {tiene}: el suyo; {falta}: lo que le falta. */
export const TEXTOS_DE_LO_QUE_PIDEN = {
  relacion: { pide: 'Que tus alumnos se lleven bien con vos ({n} de relación)', falta: 'Vas por {tiene} en promedio', porQue: 'por cómo te llevás con tus alumnos' },
  mejora: { pide: 'Que tus alumnos hayan mejorado {n} puntos con vos', falta: 'Mejoraron {tiene} en promedio', porQue: 'por lo que mejoraron tus alumnos' },
  curso: { pide: 'El curso de entrenador, nivel {n}', falta: 'Todavía no lo terminaste', porQue: 'porque tenés el curso' },
  merito: { pide: 'Un mérito: un alumno formado, uno que haya mejorado {n} puntos con vos o un título individual de un alumno', falta: 'Todavía no tenés ninguno: el que más mejoró lleva {tiene} puntos', porQue: null },
  sinAlumnos: 'Todavía no llevás {semanas} con ningún alumno',
  meritos: { formado: 'porque formaste un jugador', titulo: 'por el título de un alumno', mejora: 'por lo que lograste con un alumno' },
  tiempo: { ayudante: 'Te faltan {semanas} de ayudante para que un club te lo pueda ofrecer', principal: 'Te faltan {semanas} en tu club para que otro te llame' },
  teLlamaria: 'Hoy cumplís lo que piden: te pueden llamar cuando abra el libro de pases', leFalta: 'Todavía no te llamarían',
  conSuPrincipal: { bien: 'Te piden un poco menos porque te llevás bien con {principal}', mal: 'Te piden un poco más porque te llevás mal con {principal}' },
  porQueTeLlaman: 'Te llaman {motivos}.', porQueAyudante: { fija: 'Es el club donde jugabas.', conChicos: 'Te queda cerca y tiene chicos para darte.', otra: 'Te conocen de cuando jugabas.' },
};
