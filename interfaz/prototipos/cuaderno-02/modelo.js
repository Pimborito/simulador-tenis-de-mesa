// La semana que se arma: lo que dice la API y lo que se está eligiendo, y qué se manda al guardar. No sabe cómo se ve.
import { casillaDe, casillasDistintas, comoPlantilla, conSugerencias, diaDe, enElCatalogo, franjaDe } from '../cuaderno-01/semana.js';
import { accionDeLaPropuesta } from '../cuaderno-01/nota.js';
import { DE_ENTRADA } from './avance/frenos.js';
import { enviar, ver } from './servicio.js';
import { escudoDe, NOMBRE_DEL_CLUB } from '../comun/escudo.js';
import { CENTRO, clubDeHoy, equipoDe } from '../comun/europa/equipos.js';
import { conCampamento, elegidoDe } from './campamento.js';

export const s = {
  inicio: null, plan: null, propuesta: null, consejos: [], saldo: 0, escudo: '', clubNombre: '', // lo que dice la API
  vista: 'semana', // semana, propuesta, catalogo o actividad
  elegida: 1, editando: null, siempre: false, sumadas: new Set(),
  poniendo: null, // la actividad ya elegida a la que le falta el horario
  mirando: null, // el campamento marcado en el folleto
  elegidos: { ...DE_ENTRADA }, // lo que frena a "Hasta que pase algo"
  porQue: false, // en el celular, si se ven los motivos y los extras de la propuesta
};

const ENTRENAMIENTOS = new Set(['club', 'clase', 'fisico', 'preparador', 'porCuenta']);
const SIRVE = { estudio: (f) => f.actividad.tipo === 'libre', libres: (f) => f.actividad.tipo === 'libre', turnos: (f) => f.turnoDelClub && f.actividad.tipo !== 'club', entrenamientos: (f) => ENTRENAMIENTOS.has(f.actividad.tipo) };
/** Los horarios que se ofrecen para una actividad y cuáles son: los turnos a los que no va, para el club; los entrenamientos (o, si no tiene, los libres), para el descanso, y los libres, para las demás. */
function dondePoner({ tipo }, dias) {
  const cuales = { club: ['turnos'], descanso: ['entrenamientos', 'libres'], estudiar: ['estudio'] }[tipo] ?? ['libres'];
  for (const que of cuales) { const casillas = dias.flatMap((d, i) => d.franjas.map((f, k) => (!f.fija && SIRVE[que](f) ? i * d.franjas.length + k : -1))).filter((c) => c >= 0); if (casillas.length || que === 'estudio') return { que, casillas }; }
  return { que: 'ninguno', casillas: [] };
}

/** Lo que necesitan las vistas. En la propuesta, `dias` es la del profe y `propios`, la del jugador; con un campamento, la semana va tapada. */
export function datos() {
  const enPropuesta = s.vista === 'propuesta'; const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i));
  const campamento = elegidoDe(s.plan); const laSemana = campamento ? conCampamento(s.plan.dias, campamento) : s.plan.dias;
  const dias = enPropuesta ? conSugerencias(s.propuesta.dias, elegidas) : laSemana;
  const comparada = s.propuesta.disponible ? casillasDistintas(enPropuesta ? dias : s.propuesta.dias, s.plan.dias) : [];
  const donde = s.poniendo && !enPropuesta ? dondePoner(s.poniendo, dias) : { que: null, casillas: [] };
  return { ...s, elegida: campamento && !enPropuesta ? -1 : s.elegida, campamento, laSemana, dias, paraPoner: new Set(donde.casillas), queSePinta: donde.que, propios: enPropuesta ? s.plan.dias : null, distintas: new Set(comparada) };
}

export async function actualizar() {
  const [inicio, plan, propuesta, economia] = await Promise.all([ver('inicioJugador'), ver('plantilla'), ver('planDelProfe'), ver('economia')]); const { consejosDelProfe: consejos } = inicio;
  const donde = propuesta.delCentro ? equipoDe(CENTRO) : clubDeHoy(inicio); // en Mirandela se entrena en el centro, juegue para quien juegue
  if (plan.estudio) for (const suya of plan.estudio.elegidas) { const c = casillaDe(plan.dias, suya); Object.assign(franjaDe(propuesta.dias, c), franjaDe(plan.dias, c)); } // el plan del profe respeta lo que eligió estudiar
  Object.assign(s, { inicio, plan, propuesta, consejos, saldo: economia.saldoNumero, escudo: donde ? escudoDe(donde.id, donde.nombre, donde.identidad) : '', clubNombre: NOMBRE_DEL_CLUB[donde?.id] ?? donde?.nombre ?? inicio.club, siempre: propuesta.repite, sumadas: new Set() });
}
const irA = async (vista) => { s.vista = vista; await actualizar(); };

/** Con la actividad elegida, falta tocar el horario. */
export function elegirHorarioPara(tipo) { Object.assign(s, { poniendo: { tipo }, vista: 'semana' }); }
/** El horario tocado para lo que se está poniendo: abre su papel. Si no se puede, el motivo. */
export function ponerAca(casilla) {
  const f = franjaDe(s.plan.dias, casilla); if (f.fija) return 'Ese horario es fijo.'; if (s.poniendo.tipo === 'club' && !f.turnoDelClub) return 'El club no entrena en ese horario.';
  Object.assign(s, { elegida: casilla, editando: s.plan.catalogo.indexOf(enElCatalogo(s.plan.catalogo, s.poniendo)), poniendo: null, vista: 'actividad' }); return null;
}

