// Por qué el usuario no se puede anotar a un torneo de la semana, qué le conviene saber antes y por qué no jugó uno al que se anotó (v0.94.0).
// Lo usa engine/carrera/inscripciones.js. Lo que cuesta cada inscripción está en `PRECIOS.inscripcion` de data/economia.js.

export const INSCRIPCIONES = {
  /** Por qué no se puede anotar. */
  motivos: {
    europa: 'Viviendo en Europa no jugás los torneos de acá',
    concentrado: 'Estás concentrad{o} en Mirandela para el {torneo}: no jugás los torneos de acá',
    sinFederar: 'Es para jugadores de FeTeMBA: primero tenés que pasarte',
    federado: 'Es para chicos que todavía no están en FeTeMBA',
    edadInterescuelas: 'Es para chicos de {minima} a {maxima} años',
    menores: 'Es para menores, hasta Sub-23: ya no tenés la edad',
    maxi: 'Es para mayores, desde Maxi-24: todavía no tenés la edad',
    lesion: 'Estás lesionad{o}',
    ocupado: 'Esta semana tenés {conQue}',
    sinPlata: 'No te alcanza la plata',
    yaNoLoJuega: 'Ya no lo jugás',
  },
  /** Lo que conviene saber antes de anotarse, aunque se pueda. */
  advertencias: {
    lesion: 'Estás lesionad{o}: si te anotás, vas a jugar así.',
    suEquipo: 'El mismo fin de semana se juega la {competencia}: si jugás con tu equipo, no llegás a este torneo y no se cobra. Para ir, tenés que avisar que faltás.',
    conElSelectivo: 'Esta semana también jugás el selectivo de la Selección: llegás a los dos, pero a este con más cansancio.',
    selectivo: 'Esta semana jugás el selectivo de la Selección: si vas, no llegás a este torneo y no se cobra.',
    otroTorneo: 'El mismo fin de semana te anotaste en {torneo}: si jugás ahí, no llegás a este torneo y no se cobra.',
  },
  /** Por qué se anotó y no lo jugó. No se cobra. La plata que no alcanza se avisa aparte (freno `sinPlata`). */
  avisos: {
    concentrado: 'No jugaste {torneo}: estabas concentrad{o} en Mirandela. No se te cobró.',
    ocupado: 'No jugaste {torneo} porque tenías {conQue}. No se te cobró.',
    viaje: 'No jugaste {torneo} porque estabas de viaje con otra competencia. No se te cobró.',
    otraCompetencia: 'No jugaste {torneo} porque el mismo fin de semana jugaste {otra}. No se te cobró.',
    lesion: 'No jugaste {torneo} porque estabas lesionad{o}. No se te cobró.',
    sinCuadro: 'No jugaste {torneo} porque en tu categoría no se juntaron los jugadores que hacían falta. No se te cobró.',
  },
};
