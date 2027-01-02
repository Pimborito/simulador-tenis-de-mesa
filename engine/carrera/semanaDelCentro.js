// La semana en el centro de Mirandela (v0.82; datos y textos en data/semanaDelCentro.js), para el jugador del usuario que vive en Europa o está
// concentrado con la Selección. De lunes a viernes y el sábado a la mañana la arma el cuerpo técnico, según cómo lo ve (con el ruido y el
// carácter de los consejos): si está cansado, volviendo de una lesión o con un torneo cerca, hay menos turnos. Lo demás es del jugador.
//
// `planDelCentro` es una función pura (no gasta azar), así que se puede mirar antes de jugarla; los ejercicios de cada turno se eligen al jugar
// (`conEjerciciosDelCentro`).

import { SEMANA_DEL_CENTRO, TEXTOS_DEL_CENTRO } from '../../data/semanaDelCentro.js';
import { TEXTOS_DEL_PLAN } from '../../data/planDelProfe.js';
import { SEMANA_EN_MIRANDELA } from '../../data/internacional/europa.js';
import { DIAS, FRANJAS, ACTIVIDADES } from '../../data/actividades.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { PEDIDOS } from '../../data/carrera.js';
import { nombreDeZona } from '../lesiones.js';
import { elegirEjercicios } from '../semana.js';
import { nochesGratis, ponerLaFamilia, sugerirSalidas } from './nochesDelPlan.js';
import { motivoPorLaEdad } from './vida.js';
import { loQueVeElProfe, cuando } from './consejos.js';
import { modoDeLaSemana } from './modoDeLaSemana.js';
import { llenar, concordancia } from '../textos.js';
import { estaConcentrado } from '../internacional/mirandela.js';

const ENTRE_SEMANA = DIAS.filter((dia) => dia !== 'sabado' && dia !== 'domingo');

/** La clave de una franja, `lunes:tarde`. */
const clave = (dia, franja) => `${dia}:${franja}`;

/**
 * La semana del centro con las franjas propias del jugador.
 * @param {object} partida
 * @param {object} [propia] la semana del jugador: de ahí salen sus franjas (lo que no puede hacer allá queda libre)
 * @returns {{ profe, modo: string, plantilla: object, texto: string, motivos: Array<{ clave, texto }>, sugerencias: Array, delCentro: Array<string> }}
 *   la misma forma que `planDelProfe`, más `delCentro`: las franjas que pone el centro (`lunes:tarde`), que el jugador no puede cambiar
 */
