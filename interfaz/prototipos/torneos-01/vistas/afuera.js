// "De afuera": los WTT y los Grand Smash de las próximas 12 semanas. Cada uno es un pasaje; de cerca, al lado va el control con las chances de entrar.

import { CHANCES, destinoDe, escalonDe, mejorEntrada } from '../datos.js';
import { conAlias } from '../../comun/escudo.js';
import { aMano, datosAMano, deCerca, limpio, sello, vacio } from './piezas.js';

const chance = (entrada) => `<span class="tinta e${escalonDe(entrada)}">${CHANCES[entrada.clave]}</span>`;
/** "WTT Contender (Europa)" o "WTT Youth Contender Río de Janeiro": el destino ya está en grande. */
const nombreSinDestino = ({ nombre, lugar }) => nombre.replace(/ \(.*\)$/, '').replace(` ${lugar.ciudad}`, '');
const viaje = (t) => (t.pagaLaFederacion ? 'Pago' : t.costo.valor ? t.costo.texto : 'Sin viaje');

function pasaje(t, { etiqueta = 'div', atributos = '', clase = '', encima = '' } = {}) {
  const entrada = mejorEntrada(t);
  const [semana, mes] = t.cuando.corto.split(' · ');
  return `<${etiqueta} class="pasaje ${clase} ${t.estaSemana ? 'hoy' : ''}" ${atributos}>
    <span class="mapa" style="background-image:url(imagenes/destino-${destinoDe(t)}.webp)"></span>
    <span class="cuerpo"><small>${limpio(nombreSinDestino(t))}</small><b>${limpio(t.lugar.ciudad ?? t.lugar.continente)}</b><small>${limpio(t.lugar.ciudad ? t.lugar.pais : 'Sede a confirmar')}</small>
      <span class="campo"><small>Viaje</small>${limpio(viaje(t))}</span></span>
    <span class="colilla"><b>${limpio(semana)}</b><small>${t.estaSemana ? 'Esta semana' : limpio(mes)}</small>${entrada ? chance(entrada) : ''}</span>${encima}</${etiqueta}>`;
}

function control(t, { sePierde }) {
  return `<h2>Control de entrada</h2>
    ${datosAMano(aMano('Torneo', t.nombre), aMano('Fecha', t.cuando.texto))}
    <h3>Tus chances</h3>
    <ul class="chances">${t.categorias.map((c) => `<li><span><b>${limpio(c.nombre)}</b><small>${c.puestoMundial ? `Puesto mundial ${c.puestoMundial}` : 'Sin ranking mundial'}</small></span>${chance(c.entrada)}</li>`).join('')}</ul>
    ${!t.alcanza && !t.estaSemana && !t.pagaLaFederacion ? '<p class="aviso">Hoy no te alcanza la plata para este viaje.</p>' : ''}
    ${t.estaSemana && sePierde.length ? `<p class="aviso">Si entrás, esta semana te perdés: ${limpio(sePierde.map((x) => conAlias(x.nombre ?? x)).join(', '))}.</p>` : ''}
    ${!t.anotado && !t.puedeAnotarse ? `<p class="aviso">${limpio(t.motivo)}.</p>` : ''}
    <div class="talon"><p><small>${t.pagaLaFederacion ? 'Lo paga la federación' : t.costo.valor ? 'El viaje, solo si entrás' : 'Seguís en la misma ciudad'}</small><b>${limpio(viaje(t))}</b></p>
      ${t.anotado ? '<button class="borde" data-a="afuera:no">Borrarme</button>' : t.puedeAnotarse ? '<button class="oro" data-a="afuera:si">Anotarme</button>' : ''}</div>`;
}

export function vistaDeAfuera(d) {
  const { torneos, disponible, motivo } = d.afuera;
  if (!torneos.length) return `<div class="lista escritorio">${vacio('No hay torneos de afuera a la vista', limpio(motivo ?? 'En las próximas 12 semanas no hay ninguno para tu edad.'))}</div>`;
  if (!d.enDetalle) {
    return `<div class="lista escritorio">${disponible ? '' : `<p class="aviso">${limpio(motivo)}.</p>`}<div class="pasajes">${torneos.map((t) => pasaje(t, { etiqueta: 'button', atributos: `data-a="elegir:${limpio(t.id)}"`, encima: t.anotado ? sello() : '' })).join('')}</div></div>`;
  }
  const t = torneos.find((x) => x.id === d.elegido) ?? torneos[0];
  return deCerca('Todos los pasajes', pasaje(t, { clase: 'pieza', encima: t.anotado ? sello(d.recien) : '' }), control(t, d.afuera));
}
