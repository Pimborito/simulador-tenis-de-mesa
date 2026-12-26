// Los torneos de afuera (los WTT, los Grand Smash y los juveniles) a los que se anota el usuario (v0.89.0): cuáles vienen, cuánto le cuestan, si puede entrar y
// por qué no jugó uno al que se anotó. Los que son por selección (Mundial, Juegos, Mundial Juvenil) no figuran: ahí lo lleva la federación.
// La inscripción es `decisiones.inscripciones.internacional.torneos`, vale para los torneos de esta semana y se paga solo si juega.

import { TORNEOS_DE_AFUERA as T } from '../../data/torneosDeAfuera.js';
import { CONTRATO_EN_EUROPA } from '../../data/contratoEnEuropa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { juegaFederacion } from '../tmt.js';
import { torneosParaAnotarse, torneoPorId } from '../internacional/mundoExterior.js';
import { mirarElCircuito, categoriasDelUsuario, chanceDeEntrar } from '../internacional/entrada.js';
import { costoDeIrAfuera } from '../economia/costos.js';
import { llenar } from '../textos.js';

/** Si el usuario puede anotarse a algún torneo de afuera hoy: `{ ok, motivo? }`. Los anota la federación, así que tiene que ser federado. */
export function puedeJugarAfuera({ usuario }) {
  if (!juegaFederacion(usuario)) return { ok: false, motivo: 'A los torneos de afuera te anota la federación: primero hay que pasar a FeTeMBA' };
  if (usuario.estado.lesion) return { ok: false, motivo: 'Estás lesionado' };
  return { ok: true };
}

/** Lo que ya decidió para esta semana y no lo deja viajar (o null). */
export const loQueLoOcupa = (decisiones) => (decisiones.curso ? 'el curso de entrenador' : decisiones.campamento ? 'el campamento' : decisiones.inscripciones?.europa?.mercado?.vuelve ? CONTRATO_EN_EUROPA.volver.ocupado : null);

/** Los ids de los torneos de afuera a los que está anotado esta semana. */
export const anotadosAfuera = (decisiones) => decisiones.inscripciones?.internacional?.torneos ?? [];

/**
 * Los torneos de las próximas semanas que un argentino (el usuario o un alumno suyo) puede jugar por su edad, en orden, con la chance de entrar.
 * @returns {Array<{ torneo, anio, faltan: number, categorias: Array<{ lista, chance, puesto, entrada: { clave, texto } }> }>} torneo: de
 *   torneosParaAnotarse; faltan: semanas (0 es esta)
 */
export function torneosDeSuEdad(mundo, jugador, { semanas = T.semanasALaVista } = {}) {
  const lista = [];
  let circuito = null; // armarlo cuesta: solo si hay algún torneo
  for (const anio of [mundo.anio, mundo.anio + 1]) {
    for (const torneo of torneosParaAnotarse(anio)) {
      const faltan = (anio - mundo.anio) * SEMANAS_POR_ANIO + torneo.semana - mundo.semana;
      const deSuEdad = faltan >= 0 && faltan < semanas ? categoriasDelUsuario(jugador, torneo) : [];
      if (!deSuEdad.length) continue;
      circuito ??= mirarElCircuito({ mundo, usuario: jugador });
      const categorias = deSuEdad.map((clave) => {
        const { chance, puesto } = chanceDeEntrar(circuito, torneoPorId(torneo.id), clave);
        const { clave: cual, texto } = T.entrada.find((e) => chance >= e.desde);
        return { lista: clave, chance, puesto, entrada: { clave: cual, texto } };
      });
      lista.push({ torneo, anio, faltan, categorias });
    }
  }
  return lista.sort((a, b) => a.faltan - b.faltan);
}

/** En los torneos por invitación, por qué no lo invitan (null si le da el ranking o el torneo no es de esos). */
function faltaRanking({ torneo, categorias }) {
  const puesto = categorias[0].puesto;
  if (torneo.rankingMaximo === null || (puesto ?? Infinity) <= torneo.rankingMaximo) return null;
  return llenar(puesto ? T.porInvitacion.conPuesto : T.porInvitacion.sinPuesto, { maximo: torneo.rankingMaximo, puesto });
}

/**
 * Los torneos de las próximas semanas a los que se puede anotar el usuario, en orden.
 * @returns {Array<{ torneo, anio, faltan, categorias, costo: { monto, pagaLaFederacion }, anotado: boolean, motivo: string|null }>} lo de torneosDeSuEdad
 *   y motivo: por qué no se puede anotar ahora
 */
export function proximosTorneosDeAfuera(partida, decisiones = {}) {
  const puede = puedeJugarAfuera(partida);
  const ocupado = loQueLoOcupa(decisiones);
  return torneosDeSuEdad(partida.mundo, partida.usuario).map((t) => {
    const costo = costoDeIrAfuera(partida, t.torneo, t.anio);
    const motivo = !puede.ok ? puede.motivo : faltaRanking(t) ?? (t.faltan ? `Te podés anotar la semana que se juega: ${t.faltan === 1 ? 'falta 1 semana' : `faltan ${t.faltan} semanas`}`
      : ocupado ? `Esta semana tenés ${ocupado}` : partida.economia.saldo < costo.monto ? 'No te alcanza la plata para el viaje' : null);
    return { ...t, costo, anotado: !t.faltan && anotadosAfuera(decisiones).includes(t.torneo.id), motivo };
  });
}

/**
 * Después de jugar la semana: los torneos a los que se había anotado y no jugó, con el motivo.
 * @param {object} op
 * @param {Array<string>} op.pedidos ids a los que se anotó
 * @param {Array<string>} op.pagados los que pudo pagar (de los demás ya avisa `sinPlata`)
 * @param {Array} op.internacional lo que devolvió jugarSemanaInternacional
 * @param {number} op.anio
 * @param {number} op.semana la que se jugó: los de otra semana no cuentan
 * @param {string|null} op.ocupado lo que tuvo esa semana en vez de viajar
 * @param {boolean} op.viajo si jugó otra cosa afuera esa semana
 * @returns {Array<{ id, torneo: string, motivo: string, texto: string }>}
 */
export function torneosQueNoJugo({ pedidos, pagados, internacional, anio, semana, ocupado, viajo }) {
  const delAnio = torneosParaAnotarse(anio);
  const avisos = [];
  for (const id of pedidos) {
    const torneo = delAnio.find((t) => t.id === id);
    if (torneo?.semana !== semana || (!ocupado && !pagados.includes(id))) continue;
    const suyos = internacional.map((r) => r.usuario).filter((u) => u?.torneoId === id);
    if (suyos.some((u) => u.entro)) continue;
    const motivo = ocupado ? 'ocupado' : suyos[0]?.motivo ?? (viajo ? 'otroViaje' : 'sinCuadro');
    avisos.push({ id, torneo: torneo.nombre, motivo, texto: llenar(T.avisos[motivo], { torneo: torneo.nombre, conQue: ocupado }) });
  }
  return avisos;
}
