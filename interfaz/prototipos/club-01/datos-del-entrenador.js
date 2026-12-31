// De lo que contesta la API a lo que muestra Mi club del entrenador: el club donde trabaja, su principal y lo que falta para el puesto. Funciones puras.

import { escudoDe } from '../comun/escudo.js';
import { escalon } from '../comun/estados.js';
import { RELACIONES } from './datos.js';

const PUESTOS = { ayudante: 'Ayudante', principal: 'Principal' };

/** Un club y lo que pide para hacerlo principal. */
const clubQuePide = (c) => ({ id: c.clubId, nombre: c.club, escudo: escudoDe(c.clubId, c.club, c.identidadDelClub), tamano: c.tamano.nombre, texto: c.texto, aclaracion: c.aclaracion, pide: c.pide });

/** El suyo aparte y los demás. Con club propio no hay puesto que buscar: la pestaña no está. */
function puestoALaVista({ rol, puesto, consejos }) {
  if (!puesto.disponible) return { hay: false, otros: [] };
  const clubes = puesto.clubes.map((c) => ({ ...clubQuePide(c), suyo: c.esTuClub }));
  return {
    hay: true, ayudante: rol === 'ayudante', suyo: clubes.find((c) => c.suyo) ?? null, loDelPrincipal: consejos.puesto?.texto ?? null,
    tiempo: puesto.tiempo?.texto ?? null, otros: clubes.filter((c) => !c.suyo),
  };
}

function principalALaVista({ principal }) {
  if (!principal) return { hay: false };
  return { hay: true, nombre: principal.nombre, caracter: principal.caracter.nombre, especialidad: principal.especialidad.nombre, relacionTexto: escalon(RELACIONES, principal.relacion)[1], porQueSeMovio: principal.porQueSeMovio };
}

/** Todo lo que se ve: lo de cada pestaña. Las tres llevan al costado la camiseta del club. */
export function clubDeEntrenadorALaVista({ estado, inicio, mundo, club, consejos, puesto, economia, prenda = null }) {
  const { rol } = estado.persona;
  const enElMundo = mundo.clubes.activos.find((c) => c.id === inicio.clubId);
  const camiseta = { clubId: inicio.clubId, club: inicio.club, escudo: escudoDe(inicio.clubId, inicio.club, inicio.identidadDelClub), prenda };
  return {
    fecha: estado.fechaEscrita.replace(/^./, (c) => c.toUpperCase()), saldo: economia.saldo,
    club: { ...camiseta, propio: club.tiene, zona: enElMundo?.zona, nivel: enElMundo?.nivel, socios: enElMundo?.socios, mesas: enElMundo?.mesas, puesto: PUESTOS[rol], alumnos: inicio.alumnos.tiene, sueldo: inicio.sueldo },
    principal: principalALaVista(consejos),
    puesto: puestoALaVista({ rol, puesto, consejos }),
  };
}
