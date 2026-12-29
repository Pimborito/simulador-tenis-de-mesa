// Lo que se habla con el profe: sus consejos en papelitos, el plan de la semana y el ejercicio que se le pide. En PC va en la hoja de la derecha; en el celular, en un papel aparte.
import { loQueTrabaja } from '../cuaderno-01/editor.js';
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
function accionDe({ accion: { mensaje, actividad, ejercicio, tipoDeCampamento } }, { plan }) {
  if (mensaje === 'pedirEjercicio') return plan.pedidoAlProfe?.ejercicio === ejercicio ? { hecho: 'Ya se lo pediste' } : { a: `pedir:${ejercicio}`, texto: 'Pedírselo' };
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

const loPedido = ({ plan: { pedidoAlProfe: p } }) => (p ? `Le pediste ${p.nombre.toLowerCase()}` : '');
/** En PC: la tarjeta con el plan y el pedido y, debajo, los consejos. Con consejos, la tarjeta se achica. */
export function profeEnLaHoja(d) {
  const { texto, llamado } = mensajeDeLaTarjeta(d); const { disponible } = d.propuesta; const dice = d.consejos.length && disponible && !llamado ? '' : texto;
  return `<aside class="tarjeta ${llamado ? 'llamado' : ''} ${d.consejos.length ? 'con-consejos' : ''}"><h2>${nombreDelProfe(d.propuesta)}</h2>${dice ? `<p>${limpio(dice)}</p>` : ''}${disponible ? `<div><button class="goldbtn" data-a="plan">Ver el plan</button><button class="pedir" data-a="ejercicios">${limpio(loPedido(d) || 'Pedirle un ejercicio')}</button></div>` : ''}</aside>${consejosDe(d)}`;
}
/** En el celular: todo junto, en un papel. */
export function papelDelProfe(d) {
  const { texto } = mensajeDeLaTarjeta(d);
  return `<section class="papel-suelto papel-del-que-habla" role="dialog" aria-label="${nombreDelProfe(d.propuesta)}"><h2>${nombreDelProfe(d.propuesta)}</h2>${d.propuesta.delCentro ? '' : `<p class="nombre">${limpio(d.propuesta.profe.nombre)}</p>`}${consejosDe(d)}
    <h3>La semana</h3><p>${limpio(texto)}</p><button class="goldbtn" data-a="plan">Ver el plan</button>
    <h3>Entrenar algo</h3>${loPedido(d) ? `<p>${limpio([`${loPedido(d)}.`, d.plan.pedidoAlProfe.laSemanaPasada].filter(Boolean).join(' '))}</p>` : ''}<button class="linea" data-a="ejercicios">${loPedido(d) ? 'Cambiar el pedido' : 'Pedirle un ejercicio'}</button><button class="cerrar-papel" data-a="sacarPapel">Cerrar</button></section>`;
}

// Lo que da en un turno ------------------------------------------------------------------------------------------------------------

const juntos = (cosas) => (cosas.length > 1 ? `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1)}` : cosas[0] ?? '');
/** Los ejercicios que el profe va a dar en ese turno del club, con lo que trabaja cada uno. Con un pedido pendiente, qué cambiaría si lo escucha. */
export const ejerciciosDelTurno = ({ delProfe, siTeEscucha }) => `<div class="del-turno"><ul>${delProfe.map((e) => `<li><b>${limpio(e.nombre)}</b><small>${limpio(juntos(e.trabaja.map((t) => t.nombre.toLowerCase())))}</small></li>`).join('')}</ul>${siTeEscucha ? `<p>${limpio(`Si te escucha, entra ${siTeEscucha.nombre.toLowerCase()} por el último.`)}</p>` : ''}</div>`;
/** En el celular no entran en la hoja: quedan los nombres, y al tocarlos se abre el papel. */
export const nombresDelTurno = ({ delProfe }) => (delProfe ? `<button class="lo-del-profe" data-a="turno"><span>${limpio(delProfe.map((e) => e.nombre).join(' · '))}</span></button>` : '');
export const papelDelTurno = (titulo, franja) => `<section class="papel-suelto papel-del-turno" role="dialog" aria-label="Lo que van a entrenar"><h2>${limpio(titulo)}</h2><p>Lo que va a dar tu profe en este turno.</p>${ejerciciosDelTurno(franja)}<button class="cerrar-papel" data-a="sacarPapel">Cerrar</button></section>`;

// El pedido ------------------------------------------------------------------------------------------------------------------------

const ejercicio = ({ clave, nombre, atributos, conMargen, pedido }) => `<button data-a="pedir:${clave}" aria-pressed="${pedido}"><b>${limpio(nombre)}</b>${loQueTrabaja({ atributos, conMargen })}</button>`;
/** Qué tan probable es que lo escuche, como una barra, y lo que más le juega en contra. */
const chance = ({ porcentaje, texto, porQue }) => `<div class="chance"><b>${limpio(texto)}</b><span role="img" aria-label="${porcentaje} %"><i style="width:${porcentaje}%"></i></span>${porQue ? `<p>${limpio(porQue)}</p>` : ''}</div>`;
/** La lista para pedirle uno. Contesta al jugar la semana y el pedido sigue en pie hasta que lo cambie. */
export function papelDeEjercicios({ plan: { ejerciciosParaPedir, chanceDelPedido, pedidoAlProfe: p }, propuesta }) {
  return `<section class="papel-suelto papel-de-ejercicios" role="dialog" aria-label="Pedirle un ejercicio"><h2>Pedirle un ejercicio</h2><p>Decide ${limpio(quien(propuesta))} al empezar la semana. Si te hace caso, lo trabajan en cada turno.</p>${chanceDelPedido ? chance(chanceDelPedido) : ''}${p?.aviso ? `<p class="ojo">${limpio(p.aviso)}</p>` : ''}
  <div class="lista-de-ejercicios">${ejerciciosParaPedir.map(ejercicio).join('')}</div>${p ? '<button class="linea" data-a="pedir">No pedirle nada</button>' : ''}<button class="cerrar-papel" data-a="sacarPapel">Cerrar</button></section>`;
}

/** Lo que contestó, para el balance. @param {{ ejercicio: { nombre: string }, aceptado: boolean } | null} pedido */
export const loQueContesto = (pedido) => (!pedido ? '' : pedido.aceptado ? `Tu profe te hizo caso: trabajaron ${pedido.ejercicio.nombre.toLowerCase()}.` : `Le pediste ${pedido.ejercicio.nombre.toLowerCase()}, pero esta semana tu profe no te hizo caso.`);
