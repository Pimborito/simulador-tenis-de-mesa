// Las obras del local del club propio (v0.176.0; valores en OBRAS y en `semanas` de MEJORAS, data/club.js): lo que tarda más de una semana se paga al empezar y da sus
// efectos, y cobra su mantenimiento, recién al terminar. Lo de una semana (mesas, renovar, la lanzabolas) queda listo al pasar la semana, sin obra. `club.obras`
// (opcional, solo en el club propio): [{ que: 'mejora', id, semanas, quedan } | { que: 'centro', entrenador: { tipo, nombre }, semanas, quedan }]. Cuánto se paga y
// qué se puede pedir lo deciden inversiones.js y altoRendimiento.js; acá solo está lo que pasa con la obra.

import { MEJORAS, OBRAS } from '../../data/club.js';

export const obrasDelClub = (club) => club.obras ?? [];
export const mejorasEnObra = (club) => obrasDelClub(club).filter((o) => o.que === 'mejora').map((o) => o.id);
export const centroEnObra = (club) => obrasDelClub(club).find((o) => o.que === 'centro') ?? null;
export const semanasDeMejora = (id) => MEJORAS[id].semanas;
export const esObraGrande = (semanas) => semanas >= OBRAS.grandeDesde;

/** Por qué no se puede empezar algo de `semanas` ahora, o null: hay una sola obra grande a la vez. */
export const motivoPorLaObraGrande = (club, semanas) => (esObraGrande(semanas) && obrasDelClub(club).some((o) => esObraGrande(o.semanas)) ? 'Ya hay una obra grande en marcha' : null);

/** Cuánto rinden los entrenamientos mientras hay obra: el piso y las luces molestan. */
export const rendimientoPorLasObras = (club) => (mejorasEnObra(club).includes('pisoYLuces') ? OBRAS.rendimientoConElPisoEnObra : 1);

/** El centro de alto rendimiento recién abierto, con el entrenador que lo esperaba. */
const centroNuevo = (hoy, { tipo, nombre }) => ({ desde: { ...hoy }, semanas: 0, sinPagar: 0, entrenador: { tipo, nombre, desde: { ...hoy } }, alumnos: [], clinica: [], vinieron: [], pasaron: [] });

/** Deja puesto lo que se hizo. No cambia lo que el club ya tenía, así sirve también sobre una copia. */
function entregar(club, obra, hoy) {
  if (obra.que === 'centro') { club.altoRendimiento = centroNuevo(hoy, obra.entrenador); return; }
  club.mejoras = [...(club.mejoras ?? []), obra.id];
  if (club.condicion?.mejoras?.[obra.id] !== undefined) {
    const { [obra.id]: _, ...resto } = club.condicion.mejoras; // lo nuevo viene en condición 1
    club.condicion = { ...club.condicion, mejoras: resto };
  }
}

function guardar(club, obras) {
  if (obras.length) club.obras = obras; else delete club.obras;
}

/** Empieza una obra; la de una semana queda hecha en el momento. */
export function empezarObra(club, obra, hoy) {
  if (obra.semanas <= 1) entregar(club, obra, hoy);
  else club.obras = [...obrasDelClub(club), { ...obra, quedan: obra.semanas }];
}

/** Pasa una semana de obra. @returns {Array} las que terminaron */
export function avanzarObras(club, hoy) {
  const obras = obrasDelClub(club).map((o) => ({ ...o, quedan: o.quedan - 1 }));
  const listas = obras.filter((o) => o.quedan <= 0);
  for (const o of listas) entregar(club, o, hoy);
  guardar(club, obras.filter((o) => o.quedan > 0));
  return listas;
}

/** Da por terminadas todas las obras (al irse del club). */
export function terminarObras(club, hoy) {
  for (const o of obrasDelClub(club)) entregar(club, o, hoy);
  delete club.obras;
}

/** El club como quedaría con sus obras terminadas, sin tocar el de verdad (para el precio de venta). */
export function conLasObrasTerminadas(club, hoy) {
  if (!club.obras) return club;
  const copia = { ...club };
  terminarObras(copia, hoy);
  return copia;
}

/** Saca la obra de una mejora (la venta forzosa la deshace). */
export const sacarObraDeMejora = (club, id) => guardar(club, obrasDelClub(club).filter((o) => !(o.que === 'mejora' && o.id === id)));
/** Saca la obra del centro. */
export const sacarObraDelCentro = (club) => guardar(club, obrasDelClub(club).filter((o) => o.que !== 'centro'));
