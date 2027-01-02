// El libro de toda la vida: las dos páginas del resumen de jugador (si compitió), la del banco y la del final. En pantalla parada se ve de a una.

import { figuritaDe } from '../../album-01/imagenes.js';
import { escudo, trofeos } from '../../album-01/vistas/paginas.js';
import { plural } from '../../album-01/datos.js';
import { carrera, camino, dibujosDe as dibujosDelResumen, medallas } from '../../resumen-01/vistas/libro.js';
import { limpio } from '../../comun/objetos/piezas.js';

const renglones = (lista) => `<dl class="marcas">${lista.filter(([, valor]) => valor !== null).map(([que, valor]) => `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>`).join('')}</dl>`;
const algunos = (n) => (n ? n : null);

function banco({ nombre, sexo, entrenador: e }) {
  const podio = medallas(e.medallas);
  return `<div class="tapa carrera banco"><span class="entero"><img src="${e.retrato}" alt="" decoding="sync"></span>
    <div class="duenio">${escudo(e.club)}<p>De ${e.desde} a ${e.hasta} · ${sexo === 'f' ? 'entrenadora' : 'entrenador'}<b>${limpio(nombre)}</b></p></div>
    ${renglones([['Prestigio', e.prestigio], ['Alumnos formados', String(e.alumnos)], ['Curso', e.curso ? `Nivel ${e.curso}` : null], ['Selección', e.selecciones ? plural(e.selecciones, 'cargo', 'cargos') : null], ['Escuelitas', algunos(e.escuelitas)]])}
    ${e.titulos.length || podio ? `<div class="vitrina-de-titulos">${e.titulos.length ? trofeos(e.titulos) : ''}${podio ? `<span class="trofeos">${podio}</span>` : ''}</div>` : ''}
    ${e.clubesPropios.length ? `<ul class="tus-clubes">${e.clubesPropios.map((c) => `<li>${escudo({ id: c.clubId, nombre: c.nombre, identidad: c.identidad })}<b>${limpio(c.nombre)}</b></li>`).join('')}</ul>` : ''}</div>`;
}

function final({ final: f, anteriores }) {
  return `<div class="final">
    <p class="puntaje"><b>${f.puntaje}</b> ${f.puntaje === 1 ? 'punto' : 'puntos'} de legado</p>
    ${renglones([['Patrimonio', f.patrimonio], ['Dejé', `A los ${f.edad}, en ${f.anio}`], ['Por qué', f.porque], ['Mi club', f.conElClub], ['Metas', `${f.metas.cumplidas} de ${f.metas.total}`], ['Logros', `${f.logros.obtenidos} de ${f.logros.total}`]])}
    <div class="lo-que-queda hojeable">
      ${f.metas.lista.length ? `<ul class="metas-cumplidas">${f.metas.lista.map((m) => `<li class="de-${m.metal}">${limpio(m.titulo)}</li>`).join('')}</ul>` : ''}
      ${anteriores.length ? `<h3>Antes de esta</h3><ul class="otras-vidas">${anteriores.map((v) => `<li><b>${limpio(v.nombre)}</b><span>${v.desde} a ${v.hasta} · ${plural(v.puntaje, 'punto', 'puntos')}</span></li>`).join('')}</ul>` : ''}
    </div></div>`;
}

/** Las páginas de esta vida: quien empezó enseñando no tiene las de jugador. */
export const paginasDe = (d) => [
  ...(d.jugador ? [{ titulo: 'Mi carrera', color: '#7a1235', contenido: () => carrera(d.jugador) }, { titulo: 'Mi camino', color: '#14615c', contenido: () => camino(d.jugador) }] : []),
  { titulo: 'Mi banco', color: '#1f4f8a', contenido: banco }, { titulo: 'Mi legado', color: '#8a5a12', contenido: final },
];

/** Las imágenes que pone, para abrirlas antes de mostrarlo. */
export const dibujosDe = ({ jugador, entrenador: e }) => [
  ...(jugador ? dibujosDelResumen(jugador) : ['oro', 'plata', 'bronce'].map((m) => figuritaDe(`medalla-${m}`))),
  ...dibujosDelResumen({ retrato: e.retrato, titulos: e.titulos, anios: [] }),
];
