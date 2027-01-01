// De lo que contesta la API al papel «En qué se gastan»: todo lo que usa acciones en la semana del entrenador. Funciones puras: no tocan la pantalla.

import { plural } from '../pizarra-01/datos.js';

const plata = (texto) => texto.replace('$ ', '$\u00a0');
const deAcciones = (n) => plural(n, 'acción', 'acciones');
/** De lo que gasta cada cosa (`acciones.detalle`), lo que va en cada renglón del papel. */
const DE_CADA_RENGLON = { alumnos: ['charlas', 'psicologo', 'videos', 'kinesiologia'], chicos: ['scouting'], torneos: ['presencia'], club: ['club'] };
/** Lo que tiene su renglón en el papel, marcado o no: no se repite en lo que ya está ocupado. */
export const CON_RENGLON = ['publicar', 'vacaciones', 'curso', 'reventa', 'familia', 'organizarTmt', ...Object.values(DE_CADA_RENGLON).flat()];

/** Algo que se marca: si no está marcado y no se puede, por qué. */
function marca(accion, texto, { marcado, cuesta, detalle, porQueNo }, quedan) {
  const motivo = marcado ? null : porQueNo ?? (quedan < cuesta ? `No te quedan ${deAcciones(cuesta)}` : null);
  return { accion, texto, marcado, detalle: motivo ?? `${deAcciones(cuesta)} · ${detalle}`, porQueNo: motivo };
}

/** Vender material, la familia y el TMT: lo que se decide acá y en ningún otro lado. */
export function marcasPropias({ acciones: { quedan }, negocios, familia }) {
  const { reventa, tmt } = negocios;
  const conQuien = familia.pareja?.nombre ?? (familia.hijos.length ? familia.hijos.map((h) => h.nombre).join(' y ') : null);
  const deja = tmt.resultadoEsperado ? ` y dejaría ${plata(tmt.resultadoEsperado.neto.texto)}` : '';
  return [
    marca('reventa', 'Vender material', { marcado: reventa.anotada, cuesta: reventa.acciones, detalle: `ganás ${plata(reventa.gananciaPorSemana.texto)} esta semana`, porQueNo: reventa.quienesCompran ? null : 'No tenés a quién venderle' }, quedan),
    familia.hayFamilia ? marca('familia', 'Estar con tu familia', { marcado: familia.estaSemana, cuesta: 1, detalle: conQuien ? `con ${conQuien}` : 'con los tuyos' }, quedan) : null,
    negocios.rol === 'principal' ? marca('tmt', 'Organizar un TMT', { marcado: tmt.anotado, cuesta: tmt.acciones, detalle: `ponés ${plata(tmt.costoFijo.texto)}${deja}`, porQueNo: tmt.motivoDeNo }, quedan) : null, // de ayudante no se organiza
  ].filter(Boolean);
}

/** Lo que se hace en otra parte: a dónde lleva cada renglón y cuántas acciones hay puestas ahí. */
export function enOtraParte({ acciones, costos, scouting, competencias, conClub, alumnos }) {
  const usadas = (cual) => acciones.detalle.filter((d) => DE_CADA_RENGLON[cual].includes(d.clave)).reduce((s, d) => s + d.acciones, 0);
  const renglones = [
    alumnos ? { a: 'alumnos', texto: 'Charla, psicólogo, video y kinesio', detalle: ['1 acción por alumno, en la grilla', ...(costos.length ? [`${costos.join(' y ')}`] : [])].join(' · ') } : null,
    { a: 'chicos', texto: 'Ir a ver chicos', detalle: `${deAcciones(scouting.acciones.costoDeMirar)} y viaje ${plata(scouting.viajeDeScouting.texto)}, cada uno · en la pizarra` },
    { a: 'torneos', texto: 'Acompañarlos a un torneo', detalle: competencias ? `1 acción por competencia y el viaje · esta semana hay ${competencias}` : 'Esta semana no hay ninguno' },
    conClub ? { a: 'club', texto: 'Cambiar cosas de tu club', detalle: 'Cada cambio puede llevar una acción · en Mi club' } : null,
  ].filter(Boolean);
  return renglones.map((r) => ({ ...r, usadas: usadas(r.a) }));
}
