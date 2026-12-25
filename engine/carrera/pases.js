// Libro de pases y cambio de club (v0.25): en cada apertura del libro (enero y julio) los del mundo deciden si se
// cambian de club (les queda chico, el profe forma otro estilo o se llevan mal) y los clubes de más nivel le pueden
// ofrecer lugar al usuario. Mientras el libro está abierto, el usuario puede pedir el pase. Al cerrar el año, el nivel
// de cada club se mueve hacia la fuerza de sus mejores: los clubes crecen o se vienen abajo. Valores en data/carrera.js.

import { LIBRO_DE_PASES, RELACION_PROFE, CLUBES_VIVOS } from '../../data/carrera.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { distanciaKm } from '../../data/geografia.js';
import { contarElLugar } from '../club/lugar.js';
import { nivelGeneral } from '../jugador.js';
import { reputacionEn } from '../reputacion.js';
import { juegaFederacion } from '../tmt.js';
import { profeDelJugador } from './profe.js';
import { limitar } from '../util.js';
import { tratoDeLaFamilia } from '../economia/familia.js';

/** Semanas en que abre el libro de pases (las del calendario). */
const SEMANAS_DE_APERTURA = EVENTOS_CALENDARIO.filter((e) => e.tipo === 'libroPases').map((e) => e.semana);

/** Si el libro de pases está abierto esta semana (desde la apertura, LIBRO_DE_PASES.ventanaSemanas semanas). */
export function libroDePasesAbierto(semana) {
  return SEMANAS_DE_APERTURA.some((desde) => semana >= desde && semana < desde + LIBRO_DE_PASES.ventanaSemanas);
}

/**
 * Cambia a un jugador de club: nuevo profe (el que menos alumnos tiene) y, para el usuario, la relación que deja con el
 * club anterior y la que tenía con el nuevo si ya estuvo (si no, la inicial).
 */
export function cambiarDeClub(mundo, jugador, clubId) {
  const club = mundo.clubes.find((c) => c.id === clubId);
  if (!club) throw new Error(`Club desconocido: ${clubId}`);
  if (jugador.clubId === clubId) return club;
  if (!jugador.esNpc) {
    jugador.relacionesClubes ??= {};
    if (jugador.clubId) jugador.relacionesClubes[jugador.clubId] = limitar((jugador.relacionProfe ?? RELACION_PROFE.inicial) + RELACION_PROFE.alIrse);
    jugador.relacionProfe = jugador.relacionesClubes[clubId] ?? RELACION_PROFE.inicial;
  }
  jugador.historial.clubes = [...(jugador.historial.clubes ?? [jugador.clubId].filter(Boolean)), clubId];
  jugador.clubId = club.id;
  jugador.zona = club.zona;
  jugador.profeId = null;
  jugador.pedidoAlProfe = null;
  profeDelJugador(club, jugador, alumnosPorProfe(mundo));
  return club;
}

function alumnosPorProfe(mundo) {
  const cuenta = new Map();
  for (const j of mundo.jugadores) if (!j.retirado && j.profeId) cuenta.set(j.profeId, (cuenta.get(j.profeId) ?? 0) + 1);
  return cuenta;
}

/** Fuerza de cada club hoy: nivel medio de sus mejores (CLUBES_VIVOS.mejores). */
function fuerzaDeLosClubes(mundo) {
  const porClub = new Map(mundo.clubes.map((c) => [c.id, []]));
  for (const j of mundo.jugadores) if (!j.retirado && porClub.has(j.clubId)) porClub.get(j.clubId).push(nivelGeneral(j));
  return new Map([...porClub].map(([id, niveles]) => {
    const mejores = niveles.sort((a, b) => b - a).slice(0, CLUBES_VIVOS.mejores);
    return [id, mejores.length ? mejores.reduce((s, n) => s + n, 0) / mejores.length : null];
  }));
}

/**
 * Apertura del libro de pases: los del mundo deciden y se arman las ofertas al usuario.
 * @param {object} [op.jugadorUsuario]
 * @returns {{ pases: Array<{ id, desde, hacia, motivo }>, ofertas: Array<{ clubId, beca }> }}
 */
export function abrirLibroDePases(mundo, azar, { jugadorUsuario = null } = {}) {
  const m = LIBRO_DE_PASES.mundo;
  const grupo = grupoDeCadaClub(mundo);
  const lugar = contarElLugar(mundo);
  const pases = [];
  for (const j of mundo.jugadores) {
    if (j.retirado || !j.esNpc || j.residencia || j.edad < m.edadMinima || !juegaFederacion(j)) continue;
    const club = mundo.clubes.find((c) => c.id === j.clubId);
    if (!club) continue;
    const motivo = motivoParaIrse(j, club, grupo.get(club.id), azar);
    if (!motivo) continue;
    const destino = elegirDestino(mundo, j, club, motivo, { grupo, lugar }, azar);
    if (!destino) continue;
    pases.push({ id: j.id, desde: club.id, hacia: destino.id, motivo });
    cambiarDeClub(mundo, j, destino.id);
    lugar.sale(club.id);
    lugar.entra(destino.id);
  }
  return { pases, ofertas: jugadorUsuario ? ofertasAlUsuario(mundo, jugadorUsuario, azar) : [] };
}

