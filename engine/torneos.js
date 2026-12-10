// Torneos: piezas comunes (zonas todos contra todos, llaves de eliminación directa) y el torneo de las
// Súper Series (zonas de 3 o 4, pasan los 2 primeros a una llave). El Grand Slam (grandSlam.js) arma
// sus instancias con las mismas piezas.
// Las categorías por edad están en data/categorias.js y los cuadros de cada fecha se arman en circuito.js.
//
// Resultado de cada jugador: { id, puesto (texto), nivel }. El nivel dice hasta dónde llegó:
// 1 campeón, 2 final, 3 semifinal, 4 cuartos, 5 octavos… y los eliminados en zona siguen después de
// la última ronda de la llave (3º de zona y 4º de zona). Con el nivel se reparten los puntos de la
// Carrera de Campeones (data/ranking.js) y se desempata el ranking.

import { jugarPartido } from './partido/partido.js';
import { aplicarEfectosPartido } from './partido/efectos.js';
import { aplicarPuntosPartido } from './federacion.js';

/** Valor de siembra por defecto: el último ranking publicado. */
export function siembraFederacion(jugador) {
  return jugador.federacion?.puntosPublicados ?? jugador.elo;
}

/**
 * Crea la función que juega un partido de un torneo: simula (o deja jugar a la interfaz), aplica
 * efectos y puntos de ranking, y lo anota en la lista de partidos.
 * @param {object} op
 * @param {string|null} op.competencia clave de COEFICIENTES_COMPETENCIA, o null si no suma al ranking
 * @param {function} [op.jugarPartidoDe] (jugadorA, jugadorB, info) => resultado | null (null = simular)
 * @returns {function(a, b, ronda, opciones?): ganador}
 */
export function crearFuncionJugar({ azar, nombre, partidos, competencia = null, importante = false, jugarPartidoDe }) {
  return (a, b, ronda, { mejorDe = 5 } = {}) => {
    const r = jugarPartidoDe?.(a, b, { ronda, nombre }) ?? jugarPartido({ jugadorA: a, jugadorB: b, azar, mejorDe });
    aplicarEfectosPartido(r, a, b, { importante });
    if (competencia) {
      const [ganador, perdedor] = r.ganador === 0 ? [a, b] : [b, a];
      aplicarPuntosPartido(ganador, perdedor, competencia);
    }
    partidos.push({ ronda, aId: a.id, bId: b.id, ganadorId: r.ganadorId, sets: r.sets });
    return r.ganador === 0 ? a : b;
  };
}

/**
 * Reparte jugadores ya ordenados (mejor primero) en zonas por serpiente. Con exclusión por club:
 * en cada vuelta de la serpiente, cada jugador va a la primera zona libre de esa vuelta donde no haya
 * nadie de su club; si no hay ninguna, a la que le tocaba (pasa cuando un club tiene más jugadores
 * que zonas).
 * @returns {Array<Array>} zonas
 */
export function armarZonas(ordenados, cantidadZonas, { exclusionPorClub = true } = {}) {
  const zonas = Array.from({ length: cantidadZonas }, () => []);
  for (let inicio = 0, vuelta = 0; inicio < ordenados.length; inicio += cantidadZonas, vuelta++) {
    const libres = Array.from({ length: cantidadZonas }, (_, i) => (vuelta % 2 === 0 ? i : cantidadZonas - 1 - i));
    for (const jugador of ordenados.slice(inicio, inicio + cantidadZonas)) {
      const sinConflicto = exclusionPorClub && jugador.clubId
        ? libres.find((z) => !zonas[z].some((otro) => otro.clubId === jugador.clubId))
        : undefined;
      const destino = sinConflicto ?? libres[0];
      libres.splice(libres.indexOf(destino), 1);
      zonas[destino].push(jugador);
    }
  }
  return zonas.filter((z) => z.length);
}

/**
 * Juega una zona todos contra todos.
 * @returns {Array} la zona ordenada por partidos ganados (desempate por siembra)
 */
export function jugarZona(zona, jugar, nombreZona, valorSiembra = siembraFederacion) {
  const victorias = new Map(zona.map((j) => [j.id, 0]));
  for (let i = 0; i < zona.length; i++) {
    for (let k = i + 1; k < zona.length; k++) {
      const g = jugar(zona[i], zona[k], nombreZona);
      victorias.set(g.id, victorias.get(g.id) + 1);
    }
  }
  return [...zona].sort((x, y) => victorias.get(y.id) - victorias.get(x.id) || valorSiembra(y) - valorSiembra(x));
}

