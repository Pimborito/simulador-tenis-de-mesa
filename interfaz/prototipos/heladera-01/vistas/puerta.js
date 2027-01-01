// La puerta de la heladera: lo que hay pegado, cada cosa un botón. Dónde va cada una está en `estilos/puerta.css`.

import { limpio } from '../../comun/objetos/piezas.js';
import { ecografia, iman, tarjeta } from './foto.js';

const pegado = (accion, clase, contenido, nombre) => `<button class="pegado ${clase}" data-a="abrir:${accion}" aria-label="${limpio(nombre)}">${contenido}</button>`;
const persona = (p, clase) => pegado(p.quien, clase, tarjeta(p), `${p.nombre}: ${p.estado}`);

const nota = ({ pendientes, entran, vivienda }) => pegado('casa', `nota-de-la-casa ${pendientes.length ? 'con-aviso' : ''}`,
  `<span class="anotacion"><strong>La casa</strong>${pendientes.length ? pendientes.map((p) => `<em>${p}</em>`).join('') : `<span>${entran}. Todo en orden.</span>`}<small>${limpio(vivienda)}</small>${iman('verde')}</span>`, 'La casa');

export const vistaDeLaPuerta = ({ hayFamilia, pareja, hijos, embarazo, casa }) => (hayFamilia
  ? `<div class="la-heladera" data-hijos="${hijos.length}">
    ${iman('paleta', 'suelto uno')}${iman('pelota', 'suelto dos')}
    ${pareja ? persona(pareja, 'la-pareja') : ''}
    ${embarazo ? pegado('embarazo', 'la-eco', ecografia(), 'Un hijo en camino') : `<span class="postal">${iman('azul')}<b class="recuerdo">Recuerdo de<br>Mar del Plata</b></span>`}
    ${hijos.map((h, i) => persona(h, `un-hijo h${i}`)).join('')}
    ${nota(casa)}
  </div>`
  : `<div class="la-heladera"><span class="sin-fotos">${iman('rojo')}Acá van a ir las fotos de tu familia</span>${iman('paleta', 'suelto uno')}${iman('pelota', 'suelto dos')}</div>`);
