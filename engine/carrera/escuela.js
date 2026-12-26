// La escuela del jugador en el calendario (v0.121.0; valores en data/escuela.js): las vacaciones, que le dejan las mañanas libres, y las franjas que tiene que estudiar,
// por los exámenes (v0.116.0, la contra de la familia que pone el estudio primero) o para ponerse al día después de faltar por un campamento.
//
// Lo que hace en las mañanas de vacaciones se guarda aparte de su semana (`usuario.mananasDeVacaciones`, por día, opcional): así dura todas las vacaciones, vuelve en las
// próximas y, cuando empiezan las clases, su semana sigue siendo la misma. `usuario.faltoALaEscuela` ({ anio, semana }, opcional) es la última semana que faltó.
//
// Cuándo estudia lo puede elegir él (v0.138.0): va en `decisiones.estudio`, la lista de `{ dia, franja }` de esta semana, y no en su plantilla, así la semana que viene esas
// franjas vuelven solas a lo que tenían. Las que no elige salen de sus tardes.
// Solo es del usuario: los jugadores del mundo siguen con su semana de siempre.

import { CEDE_AL_ESTUDIO, CLASES, EXAMENES, FALTAR_A_LA_ESCUELA, TEXTOS_DE_ESTUDIO_DE_LA_SEMANA } from '../../data/escuela.js';
import { CURSOS } from '../../data/entrenador.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { tratoDeLaFamilia } from '../economia/familia.js';
import { llenar } from '../textos.js';
import { ocupacionFija, vaALaEscuela, estudia } from './estudioYTrabajo.js';

const DE_LUNES_A_VIERNES = DIAS.filter((dia) => dia !== 'sabado' && dia !== 'domingo');
const ultimoDelReceso = CLASES.receso.desde + CLASES.receso.semanas - 1;

/** Si esa semana del año hay clases. */
export const hayClases = (semana) => semana >= CLASES.desde && semana <= CLASES.hasta && !(semana >= CLASES.receso.desde && semana <= ultimoDelReceso);

/** Si va a la escuela y esta semana está de vacaciones (viviendo afuera, los estudios los ordena el centro). */
export const estaDeVacaciones = ({ usuario, mundo }) => vaALaEscuela(usuario) && !usuario.residencia && !hayClases(mundo.semana);

/** Si va a la escuela y esta semana hay clases. */
export const tieneClases = ({ usuario, mundo }) => vaALaEscuela(usuario) && !usuario.residencia && hayClases(mundo.semana);

/** Cuántas semanas de vacaciones le quedan, contando esta (0 si no está de vacaciones). */
export function semanasDeVacaciones(partida) {
  if (!estaDeVacaciones(partida)) return 0;
  let quedan = 1;
  while (!hayClases(((partida.mundo.semana + quedan - 1) % SEMANAS_POR_ANIO) + 1)) quedan += 1;
  return quedan;
}

/** Lo que ocupa esa franja sí o sí esta semana (`escuela`, `facultad` o `trabajo`), o null si es suya: como `ocupacionFija`, pero sin escuela en las vacaciones. */
export const ocupacionDeLaSemana = (partida, dia, franja) => (estaDeVacaciones(partida) ? null : ocupacionFija(partida.usuario, dia, franja));

/** La semana que guardó, como le toca esta: en vacaciones, con lo que hace en esas mañanas en lugar de la escuela. */
export function suSemana(partida) {
  const { plantilla, mananasDeVacaciones } = partida.usuario;
  if (!plantilla || !estaDeVacaciones(partida)) return plantilla;
  return Object.fromEntries(DIAS.map((dia) => [dia, DE_LUNES_A_VIERNES.includes(dia) ? { ...plantilla[dia], manana: mananasDeVacaciones?.[dia] ?? { tipo: 'libre' } } : plantilla[dia]]));
}

/** Guarda su semana para las próximas: en vacaciones, las mañanas van aparte y en su lugar queda la escuela. */
export function guardarSuSemana(partida, plantilla) {
  const { usuario } = partida;
  if (!estaDeVacaciones(partida)) { usuario.plantilla = plantilla; return; }
  usuario.mananasDeVacaciones = Object.fromEntries(DE_LUNES_A_VIERNES.map((dia) => [dia, plantilla[dia]?.manana]).filter(([, a]) => a && !['libre', 'escuela'].includes(a.tipo)));
  usuario.plantilla = Object.fromEntries(DIAS.map((dia) => [dia, DE_LUNES_A_VIERNES.includes(dia) ? { ...plantilla[dia], manana: { tipo: 'escuela' } } : plantilla[dia]]));
}

/** Si a esta persona su familia le pide que estudie para los exámenes. */
const tieneExamenes = (usuario) => Boolean(tratoDeLaFamilia(usuario).examenes) && usuario.edad >= EXAMENES.edadMinima && (vaALaEscuela(usuario) || estudia(usuario)) && !usuario.residencia;

/** Cuántas semanas faltan para los próximos exámenes (0: es esta), o null si no los tiene. */
export function semanasParaLosExamenes({ usuario, mundo }) {
  if (!tieneExamenes(usuario)) return null;
  return Math.min(...EXAMENES.semanas.map((s) => (s - mundo.semana + SEMANAS_POR_ANIO) % SEMANAS_POR_ANIO));
}

