// La nota del profe: la tarjeta que acompaña a "Mi semana" y la hoja con la que entrega su propuesta.

import { casillaDe, diaDe, franjaDe } from './semana.js';
import { limpio } from './dibujos.js';

/** Quién la arma: el profe o, en Mirandela, el centro. */
const quienLaArma = ({ profe, delCentro }) => (delCentro ? 'El centro' : profe.nombre.split(' ')[0]);
export const nombreDelPlan = ({ delCentro }) => (delCentro ? 'Plan del centro' : 'Plan del profe');

/** Qué dice la tarjeta según cómo esté la semana. `llamado` la destaca: el profe tiene algo para decir. */
export function mensajeDeLaTarjeta({ plan, propuesta, distintas }) {
  if (!propuesta.disponible) return { texto: propuesta.motivo };
  const profe = quienLaArma(propuesta);
  if (propuesta.delCentro) return { texto: propuesta.enUso ? 'El centro arma tus turnos. Las noches, el sábado a la tarde y el domingo son tuyos.' : 'El centro arma tus turnos. Lo demás lo cambiaste vos.', boton: 'Ver el plan' };
  if (plan.avisoDelPlan) return { texto: plan.avisoDelPlan.texto, boton: 'Ver el plan', llamado: true };
  if (propuesta.repite) return { texto: propuesta.enUso ? `${profe} te arma la semana, todas las semanas.` : `${profe} te arma la semana. Lo que cambiaste vale solo para esta.`, boton: 'Ver el plan' };
  if (propuesta.enUso) return { texto: `Estás usando la semana que te armó ${profe}.`, boton: 'Ver el plan' };
  return { texto: `${profe} te arma la semana según cómo te ve. Hoy cambiaría ${distintas.size} ${distintas.size === 1 ? 'franja' : 'franjas'}.`, boton: 'Ver el plan' };
}

export function tarjeta(datos) {
  const { texto, boton, llamado } = mensajeDeLaTarjeta(datos);
  return `<aside class="nota tarjeta ${llamado ? 'llamado' : ''}"><div><h2>${nombreDelPlan(datos.propuesta)}</h2><p>${limpio(texto)}</p></div>${boton ? `<button class="goldbtn" data-a="plan">${boton}</button>` : ''}</aside>`;
}

/** Qué hace el botón principal de la propuesta, según lo elegido. */
export function accionDeLaPropuesta({ propuesta, siempre, sumadas }) {
  if (siempre && !propuesta.repite) return { clave: 'siempre', texto: 'Usar siempre' };
  if (!siempre && propuesta.repite) return { clave: 'dejar', texto: 'Volver a la mía' };
  if (!propuesta.enUso) return { clave: 'usar', texto: 'Usar este plan' };
  return sumadas.size ? { clave: 'sumar', texto: 'Sumar' } : { clave: null, texto: 'Ya lo usás' };
}

const ayudaDeSiempre = ({ plan, propuesta, siempre }) => {
  if (propuesta.repite) return siempre ? 'La ajusta cada semana según cómo estés.' : 'Vuelve la semana que tenías guardada.';
  if (siempre && plan.cambiada) return 'Tu semana guardada vuelve cuando lo apagues, pero los cambios que hiciste esta semana se pierden.';
  return 'La ajusta cada semana según cómo estés. La tuya queda guardada.';
};

const CUANDO = { manana: 'a la mañana', tarde: 'a la tarde', noche: 'a la noche' };

function sugerencia(s, i, { propuesta, sumadas, saldo }) {
  const casilla = casillaDe(propuesta.dias, s.poner);
  const reemplaza = franjaDe(propuesta.dias, casilla);
  return `<label class="sugerencia"><input type="checkbox" name="sugerencia" value="${i}" ${sumadas.has(i) ? 'checked' : ''}>
    <span class="tilde"></span>
    <span><b>${limpio(s.nombre)}</b><em>${limpio(s.costo?.texto ?? 'Gratis')}</em><small>${limpio(s.texto)} ${diaDe(propuesta.dias, casilla).nombre} ${CUANDO[s.poner.franja]}, ${reemplaza.actividad.tipo === 'libre' ? 'que está libre' : `en lugar de ${limpio(reemplaza.texto.toLowerCase())}`}.</small>
    ${s.costo && s.costo.valor > saldo ? '<small class="falta">Hoy no te alcanza la plata.</small>' : ''}</span></label>`;
}

/** Las partes de la propuesta, para que cada pantalla las acomode. */
export function partesDelProfe(datos) {
  const { propuesta, siempre, inicio } = datos;
  const accion = accionDeLaPropuesta(datos);
  return {
    saludo: `<p class="saludo">${limpio(propuesta.texto)}</p>`,
    motivos: `<ul>${propuesta.motivos.map((m) => `<li>${limpio(m.texto)}</li>`).join('')}</ul><p class="firma">${limpio(quienLaArma(propuesta))}</p>`,
    sugerencias: propuesta.sugerencias.length ? `<fieldset><legend>Aparte, si querés pagarlo</legend>${propuesta.sugerencias.map((s, i) => sugerencia(s, i, datos)).join('')}<p class="saldo">Tenés ${limpio(inicio.saldo)}</p></fieldset>` : '',
    repetir: propuesta.delCentro ? '' : `<label class="siempre"><input type="checkbox" name="siempre" role="switch" ${siempre ? 'checked' : ''}><span class="llave"></span><span><b>Que la arme todas las semanas</b><small>${ayudaDeSiempre(datos)}</small></span></label>`,
    acciones: `<div class="acciones"><button class="volver" data-a="volver">Volver</button><button class="goldbtn" data-a="aceptar" ${accion.clave ? '' : 'disabled'}>${accion.texto}</button></div>`,
  };
}

export function hojaDelProfe(datos) {
  const p = partesDelProfe(datos);
  return `<aside class="nota hoja-profe"><div class="carta">${p.saludo}${p.motivos}</div>${p.sugerencias}${p.repetir}${p.acciones}</aside>`;
}
