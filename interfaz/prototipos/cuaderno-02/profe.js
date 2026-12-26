// Lo que se habla con el profe: sus consejos en papelitos, el plan de la semana y el ejercicio que se le pide. En PC va en la hoja de la derecha; en el celular, en un papel aparte.
import { limpio } from '../cuaderno-01/dibujos.js';
import { mensajeDeLaTarjeta } from '../cuaderno-01/nota.js';

/** Lo que dice el botón para poner cada cosa; las demás, "Poner" y su nombre. */
const PONER = { club: 'Ir al club', psicologo: 'Ir al psicólogo', preparador: 'Ir al preparador', kinesiologia: 'Ir a la kine', charlaProfe: 'Charlar con el profe', analisisVideo: 'Mirar videos' };
const SESIONES_DE_CLUB = 2; // las que pide cuando venís faltando
export const nombreDelProfe = ({ delCentro }) => (delCentro ? 'El centro' : 'Mi profe');
const quien = ({ delCentro, profe }) => (delCentro ? 'el centro' : profe.nombre.split(' ')[0]);
const cuantas = ({ dias }, tipo) => dias.flatMap((d) => d.franjas).filter((f) => f.actividad.tipo === tipo).length;

// Los consejos ---------------------------------------------------------------------------------------------------------------------

/** Lo que hace el botón de un consejo o, si ya está hecho, lo que se lee en su lugar. */
function accionDe({ accion: { mensaje, actividad, ejercicio, tipoDeCampamento } }, { plan, pedido }) {
  if (mensaje === 'pedirEjercicio') return pedido === ejercicio ? { hecho: 'Ya se lo pediste' } : { a: `pedir:${ejercicio}`, texto: 'Pedírselo' };
  if (mensaje === 'campamento') return { a: `campamento:${tipoDeCampamento}`, texto: 'Ver el campamento' };
  if (mensaje === 'ver') return { a: 'verLoQueViene', texto: 'Ver los torneos' };
  if (actividad !== 'descanso' && cuantas(plan, actividad) >= (actividad === 'club' ? SESIONES_DE_CLUB : 1)) return { hecho: 'Ya está en tu semana' };
  const x = plan.catalogo.find((y) => y.tipo === actividad);
  return x ? { a: `poner:${actividad}`, texto: PONER[actividad] ?? `Poner ${x.nombre.toLowerCase()}` } : {};
}
function consejo(c, d) {
  const { a, texto, hecho } = accionDe(c, d);
  return `<article class="consejo"><h3>${limpio(c.titulo)}</h3><p>${limpio(c.texto.replaceAll('$ ', '$\u00a0'))}</p>${a ? `<button data-a="${limpio(a)}">${limpio(texto)}</button>` : hecho ? `<em>${hecho}</em>` : ''}</article>`;
}
const consejosDe = (d) => (d.consejos.length ? `<div class="consejos">${d.consejos.map((c) => consejo(c, d)).join('')}</div>` : '');

// El profe -------------------------------------------------------------------------------------------------------------------------

const loPedido = ({ pedido, plan }) => (pedido ? `Le pediste ${nombreDelEjercicio(plan, pedido).toLowerCase()}` : '');
/** En PC: la tarjeta con el plan y el pedido y, debajo, los consejos. Con consejos, la tarjeta se achica. */
export function profeEnLaHoja(d) {
  const { texto, llamado } = mensajeDeLaTarjeta(d); const { disponible } = d.propuesta; const dice = d.consejos.length && disponible && !llamado ? '' : texto;
  return `<aside class="tarjeta ${llamado ? 'llamado' : ''} ${d.consejos.length ? 'con-consejos' : ''}"><h2>${nombreDelProfe(d.propuesta)}</h2>${dice ? `<p>${limpio(dice)}</p>` : ''}${disponible ? `<div><button class="goldbtn" data-a="plan">Ver el plan</button><button class="pedir" data-a="ejercicios">${limpio(d.pedido ? loPedido(d) : 'Pedirle un ejercicio')}</button></div>` : ''}</aside>${consejosDe(d)}`;
}
/** En el celular: todo junto, en un papel. */
export function papelDelProfe(d) {
  const { texto } = mensajeDeLaTarjeta(d);
  return `<section class="papel-suelto papel-del-que-habla" role="dialog" aria-label="${nombreDelProfe(d.propuesta)}"><h2>${nombreDelProfe(d.propuesta)}</h2>${d.propuesta.delCentro ? '' : `<p class="nombre">${limpio(d.propuesta.profe.nombre)}</p>`}${consejosDe(d)}
    <h3>La semana</h3><p>${limpio(texto)}</p><button class="goldbtn" data-a="plan">Ver el plan</button>
    <h3>Entrenar algo</h3>${d.pedido ? `<p>${limpio(loPedido(d))}.</p>` : ''}<button class="linea" data-a="ejercicios">${d.pedido ? 'Cambiar el pedido' : 'Pedirle un ejercicio'}</button><button class="cerrar-papel" data-a="sacarPapel">Cerrar</button></section>`;
}

// El pedido ------------------------------------------------------------------------------------------------------------------------

const nombreDelEjercicio = ({ ejerciciosParaPedir }, clave) => ejerciciosParaPedir.find((e) => e.clave === clave)?.nombre ?? '';
const ejercicio = ({ clave, nombre, atributos = [] }, pedido) => `<button data-a="pedir:${clave}" aria-pressed="${clave === pedido}"><b>${limpio(nombre)}</b>${atributos.length ? `<small>${limpio(atributos.map((a) => a.nombre).join(', '))}</small>` : ''}</button>`;
/** La lista para pedirle uno. Contesta al jugar la semana. */
export const papelDeEjercicios = ({ plan, pedido, propuesta }) => `<section class="papel-suelto papel-de-ejercicios" role="dialog" aria-label="Pedirle un ejercicio"><h2>Pedirle un ejercicio</h2><p>Decide ${limpio(quien(propuesta))} al empezar la semana. Si te hace caso, lo trabajan en cada turno del club.</p>
  <div class="lista-de-ejercicios">${plan.ejerciciosParaPedir.map((e) => ejercicio(e, pedido)).join('')}</div>${pedido ? '<button class="linea" data-a="pedir">No pedirle nada</button>' : ''}<button class="cerrar-papel" data-a="sacarPapel">Cerrar</button></section>`;

/** Lo que contestó, para el balance. @param {{ ejercicio: { nombre: string }, aceptado: boolean } | null} pedido */
export const loQueContesto = (pedido) => (!pedido ? '' : pedido.aceptado ? `Tu profe te hizo caso: trabajaron ${pedido.ejercicio.nombre.toLowerCase()}.` : `Le pediste ${pedido.ejercicio.nombre.toLowerCase()}, pero esta semana tu profe no te hizo caso.`);
