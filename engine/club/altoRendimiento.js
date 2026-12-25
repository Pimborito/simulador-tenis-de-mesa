// El centro de alto rendimiento del club propio (v0.129.0; valores en data/altoRendimiento.js): un lugar para los mejores chicos del dueño. Pide un club grande, con gimnasio, y un
// entrenador con prestigio. Lo abre con lo que a la caja le sobra de su reserva y, lo que falte, con plata suya; mantenerlo lo paga la caja del club cada semana. Él elige quién
// entra y a quién saca. Con la caja en rojo no hay entrenamiento, y a las semanas cierra. Cómo entrenan está en entrenarEnAltoRendimiento.js.
//
// `club.altoRendimiento` (opcional, solo en el club propio): { desde: { anio, semana }, semanas (con entrenamiento), sinPagar (semanas seguidas), alumnos: [{ id, desde }],
//   pasaron: [{ id, nombre, desde, hasta }] }. Se va con el club: al venderlo suma lo que se recupera. Sin centro todo da igual, el azar incluido.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { MEJORAS } from '../../data/club.js';
import { alumnosDelEntrenador } from '../entrenador/profeDelUsuario.js';
import { asentar, precio } from '../economia/cuenta.js';
import { aportarAlClub, retirable } from './caja.js';
import { parteAprovechada } from './entrenarEnAltoRendimiento.js';
import { mejorasDelClub } from './local.js';

const clubDe = ({ mundo, club }) => (club ? mundo.clubes.find((c) => c.id === club.clubId) : null);
const hoy = ({ mundo }) => ({ anio: mundo.anio, semana: mundo.semana });

/** El centro del club propio, o null. */
export const centroDe = (partida) => clubDe(partida)?.altoRendimiento ?? null;

export const costoDeAbrirElCentro = (economia) => precio(economia, A.apertura);
export const costoSemanalDelCentro = (economia) => precio(economia, A.costoSemanal);
/** Lo que se recupera al cerrarlo o al vender el club, a precios de hoy (0 si el club no tiene). */
export const recuperoDelCentro = (economia, club) => (club.altoRendimiento ? precio(economia, A.apertura * A.recuperoAlCerrar) : 0);

/** Quién pone la plata para abrirlo hoy: la caja, sin tocar su reserva, y el dueño el resto. */
export function quienPagaElCentro(partida) {
  const costo = costoDeAbrirElCentro(partida.economia);
  const caja = Math.min(costo, retirable(partida));
  return { costo, caja, dueño: Math.ceil(costo - caja) };
}

/** Lo que pide el centro, y si hoy lo cumple. */
export function requisitosDelCentro(partida) {
  const club = clubDe(partida);
  const { mesas, mejora, prestigio } = A.requisitos;
  return [
    { clave: 'mesas', pide: mesas, tiene: club?.mesas ?? 0, cumple: (club?.mesas ?? 0) >= mesas, motivo: `Hace falta un club de ${mesas} mesas` },
    { clave: 'mejora', pide: mejora, tiene: null, cumple: Boolean(club && mejorasDelClub(club).includes(mejora)), motivo: `Hace falta tener ${MEJORAS[mejora].nombre.toLowerCase()} en el club` },
    { clave: 'prestigio', pide: prestigio, tiene: Math.floor(partida.entrenador.prestigio), cumple: partida.entrenador.prestigio >= prestigio, motivo: `Hace falta prestigio ${prestigio}` },
  ];
}

