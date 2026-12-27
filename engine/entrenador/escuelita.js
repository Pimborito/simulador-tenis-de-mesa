// La escuelita de barrio (v0.102.0; números en data/escuelita.js): clases gratis para chicos de una zona, con el nombre que elige el entrenador. La abre siendo
// principal con prestigio y la paga él cada semana; no le lleva tiempo (la atiende gente de la escuelita) ni deja plata. Le hace un nombre en el barrio (nombreEnElBarrio.js),
// que ayuda a reclutar y a llenar su club propio cerca de ahí, y cada tanto aparece un chico con talento que puede sumar a sus alumnos. Sin plata no hay clases y los
// chicos se van yendo. Es de él: la conserva aunque cambie de club o se quede sin club, y al retirarse sigue con su nombre.
//
// `entrenador.escuelita` (opcional): { nombre, zona, dias, chicos, renombre, desde: { anio, semana }, semanas (con clases), pasaron, talentos: [{ id, nombre,
//   anio, semana, sumado }], espera: { id, hasta (semana absoluta) } | null, sinClases }
// `entrenador.escuelitasCerradas` (opcional): el resumen de las que cerró. Sin escuelita todo da igual, el azar incluido.

import { ESCUELITA as E, NOMBRE_DE_ESCUELITA as N } from '../../data/escuelita.js';
import { ZONAS_GEO, distanciaKm } from '../../data/geografia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { precio, asentar } from '../economia/cuenta.js';
import { agregarJugadorNuevo } from '../mundo.js';
import { asignarPerfilNuevo } from '../tmt.js';
import { cambiarDeClub } from '../carrera/pases.js';
import { sumarReputacionPermanente } from '../reputacion.js';
import { limitar } from '../util.js';
import { recibirAlumno } from './profeDelUsuario.js';
import { observar } from './scouting.js';

export const DIAS_DE_ESCUELITA = Object.keys(E.dias).map(Number);
const LUGARES_MAXIMOS = Math.max(...Object.values(E.dias).map((d) => d.lugares));

const ahora = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;
export const costoDeAbrir = (economia) => precio(economia, E.apertura);
export const costoSemanalDeLaEscuelita = (economia, dias) => precio(economia, E.dias[dias].costoSemanal);
const clubDelEntrenador = ({ mundo, entrenador }) => mundo.clubes.find((c) => c.id === entrenador.clubId) ?? null;

/** El nombre que se le pone si no elige otro. */
export const nombrePorDefecto = (entrenador) => `Escuelita de ${entrenador.nombre}`;

function revisarNombre(nombre) {
  const limpio = String(nombre).trim().replace(/\s+/g, ' ');
  if (limpio.length < N.minimo || limpio.length > N.maximo) return { motivo: `El nombre va de ${N.minimo} a ${N.maximo} letras` };
  return N.permitido.test(limpio) ? { limpio } : { motivo: 'El nombre tiene signos que no se pueden usar' };
}

