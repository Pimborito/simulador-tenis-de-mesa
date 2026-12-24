// Lo que se pega en la hoja: las fotos de la semana y la planilla de cada torneo.

import { LAMINAS, lamina, limpio } from '../../cuaderno-01/dibujos.js';
import { jugadoALaVista } from '../../torneos-01/datos.js';
import { medalla } from '../../comun/avisos/planilla.js';

export const foto = ({ clave, texto }) => `<figure class="foto">${lamina(LAMINAS[clave])}<figcaption>${limpio(texto)}</figcaption></figure>`;

/** La planilla en chico, enganchada a la hoja. */
export const papelito = (t, i) => `<button class="papelito" data-a="verTorneo:${i}"><b>${limpio(t.serie ? `Contra ${t.serie.rival}` : jugadoALaVista(t).nombre)}</b><span>${limpio(t.resultado)}</span>${medalla(t)}</button>`;

/** Un aviso escrito en un papelito, enganchado a la hoja. */
export const nota = (texto) => `<p class="papelito"><b>${limpio(texto)}</b></p>`;
