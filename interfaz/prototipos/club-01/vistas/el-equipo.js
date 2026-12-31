// La pestaña «El equipo»: el personal del club propio (lo paga la caja y se hace al pasar la semana) y su equipo (lo paga él, en el momento). Solo arma el HTML.

import { aMano, datosAMano, dosBotones, limpio } from '../../comun/objetos/piezas.js';
import { plata as pesos } from '../../lata-01/datos.js'; // con el signo pegado al número
import { plural } from '../../perfil-01/datos.js';
import { anotado, seVa } from './caja.js';
import { alcanza } from './equipo.js';

/** Alguien del equipo: quién es y, al lado, lo que se puede hacer; abajo, lo que se esté confirmando. */
const persona = ({ foto, nombre, marcado = false, lineas, boton = '', abajo = '' }) => `<li class="del-equipo">${foto ? `<img class="carita" src="${foto}" alt="" decoding="sync">` : ''}<p><b>${limpio(nombre)}</b>${anotado(marcado)}${lineas.filter(Boolean).join('')}</p>${boton}${abajo}</li>`;
const dato = (texto, clase) => `<small${clase ? ` class="${clase}"` : ''}>${texto}</small>`;
const boton = (accion, texto, clase = 'linea') => `<button class="${clase}" data-a="${accion}">${texto}</button>`;
const seguro = (pregunta, detalle, no, si, accion) => `<div class="seguro"><p><b>${pregunta}</b> ${detalle}</p>${dosBotones(no, si, accion)}</div>`;

function profe(p, confirma) {
  const lineas = [dato(`Nivel ${p.nivel} · ${p.esVos ? 'sos vos, el dueño' : `${pesos(p.sueldo)} por semana`}`), p.sePaga === false && dato('Con lo que entra no se llega a su sueldo', 'ojo'), p.seVa && dato('Se va cuando pase la semana', 'ojo')];
  const final = confirma === `despedir:${p.id}`;
  return persona({
    ...p, marcado: p.seVa, lineas,
    boton: p.esVos || final ? '' : p.seVa ? boton(`club:quedarse:${p.id}`, 'Que se quede') : boton(`confirmar:despedir:${p.id}`, 'Despedir'),
    abajo: final ? seguro(`¿Despedís a ${limpio(p.nombre)}?`, `Cuesta ${pesos(p.cuestaDespedirlo)} (4 semanas de sueldo) y sus alumnos pasan a otros profes.`, 'Todavía no', 'Sí, despedirlo', `club:despedir:${p.id}`) : '',
  });
}

function contratar(c, elegido) {
  const pedidos = c.pedidos.map((p, i) => persona({ nombre: `Un profe de nivel ${p.nivel}`, marcado: true, lineas: [dato(`Unos ${pesos(p.sueldo)} por semana · llega cuando pase la semana`)], boton: boton(`club:nocontratar:${i}`, 'No contratarlo') })).join('');
  const lista = pedidos ? `<ul class="el-equipo">${pedidos}</ul>` : '';
  if (c.lugares <= 0) return `${lista}<p class="nota">El club no puede tener más profes: con estas mesas, hasta ${c.maximo}.${c.profes.some((p) => p.seVa) ? ' El lugar del que se va queda libre la semana que viene.' : ''}</p>`;
  const nivel = elegido ?? c.deNivel; const i = c.niveles.findIndex((o) => o.nivel === nivel);
  const paso = (j, signo, nombre) => `<button data-a="nivel:${c.niveles[j]?.nivel ?? ''}" aria-label="${nombre}" ${c.niveles[j] ? '' : 'disabled'}>${signo}</button>`;
  return `${lista}<p class="que-elijo">Contratar un profe</p><div class="paso-a-paso">${paso(i - 1, '−', 'Pedir menos nivel')}<p><b>Nivel ${nivel}</b><small>unos ${pesos(c.niveles[i].sueldo)} por semana</small></p>${paso(i + 1, '+', 'Pedir más nivel')}</div>
    <button class="tinta ancho" data-a="club:contratar:${nivel}">Contratarlo</button><p class="nota">El que llega puede salir unos puntos arriba o abajo.</p>`;
}

const puesto = (p) => persona({
  nombre: p.nombre, marcado: p.anotado,
  lineas: [dato(`${limpio(p.hace)}.`), dato(`${pesos(p.sueldo)} por semana`), p.anotado && dato(p.tiene ? 'Entra cuando pase la semana' : 'Se va cuando pase la semana', 'ojo')],
  boton: boton(`club:puesto:${p.clave}`, p.anotado ? (p.tiene ? 'No contratarlo' : 'Que se quede') : (p.tiene ? 'Despedir' : 'Contratar')),
});

function tiempo(acciones) {
  if (!acciones) return '';
  return acciones.noEntran ? `<p class="por-que-no">Esta semana no te entra todo: ${plural(acciones.noEntran, 'cosa queda', 'cosas quedan')} sin hacer.</p>`
    : `<p class="nota">Contratar o despedir un profe gasta una acción: te quedan ${acciones.quedan}.</p>`;
}

function personal(c, { confirma, nivelDeProfe }) {
  const cuenta = c.alcanza ? `<p class="nota">Con lo que entra se paga a todos: sobran ${pesos(c.sobra)} por semana.</p>` : `<p class="por-que-no">Lo que entra no alcanza: faltan ${pesos(-c.sobra)} por semana.</p>`;
  return `<h2>El personal del club</h2><p class="nota">Lo paga la caja del club y se hace cuando pasa la semana.</p>${cuenta}
    <h3>Profes</h3>${tiempo(c.acciones)}<ul class="el-equipo">${c.profes.map((p) => profe(p, confirma)).join('')}</ul>${contratar(c, nivelDeProfe)}
    <h3>Otros puestos</h3><ul class="el-equipo">${c.puestos.map(puesto).join('')}</ul>`;
}

function deLosMios(g, confirma) {
  const final = confirma === `dejar:${g.clave}`;
  return persona({
    nombre: g.nombre,
    lineas: [dato(`${limpio(g.efecto)}.`), dato(`${pesos(g.sueldo)} por semana`), g.contratado ? dato(g.desde ? `Trabaja con vos desde ${limpio(g.desde)}` : 'Trabaja con vos', 'suyo') : !g.puede && dato(`${limpio(g.motivo)}.`, 'ojo')],
    boton: final ? '' : g.contratado ? boton(`confirmar:dejar:${g.clave}`, 'Dejarlo') : `<button class="tinta" data-a="equipoPropio:${g.clave}:si" ${g.puede ? '' : 'disabled'}>Contratar</button>`,
    abajo: final ? seguro(`¿Dejás a tu ${limpio(g.nombre.toLowerCase())}?`, 'Deja de trabajar para vos ahora mismo.', 'Sigue conmigo', 'Sí, lo dejo', `equipoPropio:${g.clave}:no`) : '',
  });
}

function mio(m, confirma) {
  return `<h2>Mi equipo</h2><p class="nota">Trabajan para vos, en el club que estés. Lo pagás vos y se contrata o se deja en el momento.</p>
    ${m.pago ? datosAMano(aMano('Pago por semana', pesos(m.pago)), aMano('Me alcanza para', alcanza(m.alcanza))) : ''}<ul class="el-equipo">${m.gente.map((g) => deLosMios(g, confirma)).join('')}</ul>`;
}

export function elEquipo(d, s) {
  return `${d.personal ? seVa(s.datos.caja.salir.elegido) + personal(d.personal, s) : ''}${d.mio ? mio(d.mio, s.confirma) : ''}`;
}
