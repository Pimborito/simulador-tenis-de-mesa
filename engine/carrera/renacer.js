// Renacer (v0.31): después del retiro, una vida nueva en el mismo mundo, que siguió su camino: mismo año, mismos clubes,
// mismo ranking y la misma inflación. Dos formas:
//   - 'nuevo': otra persona desde cero, con una familia sorteada (como una partida nueva).
//   - 'heredero': un hijo o una hija con el apellido de la vida anterior, en su misma zona, con algo de su reputación local y
//     una familia cuya situación sale de lo que dejó (el patrimonio en pesos de 2026; ver RENACER en data/retiro.js).
// El personaje anterior queda solo en `partida.vidas` (su legado). El club que haya traspasado, vendido o cerrado sigue su
// camino en el mundo. Nada del jugador anterior se arrastra: ni rivales, ni ofertas, ni contactos.

import { ARRANQUES } from '../../data/carrera.js';
import { NOMBRES } from '../../data/nombres.js';
import { RENACER } from '../../data/retiro.js';
import { crearAspecto, motivoDeNoAspecto } from './aspecto.js';
import { crearCuenta } from '../economia/cuenta.js';
import { sortearFamilia } from '../economia/familia.js';
import { sumarLogro, reputacionEn } from '../reputacion.js';
import { crearEstadoDeEventos } from '../eventos.js';
import { crearEstadoDeMetas } from '../metas.js';
import { crearRedes } from '../redes/redes.js';
import { crearUsuario } from './partida.js';
import { crearCarrera } from './legado.js';

/** La familia de un heredero según lo que dejó (patrimonio real, en pesos de 2026). */
export function familiaDelHeredero(patrimonioReal) {
  const { media, pudiente } = RENACER.heredero.patrimonioParaFamilia;
  return patrimonioReal >= pudiente ? 'pudiente' : patrimonioReal >= media ? 'media' : 'apretada';
}

/**
 * Empieza la vida siguiente.
 * @param {object} partida en la etapa 'retirado'
 * @param {object} [op]
 * @param {'nuevo'|'heredero'} [op.modo]
 * @param {'deChico'|'deAdolescente'|'deGrande'} [op.arranque]
 * @param {string} [op.zona] (el heredero, por defecto, la misma que el anterior)
 * @param {number} [op.edad] para el arranque de grande
 * @param {string} [op.sexo] 'm' o 'f'; si falta, al azar
 * @param {string} [op.nombre] (el heredero lleva el apellido del anterior)
 * @param {string} [op.estilo]
 * @param {string} [op.familia] solo en el modo 'nuevo'; si falta, se sortea
 * @returns {{ ok: boolean, motivo?: string, usuario?: object }}
 */
export function renacer(partida, { modo = 'nuevo', arranque = 'deChico', zona, edad, sexo, nombre, estilo, familia, aspecto } = {}) {
  if (partida.etapa !== 'retirado') throw new Error('Solo se renace después de retirarse');
  if (!ARRANQUES[arranque]) return { ok: false, motivo: `Arranque desconocido: ${arranque}` };
  if (modo !== 'nuevo' && modo !== 'heredero') return { ok: false, motivo: `Modo desconocido: ${modo}` };
  const mal = motivoDeNoAspecto(aspecto);
  if (mal) return { ok: false, motivo: mal };
  const { mundo, azar, economia } = partida;
  const anterior = partida.usuario;
  const vida = partida.vidas.at(-1);

  let tipoDeFamilia = familia;
  if (modo === 'heredero') {
    zona ??= anterior.zona;
    sexo ??= azar.chance(0.5) ? 'm' : 'f';
    nombre ??= `${azar.elegir(NOMBRES[sexo])} ${anterior.nombre.split(' ').at(-1)}`;
    tipoDeFamilia = familiaDelHeredero(vida.retiro.patrimonioReal);
  }
  const { usuario } = crearUsuario({ azar, mundo, arranque, zona, edad, sexo, nombre, estilo });
  usuario.aspecto = crearAspecto(usuario, { semilla: partida.semilla, elegido: aspecto, padre: modo === 'heredero' ? anterior.aspecto : null });
  if (modo === 'heredero') sumarLogro(usuario, 'local', reputacionEn(anterior, 'local') * RENACER.heredero.parteDeLaReputacionLocal, 1);

  partida.usuario = usuario;
  partida.carrera = crearCarrera({ arranque, anio: mundo.anio, edad: usuario.edad, clubId: usuario.clubId });
  partida.etapa = 'jugador';
  partida.entrenador = null;
  partida.economia = crearCuenta({ familia: tipoDeFamilia ?? sortearFamilia(azar), anio: mundo.anio, indice: economia.indice });
  partida.ofertasPendientes = { clubes: [], entrenador: [], seleccion: null };
  partida.eventos = crearEstadoDeEventos();
  partida.metas = crearEstadoDeMetas();
  partida.redes = crearRedes();
  partida.profesDeClases = [];
  partida.ultimaSemana = null;
  partida.legado = null;
  delete partida.ultimoPrestamo;
  return { ok: true, usuario };
}