export function planDelCentro(partida, propia) {
  const { usuario, mundo } = partida;
  const vista = loQueVeElProfe(partida);
  const modo = modoDeLaSemana(vista);
  const M = SEMANA_DEL_CENTRO.modos[modo];
  const concentrado = estaConcentrado(mundo, usuario);
  const tarde = M.intensidadTarde ?? (concentrado ? SEMANA_EN_MIRANDELA.intensidadTardeConcentracion : SEMANA_EN_MIRANDELA.intensidadTarde);
  const estudia = usuario.edad < SEMANA_EN_MIRANDELA.edadEscolar;

  const plantilla = Object.fromEntries(DIAS.map((dia) => [dia, {}]));
  const delCentro = [];
  const poner = (dia, franja, actividad) => { plantilla[dia][franja] = actividad; delCentro.push(clave(dia, franja)); };
  const mananas = new Set(SEMANA_DEL_CENTRO.ordenDeMananas.slice(0, M.mananas));
  const tardes = new Set(SEMANA_DEL_CENTRO.ordenDeTardes.slice(0, M.tardes));
  for (const dia of ENTRE_SEMANA) {
    if (estudia && SEMANA_EN_MIRANDELA.mananasDeEstudio.includes(dia)) poner(dia, 'manana', { tipo: 'escuela' });
    else poner(dia, 'manana', mananas.has(dia) ? { tipo: 'club', intensidad: SEMANA_EN_MIRANDELA.intensidadManana } : { tipo: 'descanso' });
    poner(dia, 'tarde', tardes.has(dia) ? { tipo: 'club', intensidad: tarde } : { tipo: 'descanso' });
  }
  if (M.fisico) poner('sabado', 'manana', { tipo: 'fisico', ejercicios: [ejercicioFisico(vista.debilidad?.clave, mundo.semana)], intensidad: 'normal' });

  // Lo del jugador: lo que tenía en esas franjas, si allá se puede (si no, un hobby a la noche); lo que deja libre el domingo lo completa el centro.
  const noches = nochesGratis(usuario);
  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      if (plantilla[dia][franja]) continue;
      const suya = propia?.[dia]?.[franja];
      const puesta = suya && motivoDeNoPoder(usuario, suya) === null ? { ...suya } : franja === 'noche' ? { tipo: 'hobby', hobby: noches[dia] } : { tipo: 'libre' };
      const completa = puesta.tipo === 'libre' && SEMANA_DEL_CENTRO.siQuedaLibre.find((x) => x.dia === dia && x.franja === franja)?.actividad;
      plantilla[dia][franja] = completa && usuario.edad >= (ACTIVIDADES[completa.tipo].edadMinima ?? 0) ? { ...completa } : puesta;
    }
  }

  const conLaFamilia = ponerLaFamilia(partida, plantilla); // sus noches están fuera de `delCentro`: la puede cambiar
  const { torneo } = vista;
  const cual = modo === 'normal' || modo === 'ritmo' ? (concentrado ? 'concentracion' : 'normal') : modo;
  const motivos = [{
    clave: 'modo',
    texto: llenar(TEXTOS_DEL_CENTRO.modo[cual], { ...concordancia(usuario), torneo: torneo?.nombre, cuando: torneo ? cuando(torneo.semanas) : '', zona: vista.lesion ? nombreDeZona(vista.lesion.zona).toLowerCase() : '' }),
  }];
  if (estudia) motivos.push({ clave: 'estudio', texto: TEXTOS_DEL_CENTRO.estudio });
  if (conLaFamilia) motivos.push({ clave: 'familia', texto: TEXTOS_DEL_PLAN.familia });
  return { profe: vista.profe, modo, plantilla, texto: TEXTOS_DEL_CENTRO.presentacion, motivos, sugerencias: sugerirSalidas(partida, plantilla, vista.estres), delCentro };
}

/** El físico del sábado: el que trabaja lo que le falta o, si no es del cuerpo, uno cada semana. */
function ejercicioFisico(debilidad, semana) {
  const fisicos = Object.keys(EJERCICIOS).filter((id) => id.startsWith('fisico'));
  const cual = ATRIBUTOS[debilidad]?.categoria === 'fisico' ? fisicos.find((id) => EJERCICIOS[id].atributos[debilidad]) : null;
  return cual ?? fisicos[semana % fisicos.length];
}

/** Por qué una actividad no se puede poner en una franja propia mientras está en el centro, o null si se puede. */
export function motivoDeNoPoder(usuario, actividad) {
  const { tipo } = actividad;
  if (SEMANA_DEL_CENTRO.noDisponibles.includes(tipo)) return `En el centro no se puede poner "${ACTIVIDADES[tipo].nombre}": los turnos los arma el cuerpo técnico`;
  if (ACTIVIDADES[tipo]?.tipo === 'obligacion') return 'Esa obligación es de su vida en Argentina';
  return motivoPorLaEdad(usuario, actividad);
}

/** Solo las franjas del jugador de un plan del centro (lo que se guarda para la semana que viene). */
export function franjasPropias({ plantilla, delCentro }) {
  return Object.fromEntries(DIAS.map((dia) => [dia, Object.fromEntries(FRANJAS.filter((franja) => !delCentro.includes(clave(dia, franja))).map((franja) => [franja, { ...plantilla[dia][franja] }]))]));
}

/** La semana lista para jugar: a cada turno del centro le pone sus ejercicios (con el que pidió el jugador, si se lo aceptaron). Cambia `plantilla`. */
export function conEjerciciosDelCentro(plantilla, usuario, azar) {
  const pedido = usuario.pedidoAlProfe?.aceptado ? usuario.pedidoAlProfe.ejercicio : null;
  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      if (plantilla[dia][franja].tipo !== 'club') continue;
      const ejercicios = elegirEjercicios(usuario.estilo, usuario.edad, azar);
      if (pedido && !ejercicios.includes(pedido)) ejercicios.splice(ejercicios.length - PEDIDOS.ejerciciosQueOcupa, PEDIDOS.ejerciciosQueOcupa, pedido);
      plantilla[dia][franja] = { ...plantilla[dia][franja], ejercicios };
    }
  }
  return plantilla;
}
