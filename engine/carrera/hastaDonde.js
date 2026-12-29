// Hasta dónde llegó una vida, en tres escalones que solo suben (v0.106.0; decidido con Román el 23/12/2026): `comedor` (recién empieza), `club` (ya está metido en el
// deporte) y `granTorneo` (jugó, ganó o dirigió en lo grande). Con eso la pantalla principal elige la imagen de la mesa. No cambia nada del juego. El escalón queda en
// `carrera.hastaDonde` (opcional), que renace con cada vida.

import { DIVISIONES } from '../../data/ranking.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { juegaFederacion } from '../tmt.js';

export const ESCALONES = ['comedor', 'club', 'granTorneo'];

const DESDE_SUB = 19;
const AMATEUR = ['tmt', 'interescuelas'];

/**
 * Si una categoría cuenta como grande: Sub-19 para arriba (también Todo Competidor y Maxi). Las de chicos llevaban al gran torneo a los 10 años.
 * @param {string|null} categoria su nombre o su clave ("Sub-15 Caballeros", "sub19"); si nombra varias, vale la última
 */
export function esDeGrandes(categoria) {
  const sub = [...String(categoria ?? '').matchAll(/sub-?(\d+)/gi)].at(-1);
  return !sub || Number(sub[1]) >= DESDE_SUB;
}

/** Un torneo de su lista que lo lleva arriba: con la Selección, o ganado en el Campeonato Argentino o en un abierto que no sea un Regional. */
function esDeLosGrandes(t, viajes) {
  if (t.wo || !esDeGrandes(t.categoria)) return false;
  if (t.tipo === 'continental') return true;
  if (t.tipo === 'wtt') return viajes.some((v) => (v.conLaSeleccion ?? v.pagaLaFederacion) && v.evento === t.nombre && v.anio === t.anio && v.semana === t.semana);
  const gano = t.nivel === 1 && (t.llave ?? 'A') === 'A';
  return gano && (t.tipo === 'nacional' || (t.tipo === 'abierto' && !t.nombre.startsWith(TORNEOS_ABIERTOS.regionalAbierto.nombre)));
}

/** Tolera que falten las listas: las partidas de formatos viejos no las traen. */
function llegoAlGranTorneo({ carrera, usuario, entrenador: e }) {
  const { titulosEuropa = 0, viajes } = usuario.historial;
  if (titulosEuropa > 0 || (carrera.torneos ?? []).some((t) => esDeLosGrandes(t, viajes))) return true;
  if (!e) return false;
  const medallaDeGrandes = e.tecnico && esDeGrandes(e.tecnico.categoria) && e.tecnico.torneos.some((t) => Object.values(t.medallas).some((n) => n > 0));
  return Boolean(medallaDeGrandes) || (e.titulosNacionalesDeAlumnos ?? 0) > 0 || (e.cargosDeTecnico ?? []).some((c) => c.categoria === 'mayores');
}

/** Entra al club el entrenador desde que empieza y el jugador que, ya federado, sale de la división más baja o gana su primer título (los del TMT y el Interescuelas no). */
function llegoAlClub({ entrenador, usuario, carrera }) {
  if (entrenador) return true;
  const subio = juegaFederacion(usuario) && usuario.federacion.posicion != null && usuario.federacion.division !== DIVISIONES.at(-1);
  return subio || Object.entries(carrera.titulos).some(([clave, n]) => n > 0 && !AMATEUR.includes(clave));
}

/** El escalón de la vida de hoy: el más alto entre el que ya tenía y el que le toca. */
export function hastaDondeLlego(partida) {
  const hoy = llegoAlGranTorneo(partida) ? 'granTorneo' : llegoAlClub(partida) ? 'club' : 'comedor';
  return ESCALONES[Math.max(ESCALONES.indexOf(partida.carrera.hastaDonde ?? 'comedor'), ESCALONES.indexOf(hoy))];
}

/** Lo anota al cerrar la semana, para que no baje aunque después baje de división. */
export function anotarHastaDonde(partida) {
  partida.carrera.hastaDonde = hastaDondeLlego(partida);
}
