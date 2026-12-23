// Las becas y las giras del entrenador (v0.98.0): qué le puede pagar a cada alumno, lo que cuesta, la beca en curso y cómo salieron las anteriores.
// Con `alumnoId` trae además los torneos de afuera de ese alumno. Las reglas están en engine/entrenador/becas.js.

import { BECAS as B } from '../../data/becas.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { becaEnCurso, becasHechas, girasQueQuedan, girasPosibles, costoDeLaBeca, motivoDeNoBecar, motivoDeNoIrDeGira, semanasParaVolver } from '../../engine/entrenador/becas.js';
import { torneoDeAfueraPublico } from './torneosDeAfuera.js';
import { accionesDeLaSemana, alumnosOrdenados, fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });
const unDecimal = (n) => Math.round(n * 10) / 10;

/** Por qué no se puede sumar ahora algo que cuesta plata y tiempo (null si se puede). */
const motivoDeLaSemana = (partida, acciones, { costo, cuestaAcciones }) => (partida.economia.saldo < costo ? 'No te alcanza la plata' : acciones.quedan < cuestaAcciones ? 'No te quedan acciones esta semana' : null);

/** @returns {object|null} null si `alumnoId` ya no es alumno */
export function vistaDeBecas(partida, decisiones = {}, { alumnoId = null } = {}) {
  const { mundo, entrenador } = partida;
  const alumnos = new Map(alumnosDelEntrenador(mundo, entrenador).map((a) => [a.id, a]));
  if (alumnoId && !alumnos.has(alumnoId)) return null;
  const acciones = accionesDeLaSemana(partida, decisiones);
  const giras = decisiones.giras ?? [];
  const costo = costoDeLaBeca(partida);
  const enCurso = becaEnCurso(entrenador);
  const porLaSemana = motivoDeLaSemana(partida, acciones, { costo, cuestaAcciones: B.acciones.beca }) ?? (decisiones.beca ? 'Ya elegiste a quién becar esta semana' : null);
  const quedan = girasQueQuedan(partida) - giras.length;

  const torneosDe = (alumno) => girasPosibles(partida, alumno).map((t) => {
    const elegida = giras.some((g) => g.alumnoId === alumno.id && g.torneoId === t.torneo.id);
    const motivo = elegida ? null : t.motivo ?? (giras.some((g) => g.alumnoId === alumno.id) ? 'Ya viaja a otro torneo esta semana' : quedan <= 0 ? `Son ${B.gira.porAnio} giras por año` : motivoDeLaSemana(partida, acciones, { costo: t.costo, cuestaAcciones: B.acciones.gira }));
    return { ...torneoDeAfueraPublico(t), costo: monto(t.costo), elegida, puedePagarla: !elegida && !motivo, motivo };
  });

  return {
    semana: mundo.semana, acciones: { ...acciones, porGira: B.acciones.gira, porBeca: B.acciones.beca },
    beca: {
      costo: monto(costo), semanas: B.beca.semanas, edades: { desde: B.beca.edad[0], hasta: B.beca.edad[1] }, elegido: decisiones.beca ?? null,
      enCurso: enCurso && {
        alumnoId: enCurso.alumnoId, alumno: enCurso.alumno, desde: fechaDeLaSemana(enCurso), hasta: fechaDeLaSemana(enCurso.hasta), faltan: semanasParaVolver(mundo, enCurso), costo: monto(enCurso.costo),
        mejora: unDecimal(nivelGeneral(mundo.jugadores.find((j) => j.id === enCurso.alumnoId)) - enCurso.nivelAlIr),
      },
    },
    giras: { porAnio: B.gira.porAnio, quedan: Math.max(0, quedan), elegidas: giras },
    alumnos: alumnosOrdenados(partida, decisiones).map((resumen) => {
      const alumno = alumnos.get(resumen.id);
      const elegido = decisiones.beca === resumen.id;
      const motivoBeca = elegido ? null : motivoDeNoBecar(partida, alumno) ?? porLaSemana;
      const motivoGira = motivoDeNoIrDeGira(partida, alumno);
      return { ...resumen, beca: { elegido, puede: !elegido && !motivoBeca, motivo: motivoBeca }, gira: { puede: !motivoGira, motivo: motivoGira } };
    }),
    torneos: alumnoId ? torneosDe(alumnos.get(alumnoId)) : null,
    historial: [...becasHechas(entrenador)].reverse().map((h) => ({ ...h, costo: monto(h.costo), prestigio: h.prestigio, cuando: fechaDeLaSemana(h) })),
  };
}
