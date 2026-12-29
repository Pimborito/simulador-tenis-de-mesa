// Estudiar y trabajar (v0.117.0; valores en data/estudioYTrabajo.js). Hasta los 18, la escuela. Después el estudio y el trabajo son dos cosas separadas, cada
// una en nada, medio o completo, y se cambian cuando uno quiera y a cualquier edad:
//   usuario.vida = { estudio, trabajo, carrera, avances: { [carrera]: franjas estudiadas }, dejoLosEstudios? }
// Cada franja de facultad suma al avance de su carrera; dejarla es una pausa. Al completarla, el título queda en `usuario.formacion.titulos` (la misma formación
// que lleva de entrenador) y `efectoDelTitulo` dice qué cambia. El jugador lo paga con franjas y el entrenador con acciones de la semana.
// `dejoLosEstudios`: a algunas familias les importa (ver parteDelAportePorEstudio en engine/economia/familia.js).

import { ACCIONES_DEL_TRABAJO_DEL_PRINCIPAL, CARRERAS, RITMOS, FRANJAS_FIJAS, FRANJAS_DE_LA_CARRERA, OCUPACIONES } from '../../data/estudioYTrabajo.js';
import { VIDA } from '../../data/carrera.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';

export const crearVida = () => ({ estudio: 'nada', trabajo: 'nada', carrera: null, avances: {} });

export const vaALaEscuela = ({ edad }) => edad < VIDA.finEscuela;
const suVida = (usuario) => usuario.vida ?? crearVida();
export const estudia = (usuario) => !vaALaEscuela(usuario) && suVida(usuario).estudio !== 'nada';
export const trabaja = (usuario) => !vaALaEscuela(usuario) && suVida(usuario).trabajo !== 'nada';

/** Lo que hace fuera del tenis de mesa: `escuela`, `facultad` y/o `trabajo`, o `dedicacion` si nada. @returns {Array<string>} */
export function loQueHace(usuario) {
  if (vaALaEscuela(usuario)) return ['escuela'];
  const hace = [...(estudia(usuario) ? ['facultad'] : []), ...(trabaja(usuario) ? ['trabajo'] : [])];
  return hace.length ? hace : ['dedicacion'];
}

/** Lo mismo, escrito: "Facultad a medio ritmo y medio trabajo". */
export function ocupacionEscrita(usuario) {
  if (vaALaEscuela(usuario)) return OCUPACIONES.escuela.nombre;
  const { estudio, trabajo } = suVida(usuario);
  if (estudio !== 'nada' && trabajo !== 'nada') return `${RITMOS[estudio].estudio} y ${RITMOS[trabajo].trabajo.toLowerCase()}`;
  return estudio !== 'nada' ? RITMOS[estudio].estudio : trabajo !== 'nada' ? RITMOS[trabajo].trabajo : OCUPACIONES.dedicacion.nombre;
}

