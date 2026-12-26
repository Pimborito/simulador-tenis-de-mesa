// La semana que se arma: lo que dice la API y lo que se está eligiendo, y qué se manda al guardar. No sabe cómo se ve.
import { casillaDe, casillasDistintas, comoPlantilla, conSugerencias, diaDe, enElCatalogo, franjaDe } from '../cuaderno-01/semana.js';
import { accionDeLaPropuesta } from '../cuaderno-01/nota.js';
import { DE_ENTRADA } from './avance/frenos.js';
import { enviar, ver } from './servicio.js';
import { escudoDe, NOMBRE_DEL_CLUB } from '../comun/escudo.js';
import { CENTRO, clubDeHoy, equipoDe } from '../comun/europa/equipos.js';

export const s = {
  inicio: null, plan: null, propuesta: null, saldo: 0, escudo: '', clubNombre: '', // lo que dice la API
  vista: 'semana', // semana, propuesta, catalogo o actividad
  elegida: 1, editando: null, siempre: false, sumadas: new Set(),
  elegidos: { ...DE_ENTRADA }, // lo que frena a "Hasta que pase algo"
  porQue: false, // en el celular, si se ven los motivos y los extras de la propuesta
};

/** Lo que necesitan las vistas. En la propuesta, `dias` es la del profe y `propios`, la del jugador. */
export function datos() {
  const enPropuesta = s.vista === 'propuesta'; const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i));
  const dias = enPropuesta ? conSugerencias(s.propuesta.dias, elegidas) : s.plan.dias;
  const comparada = s.propuesta.disponible ? casillasDistintas(enPropuesta ? dias : s.propuesta.dias, s.plan.dias) : [];
  return { ...s, dias, propios: enPropuesta ? s.plan.dias : null, distintas: new Set(comparada) };
}

export async function actualizar() {
  const [inicio, plan, propuesta, economia] = await Promise.all([ver('inicioJugador'), ver('plantilla'), ver('planDelProfe'), ver('economia')]);
  const donde = propuesta.delCentro ? equipoDe(CENTRO) : clubDeHoy(inicio); // en Mirandela se entrena en el centro, juegue para quien juegue
  Object.assign(s, { inicio, plan, propuesta, saldo: economia.saldoNumero, escudo: donde ? escudoDe(donde.id, donde.nombre, donde.identidad) : '', clubNombre: NOMBRE_DEL_CLUB[donde?.id] ?? donde?.nombre ?? inicio.club, siempre: propuesta.repite, sumadas: new Set() });
}
const irA = async (vista) => { s.vista = vista; await actualizar(); };

/** Elige qué abrir para cambiar la franja: lo que ya tiene o, si está libre, la lista. `false` si es un horario fijo. */
export function editar() {
  const f = franjaDe(s.plan.dias, s.elegida); if (f.fija) return false;
  const puesta = f.actividad.tipo === 'libre' && f.turnoDelClub ? { tipo: 'club' } : f.actividad; const i = puesta.tipo === 'libre' ? -1 : s.plan.catalogo.indexOf(enElCatalogo(s.plan.catalogo, puesta));
  s.vista = i < 0 ? 'catalogo' : 'actividad'; s.editando = i; return true;
}
export function verPropuesta() { s.vista = 'propuesta'; s.porQue = false; const [primera] = casillasDistintas(s.propuesta.dias, s.plan.dias); if (primera !== undefined) s.elegida = primera; }
export function sumar(i, si) { if (si) s.sumadas.add(i); else s.sumadas.delete(i); s.elegida = casillaDe(s.propuesta.dias, s.propuesta.sugerencias[i].poner); }

/** Guarda cómo está la semana y devuelve lo que la deja igual. */
function recordar() {
  const { cambiada, dias, armaElProfe } = s.plan;
  return async () => {
    if (armaElProfe !== s.propuesta.repite) await enviar('repetirPlanDelProfe', { activar: armaElProfe }); else await enviar('descartarPlantilla');
    if (cambiada) await enviar('decidir', { decision: { plantilla: comoPlantilla(dias) } });
    await irA('semana'); return { texto: 'Tu semana quedó como estaba.' };
  };
}

/** Las tres que siguen guardan y devuelven lo que hay que decir, con cómo deshacerlo. */
export async function aceptarPropuesta() {
  const { clave } = accionDeLaPropuesta(s); const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i)); const deshacer = recordar();
  if (clave === 'siempre') await enviar('repetirPlanDelProfe', { activar: true });
  if (clave === 'dejar') await enviar('repetirPlanDelProfe', { activar: false });
  if (clave === 'usar') await enviar('usarPlanDelProfe');
  if (clave !== 'dejar') for (const { poner } of elegidas) await enviar('poner', poner);
  await irA('semana');
  return { texto: { siempre: 'El profe te arma la semana desde hoy.', dejar: 'Volvió tu semana.', usar: 'Listo, esta es tu semana. Podés cambiar lo que quieras.', sumar: 'Sumado a tu semana.' }[clave], deshacer };
}
export async function ponerEn(casillas, nueva) {
  const deshacer = recordar();
  for (const c of casillas) await enviar('poner', { dia: diaDe(s.plan.dias, c).dia, franja: franjaDe(s.plan.dias, c).franja, actividad: nueva });
  await irA('semana');
  return { texto: nueva.tipo === 'libre' ? 'Horario liberado.' : casillas.length > 1 ? `Actividad guardada en ${casillas.length} días.` : 'Actividad guardada.', deshacer };
}