/** Por qué no puede abrirla hoy con esos días (null si puede). */
export function motivoDeNoAbrir({ entrenador, economia }, dias = 1) {
  if (entrenador.escuelita) return 'Ya tenés tu escuelita';
  if (entrenador.rol !== 'principal') return 'La escuelita es del entrenador principal';
  if (entrenador.prestigio < E.prestigioMinimo) return `Hace falta prestigio ${E.prestigioMinimo}`;
  if (economia.saldo < costoDeAbrir(economia) + costoSemanalDeLaEscuelita(economia, dias) * E.semanasParaAbrir) return `Hay que tener para abrirla y ${E.semanasParaAbrir} semanas de lo que cuesta`;
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function abrirEscuelita(partida, { zona = clubDelEntrenador(partida)?.zona, nombre = nombrePorDefecto(partida.entrenador), dias = 1 } = {}) {
  const { entrenador, economia, mundo } = partida;
  if (!E.dias[dias]) return { ok: false, motivo: `Las clases son ${DIAS_DE_ESCUELITA.join(', ')} días por semana` };
  const motivo = motivoDeNoAbrir(partida, dias);
  if (motivo) return { ok: false, motivo };
  if (!ZONAS_GEO[zona]) return { ok: false, motivo: `No hay una zona "${zona}"` };
  const revisado = revisarNombre(nombre);
  if (revisado.motivo) return { ok: false, motivo: revisado.motivo };
  asentar(economia, 'gasto', 'aperturaDeEscuelita', costoDeAbrir(economia));
  entrenador.escuelita = {
    nombre: revisado.limpio, zona, dias: Number(dias), chicos: E.chicos.alAbrir, renombre: 0, desde: { anio: mundo.anio, semana: mundo.semana }, semanas: 0, pasaron: E.chicos.alAbrir,
    talentos: [], espera: null, sinClases: false,
  };
  return { ok: true };
}

/** Cambia los días de clase o el nombre. @returns {{ ok: boolean, motivo?: string }} */
export function cambiarEscuelita({ entrenador }, { dias, nombre }) {
  const e = entrenador.escuelita;
  if (!e) return { ok: false, motivo: 'No tenés una escuelita' };
  if (dias === undefined && nombre === undefined) return { ok: false, motivo: 'Falta qué cambiar: `dias` o `nombre`' };
  if (dias !== undefined && !E.dias[dias]) return { ok: false, motivo: `Las clases son ${DIAS_DE_ESCUELITA.join(', ')} días por semana` };
  const revisado = nombre === undefined ? { limpio: e.nombre } : revisarNombre(nombre);
  if (revisado.motivo) return { ok: false, motivo: revisado.motivo };
  Object.assign(e, { nombre: revisado.limpio, dias: Number(dias ?? e.dias) });
  return { ok: true };
}

/** Lo que queda de una escuelita para el legado. */
const resumenDeUna = (e, hasta = null) => ({ nombre: e.nombre, zona: e.zona, desde: e.desde, hasta, semanas: e.semanas, chicos: Math.round(e.pasaron), talentos: e.talentos.length, sumados: e.talentos.filter((t) => t.sumado).length });

/** Todas las que tuvo: las cerradas y la de hoy (con `hasta` en null). */
export const escuelitasDeSuVida = (entrenador) => [...(entrenador.escuelitasCerradas ?? []), ...(entrenador.escuelita ? [resumenDeUna(entrenador.escuelita)] : [])];

/** @returns {{ ok: boolean, motivo?: string }} */
export function cerrarEscuelita({ entrenador, mundo }) {
  if (!entrenador.escuelita) return { ok: false, motivo: 'No tenés una escuelita' };
  entrenador.escuelitasCerradas = [...(entrenador.escuelitasCerradas ?? []), resumenDeUna(entrenador.escuelita, { anio: mundo.anio, semana: mundo.semana })];
  delete entrenador.escuelita;
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------------
// El chico con talento

/** El chico que espera una respuesta (null si no hay ninguno o ya no está). */
export function talentoQueEspera({ entrenador, mundo }) {
  const espera = entrenador.escuelita?.espera;
  return espera ? mundo.jugadores.find((j) => j.id === espera.id && !j.retirado) ?? null : null;
}

export const semanasQueEspera = ({ entrenador, mundo }) => entrenador.escuelita.espera.hasta - ahora(mundo);

/** Por qué no puede sumarlo hoy a sus alumnos (null si puede). Para un chico de su escuelita siempre hay lugar, aunque el grupo esté completo: son pocos. */
export function motivoDeNoSumarlo(partida) {
  const { entrenador } = partida;
  const chico = talentoQueEspera(partida);
  if (!chico) return 'No hay ningún chico esperando';
  if (entrenador.rol !== 'principal') return 'Solo el entrenador principal suma alumnos';
  if (distanciaKm(entrenador.escuelita.zona, clubDelEntrenador(partida).zona) > E.talento.kmMaximos) return 'Tu club le queda muy lejos';
  if (chico.profeId === entrenador.profeId) return 'Ya es alumno tuyo';
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function sumarTalento(partida) {
  const motivo = motivoDeNoSumarlo(partida);
  if (motivo) return { ok: false, motivo };
  const { entrenador, mundo, azar } = partida;
  const chico = talentoQueEspera(partida);
  cambiarDeClub(mundo, chico, entrenador.clubId);
  recibirAlumno(chico, entrenador, azar);
  entrenador.escuelita.talentos.at(-1).sumado = true;
  entrenador.escuelita.espera = null;
  return { ok: true };
}

/** Aparece un chico: entra al mundo en el club más cercano a la escuelita (ocupa el lugar de uno de los que entran a fin de año) y el entrenador ya lo conoce. */
export function apareceUnChico({ entrenador, mundo, azar }) {
  const e = entrenador.escuelita;
  const t = E.talento;
  const club = mundo.clubes.filter((c) => !c.cerrado && c.mesas > 0).sort((a, b) => distanciaKm(e.zona, a.zona) - distanciaKm(e.zona, b.zona))[0];
  const chico = agregarJugadorNuevo(mundo, azar, azar.entero(...t.edades), { club, techoMedio: limitar(azar.normal(t.techoMedio.media, t.techoMedio.desvio), t.techoMedio.minimo, t.techoMedio.maximo) });
  asignarPerfilNuevo(chico, { adulto: false }, azar);
  for (let i = 0; i < t.observaciones; i++) observar(entrenador, chico, azar);
  e.talentos.push({ id: chico.id, nombre: chico.nombre, anio: mundo.anio, semana: mundo.semana, sumado: false });
  e.espera = { id: chico.id, hasta: ahora(mundo) + t.semanasDeEspera };
  return { tipo: 'talentoDeLaEscuelita', jugadorId: chico.id };
}

// ---------------------------------------------------------------------------------------------------
// La semana

/**
 * La semana de la escuelita, ya con el resto de los gastos asentados: con la cuenta en rojo no hay clases.
 * @param {{ finDeAnio: boolean }} op
 * @returns {{ gasto: number, frenos: Array }} frenos: `talentoDeLaEscuelita`, `escuelitaSinClases` y `escuelitaCierra`
 */
export function semanaDeLaEscuelita(partida, { finDeAnio }) {
  const { entrenador, economia, mundo, azar, usuario } = partida;
  const e = entrenador.escuelita;
  if (!e) return { gasto: 0, frenos: [] };
  const frenos = [];
  if (e.espera && (semanasQueEspera(partida) <= 0 || !talentoQueEspera(partida))) e.espera = null;

  const hayClases = economia.saldo >= 0;
  if (!hayClases && !e.sinClases) frenos.push({ tipo: 'escuelitaSinClases', nombre: e.nombre });
  e.sinClases = !hayClases;
  const { lugares } = E.dias[e.dias];
  if (!hayClases) e.chicos *= 1 - E.chicos.seVan;
  else if (e.chicos > lugares) e.chicos = Math.max(lugares, e.chicos * (1 - E.chicos.seVan));
  else {
    const llegan = (lugares - e.chicos) * E.chicos.llegan;
    e.chicos += llegan;
    e.pasaron += llegan;
  }
  e.renombre += (100 * e.chicos / LUGARES_MAXIMOS - e.renombre) * E.renombre.acercamiento;
  if (finDeAnio) {
    sumarReputacionPermanente(usuario, 'local', E.reputacionLocalPorAnio * e.renombre / 100);
    e.pasaron += e.chicos / 3; // cada año se renueva una parte
  }
  if (!hayClases) {
    if (e.chicos >= E.chicos.cierraCon) return { gasto: 0, frenos };
    cerrarEscuelita(partida);
    return { gasto: 0, frenos: [...frenos, { tipo: 'escuelitaCierra', nombre: e.nombre }] };
  }
  e.semanas += 1;
  const ultimo = e.talentos.at(-1);
  const toca = !e.espera && (!ultimo || ahora(mundo) - ahora(ultimo) >= E.talento.semanasEntreUnoYOtro);
  if (toca && azar.chance(e.chicos * E.talento.chancePorChico)) frenos.push(apareceUnChico(partida));
  return { gasto: costoSemanalDeLaEscuelita(economia, e.dias), frenos };
}
