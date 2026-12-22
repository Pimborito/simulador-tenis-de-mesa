// Grand Slam Todo Competidor: cinco instancias encadenadas (data/grandSlam.js). Mezcla a todas las
// divisiones: un jugador de 8va que gana sus zonas puede llegar a cruzarse con los de Honor. Suma doble
// al ranking (×2 al ganar, ×1 al perder) y doble a la Carrera de Campeones de Honor (solo Elite A y B).
// Es lo que acerca el ranking al nivel de los chicos que mejoran más rápido de lo que sube su puntaje.
// No cambia quién está activo: eso lo definen solo las Súper Series de Todo Competidor.

import { crearFuncionJugar, armarZonas, jugarZona, jugarLlave, cruzarParaLlave, siembraFederacion, marcarAusentes } from './torneos.js';
import { registrarFecha, recalcularRanking, mejorResultado } from './federacion.js';
import { puedeAnotarse, ausenciasDeLaFecha } from './wo.js';
import { juegaFederacion } from './tmt.js';
import { INSTANCIAS_GRAN_SLAM, JUGADORES_POR_ZONA, ELITE_A_MEJOR_DE_7_DESDE, NIVEL_CAMPEON_ELITE_B } from '../data/grandSlam.js';
import { DIVISIONES } from '../data/ranking.js';

/** Inscripción de un jugador del mundo: como al Todo Competidor (los menores de 13 van menos). */
function seInscribeNpc(j, azar) {
  const frecuencia = j.frecuenciaTorneos ?? 0.6;
  return azar.chance(j.edad < 13 ? frecuencia * 0.5 : frecuencia);
}

/**
 * Reparte a los inscriptos en su instancia de arranque y corre los cortes para que, contando a los
 * que suben de la instancia anterior, las zonas queden de 4: si sobran, los mejores de la instancia
 * arrancan en la siguiente. En Pre-Qually puede haber zonas de 3; en Elite, si no cierra, también.
 * @returns {Array<Array>} directos de cada instancia, ordenados por ranking
 */
export function repartirEnInstancias(inscriptos) {
  const ordenados = [...inscriptos].sort((a, b) => siembraFederacion(b) - siembraFederacion(a));
  const directos = INSTANCIAS_GRAN_SLAM.map((inst) => ordenados.filter((j) => inst.divisiones.includes(j.federacion.division)));
  const ultima = directos.length - 1;
  let quienesSuben = 0;
  for (let i = 0; i < directos.length; i++) {
    const sobran = (directos[i].length + quienesSuben) % JUGADORES_POR_ZONA;
    if (i > 0 && i < ultima && sobran && directos[i].length >= sobran) {
      directos[i + 1].push(...directos[i].splice(0, sobran));
      directos[i + 1].sort((a, b) => siembraFederacion(b) - siembraFederacion(a));
    }
    quienesSuben = Math.ceil((directos[i].length + quienesSuben) / JUGADORES_POR_ZONA);
  }
  return directos;
}

/**
 * En qué llave del Grand Slam jugó alguien y hasta dónde llegó en ella (1 es el campeón de esa llave), o null si no llegó a la llave de esa instancia.
 * @param {object} torneo uno de los de `jugarGrandSlam`
 * @returns {{ llave: string, nivel: number, wo: boolean }|null} llave: clave de LLAVES_GRAN_SLAM
 */
export function llaveDelJugador(torneo, id) {
  const p = torneo.posiciones.find((x) => x.id === id);
  if (!p) return null;
  const enLaB = Boolean(torneo.eliteB?.has(id));
  return { llave: torneo.instancia === 'elite' ? (enLaB ? 'eliteB' : 'eliteA') : torneo.instancia, nivel: enLaB ? p.nivel - NIVEL_CAMPEON_ELITE_B + 1 : p.nivel, wo: Boolean(p.wo) };
}

/**
 * Juega un Grand Slam completo.
 * @param {object} op
 * @param {Array} op.jugadores jugadores del mundo
 * @param {object} [op.jugadorUsuario]
 * @param {boolean|object} [op.inscripcionUsuario] si el jugador del usuario se anotó (true, o un objeto con
 *   ausencia: { motivo, certificado } si avisó que falta)
 * @param {string} op.nombreFecha
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar
 * @param {Set<string>} [op.lesionadosRecientes] ver jugarFecha
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ torneos: Array, cortes: Array, ausencias: Map, instancias: Array<{ clave, directos, zonas }> }}
 *   torneos (cada uno con su `instancia`; el de la Elite, con los ids de su llave B en `eliteB`): una llave por instancia (sin Carrera de Campeones) y la Elite (A y B) con claveCarrera
 *   'honor' y granSlam true
 */
