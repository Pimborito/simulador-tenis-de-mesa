// Habilidad efectiva de un jugador para un golpe concreto en un momento del partido.
// Combina el atributo con la forma del día, el cansancio dentro del partido y los nervios en puntos clave.

import { estadoDelDia, nivelGeneral } from '../jugador.js';
import { proporcionDeAtributo } from '../../data/atributos.js';
import { penalidadesDeLesion } from '../lesiones.js';
import { MATERIAL } from '../../data/economia.js';
import { EQUIPO_PERSONAL } from '../../data/equipoPersonal.js';

// Peso de las piernas para llegar bien a la pelota en el peloteo de singles (el de dobles está en data/dobles.js).
export const PESO_PIERNAS_SINGLES = 0.18;

/**
 * Forma del día para un partido: se calcula una vez al empezar.
 * El estado del día mueve el nivel; la consistencia define cuánto varía.
 */
export function calcularFormaPartido(jugador, azar) {
  const dia = estadoDelDia(jugador, azar);
  const variacion = (1 - proporcionDeAtributo(jugador.atributos.consistencia)) * 6;
  const ritmo = (jugador.estado.ritmo - 50) / 25; // sin competir se pierde algo de ritmo
  return {
    tipoDia: dia.tipo,
    // El material y el equipo personal del usuario suman un poco (MATERIAL de data/economia.js y EQUIPO_PERSONAL de data/equipoPersonal.js); los demás juegan sin nada (0).
    ajuste: (dia.multiplicador - 1) * 9 + azar.normal(0, variacion) + ritmo + (MATERIAL.calidades[jugador.material]?.plusEnPartido ?? 0)
      + (EQUIPO_PERSONAL.niveles[jugador.equipoPersonal?.nivel]?.enPartido ?? 0),
    // Lesión o vuelta de una lesión: cuánto baja cada atributo (ver engine/lesiones.js). Si se lesiona en el partido,
    // se vuelve a calcular.
    penalidades: penalidadesDeLesion(jugador),
  };
}

// Oficio: la diferencia de nivel pesa cada vez más a medida que crece. Hasta `brechaSinEfecto` niveles pesa
// tal cual (los partidos parejos siguen siendo impredecibles); desde ahí, cada nivel de más cuenta como
// 1 + `pesoExtra`, así que las sorpresas grandes (un 4ta contra un 1ra o contra Honor) se vuelven rarísimas.
// Se calibra con pruebas/calibracion.js.
export const OFICIO = { brechaSinEfecto: 7, pesoExtra: 1.4 };

/** Ventaja extra (en niveles) que da el oficio según la diferencia de nivel. */
export function ventajaDeOficio(brecha) {
  return Math.max(0, brecha - OFICIO.brechaSinEfecto) * OFICIO.pesoExtra;
}

/**
 * Aplica el oficio al empezar el partido: la ventaja extra se reparte entre los dos lados (la mitad suma al
 * mejor y la mitad resta al peor) sobre la forma del día. En dobles se compara el nivel promedio de cada
 * pareja y el ajuste va a los dos integrantes.
 * @param {Array<Array<{ jugador, ctx }>>} equipos
 */
export function aplicarOficio(equipos) {
  const niveles = equipos.map((e) => e.reduce((suma, i) => suma + nivelGeneral(i.jugador), 0) / e.length);
  const ventaja = ventajaDeOficio(Math.abs(niveles[0] - niveles[1]));
  if (!ventaja) return;
  const mejor = niveles[0] >= niveles[1] ? 0 : 1;
  for (const i of equipos[mejor]) i.ctx.forma.ajuste += ventaja / 2;
  for (const i of equipos[1 - mejor]) i.ctx.forma.ajuste -= ventaja / 2;
}

/**
 * Valor del atributo que usa un golpe. 'lado' = derecha o revés según la zona.
 * @param {object} [penalidades] lo que baja cada atributo por una lesión (ver penalidadesDeLesion)
 */
export function atributoDeGolpe(jugador, atributo, zona, penalidades = null) {
  if (atributo === 'lado' && zona !== 'derecha' && zona !== 'reves') {
    // Al medio se incomoda el cambio de lado.
    return Math.min(valorConLesion(jugador, 'derecha', penalidades), valorConLesion(jugador, 'reves', penalidades)) - 2;
  }
  return valorConLesion(jugador, atributo === 'lado' ? zona : atributo, penalidades);
}

function valorConLesion(jugador, clave, penalidades) {
  const valor = jugador.atributos[clave];
  return penalidades ? valor - (penalidades[clave] ?? 0) : valor;
}

/**
 * Habilidad efectiva para un golpe.
 * @param {object} ctx contexto del jugador en el partido { forma, setsJugados, puntoClave, pesoPiernas,
 *   ajustePareja, ajusteNervios, empuje, empujeDelPlan } (empuje: habilidad de más por un coucheo que motiva; empujeDelPlan: lo que le suma o le resta el plan de su entrenador; ajustePareja: ventaja de la pareja en el peloteo de dobles; 0 en singles;
 *   ajusteNervios: nervios de más o de menos en los puntos clave por el contexto del partido)
 */
export function habilidadEfectiva(jugador, atributo, zona, ctx, { conMovimiento = true } = {}) {
  const a = jugador.atributos;
  const penalidades = ctx.forma.penalidades;
  let valor = atributoDeGolpe(jugador, atributo, zona, penalidades);
  if (conMovimiento) {
    // Llegar bien a la pelota; en dobles, además, coordinarse con el compañero.
    const piernas = valorConLesion(jugador, 'piernas', penalidades);
    valor = valor * (1 - ctx.pesoPiernas) + piernas * ctx.pesoPiernas + ctx.ajustePareja;
  }
  valor += ctx.forma.ajuste + (ctx.empuje ?? 0) + (ctx.empujeDelPlan ?? 0) + (ctx.minuto?.empuje ?? 0);
  if (penalidades) valor -= penalidades.general;
  // Cansancio dentro del partido: pesa más con poca resistencia.
  valor -= ctx.setsJugados * (1 - proporcionDeAtributo(a.resistencia)) * 1.4;
  // Nervios en puntos clave: el estrés empuja, la cabeza frena.
  // ajusteNervios: lo que suma o resta el contexto (por ejemplo, jugar para un equipo).
  if (ctx.puntoClave) {
    const nervios = Math.max(0, 2 + (jugador.estado.estres / 100) * 7 + ctx.ajusteNervios + (ctx.minuto?.nervios ?? 0)) * (1 - proporcionDeAtributo(a.cabeza));
    valor -= nervios;
  }
  return valor;
}
