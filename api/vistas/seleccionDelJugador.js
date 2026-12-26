// La Selección del jugador (v0.109.0): en qué selecciones está, los selectivos que vienen y los torneos a los que lo puede llevar la federación. Las reglas y los
// textos están en engine/carrera/seleccionDelJugador.js.

import { CATEGORIAS_SELECCION, SELECTIVOS } from '../../data/internacional/seleccion.js';
import { selectivosQueVienen, susSelecciones, torneosConLaSeleccion } from '../../engine/carrera/seleccionDelJugador.js';
import { fechaDeLaSemana } from './comun.js';

const conNombre = (clave) => ({ clave, nombre: CATEGORIAS_SELECCION[clave].nombre });

export function vistaDeLaSeleccionDelJugador(partida, decisiones = {}) {
  const { mundo } = partida;
  return {
    semana: mundo.semana,
    selecciones: susSelecciones(partida).map((s) => ({ ...s, categoria: conNombre(s.categoria) })),
    selectivos: selectivosQueVienen(partida, decisiones).map(({ semana, categoria, ...s }) => ({ ...s, categoria: conNombre(categoria), cuando: fechaDeLaSemana({ anio: mundo.anio, semana }) })),
    torneos: torneosConLaSeleccion(partida, decisiones).map(({ torneo, clave, anio, semana, categoria, faltan, estado, noVa, texto }) => ({ clave, nombre: torneo, categoria: conNombre(categoria), cuando: fechaDeLaSemana({ anio, semana }), faltan, estado, noVa, texto })),
    lugares: { convocados: SELECTIVOS.convocados, porRanking: SELECTIVOS.porRanking, seleccion: SELECTIVOS.plazas },
  };
}
