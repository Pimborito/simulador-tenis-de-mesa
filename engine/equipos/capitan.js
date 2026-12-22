// Capitán de cada equipo (IA), en la Liga, la Copa y el Campeonato Argentino: anota a los jugadores de la
// serie (Copa), arma la formación según el sistema, pone a los más fuertes en los lugares que juegan 2
// singles y para el dobles busca la pareja que mejor se combina (nivel, zurdo y diestro, entendimiento). En
// la Superliga decide los reemplazos y, con la serie definida, si fogue a un chico con futuro. No conoce cómo
// vive cada uno jugar en equipo (es oculto). En la etapa de entrenador, todo esto lo decide el usuario.

import { SISTEMAS, PEDIDO_DE_DOBLES } from '../../data/series.js';
import { REEMPLAZO, FOGUEO } from '../../data/copa.js';
import { nivelGeneral } from '../jugador.js';
import { ventajaDePareja } from '../dobles.js';
import { penalidadDeLesionEnNivel } from '../lesiones.js';
import { llenar } from '../textos.js';

/** Cómo ve el capitán a un jugador para la serie: su nivel, con el cansancio y la lesión. */
export function rendimientoEsperado(j) {
  return nivelGeneral(j) - j.estado.cansancio * 0.05 - penalidadDeLesionEnNivel(j);
}

/** Valor de una pareja de dobles para el capitán. */
export function valorDePareja(a, b) {
  return (rendimientoEsperado(a) + rendimientoEsperado(b)) / 2 + ventajaDePareja(a, b);
}

/** Mejor pareja entre los disponibles. */
export function mejorPareja(disponibles) {
  let mejor = null;
  for (let i = 0; i < disponibles.length; i++) {
    for (let k = i + 1; k < disponibles.length; k++) {
      const valor = valorDePareja(disponibles[i], disponibles[k]);
      if (!mejor || valor > mejor.valor) mejor = { pareja: [disponibles[i], disponibles[k]], valor };
    }
  }
  return mejor?.pareja ?? null;
}

/**
 * Formación de la serie: { lugares: { A: jugador, … }, pareja: [j, j] | null }. En los dobles libres la
 * pareja se elige entre todos los presentes; en el Olímpico, B y C son la pareja. En los sistemas con
 * singlistasPorOrden (Campeonato Argentino) los presentes ya vienen en el orden del equipo (A, B, …).
 * @param {string} sistema clave de SISTEMAS
 * @param {Array} presentes jugadores del equipo que vinieron (al menos el mínimo de la lista)
 * @param {boolean} [op.ordenFijo] los presentes ya vienen en el orden que quiere su técnico (A, la pareja, el resto)
 */
export function armarFormacion(sistema, presentes, { ordenFijo = false } = {}) {
  const def = SISTEMAS[sistema];
  const ordenados = def.singlistasPorOrden || ordenFijo ? [...presentes] : [...presentes].sort((a, b) => rendimientoEsperado(b) - rendimientoEsperado(a));
  const lugares = {};
  if (def.pareja) {
    // Olímpico: A es el mejor; B y C, la mejor pareja entre los demás.
    lugares.A = ordenados[0];
    // Con el orden fijo (lo arma el técnico de la Selección), la pareja es la del 2º y el 3º.
    const [b, c] = ordenFijo ? ordenados.slice(1, 3) : mejorPareja(ordenados.slice(1));
    lugares.B = b;
    lugares.C = c;
    return { lugares, pareja: [b, c] };
  }
  def.singlistas.forEach((lugar, i) => { lugares[lugar] = ordenados[i]; });
  return { lugares, pareja: mejorPareja(ordenados) };
}

/** Lo que vale una formación para el capitán: la suma de lo que espera de los que ponen en cada partido del sistema. */
function valorDeFormacion(sistema, { lugares, pareja }) {
  return SISTEMAS[sistema].partidos.reduce((suma, p) => suma + (p.tipo === 'dobles' ? valorDePareja(...pareja) : rendimientoEsperado(lugares[p.lugares[0]])), 0);
}

