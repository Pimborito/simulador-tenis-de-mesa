// "Esta semana": los torneos para anotarse, con sus categorías, los dobles y lo que cuestan.

import { aficheDe, enPesos, maximoDeCategorias, plural } from '../datos.js';
import { dosColumnas, icono, limpio, portada, vacio, volver } from './piezas.js';

const SELLO = '<b class="sello">Anotado</b>';

function renglon(t, elegido) {
  const estado = t.inscripto ? `<span class="anotado">${icono('bien')}Anotado</span>`
    : t.equipo ? `<span>${t.equipo.pedido ? 'Pediste el dobles' : 'Vas con el equipo'}</span>`
      : t.motivo ? '<span>Sin categoría</span>' : `<span class="precio">${limpio(t.costo?.texto ?? '')}</span>`;
  return `<button class="renglon ${t.motivo ? 'apagado' : ''}" data-a="elegir:${limpio(t.clave)}" aria-current="${t.clave === elegido}">
    <img src="${aficheDe(t.tipo)}" alt=""><span class="que"><b>${limpio(t.nombre)}</b><small>${limpio(t.dia)}</small></span>${estado}</button>`;
}

function cuentaDeLaSemana(torneos, saldo) {
  const anotados = torneos.filter((t) => t.inscripto);
  if (!anotados.length) return `<p class="cuenta">Tenés <b>${enPesos(saldo)}</b>. Todavía no te anotaste a nada.</p>`;
  const total = anotados.reduce((n, t) => n + (t.costo?.valor ?? 0), 0);
  const falta = total > saldo;
  return `<p class="cuenta ${falta ? 'falta' : ''}">${plural(anotados.length, 'torneo', 'torneos')} por <b>${total ? enPesos(total) : 'nada'}</b>. ${falta ? `Tenés ${enPesos(saldo)}: no te alcanza y te vas a quedar afuera.` : `Te quedan <b>${enPesos(saldo - total)}</b>.`}</p>`;
}

function categorias(t, borrador) {
  const maximo = maximoDeCategorias(t);
  if (!maximo) return t.division ? `<p class="dato">Jugás en tu división: <b>${limpio(t.division.texto)}</b>.</p>` : '';
  const ayuda = t.tipo === 'tmt' ? 'Si no elegís, jugás en la tuya. Podés sumar una de más arriba.' : maximo === 1 ? 'Elegí una.' : `Podés jugar hasta ${maximo}.`;
  return `<fieldset><legend>${t.tipo === 'tmt' ? 'División' : 'Categorías'}</legend><p>${ayuda}</p><div class="fichas">${t.categorias.map((c) => `
    <label><input type="checkbox" name="categoria" value="${limpio(c.clave)}" ${borrador.categorias.includes(c.clave) ? 'checked' : ''}><span>${limpio(c.texto)}</span></label>`).join('')}</div></fieldset>`;
}

function dobles({ dobles: d }, borrador) {
  if (!d) return '';
  if (!d.disponible) return `<fieldset><legend>Dobles</legend><p>${limpio(d.motivo)}.</p></fieldset>`;
  const con = d.pareja ? `Con ${limpio(d.pareja.nombre)}` : 'La pareja te la arma el torneo';
  return `<fieldset><legend>Dobles</legend><label class="llave"><input type="checkbox" name="dobles" ${borrador.dobles ? 'checked' : ''}><span><b>Jugar también el dobles</b><small>${limpio(d.categoria.texto)}. ${con}.</small></span></label></fieldset>`;
}

function detalleDelEquipo({ equipo, nombre }) {
  return `${volver('Esta semana')}${portada(aficheDe('equipo'))}<h2>${limpio(nombre)}</h2>
    <p>Esta semana tu equipo juega ${equipo.series.map((s) => limpio(s.nombre)).join(' y ')}. A los singles te convoca el capitán; no hay que anotarse ni pagar.</p>
    <fieldset><legend>Dobles del equipo</legend><p>${equipo.pedido ? 'Ya se lo pediste. El capitán decide el día de la serie.' : 'Le podés pedir al capitán que te ponga en el dobles. Decide él, el día de la serie.'}</p></fieldset>
    <div class="acciones"><button class="${equipo.pedido ? 'borde' : 'principal'}" data-a="pedirDobles:${equipo.pedido ? 'no' : 'si'}">${equipo.pedido ? 'Ya no quiero jugarlo' : 'Pedir el dobles'}</button></div>`;
}

function detalle(t, { borrador, cambio, saldo, otroTmt }) {
  if (t.equipo) return detalleDelEquipo(t);
  const alcanza = (t.costo?.valor ?? 0) <= saldo;
  const accion = t.inscripto
    ? `${cambio ? '<button class="principal" data-a="anotar">Guardar cambios</button>' : ''}<button class="borde" data-a="borrar">Borrarme</button>`
    : '<button class="principal" data-a="anotar">Anotarme</button>';
  return `${volver('Esta semana')}${portada(aficheDe(t.tipo), t.inscripto ? SELLO : '')}<h2>${limpio(t.nombre)}</h2>
    <p class="datos"><span>${icono('calendario')}${limpio(t.dia)}</span>${t.costo ? `<span>${icono('plata')}${limpio(t.costo.texto)}</span>` : ''}</p>
    ${t.detalle ? `<p>${limpio(t.detalle)}.</p>` : ''}
    ${t.motivo ? `<p class="aviso">${limpio(t.motivo)}</p>` : `${categorias(t, borrador)}${dobles(t, borrador)}
    ${otroTmt && !t.inscripto ? `<p class="aviso">El TMT es uno por fin de semana: si te anotás acá, dejás el de ${limpio(otroTmt.nombre.replace('Torneo TMT en ', ''))}.</p>` : ''}
    ${!alcanza && !t.inscripto ? '<p class="aviso">Hoy no te alcanza la plata. Te podés anotar igual, pero si no la juntás antes de cerrar la semana no jugás.</p>' : ''}
    <div class="acciones">${accion}</div>`}`;
}

export function vistaDeLaSemana(d) {
  if (!d.torneos.length) return `<div class="lista ancha">${portada(aficheDe('tmt'))}${vacio('Esta semana no hay torneos', 'Buen momento para entrenar o descansar. En "De afuera" está lo que se viene de los WTT.')}</div>`;
  const t = d.torneos.find((x) => x.clave === d.elegido) ?? d.torneos[0];
  const otroTmt = t.tipo === 'tmt' ? d.torneos.find((x) => x.tipo === 'tmt' && x.inscripto && x.clave !== t.clave) : null;
  return dosColumnas(`${d.torneos.map((x) => renglon(x, t.clave)).join('')}${cuentaDeLaSemana(d.torneos, d.saldo)}`, detalle(t, { ...d, otroTmt }));
}
