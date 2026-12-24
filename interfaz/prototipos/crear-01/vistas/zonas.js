// El cartel para elegir la zona: cada una con el escudo y el nombre del club donde empieza.
import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';

export const zonas = (opciones, elegida) => `<header><h2>¿De qué zona es?</h2><p>El club de la zona es donde empieza a jugar.</p></header>
  <div class="zonas">${opciones.zonas.map(({ clave, texto, club }) => `<button data-a="zona:${clave}" aria-current="${clave === elegida}">${escudoDe(club.id, club.nombre, club.identidad)}<span><b>${limpio(texto)}</b><small>${limpio(club.nombre)}</small></span></button>`).join('')}</div>
  <button class="borde" data-a="cerrar">Volver a la planilla</button>`;
