// Qué tipo de semana le conviene al jugador según lo que ve su profe (ver `loQueVeElProfe` de consejos.js): normal, ritmo, torneo, cansado,
// fundido, volviendo o lesionado. Lo usan el plan del profe del club (planDelProfe.js) y el del centro de Mirandela (semanaDelCentro.js).

import { PLAN_DEL_PROFE } from '../../data/planDelProfe.js';
import { CONSEJOS } from '../../data/consejos.js';

/** @param {object} vista lo que devuelve `loQueVeElProfe` */
export function modoDeLaSemana(vista) {
  const P = PLAN_DEL_PROFE;
  const U = CONSEJOS.umbrales;
  if (vista.lesion) return 'lesionado';
  if (vista.volviendo) return 'volviendo';
  if (vista.cansancio >= U.cansancioMuyAlto) return 'fundido';
  if (vista.torneo && vista.torneo.semanas === 0) return 'torneo';
  if (vista.torneo && vista.torneo.semanas <= P.semanasParaLlegarFresco && vista.cansancio >= P.cansancioParaLlegarFresco) return 'torneo';
  if (vista.cansancio >= U.cansancio) return 'cansado';
  if (vista.torneo && vista.ritmo <= (vista.profe.caracter === 'exigente' ? U.ritmoBajoExigente : U.ritmoBajo)) return 'ritmo';
  return 'normal';
}
