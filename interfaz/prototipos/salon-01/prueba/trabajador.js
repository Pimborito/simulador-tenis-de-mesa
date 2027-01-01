// El trabajador de la prueba del salón: un club propio armado por el motor y, encima, lo que pide cada caso (ver `comun/trabajador.js`).

import { armarSituacion } from '../../../../engine/vidaDePrueba/situaciones.js';
import { atender } from '../../comun/trabajador.js';
import { CASOS, NICO } from './casos.js';

/** Pone en el club lo del caso, sin jugar los años que llevaría. */
function armar({ mesas, deTorneo, socios, condicion, mejoras, obra, centro }) {
  const partida = armarSituacion('clubPropio', { semilla: 7, nombre: NICO.nombre, sexo: NICO.sexo });
  if (!mesas) return partida;
  const { mundo, club: { clubId } } = partida; const club = mundo.clubes.find((c) => c.id === clubId);
  Object.assign(club, { mesas, mesasDeTorneo: deTorneo, mejoras: [...mejoras], condicion: { mesas: condicion, mejoras: {} } });
  if (obra) club.obras = [{ que: 'mejora', ...obra }];
  if (centro) { const hoy = { anio: mundo.anio, semana: mundo.semana }; club.altoRendimiento = { desde: hoy, semanas: 0, sinPagar: 0, entrenador: { tipo: 'conExperiencia', nombre: 'Marcos Ledesma', desde: hoy }, alumnos: [], clinica: [], vinieron: [], pasaron: [] }; }
  const faltan = socios - mundo.jugadores.filter((j) => j.clubId === clubId).length;
  for (const j of mundo.jugadores.filter((j) => j.esNpc && !j.retirado && j.clubId !== clubId).slice(0, Math.max(0, faltan))) j.clubId = clubId;
  partida.club.caja.saldo = 6e6;
  return partida;
}

atender({ casos: CASOS.map((c) => ({ ...c, crear: () => armar(c) })), nuevo: NICO, partidas: new URL('../../comun/prueba/partidas/', import.meta.url) });
