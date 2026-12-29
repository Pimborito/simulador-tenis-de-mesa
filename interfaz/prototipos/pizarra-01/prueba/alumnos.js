// El trabajador de las pantallas del entrenador que muestran alumnos (pizarra, planilla y oficina): sus casos, que son situaciones del motor (ver `comun/trabajador.js`).

import { armarSituacion } from '../../../../engine/vidaDePrueba/situaciones.js';
import { atender } from '../../comun/trabajador.js';
import { NICO } from './casos.js';

/** El trabajador de la prueba de una pantalla del entrenador, con sus casos. */
export function atenderAlEntrenador(casos) {
  atender({ casos: casos.map((c) => ({ ...c, crear: () => armarSituacion(c.situacion, { semilla: 7, nombre: NICO.nombre, sexo: NICO.sexo }) })), nuevo: NICO, partidas: new URL('../../comun/prueba/partidas/', import.meta.url) });
}
