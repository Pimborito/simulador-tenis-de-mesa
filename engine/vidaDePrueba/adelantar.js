// Adelantar una vida de prueba (v0.151.0; hechos en data/vidaDePrueba.js): pasa las semanas solo, con lo que decidiría el decisor automático, hasta el principio de la semana pedida.
// La cuenta de cuándo es no guarda nada: se puede cortar en cualquier semana y seguir jugando desde ahí.

import { EVENTOS_CALENDARIO, SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { ADELANTAR as A } from '../../data/vidaDePrueba.js';
import { decisionesDeLaSemana, responderFrenos } from '../carrera/decisorAutomatico.js';
import { jugarSemana } from '../carrera/semanaDelUsuario.js';
import { torneosContinentalesDelAnio } from '../internacional/continental.js';
import { CATEGORIAS, semanaDeLaConvocatoria, semanaDelSelectivo } from '../internacional/seleccion.js';
import { llenar } from '../textos.js';

const absoluta = ({ anio, semana }) => anio * SEMANAS_POR_ANIO + semana - 1;

/** Las semanas de un año en que pasa un hecho. */
const SEMANAS_DE = {
  listaDelSelectivo: () => CATEGORIAS.map(semanaDeLaConvocatoria),
  selectivo: () => CATEGORIAS.map(semanaDelSelectivo),
  torneoDeLaSeleccion: (anio) => torneosContinentalesDelAnio(anio).map((t) => t.semana),
};
const semanasDelHecho = (hecho, anio) => (SEMANAS_DE[hecho]?.(anio) ?? EVENTOS_CALENDARIO.filter((e) => A.hechos[hecho].tipos.includes(e.tipo)).map((e) => e.semana)).sort((a, b) => a - b);

/** La próxima vez que pasa un hecho, sin contar la semana de hoy: { anio, semana }. */
export function proximaVez({ mundo }, hecho) {
  if (hecho === 'finDeAnio') return { anio: mundo.anio + (mundo.semana === SEMANAS_POR_ANIO ? 1 : 0), semana: SEMANAS_POR_ANIO };
  for (let anio = mundo.anio; ; anio++) {
    const semana = semanasDelHecho(hecho, anio).find((s) => anio > mundo.anio || s > mundo.semana);
    if (semana) return { anio, semana };
  }
}

/**
 * Cuándo es lo pedido: el principio de esa semana. Al llegar, la semana del hecho está sin jugar.
 * @param {{ hecho?: string, edad?: number, anio?: number, semana?: number }} hasta uno solo de los tres; con `semana` sin año, la próxima
 * @returns {{ ok: boolean, motivo?: string, anio?: number, semana?: number }}
 */
export function cuandoEs(partida, { hecho, edad, anio, semana } = {}) {
  const { mundo, usuario, etapa } = partida;
  if (etapa === 'retirado') return { ok: false, motivo: A.motivos.terminada };
  let cuando;
  if (hecho !== undefined) {
    if (!Object.hasOwn(A.hechos, hecho)) return { ok: false, motivo: `No existe el hecho "${hecho}". Los que hay: ${Object.keys(A.hechos).join(', ')}` };
    cuando = proximaVez(partida, hecho);
  } else if (edad !== undefined) {
    if (!Number.isInteger(edad) || edad <= usuario.edad) return { ok: false, motivo: A.motivos.edad };
    cuando = { anio: mundo.anio + edad - usuario.edad, semana: 1 };
  } else if (Number.isInteger(semana) && semana >= 1 && semana <= SEMANAS_POR_ANIO) {
    cuando = { anio: anio ?? mundo.anio + (semana > mundo.semana ? 0 : 1), semana };
  } else return { ok: false, motivo: A.motivos.sinHasta };
  const faltan = absoluta(cuando) - absoluta(mundo);
  if (!(faltan > 0)) return { ok: false, motivo: A.motivos.yaPaso };
  return faltan > A.aniosDeUnaVez * SEMANAS_POR_ANIO ? { ok: false, motivo: llenar(A.motivos.masDe, { anios: A.aniosDeUnaVez }) } : { ok: true, ...cuando };
}

/**
 * Juega semanas hasta llegar o hasta el máximo de esta vez. Se corta sola si cambia de etapa.
 * @param {{ anio: number, semana: number }} cuando ver cuandoEs
 * @returns {{ jugadas: number, faltan: number, llego: boolean, corte: 'cambioDeEtapa'|'terminoLaVida'|null, eventos: Array|null }} eventos: los del mundo en la última semana
 */
export function adelantar(partida, cuando, maximo) {
  const { etapa } = partida;
  const faltan = () => absoluta(cuando) - absoluta(partida.mundo);
  let jugadas = 0;
  let eventos = null;
  while (jugadas < maximo && faltan() > 0 && partida.etapa === etapa) {
    const r = jugarSemana(partida, decisionesDeLaSemana(partida));
    responderFrenos(partida, r.frenos);
    eventos = r.mundo?.eventos ?? null;
    jugadas += 1;
  }
  const corte = partida.etapa === etapa ? null : partida.etapa === 'retirado' ? 'terminoLaVida' : 'cambioDeEtapa';
  return { jugadas, faltan: Math.max(0, faltan()), llego: faltan() <= 0, corte, eventos };
}
