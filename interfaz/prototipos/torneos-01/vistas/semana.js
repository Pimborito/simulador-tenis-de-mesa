// "Esta semana": los afiches de los torneos sobre el escritorio y, al tocar uno, su ficha de inscripción.

import { cartelDe } from '../carteles.js';
import { enPesos, maximoDeCategorias } from '../datos.js';
import { limpio, vacio, volver } from './piezas.js';

const SELLO = '<b class="sello">Anotado</b>';

export function afiche(t, { etiqueta = 'div', atributos = '', sello = '' } = {}) {
  const c = cartelDe(t);
  const pie = t.equipo ? (t.equipo.pedido ? 'Pediste el dobles' : '') : t.motivo ? 'Sin categoría' : t.costo?.texto ?? '';
  return `<${etiqueta} class="afiche ${c.clase} ${t.motivo ? 'apagado' : ''}" ${atributos}><span class="papel" style="background-image:url(${c.imagen})">
    <span class="titular">${c.antes ? `<i>${limpio(c.antes)}</i>` : ''}<b>${limpio(c.titulo)}</b>${c.bajada ? `<i class="bajada">${limpio(c.bajada)}</i>` : ''}</span>
    <span class="pie"><span>${limpio(c.cuando)}</span><span>${limpio(pie)}</span></span></span>${sello}</${etiqueta}>`;
}

/** Lo que vas a gastar, como un recibo. */
function recibo(torneos, saldo) {
  const anotados = torneos.filter((t) => t.inscripto);
  if (!anotados.length) return `<aside class="recibo"><p>Todavía no te anotaste a nada.</p><dl><div class="total"><dt>Tenés</dt><dd>${enPesos(saldo)}</dd></div></dl></aside>`;
  const queda = saldo - anotados.reduce((n, t) => n + (t.costo?.valor ?? 0), 0);
  return `<aside class="recibo"><dl>${anotados.map((t) => `<div><dt>${limpio(t.nombre.replace('Torneo TMT en', 'TMT'))}</dt><dd>${limpio(t.costo?.texto ?? '')}</dd></div>`).join('')}
    <div class="total ${queda < 0 ? 'falta' : ''}"><dt>${queda < 0 ? 'Te faltan' : 'Te quedan'}</dt><dd>${enPesos(Math.abs(queda))}</dd></div></dl>${queda < 0 ? '<p class="falta">No te alcanza: si no la juntás, te vas a quedar afuera.</p>' : ''}</aside>`;
}

const cruz = (nombre, marcado, texto, valor = '') => `<label class="cruz"><input type="checkbox" name="${nombre}" ${valor ? `value="${limpio(valor)}"` : ''} ${marcado ? 'checked' : ''}><u aria-hidden="true"></u><span>${texto}</span></label>`;
const aMano = (que, valor) => `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>`;

function categorias(t, borrador) {
  const maximo = maximoDeCategorias(t);
  if (!maximo) return '';
  const ayuda = t.tipo === 'tmt' ? 'Si no marcás, jugás en la tuya. Podés sumar una de más arriba.' : maximo === 1 ? 'Marcá una.' : `Podés jugar hasta ${maximo}.`;
  return `<fieldset><legend>${t.tipo === 'tmt' ? 'División' : 'Categorías'}</legend><p>${ayuda}</p><div class="cruces">${t.categorias.map((c) => cruz('categoria', borrador.categorias.includes(c.clave), limpio(c.texto), c.clave)).join('')}</div></fieldset>`;
}

function dobles({ dobles: d }, borrador) {
  if (!d) return '';
  if (!d.disponible) return `<fieldset><legend>Dobles</legend><p>${limpio(d.motivo)}.</p></fieldset>`;
  const con = d.pareja ? `Con ${limpio(d.pareja.nombre)}` : 'La pareja te la arma el torneo';
  return `<fieldset><legend>Dobles</legend>${cruz('dobles', borrador.dobles, `Jugar también el dobles<small>${limpio(d.categoria.texto)}. ${con}.</small>`)}</fieldset>`;
}

