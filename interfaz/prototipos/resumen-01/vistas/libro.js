// Las dos páginas del resumen, sobre el mismo álbum: quién fue como jugador y cómo llegó hasta acá. En pantalla parada se ve de a una.
// El libro de toda la vida (`legado-01/`) usa estas dos y le suma las suyas.

import { figuritaDe } from '../../album-01/imagenes.js';
import { dibujoDelTitulo } from '../../album-01/album.js';
import { celular, punta } from '../../album-01/vistas/libro.js';
import { anios, escudo, mejoresMarcas, trofeos } from '../../album-01/vistas/paginas.js';
import { limpio } from '../../comun/objetos/piezas.js';

const MEDALLAS = ['oro', 'plata', 'bronce'];
/** Las imágenes que pone, para abrirlas antes de mostrarlo. */
export const dibujosDe = (d) => [d.retrato, ...[...d.titulos, ...d.anios.flatMap((a) => a.titulos)].map((t) => figuritaDe(dibujoDelTitulo(t.clave))), ...MEDALLAS.map((m) => figuritaDe(`medalla-${m}`))];

export const medallas = (cuantas) => MEDALLAS.filter((m) => cuantas[m]).map((m) => `<span><img src="${figuritaDe(`medalla-${m}`)}" alt="Medallas de ${m}"><b>×${cuantas[m]}</b></span>`).join('');

export function carrera(d) {
  const podio = medallas(d.medallas);
  return `<div class="tapa carrera"><span class="entero"><img src="${d.retrato}" alt="" decoding="sync"></span>
    <div class="duenio">${escudo(d.club)}<p>De ${d.desde} a ${d.hasta} · hasta los ${d.edad}<b>${limpio(d.nombre)}</b></p></div>
    ${mejoresMarcas(d)}
    ${d.titulos.length || podio ? `<div class="vitrina-de-titulos">${d.titulos.length ? trofeos(d.titulos) : ''}${podio ? `<span class="trofeos">${podio}</span>` : ''}</div>` : ''}</div>`;
}

export const camino = (d) => `<div class="camino">${anios(d)}
  <ul class="tus-clubes">${d.clubes.map((c) => `<li>${escudo(c)}<b>${limpio(c.nombre)}</b></li>`).join('')}</ul>
  ${d.clasico ? `<p class="tu-clasico">${escudo(d.clasico.club)}<span><small>Tu clásico</small><b>${limpio(d.clasico.nombre)}</b></span><span class="cuenta ${d.clasico.ganados > d.clasico.perdidos ? 'arriba' : d.clasico.ganados < d.clasico.perdidos ? 'abajo' : ''}">${d.clasico.ganados}<i>a</i>${d.clasico.perdidos}</span></p>` : ''}</div>`;

export const PAGINAS = [{ titulo: 'Mi carrera', color: '#7a1235', contenido: carrera }, { titulo: 'Mi camino', color: '#14615c', contenido: camino }];

const pagina = ({ titulo, color, contenido }, n, d, actual) => `<section class="pagina ${n % 2 ? 'derecha' : 'izquierda'} ${n === actual ? 'actual' : ''}" aria-label="${titulo}"><div class="impreso" style="--color:${color}"></div><h2 style="--color:${color}"><span>${titulo}</span></h2><div class="cuerpo" style="--color:${color}">${contenido(d)}</div><span class="folio">${n + 1}</span></section>`;

/** A qué página se llega pasando una hoja: en pantalla parada de a una y en la PC de a dos. Null si no hay más. */
export function paginaVecina(actual, sentido, paginas = PAGINAS) {
  const otra = celular.matches ? actual + sentido : actual - (actual % 2) + 2 * sentido;
  return paginas[otra] ? otra : null;
}

export function vistaDelResumen(d, actual, paginas = PAGINAS) {
  const punto = (sentido, texto, clase) => (paginaVecina(actual, sentido, paginas) === null ? '' : punta(sentido, texto, clase));
  const izquierda = actual - (actual % 2);
  return `<div class="libro">${[izquierda, izquierda + 1].map((n) => pagina(paginas[n], n, d, actual)).join('')}${punto(-1, 'Página anterior', 'atras')}${punto(1, 'Página siguiente', 'adelante')}</div>`;
}
