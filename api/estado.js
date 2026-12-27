// El "dónde estamos" (v0.49): lo que la interfaz lee para saber qué pantalla mostrar y qué puede hacer.
//   estado: 'menu'              no hay partida: se puede crear una (con `opciones`)
//           'decidiendoSemana'  se pueden poner decisiones y acciones y pasar la semana
//           'frenoPendiente'    hay algo que contestar antes de seguir (`freno`)
//           'finDeVida'         la vida terminó: se ve el legado y se puede renacer

import { manoDe } from '../engine/partido/mesa.js';
import { fechaEscrita } from './formato.js';
import { delClub } from './vistas/clubes.js';
import { acciones, OPCIONES_DE_PARTIDA } from './acciones.js';

/** La persona del usuario, lista para dibujar. */
function persona(partida) {
  const { usuario, entrenador } = partida;
  const clubId = partida.etapa === 'entrenador' ? entrenador?.clubId ?? null : usuario.clubId;
  return {
    nombre: usuario.nombre, edad: usuario.edad, sexo: usuario.sexo, estilo: usuario.estilo, zona: usuario.zona, mano: manoDe(usuario), aspecto: usuario.aspecto,
    ...delClub(partida, clubId),
    rol: partida.etapa === 'entrenador' ? (entrenador.rol ?? 'sinClub') : partida.etapa === 'jugador' ? 'jugador' : 'retirado',
  };
}

/**
 * @param {object|null} partida
 * @param {{ frenos: Array, decisiones: object }} sesion
 */
export function estadoDelJuego(partida, sesion) {
  if (!partida) return { estado: 'menu', opciones: OPCIONES_DE_PARTIDA };
  const base = {
    etapa: partida.etapa, fecha: { anio: partida.mundo.anio, semana: partida.mundo.semana }, fechaEscrita: fechaEscrita(partida.mundo),
    persona: persona(partida), vidasCompletadas: partida.vidas.length, dePrueba: Boolean(partida.dePrueba),
  };
  if (sesion.frenos.length) {
    return { estado: 'frenoPendiente', ...base, freno: sesion.frenos[0].publico, frenosPendientes: sesion.frenos.length };
  }
  if (partida.etapa === 'retirado') {
    return { estado: 'finDeVida', ...base, vida: partida.vidas.at(-1), acciones: acciones(partida) };
  }
  return { estado: 'decidiendoSemana', ...base, decisionesPuestas: Object.keys(sesion.decisiones), acciones: acciones(partida) };
}
