// La repisa del living: un cuadro para cada uno, cada cosa un botón, y la casa en un papel aparte, clavado en la pared. Dónde va cada cosa está en `estilos/repisa.css`.

import { limpio } from '../../comun/objetos/piezas.js';
import { ADORNOS, CHINCHE, cuadro, ecografia, retrato } from './cuadro.js';

const cosa = (accion, clase, contenido, nombre) => `<button class="apoyado ${clase}" data-a="abrir:${accion}" aria-label="${limpio(nombre)}">${contenido}</button>`;
const persona = (p, clase) => cosa(p.quien, clase, retrato(p), `${p.nombre}: ${p.estado}`);
const adorno = (cual) => `<img class="adorno ${cual}" src="${ADORNOS[cual]}" alt="">`;
const repisa = (cual, contenido) => `<div class="fila ${cual}">${contenido}</div>`;

/** El papel de la casa, el mismo en la pared y de cerca. */
export const notaDeLaCasa = (contenido) => `<span class="nota-clavada"><strong>La casa</strong>${contenido}<img class="chinche" src="${CHINCHE}" alt=""></span>`;

const casaEnLaPared = ({ pendientes, entran, vivienda }) => cosa('casa', 'la-casa',
  notaDeLaCasa(`${pendientes.length ? pendientes.map((p) => `<em>${p}</em>`).join('') : `<span>${entran}. Todo en orden.</span>`}<small>${limpio(vivienda)}</small>`), 'La casa');

/** Arriba, la pareja y al lado el que está en camino (o un adorno); abajo, los hijos. */
export const vistaDeLaRepisa = ({ hayFamilia, pareja, hijos, embarazo, casa }) => (hayFamilia
  ? `<div class="la-repisa" data-hijos="${hijos.length}">
    ${repisa('de-arriba', `${pareja ? persona(pareja, 'la-pareja') : ''}${embarazo ? cosa('embarazo', 'la-eco', ecografia(), 'Un hijo en camino') : adorno('trofeo')}`)}
    ${repisa('de-abajo', hijos.length ? hijos.map((h) => persona(h, 'un-hijo')).join('') : adorno('planta'))}
    ${casaEnLaPared(casa)}
  </div>`
  : `<div class="la-repisa">${repisa('de-arriba', `<span class="sin-fotos">${cuadro('pareja', '', 'Acá van a ir las fotos de tu familia')}</span>`)}${repisa('de-abajo', adorno('planta'))}</div>`);