export function jugarGrandSlam({ jugadores, azar, jugadorUsuario = null, inscripcionUsuario = null, nombreFecha, jugarPartidoDe, lesionadosRecientes = new Set(), decidirAbandono }) {
  const inscriptos = jugadores.filter((j) => j.esNpc && juegaFederacion(j) && puedeAnotarse(j, lesionadosRecientes, 'grandSlam') && seInscribeNpc(j, azar));
  if (jugadorUsuario && inscripcionUsuario) inscriptos.push(jugadorUsuario);
  const ausencias = ausenciasDeLaFecha(inscriptos, azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });

  const directos = repartirEnInstancias(inscriptos);
  const resultadosPorJugador = new Map();
  const anotar = (id, divisionIndice, nivel) => {
    if (ausencias.get(id)?.partidos === Infinity) return; // faltó a toda la fecha: no cuenta como resultado
    if (!resultadosPorJugador.has(id)) resultadosPorJugador.set(id, []);
    resultadosPorJugador.get(id).push({ divisionIndice, nivel });
  };
  const torneos = [];
  const instancias = [];
  let quienesSuben = [];

  INSTANCIAS_GRAN_SLAM.forEach((inst, i) => {
    const esElite = i === INSTANCIAS_GRAN_SLAM.length - 1;
    const nombre = `${nombreFecha} - ${inst.nombre}`;
    const partidos = [];
    const jugar = crearFuncionJugar({ azar, nombre, partidos, competencia: 'grandSlam', importante: esElite, jugarPartidoDe, ausencias, decidirAbandono });
    const divisionIndice = DIVISIONES.indexOf(inst.divisionReferencia);

    // Los directos se siembran por ranking y los que suben, por la zona de la que vienen.
    const participantes = [...directos[i], ...quienesSuben];
    if (participantes.length < 2) {
      quienesSuben = participantes;
      return;
    }
    const zonas = armarZonas(participantes, Math.ceil(participantes.length / JUGADORES_POR_ZONA));
    const ordenadas = zonas.map((zona, zi) => jugarZona(zona, jugar, `${inst.nombre} - Zona ${zi + 1}`, undefined, { pasan: 3 }));
    instancias.push({ clave: inst.clave, directos: directos[i].length, zonas: zonas.length });

    const primeros = ordenadas.map((z) => z[0]);
    const llave = jugarLlave(cruzarParaLlave(ordenadas.map((z) => z[1]), ordenadas.map((z) => z[2])), jugar, {
      nivelInicial: esElite ? NIVEL_CAMPEON_ELITE_B : 1,
      sufijo: esElite ? ' (Elite B)' : '',
    });
    for (const r of llave.resultados) anotar(r.id, divisionIndice, r.nivel);
    for (const zona of ordenadas) zona.slice(3).forEach((j) => anotar(j.id, divisionIndice, llave.rondas + (esElite ? NIVEL_CAMPEON_ELITE_B : 1) + 1));

    if (!esElite) {
      if (llave.campeon) torneos.push({ nombre, instancia: inst.clave, campeonId: llave.campeon.id, posiciones: llave.resultados, partidos, claveCarrera: null });
      quienesSuben = primeros;
      return;
    }
    // Elite A: los 1ros de zona, el mejor rankeado contra el peor.
    const porRanking = [...primeros].sort((a, b) => siembraFederacion(b) - siembraFederacion(a));
    const mitad = Math.ceil(porRanking.length / 2);
    const eliteA = jugarLlave(cruzarParaLlave(porRanking.slice(0, mitad), porRanking.slice(mitad)), jugar, {
      mejorDe7Desde: ELITE_A_MEJOR_DE_7_DESDE,
      sufijo: ' (Elite A)',
    });
    for (const r of eliteA.resultados) anotar(r.id, divisionIndice, r.nivel);
    torneos.push({
      nombre, instancia: inst.clave, campeonId: eliteA.campeon?.id ?? null, partidos, claveCarrera: 'honor', granSlam: true, eliteB: new Set(llave.resultados.map((x) => x.id)),
      posiciones: [...eliteA.resultados, ...llave.resultados].sort((a, b) => a.nivel - b.nivel),
    });
    marcarAusentes(torneos.at(-1).posiciones, ausencias);
  });

  const conFicha = jugadorUsuario ? [...jugadores, jugadorUsuario] : jugadores;
  const jugaron = new Map([...resultadosPorJugador].map(([id, r]) => [id, mejorResultado(r)]));
  registrarFecha(conFicha, jugaron, { cuentaParaActividad: false });
  const { cortes } = recalcularRanking(conFicha);
  return { torneos, cortes, ausencias, instancias, inscriptos: inscriptos.length };
}
