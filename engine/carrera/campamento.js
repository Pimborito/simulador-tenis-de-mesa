// Campamentos del jugador (v0.55; datos en data/campamentos.js): si puede ir a uno esta semana, la plantilla que arma y cuánto cuesta.

import { estaEnMirandela } from '../internacional/mirandela.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { CAMPAMENTOS } from '../../data/campamentos.js';
import { PRECIOS } from '../../data/economia.js';
import { precio } from '../economia/cuenta.js';
import { anotarLaFalta, motivoDeNoFaltar, tieneClases } from './escuela.js';

const semanaAbsoluta = (mundo) => mundo.anio * 52 + mundo.semana;

/** Cuántas semanas pasaron desde el último campamento (Infinity si nunca fue). */
export function semanasDesdeElCampamento(partida) {
  const ultimo = partida.usuario.ultimoCampamento;
  return ultimo ? semanaAbsoluta(partida.mundo) - ultimo.semanaAbsoluta : Infinity;
}

/** Si puede ir a un campamento esta semana. @returns {{ ok: boolean, motivo?: string }} */
export function puedeIrDeCampamento(partida, tipo) {
  const { usuario, mundo } = partida;
  if (!CAMPAMENTOS.tipos[tipo]) return { ok: false, motivo: `No hay un campamento "${tipo}": ${Object.keys(CAMPAMENTOS.tipos).join(', ')}` };
  if (partida.etapa !== 'jugador') return { ok: false, motivo: 'Los campamentos son de la etapa jugador' };
  if (usuario.edad < CAMPAMENTOS.edadMinima) return { ok: false, motivo: `Desde los ${CAMPAMENTOS.edadMinima} años` };
  if (usuario.estado.lesion) return { ok: false, motivo: 'Lesionado no se puede ir de campamento' };
  if (estaEnMirandela(mundo, usuario)) return { ok: false, motivo: usuario.residencia ? 'Viviendo en Europa no hay campamentos' : 'Está concentrado con la Selección' };
  const desde = semanasDesdeElCampamento({ usuario, mundo });
  if (desde < CAMPAMENTOS.semanasEntreCampamentos) return { ok: false, motivo: `Pasaron ${desde} semanas del último: hacen falta ${CAMPAMENTOS.semanasEntreCampamentos}` };
  const noPuedeFaltar = tieneClases(partida) ? motivoDeNoFaltar(partida) : null;
  return noPuedeFaltar ? { ok: false, motivo: noPuedeFaltar } : { ok: true };
}

/** Lo que cuesta el campamento (con la inflación de la cuenta). */
export const costoDelCampamento = (cuenta, tipo) => precio(cuenta, PRECIOS.campamento[tipo]);

/** La semana del campamento: entrenamiento de lunes a viernes por la mañana y la tarde, noches de descanso y fin de semana libre. */
export function plantillaDeCampamento(tipo) {
  const plantilla = {};
  for (const dia of DIAS) {
    const finde = dia === 'sabado' || dia === 'domingo';
    plantilla[dia] = Object.fromEntries(FRANJAS.map((franja) => {
      if (finde) return [franja, { tipo: 'libre' }];
      return [franja, franja === 'noche' ? { tipo: 'descanso' } : { tipo: 'campamento', campamento: tipo, intensidad: 'normal' }];
    }));
  }
  return plantilla;
}

/** Anota que fue (para esperar las semanas entre uno y otro) y, si había clases, que faltó a la escuela. */
export function registrarCampamento(partida, tipo) {
  if (tieneClases(partida)) anotarLaFalta(partida);
  partida.usuario.ultimoCampamento = { tipo, anio: partida.mundo.anio, semana: partida.mundo.semana, semanaAbsoluta: semanaAbsoluta(partida.mundo) };
}