function fichaDelEquipo({ equipo }) {
  return `<h2>Series con tu equipo</h2><dl class="datos-a-mano">${equipo.series.map((s) => aMano('Juegan', s.nombre)).join('')}</dl>
    <p>A los singles te convoca el capitán: no hay que anotarse ni pagar.</p>
    <fieldset><legend>Dobles del equipo</legend><p>${equipo.pedido ? 'Ya se lo pediste. El capitán decide el día de la serie.' : 'Le podés pedir al capitán que te ponga en el dobles. Decide él, el día de la serie.'}</p></fieldset>
    <div class="talon"><button class="${equipo.pedido ? 'borde' : 'oro'}" data-a="pedirDobles:${equipo.pedido ? 'no' : 'si'}">${equipo.pedido ? 'Ya no quiero jugarlo' : 'Pedir el dobles'}</button></div>`;
}

function fichaDeInscripcion(t, { borrador, cambio, saldo, jugador, otroTmt }) {
  const alcanza = (t.costo?.valor ?? 0) <= saldo;
  const accion = t.inscripto
    ? `${cambio ? '<button class="oro" data-a="anotar">Guardar cambios</button>' : ''}<button class="borde" data-a="borrar">Borrarme</button>`
    : '<button class="oro" data-a="anotar">Anotarme</button>';
  return `<h2>Ficha de inscripción</h2>
    <dl class="datos-a-mano">${aMano('Torneo', t.nombre)}${aMano('Jugador', jugador)}${aMano('Día', t.dia)}${t.sedes ? aMano('Sedes', t.detalle) : ''}${t.division ? aMano('División', t.division.texto) : ''}</dl>
    ${t.detalle && !t.sedes ? `<p>${limpio(t.detalle)}.</p>` : ''}
    ${t.motivo ? `<p class="aviso">${limpio(t.motivo)}</p>` : `${categorias(t, borrador)}${dobles(t, borrador)}
    ${otroTmt && !t.inscripto ? `<p class="aviso">El TMT es uno por fin de semana: si te anotás acá, dejás el de ${limpio(otroTmt.nombre.replace('Torneo TMT en ', ''))}.</p>` : ''}
    ${!alcanza && !t.inscripto ? '<p class="aviso">Hoy no te alcanza la plata. Te podés anotar igual, pero si no la juntás antes de cerrar la semana no jugás.</p>' : ''}
    <div class="talon">${t.costo ? `<p><small>Inscripción</small><b>${limpio(t.costo.texto)}</b></p>` : ''}${accion}</div>`}`;
}

export function vistaDeLaSemana(d) {
  if (!d.torneos.length) return `<div class="lista escritorio">${vacio('Esta semana no hay torneos', 'Buen momento para entrenar o descansar. En "De afuera" está lo que se viene de los WTT.')}</div>`;
  if (!d.enDetalle) {
    const afiches = d.torneos.map((t) => afiche(t, { etiqueta: 'button', atributos: `data-a="elegir:${limpio(t.clave)}" aria-label="${limpio(t.nombre)}${t.inscripto ? ', anotado' : ''}"`, sello: t.inscripto ? SELLO : '' }));
    return `<div class="lista escritorio"><div class="afiches" style="--cuantos:${Math.min(5, Math.max(4, afiches.length))}">${afiches.join('')}</div>${recibo(d.torneos, d.saldo)}</div>`;
  }
  const t = d.torneos.find((x) => x.clave === d.elegido) ?? d.torneos[0];
  const otroTmt = t.tipo === 'tmt' ? d.torneos.find((x) => x.tipo === 'tmt' && x.inscripto && x.clave !== t.clave) : null;
  return `<article class="detalle inscripcion" tabindex="-1">${volver('Todos los afiches')}
    ${afiche(t, { sello: t.inscripto ? SELLO.replace('sello', `sello ${d.recienAnotado ? 'cae' : ''}`) : '' })}
    <div class="ficha">${t.equipo ? fichaDelEquipo(t) : fichaDeInscripcion(t, { ...d, otroTmt })}</div></article>`;
}
