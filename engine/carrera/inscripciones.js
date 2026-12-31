// La inscripción del usuario a los torneos de la semana (v0.94.0): cuánto le sale cada uno, si se puede anotar y, después de jugar la semana, cuáles se cobran.
// Regla: solo se paga lo que se jugó. La excepción es faltar por decisión propia (`ausencia`): el W.O. no devuelve la inscripción.
//
// `decisiones.inscripciones` lleva una entrada por tipo de torneo. La de un torneo que tiene sede en el calendario (los Regionales) la guarda en `sede`: dos Regionales
// de la misma semana son dos torneos distintos y se va a uno solo.

import { INSCRIPCIONES as I } from '../../data/inscripciones.js';
import { INTERESCUELAS } from '../../data/carrera.js';
import { PRECIOS } from '../../data/economia.js';
import { TIPOS_EVENTO, EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { eventosDeLaSemana } from '../mundo.js';
import { estaEnElPais } from '../jugador.js';
import { estaConcentrado, concentracionDelUsuario } from '../internacional/mirandela.js';
import { juegaFederacion } from '../tmt.js';
import { categoriasPosibles } from '../circuito.js';
import { equiposDelFinDeSemana } from '../equipos/convocados.js';
import { costoDeInscripcionDelUsuario } from '../economia/costos.js';
import { crearPresupuesto } from '../economia/cuenta.js';
import { llenar, concordancia } from '../textos.js';
import { juegaUnSelectivo } from './seleccionDelJugador.js';
import { categoriaInterescuelas } from './interescuelas.js';
import { costoDelCampamento } from './campamento.js';
import { torneosDeLaSemana } from './legado.js';
import { loQueLoOcupa } from './torneosDeAfuera.js';
import { HOGAR } from '../../data/hogar.js';
import { licenciaDeLaJugadora } from './hogar.js';

/** Si anotarse a ese torneo cuesta plata. */
export const sePaga = (tipo) => PRECIOS.inscripcion[tipo] !== undefined && tipo !== 'campeonatoArgentino'; // al Argentino lo lleva la afiliada

/** Con la lesión de hoy, si va a seguir lesionado el fin de semana (la última semana de recuperación se cumple antes de los torneos). */
export const llegaLesionado = (usuario) => (usuario.estado.lesion?.semanasRestantes ?? 0) > 1;
const exigeEstarSano = (tipo) => Boolean(TORNEOS_ABIERTOS[tipo]) || tipo === 'interescuelas';

/** Por qué no puede jugar un torneo por su edad, la federación o dónde vive, en la semana del mundo; null si puede. */
export function motivoPorQuienEs({ usuario, mundo, hogar }, tipo) {
  if (!estaEnElPais(usuario)) return I.motivos.europa;
  if (hogar && licenciaDeLaJugadora({ usuario, mundo, hogar }) === 'parada') return HOGAR.textos.licencia;
  if (estaConcentrado(mundo, usuario)) return llenar(I.motivos.concentrado, { torneo: concentracionDelUsuario(mundo, usuario).def.torneo, ...concordancia(usuario) });
  if (tipo === 'tmt') return null;
  if (tipo === 'interescuelas') {
    if (juegaFederacion(usuario)) return I.motivos.federado;
    return categoriaInterescuelas(usuario.edad) ? null : llenar(I.motivos.edadInterescuelas, { minima: INTERESCUELAS.edadMinima, maxima: INTERESCUELAS.edadMaxima });
  }
  if (!juegaFederacion(usuario)) return I.motivos.sinFederar;
  if (tipo === 'superSerieMenores' || tipo === 'superSerieMaxi') return categoriasPosibles(tipo, usuario, mundo.semana).length ? null : I.motivos[tipo === 'superSerieMenores' ? 'menores' : 'maxi'];
  return null;
}

// Lo que no es anotarse a un torneo: su equipo, la vida en Europa y los avisos de que no va con la Selección.
const NO_SON_TORNEOS_PROPIOS = ['ligaEquipos', 'copaClubes', 'europa', 'selectivo', 'continental'];

/** Las inscripciones de una semana en la que no juega torneos propios (el curso o un campamento): lo demás que decidió sigue valiendo. */
export function sinTorneosPropios(inscripciones) {
  const queda = Object.fromEntries(Object.entries(inscripciones).filter(([clave]) => NO_SON_TORNEOS_PROPIOS.includes(clave)));
  return inscripciones.internacional?.noViaja ? { ...queda, internacional: { noViaja: true } } : queda;
}

/** La plata que tiene para un torneo de la semana (`tipo`) o para los que vienen, sin lo que ya decidió gastar antes: el campamento y las otras inscripciones. */
export function loQueTieneParaTorneos(partida, decisiones, tipo = null) {
  const presupuesto = crearPresupuesto({ saldo: partida.economia.saldo + (decisiones.prestamo?.monto ?? 0) });
  if (decisiones.campamento && !decisiones.curso) presupuesto.pedir(costoDelCampamento(partida.economia, decisiones.campamento));
  for (const [otro, valor] of Object.entries(decisiones.inscripciones ?? {})) if (valor && otro !== tipo && sePaga(otro)) presupuesto.pedir(costoDeInscripcionDelUsuario(partida, otro, valor));
  return presupuesto.disponible;
}

/** El otro torneo de la semana al que ya se anotó y que se juega antes que un torneo abierto: quien lo juega no llega. */
function loQueJuegaAntes(mundo, decisiones, tipo) {
  const orden = eventosDeLaSemana(mundo).map((e) => e.tipo);
  return orden.slice(0, orden.indexOf(tipo)).find((otro) => decisiones.inscripciones?.[otro] && sePaga(otro) && otro !== 'interescuelas') ?? null;
}

/**
 * Qué le pasa al usuario si quiere anotarse a un torneo de esta semana.
 * @param {string} tipo el del evento del calendario, o 'tmt'
 * @param {object|true} valor la inscripción (la que ya hizo o la que haría): de sus categorías puede depender lo que cuesta
 * @returns {{ costo: number, alcanza: boolean, motivo: string|null, advertencia: string|null }} motivo: por qué no se puede anotar; advertencia: lo que
 *   conviene saber aunque se pueda
 */
export function mirarInscripcion(partida, decisiones, tipo, valor) {
  const { usuario, mundo } = partida;
  const costo = costoDeInscripcionDelUsuario(partida, tipo, valor);
  const alcanza = loQueTieneParaTorneos(partida, decisiones, tipo) >= costo;
  const ocupado = loQueLoOcupa(decisiones);
  const lesionado = llegaLesionado(usuario);
  const genero = concordancia(usuario);
  const motivo = motivoPorQuienEs(partida, tipo)
    ?? (lesionado && exigeEstarSano(tipo) ? llenar(I.motivos.lesion, genero) : null)
    ?? (ocupado ? llenar(I.motivos.ocupado, { conQue: ocupado }) : null)
    ?? (alcanza ? null : I.motivos.sinPlata);
  const [competencia] = TORNEOS_ABIERTOS[tipo] && !decisiones.faltaAlEquipo ? equiposDelFinDeSemana(mundo, usuario) : [];
  const selectivo = TORNEOS_ABIERTOS[tipo] && juegaUnSelectivo(partida, decisiones) ? (TORNEOS_ABIERTOS[tipo].conElSelectivo ? 'conElSelectivo' : 'selectivo') : null;
  const antes = TORNEOS_ABIERTOS[tipo] ? loQueJuegaAntes(mundo, decisiones, tipo) : null;
  const advertencia = motivo ? null : lesionado ? llenar(I.advertencias.lesion, genero) : competencia ? llenar(I.advertencias.suEquipo, { competencia })
    : selectivo ? I.advertencias[selectivo] : antes ? llenar(I.advertencias.otroTorneo, { torneo: nombrarTorneo(antes, {}) }) : null;
  return { costo, alcanza, motivo, advertencia };
}

/** Cómo se nombra en un aviso un torneo o el de una inscripción (con su `valor` y su semana, también el lugar): 'el Regional Abierto de Salta', 'la Súper Serie Menores'. */
export function nombrarTorneo(tipo, valor = {}, semana = null) {
  if (tipo === 'tmt') return 'el TMT';
  const nombre = TIPOS_EVENTO[tipo].nombre.replace(/ \(.*\)$/, '');
  const lugar = valor.sede ? ` de ${EVENTOS_CALENDARIO.find((e) => e.tipo === tipo && e.semana === semana && e.sede === valor.sede)?.detalle ?? 'otra provincia'}` : '';
  return `${/^Súper Serie/.test(nombre) ? 'la' : 'el'} ${nombre}${lugar}`;
}

/** Si jugó una Súper Serie o el Grand Slam (ahí, quien queda afuera en la zona tiene partidos pero no figura en las posiciones). */
function jugoLaFecha({ torneos }, id) {
  return torneos.some((t) => t.posiciones.some((p) => p.id === id && !p.wo) || t.partidos.some((x) => (x.aId === id || x.bId === id) && !x.wo));
}

/** Si jugó el torneo de esa inscripción, según lo que devolvió la semana del mundo. */
function loJugo(r, usuario, tipo, valor) {
  const fecha = r.fechasJugadas.find((f) => f.tipo === tipo);
  if (fecha) return jugoLaFecha(fecha, usuario.id);
  const parte = tipo === 'tmt' ? { tmt: r.tmt } : tipo === 'interescuelas' ? { interescuelas: r.interescuelas }
    : { torneosAbiertos: (r.torneosAbiertos ?? []).filter((t) => t.tipo === tipo && (!valor.sede || t.sede === valor.sede)) };
  return torneosDeLaSemana(parte, usuario.id, {}).some((fila) => !fila.wo);
}

/** La otra competencia que jugó ese fin de semana y no lo dejó ir a un torneo abierto, o null. */
function loQueJugoEnCambio(r, usuario, tipo) {
  if (!TORNEOS_ABIERTOS[tipo]) return null;
  const { id } = usuario;
  const delFinDeSemana = (clave) => r.eventos.some((e) => e.tipo === clave && !e.entreSemana);
  if (r.liga?.jugaron.has(id)) return 'la Liga de Equipos';
  if (r.copa?.jugaron.has(id) && delFinDeSemana('copaClubes')) return 'la Copa de Clubes';
  if (r.selectivos.some((s) => s.jugaron.includes(id))) return 'el selectivo de la Selección';
  const otro = r.fechasJugadas.find((f) => jugoLaFecha(f, id)) ?? r.torneosAbiertos.find((t) => t.tipo !== tipo && t.jugaron.includes(id));
  return otro ? nombrarTorneo(otro.tipo, { sede: null }) : null;
}

/**
 * Después de jugar la semana: qué inscripciones se cobran y cuáles no, porque no jugó, con el motivo.
 * @param {object} op
 * @param {object} op.usuario
 * @param {object} op.pedidas las que decidió
 * @param {object} op.pagadas las que pudo pagar (de las demás ya avisa `sinPlata`)
 * @param {object} op.r lo que devolvió avanzarSemanaMundo
 * @param {number} op.semana la que se jugó
 * @param {string|null} op.ocupado lo que tuvo esa semana en vez de torneos (el curso o un campamento)
 * @param {boolean} op.viajo si estuvo afuera con otra competencia
 * @param {boolean} op.concentrado si estuvo en la concentración de la Selección
 * @returns {{ seCobran: object, avisos: Array<{ tipo, torneo: string, motivo: string, texto: string }> }}
 */
export function cerrarInscripciones({ usuario, pedidas, pagadas, r, semana, ocupado, viajo, concentrado }) {
  const seCobran = {}, avisos = [];
  for (const [tipo, valor] of Object.entries(pedidas)) {
    if (!valor || !sePaga(tipo) || (!ocupado && !pagadas[tipo])) continue;
    if (!ocupado && (valor.ausencia || loJugo(r, usuario, tipo, valor))) { seCobran[tipo] = valor; continue; }
    const otra = loQueJugoEnCambio(r, usuario, tipo);
    const motivo = ocupado ? 'ocupado' : concentrado ? 'concentrado' : viajo ? 'viaje' : otra ? 'otraCompetencia' : usuario.estado.lesion ? 'lesion' : 'sinCuadro';
    const torneo = nombrarTorneo(tipo, valor, semana);
    avisos.push({ tipo, torneo, motivo, texto: llenar(I.avisos[motivo], { torneo, conQue: ocupado, otra, ...concordancia(usuario) }) });
  }
  return { seCobran, avisos };
}
