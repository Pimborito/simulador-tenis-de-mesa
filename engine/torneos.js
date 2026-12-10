// Torneos: zonas (todos contra todos) y llave de eliminación directa.
// Categorías por edad: propuesta inicial, a verificar contra FeTeMBA y FATM (pendiente en el registro).

import { jugarPartido } from './partido/partido.js';
import { aplicarEfectosPartido } from './partido/efectos.js';
import { aplicarPuntosPartido } from './federacion.js';

export const CATEGORIAS = {
  sub11: { nombre: 'Sub-11', edadMin: 0, edadMax: 10 },
  sub13: { nombre: 'Sub-13', edadMin: 11, edadMax: 12 },
  sub15: { nombre: 'Sub-15', edadMin: 13, edadMax: 14 },
  sub19: { nombre: 'Sub-19', edadMin: 15, edadMax: 18 },
  mayores: { nombre: 'Mayores', edadMin: 19, edadMax: 39 },
  maxi: { nombre: 'Maxi', edadMin: 40, edadMax: 120 },
};

export function categoriaDeEdad(edad) {
  const e = Math.floor(edad);
  return Object.keys(CATEGORIAS).find((c) => e >= CATEGORIAS[c].edadMin && e <= CATEGORIAS[c].edadMax);
}

/**
 * Juega un torneo completo.
 * @param {object} op
 * @param {Array} op.participantes jugadores
 * @param {object} op.azar
 * @param {string} op.nombre
 * @param {number} [op.mejorDe]
 * @param {boolean} [op.importante]
 * @param {string|null} [op.competencia] clave de COEFICIENTES_COMPETENCIA si suma al ranking de la federación;
 *   null para torneos que no suman (amistosos, internos)
 * @param {function} [op.valorSiembra] (jugador) => número para sembrar; por defecto, el último ranking publicado
 * @param {function} [op.jugarPartidoDe] permite que la interfaz juegue en modo 2 los partidos del jugador:
 *   (jugadorA, jugadorB, info) => resultado | null (null = simular con IA)
 * @returns {{ nombre, campeonId, posiciones: Array<{ id, puesto, orden }>, partidos: Array }}
 *   orden: posición final compartida (1 campeón, 2 finalista, 3 semifinalistas, 5 cuartos…; zona al final)
 */
export function jugarTorneo({ participantes, azar, nombre, mejorDe = 5, importante = false, competencia = null, valorSiembra = siembraFederacion, jugarPartidoDe }) {
  const partidos = [];
  const jugar = (a, b, ronda) => {
    const r = jugarPartidoDe?.(a, b, { ronda, nombre }) ?? jugarPartido({ jugadorA: a, jugadorB: b, azar, mejorDe });
    aplicarEfectosPartido(r, a, b, { importante });
    if (competencia) {
      const [ganador, perdedor] = r.ganador === 0 ? [a, b] : [b, a];
      aplicarPuntosPartido(ganador, perdedor, competencia);
    }
    partidos.push({ ronda, aId: a.id, bId: b.id, ganadorId: r.ganadorId, sets: r.sets });
    return r.ganador === 0 ? a : b;
  };

  // Siembra por ranking de la federación y zonas en serpentina, de 3 o 4 jugadores.
  const sembrados = [...participantes].sort((x, y) => valorSiembra(y) - valorSiembra(x));
  const cantidadZonas = Math.max(1, Math.round(sembrados.length / 3.5));
  const zonas = Array.from({ length: cantidadZonas }, () => []);
  sembrados.forEach((j, i) => {
    const vuelta = Math.floor(i / cantidadZonas);
    const indice = vuelta % 2 === 0 ? i % cantidadZonas : cantidadZonas - 1 - (i % cantidadZonas);
    zonas[indice].push(j);
  });

  // Zonas: todos contra todos; pasan los 2 primeros.
  const clasificados = [];
  const eliminadosEnZona = [];
  zonas.forEach((zona, zi) => {
    const victorias = new Map(zona.map((j) => [j.id, 0]));
    for (let i = 0; i < zona.length; i++) {
      for (let k = i + 1; k < zona.length; k++) {
        const g = jugar(zona[i], zona[k], `Zona ${zi + 1}`);
        victorias.set(g.id, victorias.get(g.id) + 1);
      }
    }
    const orden = [...zona].sort((x, y) => victorias.get(y.id) - victorias.get(x.id) || valorSiembra(y) - valorSiembra(x));
    clasificados.push(...orden.slice(0, 2));
    eliminadosEnZona.push(...orden.slice(2));
  });

  // Llave: primeros de zona contra segundos de otra zona.
  const primeros = clasificados.filter((_, i) => i % 2 === 0);
  const segundos = clasificados.filter((_, i) => i % 2 === 1).reverse();
  let ronda = [];
  for (let i = 0; i < primeros.length; i++) ronda.push(primeros[i], segundos[i]);
  ronda = ronda.filter(Boolean);

  const posiciones = [];
  while (ronda.length > 1) {
    const siguiente = [];
    const nombreRonda = nombreDeRonda(ronda.length);
    for (let i = 0; i < ronda.length; i += 2) {
      const a = ronda[i];
      const b = ronda[i + 1];
      if (!b) { siguiente.push(a); continue; }
      const g = jugar(a, b, nombreRonda);
      const perdedor = g === a ? b : a;
      posiciones.push({ id: perdedor.id, puesto: nombreRonda, orden: 2 ** Math.ceil(Math.log2(ronda.length)) / 2 + 1 });
      siguiente.push(g);
    }
    ronda = siguiente;
  }
  const campeon = ronda[0];
  posiciones.push({ id: campeon.id, puesto: 'Campeón', orden: 1 });
  for (const j of eliminadosEnZona) posiciones.push({ id: j.id, puesto: 'Zona', orden: clasificados.length + 1 });

  return { nombre, campeonId: campeon.id, posiciones: posiciones.reverse(), partidos };
}

function siembraFederacion(jugador) {
  return jugador.federacion?.puntosPublicados ?? jugador.elo;
}

function nombreDeRonda(cantidad) {
  if (cantidad <= 2) return 'Final';
  if (cantidad <= 4) return 'Semifinal';
  if (cantidad <= 8) return 'Cuartos de final';
  if (cantidad <= 16) return 'Octavos de final';
  return `Ronda de ${cantidad}`;
}