/** La mejor formación con un jugador en el dobles: se le busca el compañero con el que mejor se combina. */
function formacionConEnElDobles(sistema, presentes, formacion, jugador, { ordenFijo }) {
  const conSuMejorPareja = (otros) => [jugador, otros.reduce((m, j) => (valorDePareja(jugador, j) > valorDePareja(jugador, m) ? j : m))];
  const otros = presentes.filter((j) => j !== jugador);
  if (!SISTEMAS[sistema].pareja) return { ...formacion, pareja: conSuMejorPareja(otros) };
  // La pareja son B y C: A tiene que ser otro (el mejor de los que quedan, o el primero en el orden de su técnico).
  const A = ordenFijo ? otros[0] : otros.reduce((m, j) => (rendimientoEsperado(j) > rendimientoEsperado(m) ? j : m));
  const pareja = conSuMejorPareja(otros.filter((j) => j !== A));
  const [B, C] = [...pareja].sort((a, b) => rendimientoEsperado(b) - rendimientoEsperado(a));
  return { lugares: { A, B, C }, pareja };
}

/**
 * Un jugador le pide el dobles al capitán (v0.87.0): si con él el equipo no pierde mucho (PEDIDO_DE_DOBLES), arma la serie de nuevo con él en la pareja.
 * @param {{ lugares, pareja }} formacion la que armó el capitán (ver armarFormacion)
 * @returns {{ formacion, respuesta: { resultado: 'aceptado'|'yaJuega'|'rechazado', texto: string } }}
 */
export function pedirElDobles(sistema, presentes, formacion, jugador, { ordenFijo = false } = {}) {
  const responder = (resultado, elegida) => ({
    formacion: elegida,
    respuesta: {
      resultado,
      texto: llenar(PEDIDO_DE_DOBLES.textos[resultado], { companero: elegida.pareja.find((j) => j !== jugador).nombre, pareja: elegida.pareja.map((j) => j.nombre).join(' y ') }),
    },
  });
  if (formacion.pareja.includes(jugador)) return responder('yaJuega', formacion);
  const conEl = formacionConEnElDobles(sistema, presentes, formacion, jugador, { ordenFijo });
  const pierde = valorDeFormacion(sistema, formacion) - valorDeFormacion(sistema, conEl);
  return pierde <= PEDIDO_DE_DOBLES.nivelesDeDiferencia ? responder('aceptado', conEl) : responder('rechazado', formacion);
}

/** Chico con futuro: joven con talento o techo altos (el club conoce a sus chicos). */
export function esChicoConFuturo(j) {
  if (j.edad > FOGUEO.edadMaxima) return false;
  const techos = Object.values(j.techos);
  const techoMedio = techos.reduce((a, b) => a + b, 0) / techos.length;
  return j.talento >= FOGUEO.talentoMinimo || techoMedio >= FOGUEO.techoMedioMinimo;
}

/**
 * Anotados para una serie de la Copa: los mejores disponibles; si el club es formador, a veces deja el
 * último lugar para su mejor chico con futuro.
 * @param {Array} disponibles jugadores del club que pueden ir
 * @param {number} cupo cuántos anota como máximo
 * @param {number} perfilFormador 0 a 1
 */
export function anotarParaLaSerie(disponibles, cupo, perfilFormador, azar) {
  const ordenados = [...disponibles].sort((a, b) => rendimientoEsperado(b) - rendimientoEsperado(a));
  const anotados = ordenados.slice(0, cupo);
  const chico = ordenados.slice(cupo).filter(esChicoConFuturo)[0];
  if (chico && anotados.length === cupo && !anotados.some(esChicoConFuturo) && azar.chance(perfilFormador)) anotados[cupo - 1] = chico;
  return anotados;
}

/**
 * Quién juega un single con reemplazo (A', B' o C'). Con la serie definida, un club formador a veces pone
 * a un chico con futuro (fogueo). Si no, sale el titular si abandonó, si está lesionado o si está muy
 * cansado y hay un suplente que no es mucho peor.
 * @returns {{ jugador, fogueo: boolean }}
 */
export function elegirParaElSingle({ titular, suplentes, titularAfuera, definida, perfilFormador, azar }) {
  const ordenados = [...suplentes].sort((a, b) => rendimientoEsperado(b) - rendimientoEsperado(a));
  const chico = ordenados.find(esChicoConFuturo);
  if (definida && chico && azar.chance(perfilFormador)) return { jugador: chico, fogueo: true };
  const mejor = ordenados[0];
  if (!mejor) return { jugador: titular, fogueo: false };
  if (titularAfuera) return { jugador: mejor, fogueo: false };
  const flojo = titular.estado.lesion || titular.estado.cansancio > REEMPLAZO.cansancioMaximo;
  if (flojo && rendimientoEsperado(mejor) >= rendimientoEsperado(titular) - REEMPLAZO.nivelesDeDiferencia) return { jugador: mejor, fogueo: false };
  return { jugador: titular, fogueo: false };
}
