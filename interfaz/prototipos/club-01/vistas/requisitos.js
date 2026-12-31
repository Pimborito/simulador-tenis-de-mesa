// Lo que se pide para algo, con lo que ya se cumple tildado.

import { limpio } from '../../comun/objetos/piezas.js';

export const requisitos = ({ pide, aclaracion }) => `<ul class="requisitos">${pide.map((r) => `<li class="${r.cumple ? 'cumple' : 'falta'}"><p><b>${limpio(r.texto)}</b>${r.cumple ? '' : `<small>${limpio(r.falta)}</small>`}</p></li>`).join('')}</ul>${aclaracion ? `<p class="nota">${limpio(aclaracion)}</p>` : ''}`;
