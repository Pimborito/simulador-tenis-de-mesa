// Lo que muestra el marco de todas las pantallas del entrenador (v0.46): la barra de arriba, el aviso del menú y el
// ticker de abajo.

import { fechaDeLaSemana, alumnosOrdenados, partirNombre } from './comun.js';
import { avisosDelInicio } from './inicio.js';

export function vistaDelMarco(partida, decisiones, ticker = null) {
  const fecha = fechaDeLaSemana(partida.mundo);
  const { nombre, apellido } = partirNombre(partida.entrenador.nombre);
  return {
    fecha: fecha.texto, fechaCorta: fecha.corto,
    entrenador: { nombre, apellido, corto: `${nombre[0]}. ${apellido}`.toUpperCase() },
    avisos: avisosDelInicio(partida, decisiones).length,
    // El ticker cuenta lo que pasó en la última semana jugada (lo da la sesión); vacío hasta la primera.
    ticker,
    alumnos: alumnosOrdenados(partida, decisiones).length,
  };
}
