// La camiseta: el club, el profe con lo que dice esta semana, las clases particulares, cómo entrena y el pase.

import { tieneDisenio } from '../../comun/escudo.js';
import { CENTRO } from '../../comun/europa/equipos.js';
import { imagen } from '../imagenes.js';
import { comoEntreno } from './entreno.js';
import { equipoPersonal } from './equipo.js';
import { clubDeAca, miContrato } from './europa.js';
import { pase, paseAbierto } from './pase.js';
import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';

const modelo = (id) => (tieneDisenio(id) ? id : 'neutra'); const deLaRopa = (id, forma = '') => imagen(`camisetas/${modelo(id)}${forma}`);
const parada = matchMedia('(max-aspect-ratio: 1/1)'); // el mismo corte de placard.css
const YA_EN_LA_FOTO = 'tmr'; // la foto del placard trae las cosas de Berazategui
export const fotosDelClub = ({ clubId: id, prenda }) => [prenda ?? deLaRopa(id), ...(id === YA_EN_LA_FOTO ? [] : [deLaRopa(id, parada.matches ? '-celular' : '-pc')])];
/** La camiseta de un club que no es del catálogo: la suya, pintada, con su escudo puesto encima. En la foto del placard va sobre la lisa, que pone la sombra. */
const parche = (d, donde) => (tieneDisenio(d.clubId) || !d.escudo ? '' : `<span class="parche ${donde}">${d.escudo}</span>`);
const camiseta = (d) => `<div class="objeto camiseta-grande"><img src="${d.prenda ?? deLaRopa(d.clubId)}" alt="">${parche(d, 'pecho')}</div>`;

/** Lo que cambia con el club en la foto del placard: la camiseta colgada y, en la PC, el escudo del bolso. */
export const cosasDelClub = (d) => (d.clubId === YA_EN_LA_FOTO ? '' : `<div class="del-club"><picture><source media="(max-aspect-ratio: 1/1)" srcset="${deLaRopa(d.clubId, '-celular')}"><img src="${deLaRopa(d.clubId, '-pc')}" alt=""></picture>${d.prenda ? `<img class="prenda" src="${d.prenda}" alt="">` : ''}</div>${parche(d, 'colgada')}${parche(d, 'bolso')}`);

function profe(p) {
  if (p.sinProfe) return `<p class="nota">${limpio(p.sinProfe)}</p>`;
  return `${datosAMano(aMano('Nombre', p.nombre), aMano('Su fuerte', p.especialidad), aMano('Carácter', p.caracter), aMano('Con vos', p.relacionTexto))}
    ${p.consejo ? `<blockquote><b>${limpio(p.consejo.titulo)}</b>${limpio(p.consejo.texto)}</blockquote>` : ''}`;
}

function clases({ pedirClases, dejarClases }) {
  if (dejarClases?.disponible) return '<p class="nota">Tomás clases particulares con tu profe.</p><div class="botones"><button class="linea" data-a="dejarClases">Dejar las clases</button></div>';
  return pedirClases?.disponible ? '<div class="botones"><button class="tinta" data-a="pedirClases">Pedirle clases particulares</button></div>' : `<p class="nota">${limpio(pedirClases?.motivo)}.</p>`;
}

/** Viviendo en Europa: el contrato con el equipo de allá, el cuerpo técnico y el club que lo espera acá. */
const enEuropa = (d, estado) => `${miContrato(d.europa, estado.confirma)}<h3>Cuerpo técnico</h3>${profe({ ...d.profe, nombre: CENTRO })}${equipoPersonal(d.equipo, estado)}${comoEntreno(d)}${clubDeAca(d.deAca)}`;
function enSuClub(d, estado) {
  const partes = [`<h3>Mi profe</h3>${profe(d.profe)}<h3>Clases particulares</h3>${clases(d)}`, equipoPersonal(d.equipo, estado), comoEntreno(d)]; const elPase = pase(d, estado);
  return (paseAbierto(d) ? [elPase, ...partes] : [...partes, elPase]).join('');
}

export const vistaDeLaCamiseta = (d, estado) => deCerca(camiseta(d), `<header>${d.escudo}<h2>${limpio(d.club)}</h2></header>${d.europa ? enEuropa(d, estado) : enSuClub(d, estado)}`, 'club');
