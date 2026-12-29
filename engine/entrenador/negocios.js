// Los negocios del entrenador (v0.27): vender material de tenis de mesa (los entrenadores compran con descuento y revenden
// a sus alumnos y al club) y organizar un TMT propio (inscripciones menos sede, pelotas y árbitros). Los dos complementan
// el sueldo, no lo reemplazan. Valores en data/economia.js (ENTRENADOR).
// v0.73: con club propio el TMT se juega en su local (TMT_EN_SEDE de data/club.js): cuántos entran lo limitan las mesas, no hay que
// alquilar sede, la cantina y la sala de visitantes rinden ese día y las mesas se gastan; con las mesas de torneo en buen estado suma prestigio.

import { ENTRENADOR } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { nivelGeneral } from '../jugador.js';
import { materialDeLaSemana } from '../economia/costos.js';
import { precio } from '../economia/cuenta.js';
import { TMT_EN_SEDE } from '../../data/club.js';
import { mesasDeTorneoDelClub, mejorasDelClub, condicionDeMesas, condicionDeMejora } from '../club/local.js';
import { gastarMesas } from '../club/desgaste.js';
import { sumarPrestigio } from './prestigio.js';
import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';

/** Lo que gana en una semana de reventa: el margen sobre el material de cada alumno y, si es principal, lo que vende al club (si el club es suyo, no se vende a sí mismo). */
export function ventasDeMaterial(cuenta, entrenador, alumnos, { propio = false } = {}) {
  const r = ENTRENADOR.reventa;
  const alumnosQueCompran = alumnos.filter((a) => a.edad >= 8);
  const alAlumnos = alumnosQueCompran.reduce((s, a) => s + materialDeLaSemana(cuenta, nivelGeneral(a), false) * r.margenSobreElMaterial, 0);
  const alClub = entrenador.rol === 'principal' && !propio ? precio(cuenta, r.ventaAlClub) : 0;
  return Math.round((alAlumnos + alClub) * efectoDelTitulo(entrenador.formacion, 'negocios'));
}

const semanaAbsoluta = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;

/** Los TMT que organizó en la ventana y si puede organizar uno hoy: { recientes, semanasParaElProximo (0 si ya puede) }. */
export function estadoDelTmt(partida) {
  const t = ENTRENADOR.tmtPropio;
  const hoy = semanaAbsoluta(partida.mundo);
  const recientes = (partida.entrenador.tmtPropios ?? []).filter((s) => hoy - s <= t.inscriptos.ventanaSemanas);
  const ultimo = recientes.length ? Math.max(...recientes) : null;
  return { recientes, semanasParaElProximo: ultimo === null ? 0 : Math.max(0, t.enfriamientoSemanas - (hoy - ultimo)) };
}

/** El local del dueño de un club propio, o null si no tiene. */
const localDelDueno = (partida) => (partida.club ? partida.mundo.clubes.find((c) => c.id === partida.club.clubId) : null);

/** Por qué no se puede organizar un TMT hoy, o null si se puede (solo el principal, con sus semanas de espera y, en su club, con mesas). */
export function motivoDeNoTmt(partida) {
  if (partida.entrenador.rol !== 'principal') return 'Solo el entrenador principal organiza un TMT';
  const { semanasParaElProximo } = estadoDelTmt(partida);
  if (semanasParaElProximo > 0) return `Organizaste uno hace poco: faltan ${semanasParaElProximo} semana${semanasParaElProximo === 1 ? '' : 's'}`;
  const club = localDelDueno(partida);
  if (club && club.mesas < TMT_EN_SEDE.mesasMinimas) return `El local necesita ${TMT_EN_SEDE.mesasMinimas} mesas o más para un TMT`;
  return null;
}

/** Cuántos entran como máximo: el tope del TMT y, en el local propio, lo que aguantan sus mesas. */
export function maximoDeInscriptos(partida) {
  const club = localDelDueno(partida);
  const tope = ENTRENADOR.tmtPropio.inscriptos.maximo;
  if (!club) return tope;
  const deTorneo = mesasDeTorneoDelClub(club);
  return Math.min(tope, (club.mesas - deTorneo) * TMT_EN_SEDE.inscriptosPorMesa.comun + deTorneo * TMT_EN_SEDE.inscriptosPorMesa.deTorneo);
}

