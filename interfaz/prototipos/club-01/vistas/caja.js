// La pestaña «La caja» del club propio: cuánto hay, cómo viene la semana y lo que él decide con la plata. Solo arma el HTML.

import { datosAMano, dosBotones, limpio } from '../../comun/objetos/piezas.js';
import { plata as pesos } from '../../lata-01/datos.js'; // con el signo pegado al número
import { opciones } from './opciones.js';

export const anotado = (si) => (si ? ' <em class="anotado">Anotado</em>' : '');
const renglon = (que, valor, clase = '') => `<div><dt>${limpio(que)}</dt><dd class="${clase}">${pesos(valor)}</dd></div>`;
const seccion = (titulo, marcado, contenido) => `<h3>${titulo}${anotado(marcado)}</h3>${contenido}`;

/** Si quedó anotado vender o cerrar, va arriba de todo: lo demás de la semana no se hace. */
export const seVa = (salir) => (salir ? `<div class="se-va" role="status"><p><b>Cuando pase la semana ${salir === 'vender' ? 'se vende' : 'se cierra'} el club.</b> Lo demás que decidas acá no se hace.</p><button class="linea" data-a="club:salir:no">No, me lo quedo</button></div>` : '');

function comoEsta({ saldo, cuenta, enApuros, reserva }) {
  const alerta = enApuros ? 'El club está en apuros: debe más de lo que aguanta.' : cuenta.aguanta !== null ? `Así como está, la caja aguanta ${cuenta.aguanta} ${cuenta.aguanta === 1 ? 'semana' : 'semanas'}.` : '';
  return `<h2>La caja</h2><p class="saldo-del-club ${saldo < 0 ? 'en-rojo' : ''}">${pesos(saldo)}</p>
    ${datosAMano(renglon('Entra por semana', cuenta.entra), renglon('Se va por semana', cuenta.sale), renglon(cuenta.sobra < 0 ? 'Falta por semana' : 'Sobra por semana', Math.abs(cuenta.sobra), cuenta.sobra < 0 ? 'resta' : 'suma'))}
    ${alerta ? `<p class="por-que-no">${alerta}</p>` : ''}<p class="nota">${limpio(reserva)}.</p>`;
}

function movimientos({ semana, anio }, elAnio) {
  const { ingresos, gastos } = elAnio ? anio : semana;
  const lineas = [...ingresos.map((l) => renglon(l.texto, l.valor, 'suma')), ...gastos.map((l) => renglon(l.texto, -l.valor, 'resta'))];
  return seccion(elAnio ? 'En lo que va del año' : 'La última semana', false, `${lineas.length ? datosAMano(...lineas) : '<p class="nota">Todavía no hubo movimientos.</p>'}<button class="atras" data-a="detalle:anio">${elAnio ? 'Ver la última semana' : 'Ver todo el año'}</button>`);
}

const PARTES = { 1: 'Entero', 0.5: 'La mitad', 0: 'Nada' };
function sueldo({ parte, anotado: marcado, opciones: partes, ultimo, aclaracion }) {
  return seccion('Tu sueldo', marcado, `${opciones('', partes.map((o) => ({ accion: `club:sueldo:${o.parte}`, puesto: o.parte === parte, texto: PARTES[o.parte], abajo: o.parte ? pesos(o.hasta) : '' })), 'en-tres')}
    <p class="nota">${limpio(aclaracion)}. La última semana cobraste ${pesos(ultimo)}.</p>`);
}

/** Poner plata suya en la caja o sacar lo que sobra de la reserva. */
function tuPlata({ aportar, retirar, propio }) {
  const poner = aportar.opciones.length
    ? opciones(`Poner plata tuya (tenés ${pesos(propio)})`, [{ accion: 'club:aportar:0', puesto: !aportar.elegido, texto: 'Nada' }, ...aportar.opciones.map((o) => ({ accion: `club:aportar:${o.valor}`, puesto: aportar.elegido === o.valor, texto: o.texto, abajo: pesos(o.valor) }))], 'en-cuatro')
    : `<p class="nota">No te alcanza para poner plata en la caja (tenés ${pesos(propio)}).</p>`;
  const sacar = retirar.hay > 0
    ? opciones('Sacar plata de la caja', [{ accion: 'club:retirar:0', puesto: !retirar.elegido, texto: 'Nada' }, { accion: `club:retirar:${retirar.mitad}`, puesto: retirar.elegido === retirar.mitad, texto: 'La mitad', abajo: pesos(retirar.mitad) }, { accion: 'club:retirar:todo', puesto: retirar.elegido === 'todo', texto: 'Todo', abajo: pesos(retirar.hay) }], 'en-tres')
    : '<p class="nota">No hay nada para sacar: la caja no pasa de su reserva.</p>';
  return seccion('Tu plata y la del club', Boolean(aportar.elegido || retirar.elegido), `${poner}${sacar}`);
}