/** Por qué no lo puede abrir hoy (null si puede). */
export function motivoDeNoAbrirElCentro(partida) {
  if (!partida.club) return 'El centro es para un club propio';
  if (centroDe(partida)) return 'Tu club ya tiene su centro';
  const falta = requisitosDelCentro(partida).find((r) => !r.cumple);
  if (falta) return falta.motivo;
  if (partida.economia.saldo < quienPagaElCentro(partida).dueño) return 'No alcanza con lo que sobra en la caja del club y lo que tenés vos';
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function abrirElCentro(partida) {
  const motivo = motivoDeNoAbrirElCentro(partida);
  if (motivo) return { ok: false, motivo };
  const { costo, dueño } = quienPagaElCentro(partida);
  if (dueño > 0) aportarAlClub(partida, dueño);
  asentar(partida.club.caja, 'gasto', 'inversion', costo);
  clubDe(partida).altoRendimiento = { desde: hoy(partida), semanas: 0, sinPagar: 0, alumnos: [], pasaron: [] };
  return { ok: true };
}

/** Lo cierra y la caja recupera una parte. @returns {{ ok: boolean, motivo?: string, recupero?: number }} */
export function cerrarElCentro(partida) {
  const club = clubDe(partida);
  if (!club?.altoRendimiento) return { ok: false, motivo: 'Tu club no tiene un centro de alto rendimiento' };
  const recupero = asentar(partida.club.caja, 'ingreso', 'ventaDelCentro', recuperoDelCentro(partida.economia, club));
  delete club.altoRendimiento;
  return { ok: true, recupero };
}

// ---------------------------------------------------------------------------------------------------
// Quién entrena

/** Por qué un alumno no puede entrar hoy (null si puede). Sin `mirarLugares` dice si podría de haber uno. */
export function motivoDeNoEntrar(partida, alumno, { mirarLugares = true } = {}) {
  const centro = centroDe(partida);
  if (!centro) return 'Tu club no tiene un centro de alto rendimiento';
  if (alumno?.profeId !== partida.entrenador.profeId || alumno.retirado) return 'No es alumno tuyo';
  if (centro.alumnos.some((a) => a.id === alumno.id)) return 'Ya entrena en el centro';
  if (alumno.residencia) return 'Está entrenando afuera';
  if (alumno.edad < A.edades[0] || alumno.edad > A.edades[1]) return `Se entra de ${A.edades[0]} a ${A.edades[1]} años`;
  if (parteAprovechada(alumno) >= 1) return 'Ya aprovechó todo lo que el centro le podía dar';
  if (mirarLugares && centro.alumnos.length >= A.lugares) return 'No quedan lugares';
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function sumarAlCentro(partida, id) {
  const motivo = motivoDeNoEntrar(partida, partida.mundo.jugadores.find((j) => j.id === id));
  if (motivo) return { ok: false, motivo };
  centroDe(partida).alumnos.push({ id, desde: hoy(partida) });
  return { ok: true };
}

/** Saca de la lista a los que diga `seVa` y los anota entre los que pasaron. @returns {Array<{ id, nombre }>} */
function sacarA(partida, seVa) {
  const centro = centroDe(partida);
  const salen = centro.alumnos.filter(seVa);
  if (!salen.length) return [];
  const nombre = (id) => partida.mundo.jugadores.find((j) => j.id === id)?.nombre ?? '';
  centro.alumnos = centro.alumnos.filter((a) => !salen.includes(a));
  centro.pasaron.push(...salen.map((a) => ({ id: a.id, nombre: nombre(a.id), desde: a.desde, hasta: hoy(partida) })));
  return salen.map((a) => ({ id: a.id, nombre: nombre(a.id) }));
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function sacarDelCentro(partida, id) {
  if (!centroDe(partida)?.alumnos.some((a) => a.id === id)) return { ok: false, motivo: 'No entrena en el centro' };
  sacarA(partida, (a) => a.id === id);
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------------
// La semana

/**
 * La semana del centro en la caja del club: se paga si no está en rojo. Los que dejaron de ser alumnos pierden el lugar; a los que ya aprovecharon todo se los avisa una vez
 * (`alumnos[].completo`) y se quedan hasta que el dueño los saque.
 * @returns {Array} frenos: `centroSinPagar`, `centroCierra` y `centroConLugares`
 */
export function semanaDelCentroPropio(partida) {
  const centro = centroDe(partida);
  if (!centro) return [];
  const { caja } = partida.club;
  const frenos = [];
  const alumnos = new Map(alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => [a.id, a]));
  const seFueron = sacarA(partida, (a) => !alumnos.has(a.id));
  const completaron = centro.alumnos.filter((a) => !a.completo && parteAprovechada(alumnos.get(a.id)) >= 1);
  for (const a of completaron) a.completo = true;
  if (seFueron.length || completaron.length) frenos.push({ tipo: 'centroConLugares', seFueron, completaron: completaron.map(({ id }) => ({ id, nombre: alumnos.get(id).nombre })) });

  if (caja.saldo >= 0) {
    if (!centro.sinPagar) centro.semanas += 1;
    centro.sinPagar = 0;
    asentar(caja, 'gasto', 'altoRendimiento', costoSemanalDelCentro(partida.economia));
    return frenos;
  }
  centro.sinPagar += 1;
  if (centro.sinPagar >= A.semanasSinPagarParaCerrar) {
    const { recupero } = cerrarElCentro(partida);
    return [...frenos, { tipo: 'centroCierra', recupero: Math.round(recupero) }];
  }
  if (centro.sinPagar === 1) frenos.push({ tipo: 'centroSinPagar', semanas: A.semanasSinPagarParaCerrar - 1 });
  return frenos;
}
