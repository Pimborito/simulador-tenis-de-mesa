// Renacer (v0.31): después del retiro, una vida nueva en el mismo mundo, que siguió su camino: mismo año, mismos clubes,
// mismo ranking y la misma inflación. Dos formas:
//   - 'nuevo': otra persona desde cero, con una familia sorteada (como una partida nueva).
//   - 'heredero': un hijo o una hija con el apellido de la vida anterior, en su misma zona, con algo de su reputación local y
//     una familia cuya situación sale de lo que dejó (el patrimonio en pesos de 2026; ver RENACER en data/retiro.js).
// El personaje anterior queda solo en `partida.vidas` (su legado). El club que haya traspasado, vendido o cerrado sigue su
// camino en el mundo. Nada del jugador anterior se arrastra: ni rivales, ni ofertas, ni contactos.

import { ARRANQUES, DE_AYUDANTE } from '../../data/carrera.js';
import { NOMBRES } from '../../data/nombres.js';
import { RENACER } from '../../data/retiro.js';
import { crearAspecto, motivoDeNoAspecto } from './aspecto.js';
import { crearAzar } from '../azar.js';
import { sortearFamilia } from '../economia/familia.js';
import { sumarLogro, reputacionEn } from '../reputacion.js';
import { crearEstadoDeEventos } from '../eventos.js';
import { crearEstadoDeMetas } from '../metas.js';
import { crearRedes } from '../redes/redes.js';
import { crearUsuario } from './partida.js';
import { empezarDeAyudante, motivoDeNoPasado } from './arranqueDeAyudante.js';
import { cuentaParaEmpezar, dondeEmpieza } from './dondeEmpieza.js';
import { crearCarrera } from './legado.js';
import { crearHogar } from './hogar.js';

/** La familia de un heredero según lo que dejó (patrimonio real, en pesos de 2026). */
export function familiaDelHeredero(patrimonioReal) {
  const { media, pudiente } = RENACER.heredero.patrimonioParaFamilia;
  return patrimonioReal >= pudiente ? 'pudiente' : patrimonioReal >= media ? 'media' : 'apretada';
}

/** La familia que le va a tocar en la próxima vida: la de una persona nueva se sortea sin gastar el azar de la partida, así se puede mostrar antes y no cambia. */
export function familiaDeLaProximaVida({ semilla, vidas }, modo = 'nuevo') {
  if (modo === 'heredero') return familiaDelHeredero(vidas.at(-1).retiro.patrimonioReal);
  return sortearFamilia(crearAzar(semilla + vidas.length * 7919));
}

/**
 * Empieza la vida siguiente.
 * @param {object} partida en la etapa 'retirado'
 * @param {object} [op]
 * @param {'nuevo'|'heredero'} [op.modo]
 * @param {'deChico'|'deAdolescente'|'deGrande'|'deAyudante'} [op.arranque]
 * @param {'comedor'|'club'|'granTorneo'} [op.pasado] solo de ayudante: hasta dónde llegó jugando
 * @param {string} [op.zona] (el heredero, por defecto, la misma que el anterior)
 * @param {number} [op.edad] para el arranque de grande y el de ayudante
 * @param {string} [op.sexo] 'm' o 'f'; si falta, al azar
 * @param {string} [op.nombre] (el heredero lleva el apellido del anterior)
 * @param {string} [op.estilo]
 * @param {string} [op.clubId] uno de los clubes de esa zona (ver engine/carrera/dondeEmpieza.js)
 * @param {string} [op.familia] solo en el modo 'nuevo' y para las pruebas; si falta, la que le toca
 * @returns {{ ok: boolean, motivo?: string, usuario?: object }}
 */
export function renacer(partida, { modo = 'nuevo', arranque = 'deChico', zona, clubId, edad, sexo, nombre, estilo, familia, aspecto, pasado, tipoDeEntrenador } = {}) {
  if (partida.etapa !== 'retirado') throw new Error('Solo se renace después de retirarse');
  if (!ARRANQUES[arranque]) return { ok: false, motivo: `Arranque desconocido: ${arranque}` };
  if (modo !== 'nuevo' && modo !== 'heredero') return { ok: false, motivo: `Modo desconocido: ${modo}` };
  const mal = motivoDeNoAspecto(aspecto) ?? motivoDeNoPasado(arranque, pasado, tipoDeEntrenador);
  if (mal) return { ok: false, motivo: mal };
  const { mundo, azar, economia } = partida;
  const anterior = partida.usuario;
  if (zona) dondeEmpieza(mundo, zona, clubId); // si el club no va con la zona falla acá, antes de tocar nada
  const suFamilia = familia && modo === 'nuevo' ? familia : familiaDeLaProximaVida(partida, modo);

  if (modo === 'heredero') {
    zona ??= anterior.zona;
    sexo ??= azar.chance(0.5) ? 'm' : 'f';
    nombre ??= `${azar.elegir(NOMBRES[sexo])} ${anterior.nombre.split(' ').at(-1)}`;
  }
  const { usuario } = crearUsuario({ azar, mundo, arranque, zona, clubId, edad, sexo, nombre, estilo });
  usuario.aspecto = crearAspecto(usuario, { semilla: partida.semilla, elegido: aspecto, padre: modo === 'heredero' ? anterior.aspecto : null });
  if (modo === 'heredero') sumarLogro(usuario, 'local', reputacionEn(anterior, 'local') * RENACER.heredero.parteDeLaReputacionLocal, 1);

  partida.usuario = usuario;
  partida.carrera = crearCarrera({ arranque, anio: mundo.anio, edad: usuario.edad, clubId: usuario.clubId });
  partida.etapa = 'jugador';
  partida.entrenador = null;
  usuario.familia = suFamilia;
  partida.economia = cuentaParaEmpezar(arranque, { familia: suFamilia, anio: mundo.anio, indice: economia.indice, pasado });
  partida.ofertasPendientes = { clubes: [], entrenador: [], seleccion: null };
  partida.eventos = crearEstadoDeEventos();
  partida.hogar = crearHogar();
  partida.metas = crearEstadoDeMetas();
  partida.redes = crearRedes();
  partida.profesDeClases = [];
  partida.ultimaSemana = null;
  partida.legado = null;
  delete partida.ultimoPrestamo;
  if (arranque === DE_AYUDANTE.arranque) empezarDeAyudante(partida, pasado, tipoDeEntrenador);
  return { ok: true, usuario };
}