const ESCUELA = { escuela: { manana: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'] } };
const franjasDe = (usuario) => (vaALaEscuela(usuario) ? ESCUELA : FRANJAS_FIJAS[`${suVida(usuario).estudio}+${suVida(usuario).trabajo}`]);

/** Lo que ocupa esa franja sí o sí (`escuela`, `facultad` o `trabajo`), o null si es suya. Sin mirar las vacaciones: ver `ocupacionDeLaSemana` de escuela.js. */
export function ocupacionFija(usuario, dia, franja) {
  return Object.entries(franjasDe(usuario)).find(([, franjas]) => franjas[franja]?.includes(dia))?.[0] ?? null;
}

/** Cuántas franjas por semana le lleva una combinación: { facultad, trabajo }. */
export function franjasDeLaCombinacion(estudio, trabajo) {
  const contar = (que) => Object.values(FRANJAS_FIJAS[`${estudio}+${trabajo}`][que] ?? {}).flat().length;
  return { facultad: contar('facultad'), trabajo: contar('trabajo') };
}

/** Qué franjas le ocupa una combinación, en el orden de la semana: [{ dia, franja, que }], con `que` en `facultad` o `trabajo`. */
export function franjasQueOcupa(estudio, trabajo) {
  const fijas = Object.entries(FRANJAS_FIJAS[`${estudio}+${trabajo}`]);
  return DIAS.flatMap((dia) => FRANJAS.flatMap((franja) => fijas.filter(([, porFranja]) => porFranja[franja]?.includes(dia)).map(([que]) => ({ dia, franja, que }))));
}

/** El medio trabajo del entrenador: el que tiene un título que se lo permite. */
const pagaDeEntrenador = (usuario) => efectoDelTitulo(usuario.formacion, 'trabajoDeEntrenador', 0);
export const titulosDe = (formacion) => formacion?.titulos ?? [];

/** Lo que cambia por sus títulos en una cosa (ver `efectos` en CARRERAS): si dos la cambian, vale el que más. Sin título, `sinTitulo`. */
export function efectoDelTitulo(formacion, que, sinTitulo = 1) {
  return titulosDe(formacion).map((id) => CARRERAS[id].efectos[que]).filter((v) => v !== undefined)
    .reduce((mejor, v) => (Math.abs(v - sinTitulo) > Math.abs(mejor - sinTitulo) ? v : mejor), sinTitulo);
}

/** Por qué no puede hacer ese cambio (la clave de TEXTOS_DE_ESTUDIO.motivos), o null si puede. */
export function motivoDeNoCambiar({ usuario, etapa }, { estudio, trabajo, carrera }) {
  if (vaALaEscuela(usuario)) return 'edad';
  if (estudio === 'completo' && trabajo === 'completo') return 'dosCompletos';
  if (etapa === 'entrenador' && trabajo !== 'nada' && (trabajo !== 'medio' || !pagaDeEntrenador(usuario))) return 'deEntrenador';
  if (estudio !== 'nada' && !CARRERAS[carrera]) return 'faltaCarrera';
  if (estudio !== 'nada' && titulosDe(usuario.formacion).includes(carrera)) return 'yaRecibido';
  return null;
}

/** El cambio pedido completo: lo que falta queda como está. */
export function cambioCompleto(usuario, { estudio, trabajo, carrera }) {
  const vida = suVida(usuario);
  return { estudio: estudio ?? vida.estudio, trabajo: trabajo ?? vida.trabajo, carrera: carrera ?? vida.carrera };
}

/** Cómo le queda la vida con ese cambio (completo). Si deja de estudiar, o ya había dejado y no retoma, queda anotado. */
export function vidaConElCambio(usuario, cambio) {
  const { dejoLosEstudios, ...queda } = suVida(usuario);
  const dejo = cambio.estudio === 'nada' && (dejoLosEstudios || queda.estudio !== 'nada');
  return { ...queda, ...cambio, ...(dejo ? { dejoLosEstudios: true } : {}) };
}

/**
 * Cambia el estudio y/o el trabajo. Dejar la carrera es una pausa: su avance queda.
 * @param {{ estudio?: string, trabajo?: string, carrera?: string }} pedido
 * @returns {{ ok: boolean, motivo?: string }} motivo: la clave de TEXTOS_DE_ESTUDIO.motivos
 */
export function estudiarYTrabajar(partida, pedido) {
  const { usuario } = partida;
  const cambio = cambioCompleto(usuario, pedido);
  if (!RITMOS[cambio.estudio] || !RITMOS[cambio.trabajo]) throw new Error(`Ritmo desconocido: ${cambio.estudio} y ${cambio.trabajo}`);
  const motivo = motivoDeNoCambiar(partida, cambio);
  if (motivo) return { ok: false, motivo };
  usuario.vida = vidaConElCambio(usuario, cambio);
  return { ok: true };
}

/** Termina la escuela: lo que puede elegir hacer (cada opción con su cambio para `estudiarYTrabajar`). Mientras no siga estudiando, cuenta como que dejó. */
export function terminarLaEscuela(usuario) {
  usuario.vida = { ...suVida(usuario), dejoLosEstudios: true };
  return [
    ...Object.keys(CARRERAS).map((carrera) => ({ clave: `estudiar:${carrera}`, cambio: { estudio: 'completo', trabajo: 'nada', carrera } })),
    { clave: 'trabajo', cambio: { estudio: 'nada', trabajo: 'completo' } },
    { clave: 'dedicacion', cambio: { estudio: 'nada', trabajo: 'nada' } },
  ];
}

/** Las formas de ponerse a trabajar más que hoy (para salir de una deuda o al recibirse), cada una con su cambio. Vacía si no hay. */
export function formasDeTrabajarMas(partida) {
  const { estudio, trabajo } = suVida(partida.usuario);
  const formas = [
    ...(trabajo === 'nada' ? [{ clave: 'medio', cambio: { trabajo: 'medio' } }] : []),
    ...(estudio === 'completo' && trabajo !== 'completo' ? [{ clave: 'mitadYMitad', cambio: { estudio: 'medio', trabajo: 'medio' } }] : []),
    ...(estudio !== 'nada' && trabajo !== 'completo' ? [{ clave: 'deNoche', cambio: { estudio: 'medio', trabajo: 'completo' } }] : []),
    ...(trabajo !== 'completo' ? [{ clave: 'completo', cambio: { estudio: 'nada', trabajo: 'completo' } }] : []),
  ];
  return formas.filter(({ cambio }) => !motivoDeNoCambiar(partida, cambioCompleto(partida.usuario, cambio)));
}

/** Suma lo que estudió esta semana. @returns {string|null} la carrera, si se recibió */
export function avanzarEnLaCarrera(usuario, franjas) {
  const { vida } = usuario;
  if (!franjas || !estudia(usuario)) return null;
  vida.avances[vida.carrera] = (vida.avances[vida.carrera] ?? 0) + franjas;
  if (vida.avances[vida.carrera] < FRANJAS_DE_LA_CARRERA) return null;
  return recibirse(usuario, vida.carrera);
}

/** Se recibe de esa carrera: suma el título y deja de estudiar. @returns {string} la carrera */
export function recibirse(usuario, carrera) {
  const { vida, formacion } = usuario;
  formacion.titulos = [...titulosDe(formacion), carrera];
  delete vida.avances[carrera];
  Object.assign(vida, { estudio: 'nada', carrera: null });
  return carrera;
}

/** Al pasar a entrenador deja el trabajo de jugador (el estudio sigue). */
export function dejarElTrabajo(usuario) {
  if (usuario.vida) usuario.vida.trabajo = 'nada';
}

/** Lo que le lleva por semana al entrenador, en acciones: { estudio, trabajo }. Depende de su rol y, si no se dice otra cosa, de lo que hace hoy. */
export function accionesDeEstudioYTrabajo(usuario, rol, { estudio, trabajo } = suVida(usuario)) {
  const deTrabajo = trabajo === 'medio' && rol === 'principal' ? ACCIONES_DEL_TRABAJO_DEL_PRINCIPAL : RITMOS[trabajo].accionesDeEntrenador;
  return { estudio: RITMOS[estudio].accionesDeEntrenador, trabajo: deTrabajo };
}

/** La semana de estudio y de trabajo del entrenador, si le alcanza el tiempo. @returns {{ recibido: string|null, ganado: number }} ganado: pesos de 2026 */
export function semanaDeEstudioDelEntrenador(usuario, rol, { hacer, anotar }) {
  const acciones = accionesDeEstudioYTrabajo(usuario, rol);
  const cumple = (que, motivo) => {
    if (!acciones[que]) return false;
    const pudo = hacer(acciones[que], motivo);
    anotar(que, null, pudo ? 'hecha' : 'sinTiempo');
    return pudo;
  };
  const recibido = cumple('estudio', 'la facultad') ? avanzarEnLaCarrera(usuario, franjasDeLaCombinacion(usuario.vida.estudio, 'nada').facultad) : null;
  return { recibido, ganado: cumple('trabajo', 'tu otro trabajo') ? pagaDeEntrenador(usuario) : 0 };
}
