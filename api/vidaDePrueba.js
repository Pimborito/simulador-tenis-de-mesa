// Las vidas de prueba por la API (v0.151.0): empezar una en una situación, cambiarle cosas, adelantarla y (v0.152.0) provocar algo. Las reglas están en engine/vidaDePrueba/.
// Una vida de prueba lleva `dePrueba: true` desde que nace y no se le saca. Nada de esto anda en una vida normal, y al guardarse va siempre a su propio lugar (guardado/guardado.js),
// así que nunca pisa las otras.

import { ADELANTAR, SITUACIONES, VIDA_DE_PRUEBA } from '../data/vidaDePrueba.js';
import { adelantar, cuandoEs } from '../engine/vidaDePrueba/adelantar.js';
import { cambiar } from '../engine/vidaDePrueba/editar.js';
import { provocar } from '../engine/vidaDePrueba/provocar.js';
import { armarSituacion } from '../engine/vidaDePrueba/situaciones.js';
import { fechaDeLaSemana } from './vistas/comun.js';

/** Las situaciones listas, para elegir antes de que haya una partida. */
export const situacionesListas = () => Object.entries(SITUACIONES).map(([clave, s]) => ({ clave, ...s }));

/**
 * Los mensajes de prueba de un juego.
 * @param {object} sesion la sesión del juego
 * @param {object} gancho `{ empezar(partida), guardarLaVidaNormal(): Promise<string|null>, conLoDecidido(hacer) }`: poner una partida nueva en la sesión, dejar guardada la que
 *   había si era una vida normal (devuelve el motivo si no se puede) y hacer un cambio cuidando lo ya decidido para la semana (devuelve lo que se perdió)
 */
export function mensajesDePrueba(sesion, { empezar, guardarLaVidaNormal, conLoDecidido }) {
  const no = (motivo) => ({ ok: false, motivo });
  const motivoDeNo = () => (!sesion.partida?.dePrueba ? VIDA_DE_PRUEBA.motivos.noEsDePrueba : sesion.frenos.length ? 'Hay algo para contestar antes' : null);

  return {
    situaciones: () => ({ ok: true, situaciones: situacionesListas() }),

    situacion: async ({ cual, semilla = Math.floor(Math.random() * 1e9), sexo, nombre }) => {
      if (!Object.hasOwn(SITUACIONES, cual)) return no(`No existe la situación "${cual}". Las que hay: ${Object.keys(SITUACIONES).join(', ')}`);
      const motivo = await guardarLaVidaNormal();
      if (motivo) return no(motivo);
      empezar({ ...armarSituacion(cual, { semilla, sexo, nombre }), dePrueba: true });
      return { ok: true };
    },

    editar: ({ que, valor }) => {
      const motivo = motivoDeNo();
      if (motivo) return no(motivo);
      let r;
      const sePerdio = conLoDecidido(() => { r = cambiar(sesion.partida, que, valor); return r.ok; });
      return r.ok ? { ok: true, sePerdio } : r;
    },

    provocar: ({ que = null }) => {
      const motivo = motivoDeNo();
      return motivo ? no(motivo) : provocar(sesion.partida, que);
    },

    adelantar: ({ hasta, semanas = ADELANTAR.semanasPorVez.habitual }) => {
      const motivo = motivoDeNo();
      if (motivo) return no(motivo);
      if (!Number.isInteger(semanas) || semanas < 1 || semanas > ADELANTAR.semanasPorVez.maximo) return no(`"semanas" va de 1 a ${ADELANTAR.semanasPorVez.maximo}`);
      const cuando = cuandoEs(sesion.partida, hasta);
      if (!cuando.ok) return cuando;
      const { eventos, corte, ...avance } = adelantar(sesion.partida, cuando, semanas);
      sesion.ticker = eventos?.map((e) => e.detalle) ?? null;
      empezar(sesion.partida, { ticker: sesion.ticker });
      const { anio, semana } = cuando;
      return { ok: true, avance: { ...avance, hasta: { anio, semana }, texto: fechaDeLaSemana({ anio, semana }).texto, corte: corte && { clave: corte, texto: ADELANTAR.cortes[corte] } } };
    },
  };
}
