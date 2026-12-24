// El cartel para elegir el club: cada zona con los suyos. Dice el tamaño y la cuota, sin dar a entender que uno sea mejor que otro.
import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';

const club = (zona, c, elegido) => `<button data-a="club:${zona}:${c.id}" aria-current="${elegido}">${escudoDe(c.id, c.nombre, c.identidad)}<span><b>${limpio(c.nombre)}</b><small><u class="tamano-${c.tamano.clave}">${limpio(c.tamano.texto)}</u>Cuota ${limpio(c.cuota.texto)}</small></span></button>`;
/** Cómo anda de plata, sin el monto: es casi igual en todos los clubes. */
const comoAnda = ({ alcance }) => limpio(alcance.texto.split(':')[0].toLowerCase());

export const clubes = ({ familia, zonas }, vida) => `<header><h2>¿En qué club empieza?</h2><p><b>${limpio(familia.nombre)}:</b> ${comoAnda(zonas.find((z) => z.clave === vida.zona).clubes.find((c) => c.id === vida.clubId))}. La cuota se paga todas las semanas.</p></header>
  <div class="zonas"><div>${zonas.map((z) => `<section><h3>${limpio(z.texto)}</h3>${z.clubes.map((c) => club(z.clave, c, z.clave === vida.zona && c.id === vida.clubId)).join('')}</section>`).join('')}</div></div>
  <button class="borde" data-a="cerrar">Volver a la planilla</button>`;
