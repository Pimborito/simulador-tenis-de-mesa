// El sobre: cerrado, se rompe; abierto, muestra las figuritas que trajo, que se pegan de a una o todas juntas.

import * as coleccion from '../coleccion.js';
import { plural } from '../datos.js';
import { deCerca, limpio } from '../../comun/objetos/piezas.js';
import { figurita } from './figurita.js';

export function vistaDelSobre(d) {
  const cerradas = coleccion.porAbrir();
  if (cerradas.length) {
    return deCerca('<button class="objeto sobre-cerrado" data-a="romper" aria-label="Romper el sobre"><img src="imagenes/sobre.webp" alt=""><img class="tira" src="imagenes/sobre.webp" alt=""></button>',
      `<h2>Llegó un sobre</h2><p class="consigna">Trae ${plural(cerradas.length, 'figurita', 'figuritas')} de lo que ganaste.</p><div class="botones"><button class="tinta" data-a="romper">Romper el sobre</button></div>`, 'ficha');
  }
  const sueltas = coleccion.porPegar().map((id) => d.figuritas.get(id)).sort((a, b) => a.numero - b.numero);
  return deCerca(`<div class="objeto sueltas" data-cuantas="${Math.min(sueltas.length, 7)}">${sueltas.map((f) => figurita(f, { clase: 'suelta', accion: `pegar:${f.id}` }).replace(', pegada"', ': pegarla"')).join('')}</div>`,
    `<h2>${sueltas.length === 1 ? 'Una figurita nueva' : `${sueltas.length} figuritas nuevas`}</h2><p class="consigna">${sueltas.length === 1 ? limpio(sueltas[0].titulo) : 'Tocá una para pegarla en su lugar.'}</p><div class="botones">${sueltas.length === 1 ? `<button class="tinta" data-a="pegar:${sueltas[0].id}">Pegarla en el álbum</button>` : '<button class="linea" data-a="pegarTodas">Pegar todas</button>'}</div>`, 'ficha');
}
