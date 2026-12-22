// "De afuera": los WTT y los Grand Smash de las próximas 12 semanas, con el viaje, el costo y las chances de entrar.

import { conAlias, escalonDe, lugarDe, mejorEntrada } from '../datos.js';
import { imagenDelTorneo } from '../carteles.js';
import { dosColumnas, icono, limpio, portada, vacio, volver } from './piezas.js';

const chances = (entrada) => `<i class="chances e${escalonDe(entrada)}" aria-hidden="true">${'<u></u>'.repeat(4)}</i>`;

function renglon(t, elegido) {
  const entrada = mejorEntrada(t);
  return `<button class="renglon" data-a="elegir:${limpio(t.id)}" aria-current="${t.id === elegido}">
    <span class="fecha ${t.estaSemana ? 'hoy' : ''}">${limpio(t.cuando.corto.split(' · ')[0])}<small>${limpio(t.cuando.corto.split(' · ')[1])}</small></span>
    <span class="que"><b>${limpio(t.nombre)}</b><small>${limpio(lugarDe(t))}</small></span>${t.anotado ? `<span class="anotado">${icono('bien')}Anotado</span>` : entrada ? chances(entrada) : ''}</button>`;
}

function detalle(t, { sePierde }) {
  return `${volver('De afuera')}${portada(imagenDelTorneo({ tipo: 'afuera' }), t.anotado ? '<b class="sello">Anotado</b>' : '')}<h2>${limpio(t.nombre)}</h2>
    <p class="datos"><span>${icono('calendario')}${limpio(t.cuando.texto)}</span><span>${icono('avion')}${limpio(lugarDe(t))}</span></p>
    <table><caption>Tus chances de entrar</caption>${t.categorias.map((c) => `<tr><th scope="row">${limpio(c.nombre)}<small>${c.puestoMundial ? `Puesto mundial ${c.puestoMundial}` : 'Sin ranking mundial'}</small></th><td>${chances(c.entrada)}${limpio(c.entrada.texto)}</td></tr>`).join('')}</table>
    <p class="dato">${t.pagaLaFederacion ? 'El viaje lo paga la federación.' : t.costo.valor ? `El viaje cuesta <b>${limpio(t.costo.texto)}</b> y se paga solo si entrás.` : 'No tenés que pagar el viaje: seguís en la misma ciudad.'}</p>
    ${!t.alcanza && !t.estaSemana && !t.pagaLaFederacion ? '<p class="aviso">Hoy no te alcanza la plata para este viaje.</p>' : ''}
    ${t.estaSemana && sePierde.length ? `<p class="aviso">Si entrás, esta semana te perdés: ${limpio(sePierde.map((x) => conAlias(x.nombre ?? x)).join(', '))}.</p>` : ''}
    ${t.anotado ? '<div class="acciones"><button class="borde" data-a="afuera:no">Borrarme</button></div>'
    : t.puedeAnotarse ? '<div class="acciones"><button class="principal" data-a="afuera:si">Anotarme</button></div>' : `<p class="aviso">${limpio(t.motivo)}.</p>`}`;
}

export function vistaDeAfuera(d) {
  const { torneos, disponible, motivo } = d.afuera;
  if (!torneos.length) return `<div class="lista ancha">${vacio('No hay torneos de afuera a la vista', limpio(motivo ?? 'En las próximas 12 semanas no hay ninguno para tu edad.'))}</div>`;
  const t = torneos.find((x) => x.id === d.elegido) ?? torneos[0];
  return dosColumnas(`${disponible ? '' : `<p class="aviso">${limpio(motivo)}.</p>`}${torneos.map((x) => renglon(x, t.id)).join('')}`, detalle(t, d.afuera));
}
