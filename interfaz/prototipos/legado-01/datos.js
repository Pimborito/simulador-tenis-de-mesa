// De lo que contesta la API a lo que muestra el libro de toda la vida. Funciones puras: no tocan la pantalla.

import { resumenALaVista } from '../resumen-01/datos.js';

const DEJE = { voluntario: 'Porque quise', obligatorio: 'Por la edad', quiebra: 'La plata no dio más' };
const CON_EL_CLUB = { vender: 'Lo vendí', cerrar: 'Lo cerré', traspasar: 'Se lo dejé a un alumno' };

/** Los años en que compitió: los que tienen algún partido o título. Quien empezó enseñando no tiene ninguno. */
export const aniosJugados = (historia) => historia.anios.filter((a) => a.partidos || a.titulos.length);

/**
 * @param {{ estado: object, legado: object, historia: object, retratoDeJugador: string | null, retrato: string }} leido
 * `retratoDeJugador`: con la edad a la que dejó de jugar (null si no jugó); `retrato`: como está al final
 */
export function legadoALaVista({ estado: { persona, fechaEscrita: fecha }, legado, historia, retratoDeJugador, retrato }) {
  const { vidaActual: vida, vidasAnteriores, metas, logros } = legado;
  const { retiro, patrimonio } = vidasAnteriores.at(-1); // la última es la que acaba de terminar
  const jugados = aniosJugados(historia);
  const jugador = jugados.length ? resumenALaVista({ persona, fecha, legado, historia: { ...historia, club: jugados.at(-1).club }, retrato: retratoDeJugador }) : null;
  const e = vida.entrenador;
  return {
    fecha, nombre: vida.nombre, sexo: persona.sexo, jugador,
    entrenador: {
      retrato, club: historia.club, desde: jugador?.hasta ?? vida.desde.anio, hasta: retiro.anio,
      alumnos: e.alumnosFormados, prestigio: Math.round(e.prestigio), curso: e.nivelDeCurso, escuelitas: e.escuelitas.length, clubesPropios: e.clubesPropios,
      selecciones: e.seleccion.cargos, medallas: e.seleccion.medallas,
      titulos: Object.entries(e.titulosDeAlumnos).filter(([, veces]) => veces).map(([clave, veces]) => ({ clave, veces })),
    },
    final: {
      puntaje: Math.round(vida.puntaje), edad: retiro.edad, anio: retiro.anio, porque: DEJE[retiro.motivo], conElClub: CON_EL_CLUB[retiro.club] ?? null, patrimonio: patrimonio?.texto ?? null,
      metas: { ...metas, lista: metas.lista.filter((m) => m.cumplida).map((m) => ({ titulo: m.titulo, metal: m.dificultad.clave })) },
      logros: { obtenidos: logros.obtenidos, total: logros.total },
    },
    anteriores: vidasAnteriores.slice(0, -1).map((v) => ({ nombre: v.nombre, desde: v.desde.anio, hasta: v.hasta.anio, puntaje: Math.round(v.puntaje) })).reverse(),
  };
}
