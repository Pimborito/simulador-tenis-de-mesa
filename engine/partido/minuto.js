// El minuto que pide el profe (v0.141.0; números y textos en data/minuto.js). Vale solo en los singles que se juegan con `bancos` (los del usuario, ver
// engine/carrera/partidosDelUsuario.js): el resto del mundo no pasa por acá. Un banco es el profe de un lado: `{ nivel, especialidad, caracter, relacion }`.
//
// Después de cada punto el profe mira cuánto hace falta parar (la racha del rival, un set que se va) con el error de su ojo: uno bueno lo guarda para cuando sirve y uno flojo lo gasta
// temprano, tarde o cortando una buena racha del suyo. Lo que le dice (un plan) puede estar mal, y cómo sale el jugador depende del carácter del profe y de lo nervioso que estaba.

import { MINUTO, TEXTOS_DEL_MINUTO } from '../../data/minuto.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { planQueConviene } from '../entrenador/ajusteDelPlan.js';
import { interpolar, limitar } from '../util.js';

/** Qué tan bien ve el partido un profe, de 0 a 1. */
export function ojoDelProfe({ nivel, especialidad, relacion }) {
  const O = MINUTO.ojo;
  return limitar(interpolar(O.porNivel, nivel) + (O.enSuEspecialidad[especialidad] ?? 0) + interpolar(O.porRelacion, relacion), 0, 1);
}

/**
 * Cuánto hace falta parar, sin error.
 * @param {{ marcador: [number, number], racha: number, setsGanados: [number, number], setsParaGanar: number }} vista desde su lado (primero lo suyo); `racha`: puntos seguidos, positivo los suyos
 */
export function cuantoHaceFalta({ marcador: [yo, el], racha, setsGanados, setsParaGanar }) {
  const F = MINUTO.haceFalta; const abajo = el - yo; let falta = 0;
  if (-racha >= F.racha.desde) falta += F.racha.suma + F.racha.porPunto * (-racha - F.racha.desde);
  if (abajo >= F.abajo.desde && abajo <= F.abajo.hasta) falta += F.abajo.suma;
  if (el >= F.seVaElSet.desde && el > yo) falta += F.seVaElSet.suma + (setsGanados[1] === setsParaGanar - 1 ? F.seVaElPartido : 0);
  if (abajo >= F.setPerdido.diferencia) falta += F.setPerdido.suma;
  if (racha >= F.vieneBien.desde) falta += F.vieneBien.suma;
  return falta;
}

/** Si el profe lo pide después de este punto. */
export function pideElMinuto(banco, vista, azar) {
  if (vista.marcador[0] + vista.marcador[1] < MINUTO.puntosMinimos) return false;
  const { enElUltimoSet, porSetQueQueda } = MINUTO.umbral; const [malo, bueno] = MINUTO.seEquivoca; const lePerdonan = vista.setsParaGanar - 1 - vista.setsGanados[1]; // los sets que todavía puede perder
  const loQueVe = cuantoHaceFalta(vista) + azar.normal(0, malo + (bueno - malo) * ojoDelProfe(banco));
  return loQueVe >= enElUltimoSet + porSetQueQueda * lePerdonan + MINUTO.caracter[banco.caracter];
}

/** El plan que propone: el que le va, si lo ve bien; si no, cualquier otro. */
function planDelProfe(banco, propio, rival, azar) {
  const bueno = planQueConviene(propio, rival); if (azar.chance(ojoDelProfe(banco))) return bueno;
  return azar.elegir(Object.keys(PLANES_TACTICOS).filter((p) => p !== bueno));
}

/** Lo que pesa el minuto en quien lo tiene, mientras dura (los cuenta `pasarUnPunto`). */
const conEfecto = (ctx, { nervios = 0, empuje = 0 }) => { ctx.minuto = { quedan: MINUTO.dura, nervios: (ctx.minuto?.nervios ?? 0) + nervios, empuje: (ctx.minuto?.empuje ?? 0) + empuje }; };
export function pasarUnPunto(ctx) { if (ctx.minuto && (ctx.minuto.quedan -= 1) <= 0) delete ctx.minuto; }

/**
 * El minuto: le cambia el ánimo a los dos y dice qué propone el profe.
 * @param {{ jugador, ctx, decisor }} propio el del profe que lo pidió @param {{ jugador, ctx }} rival
 * @param {{ racha: number, seJuegaAlgo: boolean }} momento
 * @returns {{ caracter, estaba: 'nervioso'|'tranquilo', sale: string, venia: string|null, plan: string, leHaceCaso: boolean }} `sale`: clave de TEXTOS_DEL_MINUTO.sale; `venia`: el plan
 *   que traía; `leHaceCaso`: si el jugador sigue el plan nuevo cuando no lo decide el usuario
 */
export function hacerElMinuto(banco, propio, rival, { racha, seJuegaAlgo }, azar) {
  const N = MINUTO.nervioso; const { siNervioso, siTranquilo } = MINUTO.sale[banco.caracter]; const { desde, empuje: frio } = MINUTO.enfria;
  const nervioso = limitar((propio.jugador.estado.estres - N.estresDesde) / (N.estresHasta - N.estresDesde) + (seJuegaAlgo ? N.siSeJuegaAlgo : 0), 0, 1);
  const mezcla = (que) => siTranquilo[que] + (siNervioso[que] - siTranquilo[que]) * nervioso; const cortaLoSuyo = racha >= desde;
  const llega = MINUTO.sinOjo + (1 - MINUTO.sinOjo) * ojoDelProfe(banco); const segun = (n, esBueno) => (esBueno ? n * llega : n); const [nervios, empuje] = ['nervios', 'empuje'].map(mezcla);
  const efecto = { nervios: segun(nervios, nervios < 0), empuje: segun(empuje, empuje > 0) + (cortaLoSuyo ? frio : 0) };
  conEfecto(propio.ctx, efecto); if (-racha >= desde) conEfecto(rival.ctx, { empuje: frio });
  const sale = cortaLoSuyo ? 'frio' : efecto.nervios >= 1.2 ? 'apretado' : efecto.nervios <= -1.2 ? 'tranquilo' : efecto.empuje >= 0.4 ? 'conEmpuje' : 'igual';
  return {
    caracter: banco.caracter, estaba: nervioso >= 0.5 ? 'nervioso' : 'tranquilo', sale, venia: propio.decisor.planActual?.() ?? null,
    plan: planDelProfe(banco, propio.jugador, rival.jugador, azar), leHaceCaso: azar.chance(interpolar(MINUTO.haceCaso, banco.relacion)),
  };
}

/** Lo que escribe el profe, en renglones. */
export function loQueEscribe({ caracter, estaba, plan, venia }) {
  const T = TEXTOS_DEL_MINUTO; return [...(plan === venia ? T.sigue : T.ve[plan]), T.animo[caracter][estaba]];
}
