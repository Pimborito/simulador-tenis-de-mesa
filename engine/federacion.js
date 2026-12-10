// Ranking de la federación: el ranking visible de puntos y posición que define la división de cada jugador
// y se usa para los sorteos. El nivel real de cada jugador (ELO, engine/ranking.js) sigue oculto.

import {
  DIVISIONES, CUPO_HONOR, FECHAS_PARA_INACTIVO, FACTOR_GANADOR, FACTOR_PERDEDOR, TABLA_PUNTOS,
} from '../data/ranking.js';

/**
 * Datos de federación de un jugador nuevo: entra en la última división y no figura en el ranking
 * hasta que juegue su primera fecha.
 */
export function crearFichaFederacion(puntos = 0) {
  return { puntos, posicion: null, division: 'octava', fechasSinJugar: 0, inactivo: true };
}

/** Puntos que mueve un partido según la tabla: devuelve { suma, resta }. */
export function puntosDelPartido(ganador, perdedor) {
  const diferencia = Math.abs(ganador.federacion.puntos - perdedor.federacion.puntos);
  const tramo = TABLA_PUNTOS.find((t) => diferencia <= t.hasta);
  const ganoElFavorito = ganador.federacion.puntos >= perdedor.federacion.puntos;
  const valor = ganoElFavorito ? tramo.esperado : tramo.sorpresa;
  return { suma: valor * FACTOR_GANADOR, resta: valor * FACTOR_PERDEDOR };
}

export function aplicarPuntosPartido(ganador, perdedor) {
  const { suma, resta } = puntosDelPartido(ganador, perdedor);
  ganador.federacion.puntos += suma;
  perdedor.federacion.puntos = Math.max(0, perdedor.federacion.puntos - resta);
  return { suma, resta };
}

/**
 * Después de cada fecha: quien jugó vuelve a figurar; quien no jugó suma una fecha sin jugar
 * y con 2 seguidas queda inactivo (conserva el puntaje).
 * @param {Array} jugadores todos los jugadores con ficha
 * @param {Set} jugaron ids de quienes jugaron la fecha
 */
export function registrarFecha(jugadores, jugaron) {
  for (const j of jugadores) {
    if (j.retirado) continue;
    const f = j.federacion;
    if (jugaron.has(j.id)) {
      f.fechasSinJugar = 0;
      f.inactivo = false;
    } else {
      f.fechasSinJugar += 1;
      if (f.fechasSinJugar >= FECHAS_PARA_INACTIVO) f.inactivo = true;
    }
  }
}

/**
 * Recalcula posiciones y divisiones.
 * Honor: los primeros 24. El resto de los activos se reparte en partes iguales de 1ra a 8va.
 * Los inactivos no figuran: su división se calcula por puntaje con los cortes actuales,
 * para saber dónde juegan si vuelven.
 * @returns {{ cortes: Array<{ division, puntosMinimos }>, rankeados: number }}
 */
export function recalcularRanking(jugadores) {
  const activos = jugadores.filter((j) => !j.retirado && !j.federacion.inactivo).sort((a, b) => b.federacion.puntos - a.federacion.puntos);
  const resto = Math.max(0, activos.length - CUPO_HONOR);
  const porDivision = Math.max(1, Math.ceil(resto / (DIVISIONES.length - 1)));

  const cortes = [];
  activos.forEach((j, i) => {
    const division = i < CUPO_HONOR ? 'honor' : DIVISIONES[Math.min(DIVISIONES.length - 1, 1 + Math.floor((i - CUPO_HONOR) / porDivision))];
    j.federacion.posicion = i + 1;
    j.federacion.division = division;
    const ultimo = cortes[cortes.length - 1];
    if (!ultimo || ultimo.division !== division) cortes.push({ division, puntosMinimos: j.federacion.puntos });
    else ultimo.puntosMinimos = j.federacion.puntos;
  });

  for (const j of jugadores) {
    if (j.retirado || !j.federacion.inactivo) continue;
    j.federacion.posicion = null;
    const corte = cortes.find((c) => j.federacion.puntos >= c.puntosMinimos);
    j.federacion.division = corte?.division ?? 'octava';
  }
  return { cortes, rankeados: activos.length };
}

/** División inmediata superior (la que se puede jugar además de la propia), o null en Honor. */
export function divisionSuperior(division) {
  const i = DIVISIONES.indexOf(division);
  return i > 0 ? DIVISIONES[i - 1] : null;
}