/** Nivel medio del grupo de cada club (el de los sparrings). */
function grupoDeCadaClub(mundo) {
  const suma = new Map();
  for (const j of mundo.jugadores) {
    if (j.retirado) continue;
    const s = suma.get(j.clubId) ?? { total: 0, n: 0 };
    s.total += nivelGeneral(j);
    s.n += 1;
    suma.set(j.clubId, s);
  }
  return new Map([...suma].map(([id, s]) => [id, s.total / s.n]));
}

/** Por qué se iría un jugador del mundo (o null si se queda). Una sola tirada con la suma de los motivos. */
function motivoParaIrse(j, club, nivelDelGrupo, azar) {
  const m = LIBRO_DE_PASES.mundo;
  const motivos = { base: m.base };
  const sobre = nivelGeneral(j) - Math.max(club.nivel, nivelDelGrupo ?? 0);
  if (sobre >= m.nivelSobreElClub.desde && (j.dedicacion ?? 3) >= m.nivelSobreElClub.dedicacionMinima) motivos.nivel = m.nivelSobreElClub.chance;
  const profe = club.profes.find((p) => p.id === j.profeId);
  if (profe && profe.estiloQueForma !== j.estilo) motivos.estilo = j.estilo === 'defensor' ? m.estiloDistintoDefensor : m.estiloDistinto;
  if ((j.relacionProfe ?? 50) < m.relacionBaja.hasta) motivos.relacion = m.relacionBaja.chance;
  const total = Object.values(motivos).reduce((s, p) => s + p, 0);
  if (!azar.chance(total)) return null;
  return azar.elegirPonderado(motivos);
}

/** El club al que va: de su nivel (o algo más), cerca, con lugar y con un profe de su estilo si se va por eso. */
function elegirDestino(mundo, j, actual, motivo, { grupo, lugar }, azar) {
  const d = LIBRO_DE_PASES.destino;
  const objetivo = nivelGeneral(j) + d.objetivoSobreSuNivel;
  const pesos = {};
  mundo.clubes.forEach((c, i) => {
    if (c.id === actual.id || c.cerrado || c.entrada === 0) return; // `entrada`: solo el club propio del usuario (engine/club/socios.js)
    if (motivo === 'nivel' && c.nivel <= actual.nivel) return;
    const nivelClub = Math.max(c.nivel, grupo.get(c.id) ?? 0);
    const estilo = c.profes.some((p) => p.estiloQueForma === j.estilo) ? d.mismoEstilo : 1;
    if (motivo === 'estilo' && estilo === 1) return;
    pesos[i] = Math.exp(-Math.abs(nivelClub - objetivo) / d.escalaNivel) * estilo / (1 + distanciaKm(j.zona, c.zona) / d.escalaKm) * (c.entrada ?? 1) * lugar.atrae(c);
  });
  if (!Object.keys(pesos).length) return null;
  return mundo.clubes[Number(azar.elegirPonderado(pesos))];
}

/**
 * Ofertas al usuario: clubes de más nivel que el suyo, más seguido cuanto más reputación local tiene. Algunas con beca
 * (sin cuota; la usa la economía).
 */
export function ofertasAlUsuario(mundo, usuario, azar, { extra = 0 } = {}) {
  if (usuario.retirado || usuario.residencia) return [];
  const o = LIBRO_DE_PASES.ofertas;
  const actual = mundo.clubes.find((c) => c.id === usuario.clubId);
  const nivel = nivelGeneral(usuario);
  const chance = Math.min(o.maximo, o.chanceBase + reputacionEn(usuario, 'local') * o.porReputacionLocal + extra);
  const candidatos = mundo.clubes.filter((c) => c.id !== actual?.id && !c.cerrado && c.nivel >= (actual?.nivel ?? 0) + o.nivelSobreElClub && c.nivel <= nivel + 25);
  const chanceDeBeca = tratoDeLaFamilia(usuario).chanceDeBeca ?? o.beca;
  const ofertas = [];
  for (const c of azar.mezclar(candidatos).slice(0, 3)) {
    if (azar.chance(chance)) ofertas.push({ clubId: c.id, beca: azar.chance(chanceDeBeca) });
  }
  return ofertas;
}

/**
 * Al cerrar el año, el nivel de cada club se mueve hacia la fuerza de sus mejores, guardando la diferencia que tenía al
 * crearse el mundo o al fundarse (club.diferenciaInicial). La del club propio, si le juega en contra, se achica con los años.
 */
export function actualizarNivelDeLosClubes(mundo) {
  const fuerza = fuerzaDeLosClubes(mundo);
  for (const club of mundo.clubes) {
    const f = fuerza.get(club.id);
    if (f === null) continue;
    club.diferenciaInicial ??= club.nivel - f;
    if (club.propio && club.diferenciaInicial < 0) club.diferenciaInicial *= 1 - CLUBES_VIVOS.seAchicaEnElPropio;
    const objetivo = limitar(f + club.diferenciaInicial, 20, 95);
    club.nivel = Math.round((club.nivel + (objetivo - club.nivel) * CLUBES_VIVOS.parteHaciaLaFuerza) * 10) / 10;
  }
}

/** Guarda en cada club la diferencia entre su nivel y la fuerza de sus mejores, al crear el mundo. */
export function anotarDiferenciaInicialDeLosClubes(mundo) {
  const fuerza = fuerzaDeLosClubes(mundo);
  for (const club of mundo.clubes) {
    const f = fuerza.get(club.id);
    club.diferenciaInicial = f === null ? 0 : club.nivel - f;
  }
}
