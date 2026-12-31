// El centro de alto rendimiento del club propio (v0.129.0; valores en data/altoRendimiento.js): un lugar para que los chicos del club lleguen más lejos. Pide un club grande, con
// gimnasio, y un dueño con prestigio. Lo abre con lo que a la caja le sobra de su reserva y, lo que falte, con plata suya; mantenerlo y el sueldo de su entrenador (v0.130.0) los
// paga la caja cada semana. Con la caja en rojo no hay entrenamiento, y a las semanas cierra. No gasta acciones. Cómo entrenan está en entrenarEnAltoRendimiento.js.
//
// Los lugares fijos son para los chicos del club, sean o no alumnos del dueño: siguen con su profe. La clínica abierta (v0.130.0) es para los de otros clubes que viven cerca:
// se ofrecen unos cuantos cada mes, el dueño anota a los que quiere y van rotando; siguen en su club. Los que pasan por el centro se dejan ver entrenar, y eso afina su informe.
//
// `club.altoRendimiento` (opcional, solo en el club propio): { desde: { anio, semana }, semanas (con entrenamiento), sinPagar (semanas seguidas), entrenador: { tipo, nombre, desde },
//   alumnos: [{ id, desde, completo? }], clinica: [{ id, desde, ultima (semana absoluta) | null, veces }], vinieron: [ids de la clínica, la última semana],
//   pasaron: [{ id, nombre, desde, hasta, clinica }] }. Se va con el club: al venderlo suma lo que se recupera. Sin centro todo da igual, el azar incluido.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { MEJORAS, OBRAS } from '../../data/club.js';
import { distanciaKm } from '../../data/geografia.js';
import { NOMBRES, APELLIDOS } from '../../data/nombres.js';
import { asentar, precio } from '../economia/cuenta.js';
import { observar } from '../entrenador/scouting.js';
import { hashDeTexto, mezclaDeTexto } from '../util.js';
import { aportarAlClub, retirable } from './caja.js';
import { yaAprovechoTodo } from './entrenarEnAltoRendimiento.js';
import { mejorasDelClub } from './local.js';
import { centroEnObra, empezarObra, motivoPorLaObraGrande, sacarObraDelCentro } from './obras.js';

const clubDe = ({ mundo, club }) => (club ? mundo.clubes.find((c) => c.id === club.clubId) : null);
const hoy = ({ mundo }) => ({ anio: mundo.anio, semana: mundo.semana });
const jugadorDe = ({ mundo }, id) => mundo.jugadores.find((j) => j.id === id) ?? null;
const SIN_CENTRO = 'Tu club no tiene un centro de alto rendimiento';

export const TIPOS_DE_ENTRENADOR = Object.keys(A.entrenadores);

/** El centro del club propio, o null. */
export const centroDe = (partida) => clubDe(partida)?.altoRendimiento ?? null;

export const costoDeAbrirElCentro = (economia) => precio(economia, A.apertura);
/** Lo que cuesta por semana con ese entrenador, a precios de 2026. */
export const gastoDelCentro = (tipo) => A.costoSemanal + A.entrenadores[tipo].sueldoSemanal;
/** Lo mismo a precios de hoy. */
export const costoSemanalDelCentro = (economia, tipo) => precio(economia, gastoDelCentro(tipo));
export const sueldoDelEntrenador = (economia, tipo) => precio(economia, A.entrenadores[tipo].sueldoSemanal);
/** Lo que se recupera al cerrarlo o al vender el club, a precios de hoy (0 si el club no tiene). */
export const recuperoDelCentro = (economia, club) => (club.altoRendimiento || centroEnObra(club) ? precio(economia, A.apertura * A.recuperoAlCerrar) : 0);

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
  if (centroEnObra(clubDe(partida))) return 'El centro está en obra';
  const falta = requisitosDelCentro(partida).find((r) => !r.cumple);
  if (falta) return falta.motivo;
  const obra = motivoPorLaObraGrande(clubDe(partida), OBRAS.semanasDelCentro);
  if (obra) return obra;
  if (partida.economia.saldo < quienPagaElCentro(partida).dueño) return 'No alcanza con lo que sobra en la caja del club y lo que tenés vos';
  return null;
}

/** El entrenador que llega al centro. El nombre sale de la fecha y no gasta azar. */
function nuevoEntrenador(partida, tipo) {
  const h = hashDeTexto(`${partida.club.clubId}-${tipo}-${partida.mundo.anio}-${partida.mundo.semana}`);
  const nombres = NOMBRES[h % 2 ? 'f' : 'm'];
  return { tipo, nombre: `${nombres[(h >>> 1) % nombres.length]} ${APELLIDOS[(h >>> 9) % APELLIDOS.length]}`, desde: hoy(partida) };
}

const ELEGIR_ENTRENADOR = `El entrenador del centro es uno de: ${TIPOS_DE_ENTRENADOR.join(', ')}`;

