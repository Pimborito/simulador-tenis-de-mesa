// El trabajador de las pantallas del entrenador que muestran alumnos (pizarra y planilla): los casos (ver `comun/trabajador.js`) y lo que se le pidió al motor y todavía no manda (`registro/cambios-interfaz-claude.md`):
// en `plantel` y `ficha`, el aspecto, la mano y el estilo de cada alumno, y su sesión; y el mensaje que la cambia. Sale de las mismas funciones del motor. Cuando lo mande, acá sobra.

import { ATRIBUTOS } from '../../../../data/atributos.js';
import { EJERCICIOS } from '../../../../data/ejercicios.js';
import { crearAspecto } from '../../../../engine/carrera/aspecto.js';
import { ejerciciosDelClub } from '../../../../engine/carrera/profe.js';
import { alumnosDelEntrenador, profeDelEntrenador } from '../../../../engine/entrenador/profeDelUsuario.js';
import { manoDe } from '../../../../engine/partido/mesa.js';
import { armarSituacion } from '../../../../engine/vidaDePrueba/situaciones.js';
import { titulosEscritos } from '../../../../api/vistas/legado.js';
import { atender } from '../../comun/trabajador.js';
import { NICO } from './casos.js';

const MAXIMO = 3;
let elegido = null; // el plan de sesiones de esta semana, sin jugar

const planDe = ({ mundo, entrenador }) => elegido ?? profeDelEntrenador(mundo, entrenador)?.plan ?? { grupo: null, porAlumno: {} };
const delCatalogo = (clave) => ({ clave, nombre: EJERCICIOS[clave].nombre });
const trabaja = (clave) => Object.entries(EJERCICIOS[clave].atributos).sort(([, a], [, b]) => b - a).map(([k]) => ATRIBUTOS[k].nombre);

function conLoPedido(datos, partida) {
  const a = alumnosDelEntrenador(partida.mundo, partida.entrenador).find((x) => x.id === datos.id);
  return { ...datos, aspecto: crearAspecto(a, { semilla: partida.semilla }), mano: manoDe(a), estilo: a.estilo, sesion: { maximo: MAXIMO, ejercicios: (planDe(partida).porAlumno?.[a.id] ?? []).map(delCatalogo), opciones: ejerciciosDelClub(a.edad).map((c) => ({ ...delCatalogo(c), trabaja: trabaja(c) })) } };
}

function sesionDelAlumno(partida, { id, ejercicios }, juego) {
  const { grupo = null, porAlumno = {} } = planDe(partida); const { [id]: _, ...losDemas } = porAlumno;
  elegido = { grupo, porAlumno: ejercicios ? { ...losDemas, [id]: ejercicios } : losDemas };
  return juego.enviar({ tipo: 'decidir', decision: { plan: elegido } });
}

/** El trabajador de la prueba de una pantalla del entrenador, con sus casos. */
export function atenderAlEntrenador(casos) {
  atender({
    casos: casos.map((c) => ({ ...c, crear: () => armarSituacion(c.situacion, { semilla: 7, nombre: NICO.nombre, sexo: NICO.sexo }) })), nuevo: NICO, partidas: new URL('../../comun/prueba/partidas/', import.meta.url),
    propios: { sesionDelAlumno },
    alContestar(mensaje, respuesta, partida) {
      if (['caso', 'jugarSemana', 'continuar'].includes(mensaje.tipo)) elegido = null;
      // El nombre de cada título que ganó un alumno en la semana.
      if (respuesta.titulos) respuesta = { ...respuesta, titulos: respuesta.titulos.map((t) => ({ ...t, texto: titulosEscritos({ [t.titulo]: 1 })[0]?.texto })) };
      return mensaje.tipo === 'ver' && mensaje.pantalla === 'ficha' && respuesta.ok ? { ...respuesta, datos: conLoPedido(respuesta.datos, partida) } : respuesta;
    },
  });
}