/** Elige qué abrir para cambiar la franja: lo que ya tiene o, si está libre, la lista. `false` si es un horario fijo. */
export function editar() {
  const f = franjaDe(s.plan.dias, s.elegida); if (f.fija) return false; if (f.estudio === 'elegido') { s.vista = 'catalogo'; return true; }
  const puesta = f.actividad.tipo === 'libre' && f.turnoDelClub ? { tipo: 'club' } : f.actividad; const i = puesta.tipo === 'libre' ? -1 : s.plan.catalogo.indexOf(enElCatalogo(s.plan.catalogo, puesta));
  s.vista = i < 0 ? 'catalogo' : 'actividad'; s.editando = i; return true;
}
export function verPropuesta() { s.poniendo = null; s.vista = 'propuesta'; s.porQue = false; const [primera] = casillasDistintas(s.propuesta.dias, s.plan.dias); if (primera !== undefined) s.elegida = primera; }
export function sumar(i, si) { if (si) s.sumadas.add(i); else s.sumadas.delete(i); s.elegida = casillaDe(s.propuesta.dias, s.propuesta.sugerencias[i].poner); }

const ESTUDIAR = { tipo: 'estudiar' };
const estudiarEn = async (franjas) => { for (const { dia, franja } of franjas) await enviar('poner', { dia, franja, actividad: ESTUDIAR }); };
const noEstudiarEn = async (franjas) => { for (const { dia, franja } of franjas) await enviar('quitarEstudio', { dia, franja }); };
/** Guarda cómo está la semana y devuelve lo que la deja igual. El estudio va aparte de la semana: para saber qué tapa, se saca un momento. */
async function recordar() {
  const { armaElProfe, estudio } = s.plan; const estudia = estudio?.elegidas ?? []; let { cambiada, dias } = s.plan;
  if (estudia.length) { await noEstudiarEn(estudia); ({ cambiada, dias } = await ver('plantilla')); await estudiarEn(estudia); }
  return async () => {
    if (armaElProfe !== s.propuesta.repite) await enviar('repetirPlanDelProfe', { activar: armaElProfe }); else await enviar('descartarPlantilla');
    if (cambiada) await enviar('decidir', { decision: { plantilla: comoPlantilla(dias) } });
    await estudiarEn(estudia); await irA('semana'); return { texto: 'Tu semana quedó como estaba.' };
  };
}

/** Las tres que siguen guardan y devuelven lo que hay que decir, con cómo deshacerlo. */
export async function aceptarPropuesta() {
  const { clave } = accionDeLaPropuesta(s); const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i)); const deshacer = await recordar();
  if (clave === 'siempre') await enviar('repetirPlanDelProfe', { activar: true });
  if (clave === 'dejar') await enviar('repetirPlanDelProfe', { activar: false });
  if (clave === 'usar') await enviar('usarPlanDelProfe');
  if (clave !== 'dejar') for (const { poner } of elegidas) await enviar('poner', poner);
  await irA('semana');
  return { texto: { siempre: 'El profe te arma la semana desde hoy.', dejar: 'Volvió tu semana.', usar: 'Listo, esta es tu semana. Podés cambiar lo que quieras.', sumar: 'Sumado a tu semana.' }[clave], deshacer };
}
export async function ponerEn(casillas, nueva) {
  const deshacer = await recordar();
  for (const c of casillas) await enviar('poner', { dia: diaDe(s.plan.dias, c).dia, franja: franjaDe(s.plan.dias, c).franja, actividad: nueva });
  await irA('semana');
  return { texto: nueva.tipo === 'libre' ? 'Horario liberado.' : casillas.length > 1 ? `Actividad guardada en ${casillas.length} días.` : 'Actividad guardada.', deshacer };
}

/** Estudia en ese horario, solo esta semana. Mientras falten franjas, sigue eligiendo. */
export async function estudiarAca(casilla) {
  const f = franjaDe(s.plan.dias, casilla); if (f.fija) throw new Error('Ese horario es fijo.'); const suya = [{ dia: diaDe(s.plan.dias, casilla).dia, franja: f.franja }];
  if (f.estudio !== 'elegido') await estudiarEn(suya); s.elegida = casilla; await irA('semana'); const { faltan } = s.plan.estudio; s.poniendo = faltan ? ESTUDIAR : null;
  return { texto: faltan ? `Listo. Te falta ${faltan === 1 ? 'elegir otro horario' : `elegir ${faltan} horarios`}.` : 'Listo: ya sabés cuándo estudiás.', deshacer: () => noEstudiarAca(suya) };
}
/** Saca el estudio de un horario: vuelve lo que había. */
export async function noEstudiarAca(suya = [{ dia: diaDe(s.plan.dias, s.elegida).dia, franja: franjaDe(s.plan.dias, s.elegida).franja }]) {
  await noEstudiarEn(suya); s.poniendo = null; await irA('semana'); return { texto: 'Sacaste el estudio de ese horario.', deshacer: async () => { await estudiarEn(suya); await irA('semana'); return { texto: 'El estudio volvió a su horario.' }; } };
}

/** El ejercicio que le pide al profe; sin ninguno, deja de pedir. */
export async function pedirEjercicio(clave) {
  const antes = s.plan.pedidoAlProfe?.ejercicio; await enviar('pedirEjercicio', { ejercicio: clave || null }); await actualizar();
  return { texto: clave ? 'Se lo pediste. Te contesta al empezar la semana.' : 'No le pedís nada.', deshacer: () => pedirEjercicio(antes) };
}
/** Se anota a un campamento o, sin tipo, se borra. */
export async function irDeCampamento(tipo) {
  const antes = s.plan.campamento.elegido; await enviar('campamento', { tipoDeCampamento: tipo }); s.poniendo = null; await irA('semana');
  return { texto: tipo ? 'Listo: esta semana vas de campamento.' : 'No vas: volvió tu semana.', deshacer: () => irDeCampamento(antes) };
}