/** Empieza su obra con el entrenador elegido (v0.176.0: se paga ahora y abre al terminar). @returns {{ ok: boolean, motivo?: string }} */
export function abrirElCentro(partida, tipo) {
  const motivo = motivoDeNoAbrirElCentro(partida);
  if (motivo) return { ok: false, motivo };
  if (!A.entrenadores[tipo]) return { ok: false, motivo: ELEGIR_ENTRENADOR };
  const { costo, dueño } = quienPagaElCentro(partida);
  if (dueño > 0) aportarAlClub(partida, dueño);
  asentar(partida.club.caja, 'gasto', 'inversion', costo);
  const { nombre } = nuevoEntrenador(partida, tipo);
  empezarObra(clubDe(partida), { que: 'centro', entrenador: { tipo, nombre }, semanas: OBRAS.semanasDelCentro }, hoy(partida));
  return { ok: true };
}

/** Lo que cuesta despedir al entrenador que está. */
export const indemnizacionDelEntrenador = (partida) => sueldoDelEntrenador(partida.economia, centroDe(partida).entrenador.tipo) * A.semanasDeIndemnizacion;

/** Cambia de entrenador: la caja le paga la indemnización al que se va. @returns {{ ok: boolean, motivo?: string }} */
export function cambiarEntrenador(partida, tipo) {
  const centro = centroDe(partida);
  if (!centro) return { ok: false, motivo: SIN_CENTRO };
  if (!A.entrenadores[tipo]) return { ok: false, motivo: ELEGIR_ENTRENADOR };
  if (centro.entrenador.tipo === tipo) return { ok: false, motivo: 'Ya tenés un entrenador de ese nivel' };
  const indemnizacion = indemnizacionDelEntrenador(partida);
  if (partida.club.caja.saldo < indemnizacion) return { ok: false, motivo: 'La caja del club no alcanza para la indemnización del que se va' };
  asentar(partida.club.caja, 'gasto', 'indemnizaciones', indemnizacion);
  centro.entrenador = nuevoEntrenador(partida, tipo);
  for (const a of centro.alumnos) delete a.completo; // con otro entrenador, el tope es otro
  return { ok: true };
}

/** Lo cierra y la caja recupera una parte. @returns {{ ok: boolean, motivo?: string, recupero?: number }} */
export function cerrarElCentro(partida) {
  const club = clubDe(partida);
  if (!club?.altoRendimiento && !(club && centroEnObra(club))) return { ok: false, motivo: SIN_CENTRO };
  const recupero = asentar(partida.club.caja, 'ingreso', 'ventaDelCentro', recuperoDelCentro(partida.economia, club));
  delete club.altoRendimiento;
  sacarObraDelCentro(club);
  return { ok: true, recupero };
}

// ---------------------------------------------------------------------------------------------------
// Quién entrena

/** Lo que piden los fijos y la clínica por igual (null si cumple). */
function motivoDeCualquiera(centro, chico) {
  if (chico.residencia) return 'Está entrenando afuera';
  if (chico.edad < A.edades[0] || chico.edad > A.edades[1]) return `Se entra de ${A.edades[0]} a ${A.edades[1]} años`;
  if (yaAprovechoTodo(centro, chico)) return 'Ya aprovechó todo lo que el centro le puede dar con este entrenador';
  return null;
}

