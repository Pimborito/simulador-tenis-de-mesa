// La pareja de dobles del usuario (v0.88.0): la invita, el otro contesta y, si acepta, se anotan juntos en los torneos abiertos hasta que alguno la corta.
// Cuanto más juegan juntos, mejor se entienden (engine/dobles.js), y el capitán de su equipo también lo tiene en cuenta. En el Campeonato Argentino y
// con la Selección las parejas las arma la federación.
//
// `usuario.dobles` (opcional): { pareja: null | { companeroId, desde: { anio, semana }, ultima: semana absoluta de la última vez que jugaron juntos (o en que
//   empezaron), torneos }, negativas: { id: semana absoluta }, terminadas?: { id: semana absoluta } }: a quién le dijo que no y con quién se terminó, hasta que lo
//   puede volver a invitar. Sin pareja, los torneos la arman entre los anotados y nada gasta azar.

import { PAREJA_DE_DOBLES as P } from '../../data/parejaDeDobles.js';
import { nivelGeneral, estaEnElPais } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { partidosJuntos, entendimiento, ventajaDePareja, companeroElegido } from '../dobles.js';
import { DOBLES } from '../../data/dobles.js';
import { jugadoresArgentinos } from '../internacional/seleccion.js';
import { semanaAbsoluta } from '../internacional/mundoExterior.js';
import { compartenDobles } from '../nacional/torneoAbierto.js';
import { llenar, concordancia } from '../textos.js';
import { limitar } from '../util.js';

const ahora = ({ mundo }) => semanaAbsoluta(mundo.anio, mundo.semana);
const buscar = (partida, id) => jugadoresArgentinos(partida.mundo).find((j) => j.id === id) ?? null;
const diferenciaDeNivel = (companero, usuario) => nivelGeneral(companero) - nivelGeneral(usuario);

/** El compañero elegido del usuario, o null si no tiene (o si ya no está). */
export function companeroDelUsuario(partida) {
  const id = companeroElegido(partida.usuario);
  return id ? buscar(partida, id) : null;
}

/** Si el usuario puede tener pareja hoy: `{ ok, motivo? }`. */
export function puedeTenerPareja({ usuario }) {
  if (!juegaFederacion(usuario)) return { ok: false, motivo: 'Los dobles se juegan en los torneos de la federación' };
  if (!estaEnElPais(usuario)) return { ok: false, motivo: 'Viviendo en Europa no jugás los torneos abiertos' };
  return { ok: true };
}

/** Qué tan probable es que acepte (0 a 1) y lo que más lo frena, para explicar un no. */
function disposicion(usuario, j) {
  const a = P.acepta;
  const lleva = Math.max(0, diferenciaDeNivel(j, usuario));
  const cansado = j.estado.cansancio >= a.cansancioAlto;
  const chance = a.base - lleva * a.porNivel + (j.clubId && j.clubId === usuario.clubId ? a.delMismoClub : 0)
    + (entendimiento(usuario, j) / DOBLES.entendimientoMaximo) * a.conTodoElEntendimiento + (j.mano !== usuario.mano ? a.manosOpuestas : 0) + (cansado ? a.cansado : 0);
  const freno = lleva * a.porNivel >= (cansado ? -a.cansado : 0.12) ? 'nivel' : cansado ? 'cansancio' : 'otro';
  return { chance: limitar(chance, a.minimo, a.maximo), freno };
}

/** Por qué no lo puede invitar esta semana, o null. */
function motivoParaNoInvitar(partida, j) {
  const { negativas = {}, terminadas = {} } = partida.usuario.dobles ?? {};
  const faltanDesde = (cuando) => (cuando === undefined ? 0 : cuando + P.semanasParaInsistir - ahora(partida));
  const [faltan, porQue] = faltanDesde(terminadas[j.id]) > 0 ? [faltanDesde(terminadas[j.id]), 'terminaron la pareja'] : [faltanDesde(negativas[j.id]), 'te dijo que no'];
  return faltan > 0 ? `Hace poco ${porQue}: esperá ${faltan} ${faltan === 1 ? 'semana' : 'semanas'}` : null;
}

/** Todos los que podrían ser su pareja: de su rama, en el país y con una categoría de dobles en común. */
function posibles(partida) {
  const { usuario, mundo } = partida;
  return jugadoresArgentinos(mundo).filter((j) => j.sexo === usuario.sexo && estaEnElPais(j) && compartenDobles(usuario, j, mundo.semana));
}

/**
 * A quiénes puede invitar: los que ya jugaron con él, los de su club y los de nivel parecido, sin repetir y en ese orden.
 * @returns {Array<{ jugador, probabilidad: { clave, texto }, ventaja: number, motivo: string|null }>} ventaja: lo que suman como pareja, en niveles
 */