/** Cuántos se anotan en promedio en un TMT de hoy (sin el azar): lo que depende del prestigio, de los alumnos y de los que organizó hace poco; en el local propio, también de la sala de visitantes y del estado de las mesas. */
export function inscriptosEsperados(partida, alumnos) {
  const i = ENTRENADOR.tmtPropio.inscriptos;
  let media = i.base + partida.entrenador.prestigio * i.porPrestigio + alumnos.length * i.porAlumno - estadoDelTmt(partida).recientes.length * i.restaPorTorneoReciente;
  const club = localDelDueno(partida);
  if (club) {
    if (mejorasDelClub(club).includes('salaDeVisitantes')) media *= 1 + TMT_EN_SEDE.masInscriptosConSalaDeVisitantes * condicionDeMejora(club, 'salaDeVisitantes');
    media *= 1 - TMT_EN_SEDE.efectoDeMesasViejas * (1 - condicionDeMesas(club));
  }
  return Math.min(maximoDeInscriptos(partida), Math.max(i.minimo, media));
}

/** Lo que cuesta poner en marcha el TMT (el costo fijo; en el local propio no se alquila sede), a precios de hoy. */
export function costoFijoDelTmt(partida) {
  const fijo = ENTRENADOR.tmtPropio.costoFijo * (localDelDueno(partida) ? TMT_EN_SEDE.fraccionDelCostoFijo : 1);
  return precio(partida.economia, fijo);
}

/** Cuánto vale para el prestigio organizar un TMT hoy; en el local propio, más si tiene mesas de torneo en buen estado. */
export function prestigioDelTmt(partida) {
  const { prestigio } = ENTRENADOR.tmtPropio;
  const club = localDelDueno(partida);
  const extra = TMT_EN_SEDE.prestigioExtra;
  return club && mesasDeTorneoDelClub(club) >= extra.mesasDeTorneoMinimas && condicionDeMesas(club) >= extra.condicionMinima ? prestigio + extra.valor : prestigio;
}

/** Lo que entra y lo que sale con `inscriptos` anotados; en el local propio, además, la cantina del día. */
export function resultadoDelTmt(partida, inscriptos) {
  const t = ENTRENADOR.tmtPropio;
  const club = localDelDueno(partida);
  const cantina = club && mejorasDelClub(club).includes('cantina') ? inscriptos * TMT_EN_SEDE.cantinaPorInscripto * condicionDeMejora(club, 'cantina') : 0;
  const ingreso = precio(partida.economia, inscriptos * t.cuotaDeInscripcion + cantina);
  const gasto = costoFijoDelTmt(partida) + precio(partida.economia, inscriptos * t.costoPorInscripto);
  // Con Administración, lo que deja el torneo rinde más; si da pérdida, queda igual.
  const extra = Math.max(0, ingreso - gasto) * (efectoDelTitulo(partida.entrenador.formacion, 'negocios') - 1);
  return { ingreso: ingreso + Math.round(extra), gasto };
}

/**
 * Organizar un TMT propio (solo el principal; hace falta dejar pasar unas semanas entre uno y otro, y si organiza seguido
 * se anotan menos). La inscripción depende del prestigio y de cuántos alumnos tiene.
 * @returns {{ ok: boolean, motivo?: string, inscriptos?: number, ingreso?: number, gasto?: number }}
 */
export function organizarTmt(partida, alumnos) {
  const { mundo, entrenador, azar } = partida;
  const t = ENTRENADOR.tmtPropio;
  const motivo = motivoDeNoTmt(partida);
  if (motivo) return { ok: false, motivo: motivo.startsWith('Organizaste') ? 'Organizó uno hace poco' : motivo };
  const hoy = semanaAbsoluta(mundo);
  const { recientes } = estadoDelTmt(partida);
  const i = t.inscriptos;
  const inscriptos = Math.round(Math.min(maximoDeInscriptos(partida), Math.max(i.minimo, inscriptosEsperados(partida, alumnos) + azar.normal(0, i.desvio))));
  entrenador.tmtPropios = [...recientes, hoy];
  sumarPrestigio(entrenador, prestigioDelTmt(partida));
  const club = localDelDueno(partida);
  if (club) gastarMesas(club, TMT_EN_SEDE.desgasteDeMesas); // en el local propio (v0.73)
  return { ok: true, inscriptos, ...resultadoDelTmt(partida, inscriptos) };
}