/** Por qué un chico no puede tener hoy un lugar fijo (null si puede). Sin `mirarLugares` dice si podría de haber uno. */
export function motivoDeNoEntrar(partida, chico, { mirarLugares = true } = {}) {
  const centro = centroDe(partida);
  if (!centro) return SIN_CENTRO;
  if (!chico || chico.retirado || !chico.esNpc || chico.clubId !== partida.club.clubId) return 'No es de tu club';
  if (centro.alumnos.some((a) => a.id === chico.id)) return 'Ya entrena en el centro';
  return motivoDeCualquiera(centro, chico) ?? (mirarLugares && centro.alumnos.length >= A.lugares ? 'No quedan lugares' : null);
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function sumarAlCentro(partida, id) {
  const motivo = motivoDeNoEntrar(partida, jugadorDe(partida, id));
  if (motivo) return { ok: false, motivo };
  centroDe(partida).alumnos.push({ id, desde: hoy(partida) });
  return { ok: true };
}

/** Los chicos de otros clubes que se ofrecen para la clínica este mes: viven cerca y son los mismos hasta que cambia la lista. No gasta azar. */
export function interesadosEnLaClinica(partida) {
  const centro = centroDe(partida);
  if (!centro) return [];
  const { kmMaximos, interesados, semanasDeLaLista } = A.clinica;
  const { zona } = clubDe(partida);
  const mes = `${partida.mundo.anio}-${Math.floor(partida.mundo.semana / semanasDeLaLista)}`;
  return partida.mundo.jugadores
    .filter((j) => j.esNpc && !j.retirado && j.clubId !== partida.club.clubId && !motivoDeCualquiera(centro, j) && distanciaKm(j.zona, zona) <= kmMaximos)
    .map((j) => ({ j, orden: mezclaDeTexto(`${j.id}-${mes}`) })).sort((a, b) => a.orden - b.orden).slice(0, interesados).map(({ j }) => j)
    .filter((j) => !centro.clinica.some((a) => a.id === j.id));
}

/** Por qué no se lo puede anotar hoy en la clínica (null si se puede). */
export function motivoDeNoAnotarlo(partida, id) {
  const centro = centroDe(partida);
  if (!centro) return SIN_CENTRO;
  if (centro.clinica.some((a) => a.id === id)) return 'Ya está anotado en la clínica';
  if (centro.clinica.length >= A.clinica.anotados) return 'La clínica está completa';
  return interesadosEnLaClinica(partida).some((j) => j.id === id) ? null : 'No se anotó para la clínica este mes';
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function anotarEnLaClinica(partida, id) {
  const motivo = motivoDeNoAnotarlo(partida, id);
  if (motivo) return { ok: false, motivo };
  centroDe(partida).clinica.push({ id, desde: hoy(partida), ultima: null, veces: 0 });
  return { ok: true };
}

/** Saca de `lista` ('alumnos' o 'clinica') a los que diga `seVa` y los anota entre los que pasaron, si llegaron a entrenar. @returns {Array<{ id, nombre }>} */
function sacarDe(partida, lista, seVa) {
  const centro = centroDe(partida);
  const salen = centro[lista].filter(seVa);
  if (!salen.length) return [];
  const nombre = (id) => jugadorDe(partida, id)?.nombre ?? '';
  centro[lista] = centro[lista].filter((a) => !salen.includes(a));
  centro.pasaron.push(...salen.filter((a) => a.veces !== 0).map((a) => ({ id: a.id, nombre: nombre(a.id), desde: a.desde, hasta: hoy(partida), clinica: lista === 'clinica' })));
  return salen.map((a) => ({ id: a.id, nombre: nombre(a.id) }));
}

/** Le saca el lugar fijo o lo borra de la clínica. @returns {{ ok: boolean, motivo?: string }} */
export function sacarDelCentro(partida, id) {
  if (!centroDe(partida)) return { ok: false, motivo: SIN_CENTRO };
  const salieron = ['alumnos', 'clinica'].flatMap((lista) => sacarDe(partida, lista, (a) => a.id === id));
  return salieron.length ? { ok: true } : { ok: false, motivo: 'No entrena en el centro' };
}

// ---------------------------------------------------------------------------------------------------
// La semana

/**
 * La semana del centro, con el mundo ya jugado: afina los informes de los que entrenaron, saca a los que ya no pueden venir y lo paga con la caja si no está en rojo. A los fijos
 * que ya aprovecharon todo los avisa una vez (`completo`) y se quedan hasta que el dueño los saque; los de la clínica dejan el lugar.
 * @returns {Array} frenos: `centroSinPagar`, `centroCierra` y `centroConLugares`
 */
export function semanaDelCentroPropio(partida) {
  const centro = centroDe(partida);
  if (!centro) return [];
  const { entrenador, azar, economia, club: { caja, clubId } } = partida;
  const frenos = [];
  const entrenaron = centro.sinPagar ? [] : [...centro.alumnos.map((a) => a.id), ...centro.vinieron];
  for (const id of entrenaron) { const j = jugadorDe(partida, id); if (j) observar(entrenador, j, azar); }

  const sigue = (j) => j && !j.retirado;
  const seFueron = sacarDe(partida, 'alumnos', (a) => { const j = jugadorDe(partida, a.id); return !sigue(j) || j.clubId !== clubId; });
  const dejaronLaClinica = sacarDe(partida, 'clinica', (a) => { const j = jugadorDe(partida, a.id); return !sigue(j) || j.clubId === clubId || Boolean(motivoDeCualquiera(centro, j)); });
  const completaron = centro.alumnos.filter((a) => !a.completo && yaAprovechoTodo(centro, jugadorDe(partida, a.id)));
  for (const a of completaron) a.completo = true;
  if (seFueron.length || completaron.length || dejaronLaClinica.length) {
    frenos.push({ tipo: 'centroConLugares', seFueron, completaron: completaron.map(({ id }) => ({ id, nombre: jugadorDe(partida, id).nombre })), dejaronLaClinica });
  }

  if (caja.saldo >= 0) {
    if (!centro.sinPagar) centro.semanas += 1;
    centro.sinPagar = 0;
    asentar(caja, 'gasto', 'altoRendimiento', precio(economia, A.costoSemanal));
    asentar(caja, 'gasto', 'entrenadorDelCentro', sueldoDelEntrenador(economia, centro.entrenador.tipo));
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