/**
 * Juega una llave de eliminación directa. Los entrantes vienen ya ubicados en su orden de cruce
 * (1 contra 2, 3 contra 4…); si son impares, el último pasa sin jugar esa ronda.
 * @param {object} [op]
 * @param {number} [op.nivelInicial] nivel del campeón (1 en una llave principal; 6 en la Elite B)
 * @param {number} [op.mejorDe7Desde] cantidad de jugadores desde la que se juega al mejor de 7
 *   (4 = desde semifinales); por defecto, todo al mejor de 5
 * @returns {{ campeon, resultados: Array<{ id, puesto, nivel }>, rondas: number }}
 *   rondas: cuántas rondas tuvo (sirve para ubicar a los eliminados en zona después de la llave)
 */
export function jugarLlave(entrantes, jugar, { nivelInicial = 1, mejorDe7Desde = 0, sufijo = '' } = {}) {
  let ronda = entrantes.filter(Boolean);
  const rondas = ronda.length > 1 ? Math.ceil(Math.log2(ronda.length)) : 0;
  const resultados = [];
  let numeroRonda = 0;
  while (ronda.length > 1) {
    const nombreRonda = nombreDeRonda(ronda.length) + sufijo;
    const nivelPerdedor = nivelInicial + rondas - numeroRonda;
    const mejorDe = ronda.length <= mejorDe7Desde ? 7 : 5;
    const siguiente = [];
    for (let i = 0; i < ronda.length; i += 2) {
      const a = ronda[i];
      const b = ronda[i + 1];
      if (!b) { siguiente.push(a); continue; }
      const g = jugar(a, b, nombreRonda, { mejorDe });
      resultados.push({ id: (g === a ? b : a).id, puesto: nombreRonda, nivel: nivelPerdedor });
      siguiente.push(g);
    }
    ronda = siguiente;
    numeroRonda++;
  }
  const campeon = ronda[0] ?? null;
  if (campeon) resultados.push({ id: campeon.id, puesto: `Campeón${sufijo}`, nivel: nivelInicial });
  return { campeon, resultados, rondas };
}

/**
 * Ordena los que pasan de zona para la llave: los de un puesto de zona contra los del otro puesto de
 * otra zona (por ejemplo, 1ros contra 2dos dados vuelta), para que no se crucen los de la misma zona.
 */
export function cruzarParaLlave(mejores, segundos) {
  const contra = [...segundos].reverse();
  const cruces = [];
  for (let i = 0; i < Math.max(mejores.length, contra.length); i++) cruces.push(mejores[i], contra[i]);
  return cruces.filter(Boolean);
}

/**
 * Torneo de una Súper Serie: zonas de 3 o 4 por serpiente (con exclusión por club), pasan los 2
 * primeros de cada zona a la llave.
 * @param {object} op
 * @param {Array} op.participantes jugadores
 * @param {object} op.azar
 * @param {string} op.nombre
 * @param {boolean} [op.importante]
 * @param {string|null} [op.competencia] clave de COEFICIENTES_COMPETENCIA si suma al ranking; null si no
 * @param {function} [op.valorSiembra] (jugador) => número para sembrar; por defecto, el último ranking publicado
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar
 * @returns {{ nombre, campeonId, posiciones: Array<{ id, puesto, nivel }>, partidos: Array }}
 */
export function jugarTorneo({ participantes, azar, nombre, importante = false, competencia = null, valorSiembra = siembraFederacion, jugarPartidoDe }) {
  const partidos = [];
  const jugar = crearFuncionJugar({ azar, nombre, partidos, competencia, importante, jugarPartidoDe });

  const sembrados = [...participantes].sort((x, y) => valorSiembra(y) - valorSiembra(x));
  const zonas = armarZonas(sembrados, Math.max(1, Math.round(sembrados.length / 3.5)));
  const ordenadas = zonas.map((zona, zi) => jugarZona(zona, jugar, `Zona ${zi + 1}`, valorSiembra));

  const llave = jugarLlave(cruzarParaLlave(ordenadas.map((z) => z[0]), ordenadas.map((z) => z[1])), jugar);
  const posiciones = [...llave.resultados];
  for (const zona of ordenadas) {
    zona.slice(2).forEach((j, i) => posiciones.push({ id: j.id, puesto: `${i + 3}º de zona`, nivel: llave.rondas + 2 + i }));
  }
  posiciones.sort((a, b) => a.nivel - b.nivel);
  return { nombre, campeonId: llave.campeon.id, posiciones, partidos };
}

function nombreDeRonda(cantidad) {
  if (cantidad <= 2) return 'Final';
  if (cantidad <= 4) return 'Semifinal';
  if (cantidad <= 8) return 'Cuartos de final';
  if (cantidad <= 16) return 'Octavos de final';
  return `Ronda de ${2 ** Math.ceil(Math.log2(cantidad))}`;
}
