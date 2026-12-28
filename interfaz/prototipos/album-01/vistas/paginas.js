// Las páginas del álbum. Cada una recibe los datos y devuelve lo que va impreso o pegado sobre la hoja en blanco.

import { dibujoDelTitulo, PAGINAS } from '../album.js';
import { plural } from '../datos.js';
import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { dibujo, lugar } from './figurita.js';

const vacio = (texto, id) => `<div class="pagina-vacia">${dibujo(id, 'silueta')}<p>${texto}</p></div>`;
export const escudo = (club) => `<span class="escudo">${club ? escudoDe(club.id, club.nombre, club.identidad) : dibujo('ligaDeEquipos', 'silueta')}</span>`;
export const trofeos = (titulos) => `<span class="trofeos">${titulos.map(({ clave, veces }) => `<span>${dibujo(dibujoDelTitulo(clave))}${veces > 1 ? `<b>×${veces}</b>` : ''}</span>`).join('')}</span>`;
const puesto = (n) => (n ? `${n}°` : null);

function figuritas({ grilla, figuritas: suyas }, d, recien) {
  const ids = Object.keys(suyas);
  const resto = grilla === 'siete' && d.vidasAnteriores.length ? `<ul class="vidas-anteriores">${d.vidasAnteriores.map((v) => `<li><b>${limpio(v.nombre)}</b>${Math.round(v.puntaje)} puntos</li>`).join('')}</ul>` : '';
  return `<div class="grilla ${grilla}">${ids.map((id, i) => `<div class="lugar">${lugar(d.figuritas.get(id), { recien: recien.includes(id), clase: grilla === 'cinco' && i === ids.length - 1 ? 'ancha' : '' })}</div>`).join('')}${resto}</div>`;
}

/** Lo mejor a lo que llegó, renglón por renglón. */
export function mejoresMarcas({ mejores, partidos, puntaje }) {
  const marcas = [['Nivel', Math.floor(mejores.nivel)], ['División', mejores.nombreDeLaDivision], ['FeTeMBA', puesto(mejores.puestoFetemba)], ['Nacional', puesto(mejores.puestoNacional)], ['Mundial', puesto(mejores.puestoMundial)], ['Partidos', partidos.jugados ? `${partidos.ganados} de ${partidos.jugados}` : null], ['Legado', puntaje ? plural(puntaje, 'punto', 'puntos') : null]].filter(([, valor]) => valor);
  return marcas.length ? `<dl class="marcas">${marcas.map(([que, valor]) => `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>`).join('')}</dl>` : '<p class="sin-marcas">Se anotan cuando compitas.</p>';
}

function portada({ portada: p, figuritas: todas }) {
  const pegadas = [...todas.values()].filter((f) => f.lugar === 'pegada');
  const marcas = mejoresMarcas(p);
  return `<div class="tapa"><span class="retrato"><img src="${p.retrato}" alt="" decoding="sync"></span>
    <div class="duenio">${escudo(p.club)}<p>Este álbum es de<b>${limpio(p.nombre)}</b></p></div>
    <p class="avance"><b>${pegadas.length}</b> de ${todas.size} figuritas pegadas</p><span class="barra">${['bronce', 'plata', 'oro'].map((m) => `<span class="de-${m}" style="width:${(pegadas.filter((f) => f.metal === m).length / todas.size) * 100}%"></span>`).join('')}</span>
    <h3>Mis mejores marcas</h3>${marcas}</div>`;
}

function titulos({ titulos: { lista, medallas } }) {
  const total = medallas.oro + medallas.plata + medallas.bronce;
  if (!lista.length && !total) return vacio('Tu primer título va acá.', 'tituloDeSuperSerie');
  const podio = total ? `<h3>Medallas internacionales</h3><ul class="medallero">${['oro', 'plata', 'bronce'].map((m) => `<li class="${medallas[m] ? '' : 'sin'}">${dibujo(`medalla-${m}`)}<b>${medallas[m]}</b></li>`).join('')}</ul>` : '';
  return `<div class="hojeable con-titulos"><ul class="palmares ${lista.length < 5 ? 'pocos' : ''}">${lista.map((t) => `<li>${dibujo(dibujoDelTitulo(t.clave))}<b>×${t.veces}</b><span>${limpio(t.texto)}</span></li>`).join('')}</ul>${podio}</div>`;
}

const anio = (a) => `<li><p class="fecha"><b>${a.anio}</b>${a.edad} años</p>${escudo(a.club)}<p class="como"><b>${limpio(a.enEuropa ? 'En Europa' : a.division ?? 'Sin división')}</b>Ganaste ${a.ganados} de ${a.partidos}</p>${trofeos(a.titulos)}</li>`;
export const anios = ({ anios: lista }) => (lista.length ? `<ol class="anios hojeable">${lista.map(anio).join('')}</ol>` : vacio('Cada año que cierres se escribe acá.', 'primeraVida'));

const club = (c) => `<li>${escudo(c)}<div><h3>${limpio(c.nombre)}</h3><p>${c.desde === null ? 'Tu club de hoy' : `${c.desde === c.hasta ? c.desde : `${c.desde} a ${c.hasta}`} · ${plural(c.cuantos, 'año', 'años')}`}</p>${c.partidos ? `<p><b>${c.ganados}</b> ganados de ${c.partidos}</p>` : ''}${trofeos(c.titulos)}</div></li>`;
const clubes = ({ clubes: lista }) => `<ul class="clubes hojeable">${lista.map(club).join('')}</ul>`;

const cuenta = (r) => `<span class="cuenta ${r.ganados > r.perdidos ? 'arriba' : r.ganados < r.perdidos ? 'abajo' : ''}">${r.ganados}<i>a</i>${r.perdidos}</span>`;
export const cartaDelRival = (r) => `${escudo(r.club)}<span class="nombre">${limpio(r.nombre)}</span>${cuenta(r)}`;
function rivales({ rivales: lista, portada: { nombre, club: mio } }) {
  const [clasico, ...otros] = lista;
  if (!clasico) return vacio('Cuando juegues varias veces contra el mismo, aparece acá.', 'ligaDeEquipos');
  return `<div class="hojeable con-rivales"><button class="clasico" data-a="abrir:rival-${clasico.id}"><span class="lado">${escudo(mio)}<b>${limpio(nombre)}</b></span><span class="medio"><small>Mi clásico</small>${cuenta(clasico)}<small>${plural(clasico.partidos, 'partido', 'partidos')}</small></span><span class="lado">${escudo(clasico.club)}<b>${limpio(clasico.nombre)}</b></span></button>
    <ul class="otros-rivales">${otros.map((r) => `<li><button class="rival" data-a="abrir:rival-${r.id}">${cartaDelRival(r)}</button></li>`).join('')}</ul></div>`;
}

const PROPIAS = { portada, titulos, anios, clubes, rivales };

/** @param {number} numero @param {object} d los datos @param {string[]} recien las figuritas que se acaban de pegar */
export function contenido(numero, d, recien) {
  const p = PAGINAS[numero];
  const ids = Object.keys(p.figuritas ?? {});
  const cuantas = ids.length ? `<span class="cuantas">${ids.filter((id) => d.figuritas.get(id).lugar === 'pegada').length}<i>/</i>${ids.length}</span>` : '';
  return `<div class="impreso" style="--color:${p.color}"></div><h2 style="--color:${p.color}"><span>${p.titulo}</span>${cuantas}</h2><div class="cuerpo" style="--color:${p.color}">${ids.length ? figuritas(p, d, recien) : PROPIAS[p.clave](d)}</div>`;
}