export function candidatosAPareja(partida) {
  const { usuario } = partida;
  const todos = posibles(partida);
  const lejos = new Map(todos.map((j) => [j, Math.abs(diferenciaDeNivel(j, usuario))]));
  const deCerca = [...todos].sort((a, b) => lejos.get(a) - lejos.get(b));
  const conocidos = todos.filter((j) => partidosJuntos(usuario, j) > 0).sort((a, b) => partidosJuntos(usuario, b) - partidosJuntos(usuario, a));
  const elegidos = new Set(conocidos.slice(0, P.candidatos.conocidos));
  const sumar = (grupo, cuantos) => grupo.filter((j) => !elegidos.has(j)).slice(0, cuantos).forEach((j) => elegidos.add(j));
  sumar(deCerca.filter((j) => j.clubId && j.clubId === usuario.clubId), P.candidatos.delClub);
  sumar(deCerca, P.candidatos.total - elegidos.size);
  return [...elegidos].map((jugador) => {
    const { chance } = disposicion(usuario, jugador);
    const { clave, texto } = P.probabilidades.find((p) => chance >= p.desde);
    return { jugador, probabilidad: { clave, texto }, ventaja: ventajaDePareja(usuario, jugador), motivo: motivoParaNoInvitar(partida, jugador) };
  });
}

/**
 * Invita a alguien a ser su pareja de dobles.
 * @returns {{ ok: false, motivo: string } | { ok: true, acepto: boolean, texto: string }} texto: lo que contesta
 */
export function invitarPareja(partida, id) {
  const { usuario, azar, mundo } = partida;
  const puede = puedeTenerPareja(partida);
  if (!puede.ok) return puede;
  if (companeroDelUsuario(partida)) return { ok: false, motivo: 'Ya tenés pareja: primero hay que cortar esa' };
  const invitado = candidatosAPareja(partida).find((c) => c.jugador.id === id);
  if (!invitado) return { ok: false, motivo: 'No está entre los que podés invitar' };
  if (invitado.motivo) return { ok: false, motivo: invitado.motivo };
  const { jugador } = invitado;
  const { chance, freno } = disposicion(usuario, jugador);
  usuario.dobles ??= { pareja: null, negativas: {} };
  if (!azar.chance(chance)) {
    anotarHoy(partida, usuario.dobles.negativas, id);
    return { ok: true, acepto: false, texto: llenar(P.respuestas[freno], concordancia(jugador)) };
  }
  usuario.dobles.pareja = { companeroId: id, desde: { anio: mundo.anio, semana: mundo.semana }, ultima: ahora(partida), torneos: 0 };
  return { ok: true, acepto: true, texto: azar.elegir(P.respuestas.acepta) };
}

/** El usuario corta la pareja. Al otro no le gusta: por un tiempo no lo puede volver a invitar. */
export function cortarPareja(partida) {
  const id = companeroElegido(partida.usuario);
  if (!id) return { ok: false, motivo: 'No tenés pareja de dobles' };
  terminar(partida, id);
  return { ok: true };
}

/** Anota a alguien con la semana de hoy en `negativas` o `terminadas` y olvida a los que ya vencieron (así no crece con los años). */
function anotarHoy(partida, lista, id) {
  const vence = ahora(partida) - P.semanasParaInsistir;
  for (const [otro, cuando] of Object.entries(lista)) if (cuando <= vence) delete lista[otro];
  lista[id] = ahora(partida);
}

function terminar(partida, id) {
  const { dobles } = partida.usuario;
  dobles.pareja = null;
  anotarHoy(partida, dobles.terminadas ??= {}, id);
}

/** Por qué termina la pareja esta semana, o null si sigue. */
function motivoDelFinal(partida, companero) {
  const { usuario, mundo, azar } = partida;
  if (!companero) return 'seRetiro';
  if (!compartenDobles(usuario, companero, mundo.semana)) return 'sinCategoria';
  if (ahora(partida) - usuario.dobles.pareja.ultima > P.corta.semanasSinJugar) return 'sinJugar';
  if (diferenciaDeNivel(companero, usuario) > P.corta.nivelesDeDiferencia && azar.chance(P.corta.chancePorSemana)) return 'nivel';
  return null;
}

/**
 * Al cerrar la semana: cuenta los torneos que jugaron juntos, por qué no pudo ir el compañero y si la pareja se terminó.
 * @param {object} op
 * @param {Array} op.torneosAbiertos lo que devolvió cada torneo abierto de la semana (con `parejaDelUsuario`; ver engine/nacional/torneoAbierto.js)
 * @param {object|null} op.companero el que tenía al empezar la semana (para nombrarlo si se retiró)
 * @returns {Array<{ motivo: string, termino: boolean, companero: { id, nombre }, texto: string }>} lo que hay que avisarle al usuario
 */
export function cerrarSemanaDeLaPareja(partida, { torneosAbiertos, companero }) {
  const pareja = partida.usuario.dobles?.pareja;
  if (!pareja) return [];
  const avisar = (motivo, termino, vars = {}) => ({
    motivo, termino, companero: { id: pareja.companeroId, nombre: companero?.nombre ?? 'Tu pareja' },
    texto: llenar(P.avisos[motivo], { nombre: companero?.nombre ?? 'Tu pareja', ...concordancia(companero ?? partida.usuario), ...vars }),
  });
  const avisos = [];
  for (const { nombre, parejaDelUsuario } of torneosAbiertos) {
    if (!parejaDelUsuario) continue;
    if (parejaDelUsuario.juntos) {
      pareja.torneos += 1;
      pareja.ultima = ahora(partida);
    } else if (parejaDelUsuario.motivo !== 'seRetiro') avisos.push(avisar(parejaDelUsuario.motivo, false, { torneo: nombre })); // si dejó de jugar, lo cuenta el final
  }
  const final = motivoDelFinal(partida, companeroDelUsuario(partida));
  if (final) {
    terminar(partida, pareja.companeroId);
    avisos.push(avisar(final, true));
  }
  return avisos;
}