/** Por qué no puede faltar esta semana entera a la escuela, o null si puede. Solo tiene sentido con clases (ver `tieneClases`). */
export function motivoDeNoFaltar({ usuario, mundo }) {
  const { motivos } = FALTAR_A_LA_ESCUELA;
  if (EXAMENES.semanas.includes(mundo.semana)) return motivos.examenes;
  if (tratoDeLaFamilia(usuario).examenes) return motivos.familia;
  return usuario.faltoALaEscuela?.anio === mundo.anio ? motivos.yaFalto : null;
}

/** Anota que esta semana faltó a la escuela. */
export function anotarLaFalta({ usuario, mundo }) {
  usuario.faltoALaEscuela = { anio: mundo.anio, semana: mundo.semana };
}

/** Si esta semana de clases tiene que ponerse al día: las vacaciones que haya en el medio no cuentan. */
export function sePoneAlDia(partida) {
  const { usuario, mundo } = partida;
  const falta = usuario.faltoALaEscuela;
  if (!falta || falta.anio !== mundo.anio || !tieneClases(partida)) return false;
  let deClases = 0;
  for (let s = falta.semana + 1; s <= mundo.semana; s++) if (hayClases(s)) deClases += 1;
  return deClases >= 1 && deClases <= FALTAR_A_LA_ESCUELA.semanas;
}

/** Lo que tiene que estudiar esta semana: { franjas, motivo }, o null. */
export function loQueTieneQueEstudiar(partida) {
  const { motivos } = TEXTOS_DE_ESTUDIO_DE_LA_SEMANA;
  if (semanasParaLosExamenes(partida) === 0) return { franjas: EXAMENES.franjas, motivo: motivos.examenes };
  if (sePoneAlDia(partida)) return { franjas: FALTAR_A_LA_ESCUELA.franjas, motivo: motivos.alDia };
  return null;
}

const mismaFranja = (a) => (b) => a.dia === b.dia && a.franja === b.franja;

/** Por qué no puede estudiar en esa franja esta semana, o null si puede. */
function motivoDeNoEstudiarAhi(partida, { curso }, { dia, franja }) {
  const { noSePuede } = TEXTOS_DE_ESTUDIO_DE_LA_SEMANA;
  if (!loQueTieneQueEstudiar(partida)) return noSePuede.noToca;
  if (ocupacionDeLaSemana(partida, dia, franja)) return noSePuede.ocupada;
  return curso && CURSOS.franjasDelModulo.some(([d, f]) => d === dia && f === franja) ? noSePuede.curso : null;
}

/** Las franjas que eligió para estudiar esta semana (`decisiones.estudio`), sin las que ya no se pueden. */
export const estudioElegido = (partida, decisiones) => (decisiones.estudio ?? []).filter((x) => !motivoDeNoEstudiarAhi(partida, decisiones, x)).slice(0, loQueTieneQueEstudiar(partida)?.franjas ?? 0);

/** Elige una franja para estudiar esta semana (cambia `decisiones`). */
export function elegirEstudio(partida, decisiones, { dia, franja }) {
  const motivo = motivoDeNoEstudiarAhi(partida, decisiones, { dia, franja });
  if (motivo) return { ok: false, motivo };
  const elegidas = estudioElegido(partida, decisiones);
  if (elegidas.some(mismaFranja({ dia, franja }))) return { ok: true };
  const { franjas } = loQueTieneQueEstudiar(partida);
  if (elegidas.length >= franjas) return { ok: false, motivo: llenar(TEXTOS_DE_ESTUDIO_DE_LA_SEMANA.noSePuede.completas, { franjas }) };
  decisiones.estudio = [...elegidas, { dia, franja }];
  return { ok: true };
}

/** Saca una franja de las que eligió para estudiar: vuelve a lo que tenía. */
export function quitarEstudio(decisiones, { dia, franja }) {
  const quedan = (decisiones.estudio ?? []).filter((x) => !mismaFranja({ dia, franja })(x));
  if (quedan.length === (decisiones.estudio ?? []).length) return { ok: false, motivo: TEXTOS_DE_ESTUDIO_DE_LA_SEMANA.noSePuede.noEstaba };
  if (quedan.length) decisiones.estudio = quedan;
  else delete decisiones.estudio;
  return { ok: true };
}

/** Una copia de su semana con las franjas de estudio que eligió. */
export function conElEstudioElegido(partida, plantilla, decisiones) {
  const semana = structuredClone(plantilla ?? {});
  for (const { dia, franja } of estudioElegido(partida, decisiones)) semana[dia] = { ...semana[dia], [franja]: { tipo: 'estudiar' } };
  return semana;
}

/**
 * Pone en la plantilla de esta semana las franjas de estudio que falten (la cambia).
 * @returns {Array<{ dia, franja, motivo }>} lo que cambió, como los ajustes de ajustarPlantilla
 */
export function ponerElEstudio(partida, plantilla) {
  const pedido = loQueTieneQueEstudiar(partida);
  if (!pedido) return [];
  const yaEstudia = DIAS.reduce((n, dia) => n + FRANJAS.filter((f) => plantilla[dia][f].tipo === 'estudiar').length, 0);
  const orden = (dia) => { const i = CEDE_AL_ESTUDIO.indexOf(plantilla[dia].tarde.tipo); return i < 0 ? CEDE_AL_ESTUDIO.length : i; };
  return DE_LUNES_A_VIERNES
    .filter((dia) => !['facultad', 'trabajo', 'estudiar'].includes(plantilla[dia].tarde.tipo))
    .sort((a, b) => orden(a) - orden(b))
    .slice(0, Math.max(0, pedido.franjas - yaEstudia))
    .map((dia) => { plantilla[dia].tarde = { tipo: 'estudiar' }; return { dia, franja: 'tarde', motivo: pedido.motivo }; });
}
