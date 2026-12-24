// Lo que hay en cada lugar de la mesa: el carnet de una vida o uno en blanco para empezar otra.
import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { etapaDe } from '../../comun/vidas/vidas.js';

const delClub = (club) => (club ? `${escudoDe(club.id, club.nombre, club.identidad)}<span>${limpio(club.nombre)}</span>` : '<span>Sin club</span>');
export const carnet = (v) => `<div class="vida${v.ultima ? ' ultima' : ''}"><button class="papel" data-a="abrir:${v.lugar}"><span class="club">${delClub(v.club)}</span><span class="quien"><b${v.nombre.length > 20 ? ' class="largo"' : ''}>${limpio(v.nombre)}</b><span>${etapaDe(v)}, ${v.edad} años</span></span><span class="cuando">Semana ${v.semana} de ${v.anio}</span></button>
  <button class="borrar" data-a="borrar:${v.lugar}" aria-label="Borrar la vida de ${limpio(v.nombre)}">×</button></div>`;
export const enBlanco = '<div class="vida nueva"><button class="papel" data-a="nueva"><span class="quien"><i>+</i><b>Vida nueva</b></span></button></div>';
