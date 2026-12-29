// "De afuera": los WTT y los Grand Smash de las próximas 12 semanas. Cada uno es un pasaje; de cerca, al lado va el control con las chances de entrar.

import { CHANCES, destinoDe, escalonDe, lugarDeAfuera, mejorEntrada, viajeDe } from '../datos.js';
import { imagen } from '../imagenes.js';
import { aMano, datosAMano, deCerca, limpio, sello, vacio } from './piezas.js';

/** Cuántos viajes paga la beca por año: falta que lo mande el motor (solo llega cuántos quedan). */
const VIAJES = 4;
const chance = (entrada) => `<span class="tinta e${escalonDe(entrada)}">${CHANCES[entrada.clave]}</span>`;
/** "WTT Contender (Europa)" o "WTT Youth Contender Río de Janeiro": el destino ya está en grande. */
const nombreSinDestino = ({ nombre, lugar }) => nombre.replace(/ \(.*\)$/, '').replace(` ${lugar.ciudad}`, '');

function pasaje(t, { etiqueta = 'div', atributos = '', clase = '', encima = '' } = {}) {
  const entrada = mejorEntrada(t);
  const [semana, mes] = t.cuando.corto.split(' · ');
  return `<${etiqueta} class="pasaje ${clase} ${t.estaSemana ? 'hoy' : ''}" ${atributos}>
    <span class="mapa" style="background-image:url(${imagen(`destino-${destinoDe(t)}`)})"></span>
    <span class="cuerpo"><small>${limpio(nombreSinDestino(t))}</small><b>${limpio(lugarDeAfuera(t))}</b><small>${limpio(t.lugar.ciudad ? t.lugar.pais : 'Sede a confirmar')}</small>
      <span class="campo"><small>Viaje</small>${limpio(viajeDe(t))}</span></span>
    <span class="colilla"><b>${limpio(semana)}</b><small>${t.estaSemana ? 'Esta semana' : limpio(mes)}</small>${entrada ? chance(entrada) : ''}</span>${encima}</${etiqueta}>`;
}

function control(t, { sePierde, torneos }) {
  const deja = t.anotado || !t.puedeAnotarse ? null : torneos.find((x) => x.anotado); // es uno por semana
  return `<h2>Control de entrada</h2>
    ${datosAMano(aMano('Torneo', t.nombre), aMano('Fecha', t.cuando.texto))}
    <h3>Tus chances</h3>
    <ul class="chances">${t.categorias.map((c) => `<li><span><b>${limpio(c.nombre)}</b><small>${c.puestoMundial ? `Puesto mundial ${c.puestoMundial}` : 'Sin ranking mundial'}</small></span>${chance(c.entrada)}</li>`).join('')}</ul>
    ${!t.alcanza && !t.estaSemana && !t.pagaLaFederacion ? '<p class="aviso">Hoy no te alcanza la plata para este viaje.</p>' : ''}
    ${t.estaSemana && sePierde.length ? `<p class="aviso">Si entrás, esta semana te perdés: ${limpio(sePierde.map((x) => x.nombre ?? x).join(', '))}.</p>` : ''}
    ${deja ? `<p class="aviso">Se viaja a uno por semana: si te anotás acá, dejás el de ${limpio(lugarDeAfuera(deja))}.</p>` : ''}
    ${!t.anotado && !t.puedeAnotarse ? `<p class="aviso">${limpio(t.motivo)}.</p>` : ''}
    <div class="talon"><p><small>${t.pagaLaFederacion ? 'Lo paga la federación' : t.pagaLaBeca ? 'Si entrás, el viaje' : t.costo.valor ? 'El viaje, solo si entrás' : 'Seguís en la misma ciudad'}</small><b>${limpio(viajeDe(t))}</b></p>
      ${t.anotado ? '<button class="borde" data-a="afuera:no">Borrarme</button>' : t.puedeAnotarse ? '<button class="oro" data-a="afuera:si">Anotarme</button>' : ''}</div>`;
}

/** Un torneo de afuera de cerca: el pasaje y su control. También se abre desde "Esta semana". */
export const deAfueraDeCerca = (volverA, t, { afuera, recien }) => deCerca(volverA, pasaje(t, { clase: 'pieza', encima: t.anotado ? sello(recien) : '' }), control(t, afuera));

/** La beca de proyección: por qué la ganó, un cupón por cada viaje del año (el usado, marcado) y cuánto dura. */
function credencial({ motivo, viajes = VIAJES, viajesQueQuedan, fueraDeAmericaQueQuedan, semanasQueQuedan }) {
  const cupones = Array.from({ length: viajes }, (_, i) => (i < viajes - viajesQueQuedan ? '<li class="usado">Usado</li>' : '<li>Viaje</li>')).join('');
  const lejos = !viajesQueQuedan ? 'Ya usaste los viajes de este año.' : fueraDeAmericaQueQuedan ? `${fueraDeAmericaQueQuedan} puede ser fuera de América.` : 'Los que quedan, solo en América.';
  return `<section class="credencial" aria-label="Beca de proyección">
    <header><b>Beca de proyección</b><small>${semanasQueQuedan === 1 ? 'Dura 1 semana más' : `Dura ${semanasQueQuedan} semanas más`}</small></header>
    <p>La ganaste por ${limpio(motivo)}.</p>
    <ul>${cupones}</ul>
    <p class="queda"><b>${viajesQueQuedan === 1 ? 'Te queda 1 viaje' : `Te quedan ${viajesQueQuedan} viajes`}.</b> ${lejos}</p></section>`;
}

export function vistaDeAfuera(d) {
  const { torneos, disponible, motivo, beca } = d.afuera;
  if (!torneos.length) return `<div class="lista escritorio">${beca ? credencial(beca) : ''}${vacio('No hay torneos de afuera a la vista', limpio(motivo ?? 'En las próximas 12 semanas no hay ninguno para tu edad.'))}</div>`;
  if (!d.enDetalle) {
    return `<div class="lista escritorio">${beca ? credencial(beca) : ''}${disponible ? '' : `<p class="aviso">${limpio(motivo)}.</p>`}<div class="pasajes">${torneos.map((t) => pasaje(t, { etiqueta: 'button', atributos: `data-a="elegir:${limpio(t.id)}"`, encima: t.anotado ? sello() : '' })).join('')}</div></div>`;
  }
  return deAfueraDeCerca('Todos los pasajes', torneos.find((x) => x.id === d.elegido) ?? torneos[0], d);
}
