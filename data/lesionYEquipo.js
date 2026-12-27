// Una fecha con su equipo estando lesionado (v0.148.0): el equipo juega sin él, salvo que elija jugar así. Lo usa engine/carrera/lesionYEquipo.js.

export const LESION_Y_EQUIPO = {
  /** Con estas lesiones puede elegir jugar igual (rinde menos, `penalidadDeLesionEnNivel`, y el capitán lo tiene en cuenta al armar el equipo). */
  puedeJugarCon: ['leve', 'media'],
  textos: {
    puede: 'Estás lesionad{o}: tu equipo juega sin vos. Si querés, podés jugar igual, pero vas a rendir menos y pueden preferir a otro.',
    juega: 'Vas a ir con tu equipo lesionad{o}: vas a rendir menos y pueden preferir a otro.',
  },
  motivos: {
    sano: 'No vas a estar lesionad{o} el fin de semana',
    sinEquipo: 'Esta semana tu equipo no juega',
    grave: 'Con una lesión grave no podés jugar',
    noViaja: 'Estás lesionad{o}: así no se viaja al {competencia}',
    sinDobles: 'Esta semana tu equipo no tiene series con dobles',
    sinElegir: 'Estás lesionad{o}: para pedir el dobles, primero elegí jugar igual con tu equipo',
  },
  avisos: {
    gano: '{equipo} jugó la {competencia} sin vos, que estabas lesionad{o}, y ganó.',
    perdio: '{equipo} jugó la {competencia} sin vos, que estabas lesionad{o}, y perdió.',
    variasSeries: '{equipo} jugó la {competencia} sin vos, que estabas lesionad{o}: ganó {ganadas} y perdió {perdidas}.',
  },
};