function deudas({ prestamos, prestamo, paraPonerseAlDia }) {
  const lista = prestamos.map((p) => `<li><p><b>${p.origen}</b><small>Debe ${pesos(p.restante)} · cuota ${pesos(p.cuota)} · faltan ${p.faltan}</small>${p.atrasadas ? `<small class="ojo">${p.atrasadas} ${p.atrasadas === 1 ? 'cuota atrasada' : 'cuotas atrasadas'}: con ${p.loPierdeCon} se queda con el club</small>` : ''}</p></li>`).join('');
  const pedir = prestamo.maximo > 0
    ? opciones('Pedir al banco', [{ accion: 'club:prestamo:0', puesto: !prestamo.elegido, texto: 'Nada' }, { accion: `club:prestamo:${prestamo.mitad}`, puesto: prestamo.elegido === prestamo.mitad, texto: 'La mitad', abajo: pesos(prestamo.mitad) }, { accion: `club:prestamo:${prestamo.maximo}`, puesto: prestamo.elegido === prestamo.maximo, texto: 'Todo', abajo: pesos(prestamo.maximo) }], 'en-tres')
    : '<p class="nota">El banco no le presta más al club.</p>';
  return seccion('Préstamos', Boolean(prestamo.elegido), `${lista ? `<ul class="filas">${lista}</ul>` : '<p class="nota">El club no debe nada.</p>'}
    ${paraPonerseAlDia ? `<p class="por-que-no">Para ponerte al día, la caja necesita ${pesos(paraPonerseAlDia)}.</p>` : ''}${pedir}`);
}

const CONFIRMAR = {
  vender: ({ precio, quedaAlVender }) => ({ pregunta: '¿Vendés el club?', detalle: `Cobrás ${pesos(precio)}. Sumando la caja y pagando las deudas, ${quedaAlVender < 0 ? `tenés que poner ${pesos(-quedaAlVender)}` : `a tu plata entran ${pesos(quedaAlVender)}`}. Seguís de entrenador principal ahí, pero el club deja de ser tuyo.`, si: 'Sí, venderlo' }),
  cerrar: ({ pierdeAlCerrar, debeAlCerrar }) => ({ pregunta: '¿Cerrás el club?', detalle: `No cobrás nada${pierdeAlCerrar ? ` y perdés los ${pesos(pierdeAlCerrar)} de la caja` : ''}. ${debeAlCerrar ? `Las deudas (${pesos(debeAlCerrar)}) pasan a ser tuyas. ` : ''}Los socios se van a otros clubes. Te quedás sin trabajo y te van a llegar propuestas.`, si: 'Sí, cerrarlo' }),
};
function venderOCerrar(salir, confirma) {
  if (salir.elegido) return '';
  const final = CONFIRMAR[confirma]?.(salir);
  return seccion('Vender o cerrar', false, final
    ? `<div class="seguro"><p><b>${final.pregunta}</b> ${final.detalle}</p>${dosBotones('Todavía no', final.si, `club:salir:${confirma}`)}</div>`
    : `<div class="dos-caminos"><button class="linea" data-a="confirmar:vender">Vender (${pesos(salir.precio)})</button><button class="linea" data-a="confirmar:cerrar">Cerrar</button></div>`);
}

export function caja(c, s) {
  return `${seVa(c.salir.elegido)}${comoEsta(c)}${movimientos(c, s.abierto === 'anio')}${sueldo(c.sueldo)}${tuPlata(c)}${deudas(c)}${venderOCerrar(c.salir, s.confirma)}
    <p class="nota">Lo que decidas se hace cuando pase la semana. No gasta acciones.</p>`;
}
