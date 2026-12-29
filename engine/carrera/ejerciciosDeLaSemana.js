// Los ejercicios de los turnos del club del jugador, definidos al empezar la semana (v0.158.0; datos en data/sesionesDelProfe.js): así se ven
// antes de entrenar y son los que entrena. Cuánto varía, si cubre lo básico y si enfoca la semana sale del nivel del profe.
// Es una función pura del estado (no gasta azar). Solo vale para el usuario: los del mundo siguen con ejerciciosDeLaSesion (profe.js).

import { TRABAJO_DEL_PROFE as T } from '../../data/sesionesDelProfe.js';
import { SESION_DEL_PROFE, PEDIDOS } from '../../data/carrera.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { interpolar, mezclaDeTexto } from '../util.js';
import { turnosDelUsuario } from '../club/turnos.js';
import { ejerciciosDelClub, pesosDeLaSesion } from './profe.js';
import { ocupacionDeLaSemana } from './escuela.js';

export const claveDeFranja = (dia, franja) => `${dia}:${franja}`;
const fraccion = (texto) => (mezclaDeTexto(texto) + 1) / 4294967297;

/** De 0 a 1, cuánto se le nota a este profe el trabajo. */
export const oficioDelProfe = (profe) => interpolar(T.porNivel, profe?.nivel ?? 40);

const semilla = (profe, jugador) => `${profe.id}|${profe.nombre}|${jugador.clubId}`;
const semanaDe = (mundo) => mundo.anio * 52 + mundo.semana;

/** El foco de esta semana, o `null` si el profe no llega a marcarlo. */
export function focoDeLaSemana(partida, profe) {
  if (!profe || profe.usuario || oficioDelProfe(profe) < T.focoDesde) return null;
  return T.focos[(semanaDe(partida.mundo) + mezclaDeTexto(semilla(profe, partida.usuario))) % T.focos.length];
}

/** Una lista barajada siempre igual para el mismo texto, en la que sale antes lo que más pesa. */
const barajar = (ids, pesos, texto) => ids.map((id) => [id, fraccion(`${texto}|${id}`) ** (1 / pesos[id])]).sort((a, b) => b[1] - a[1]).map(([id]) => id);

/**
 * Los ejercicios de cada turno del club que le queda libre esta semana, sin contar el pedido (ver conElPedido).
 * @returns {Map<string, string[]>} por claveDeFranja
 */
export function ejerciciosDeLaSemana(partida, profe) {
  const { mundo, usuario } = partida;
  const turnos = (turnosDelUsuario(mundo, usuario) ?? DIAS.flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja }))))
    .filter((t) => !ocupacionDeLaSemana(partida, t.dia, t.franja));
  if (!profe || !turnos.length) return new Map();
  const oficio = oficioDelProfe(profe);
  const disponibles = ejerciciosDelClub(usuario.edad);
  const pesos = pesosDeLaSesion(profe, usuario);
  const base = semilla(profe, usuario);
  const cuantos = Math.round(T.repertorioMinimo + Math.max(0, disponibles.length - T.repertorioMinimo) * oficio);
  const repertorio = barajar(disponibles, pesos, base).slice(0, cuantos);
  // El flojo repite la misma semana casi siempre; cuanto mejor es, más seguido arma una distinta.
  const deEsta = fraccion(`cambia|${base}|${semanaDe(mundo)}`) < oficio ? `${base}|${semanaDe(mundo)}` : base;
  const foco = focoDeLaSemana(partida, profe);
  const conFoco = { ...pesos };
  for (const id of foco?.ejercicios ?? []) if (conFoco[id]) conFoco[id] *= T.pesoDelFoco;

  const sesiones = [];
  let bolsa = [];
  let vueltas = 0;
  for (let k = 0; k < turnos.length; k++) {
    const sesion = [];
    while (sesion.length < Math.min(SESION_DEL_PROFE.ejercicios, repertorio.length)) {
      let i = bolsa.findIndex((id) => !sesion.includes(id));
      if (i < 0) { bolsa = bolsa.concat(barajar(repertorio, conFoco, `${deEsta}|${vueltas++}`)); i = bolsa.findIndex((id) => !sesion.includes(id)); }
      sesion.push(...bolsa.splice(i, 1));
    }
    sesiones.push(sesion);
  }
  // Lo básico que no salió va en las primeras sesiones, que son las que seguro se entrenan.
  T.basicos.forEach((grupo, i) => {
    const hay = grupo.filter((id) => disponibles.includes(id));
    if (!hay.length || sesiones.some((s) => s.some((id) => hay.includes(id))) || fraccion(`basico|${base}|${semanaDe(mundo)}|${i}`) >= oficio) return;
    const sesion = sesiones[i % sesiones.length];
    sesion[sesion.length - 1 - Math.floor(i / sesiones.length)] = barajar(hay, pesos, `${deEsta}|basico`)[0];
  });
  return new Map(turnos.map((t, k) => [claveDeFranja(t.dia, t.franja), sesiones[k]]));
}

/** Los de una sesión con el pedido que el profe aceptó. */
export function conElPedido(ejercicios, jugador) {
  const pedido = jugador.pedidoAlProfe;
  if (!pedido?.aceptado || ejercicios.includes(pedido.ejercicio)) return ejercicios;
  return [...ejercicios.slice(0, ejercicios.length - PEDIDOS.ejerciciosQueOcupa), pedido.ejercicio];
}

/** La semana a entrenar, con los ejercicios puestos en cada turno del club. Si el profe es el usuario, los elige su plan. */
export function conEjerciciosDelProfe(partida, plantilla, profe) {
  if (!profe || profe.usuario) return plantilla;
  const delProfe = ejerciciosDeLaSemana(partida, profe);
  return Object.fromEntries(Object.entries(plantilla).map(([dia, franjas]) => [dia, Object.fromEntries(Object.entries(franjas).map(([franja, a]) => {
    const ejercicios = a.tipo === 'club' && !a.ejercicios ? delProfe.get(claveDeFranja(dia, franja)) : null;
    return [franja, ejercicios ? { ...a, ejercicios: conElPedido(ejercicios, partida.usuario) } : a];
  }))]));
}
