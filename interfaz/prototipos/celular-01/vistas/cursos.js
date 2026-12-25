// El curso de entrenador: el próximo fin de semana y los tres niveles.

import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';
import { candado, tilde } from './iconos.js';

const requisito = (texto, bien) => `<li class="${bien ? 'bien' : ''}">${bien ? tilde : candado}${texto}</li>`;

function proximo({ proximo: p, anotado }) {
  if (!p) return '<section class="tarjeta-del-celular proximo"><h2>¡Terminaste!</h2><p>Hiciste los tres niveles.</p></section>';
  const cuando = p.esEstaSemana ? 'Este fin de semana' : `En ${plural(p.enSemanas, 'semana', 'semanas')}`;
  const pie = !p.puedeAnotarse ? `<p class="por-que-no">${limpio(p.motivoDeNo)}.</p>` : !p.esEstaSemana ? '<p>Te vas a poder anotar esa semana.</p>' : anotado ? '<p><b>Estás anotado.</b></p><button class="suave" data-a="curso:no">Borrarme</button>' : '<button class="fuerte" data-a="curso:si">Anotarme</button>';
  return `<section class="tarjeta-del-celular proximo"><small>${cuando}</small><h2>Nivel ${p.nivel}, módulo ${p.modulo}</h2><p>Sale <b>${p.costo.texto}</b> y ocupa el sábado y el domingo a la mañana: no entrenás ni jugás.</p>${pie}</section>`;
}

function nivel(n, { edad, practica }) {
  const modulos = Array.from({ length: n.modulosTotales }, (_, i) => `<i class="${i < n.modulosHechos ? 'hecho' : ''}"></i>`).join('');
  const pide = [requisito(`${n.pide.edad} años`, n.cumple.edad), n.pide.practica ? requisito(`${n.pide.practica} clases dadas${n.cumple.practica ? '' : ` (llevás ${practica})`}`, n.cumple.practica) : '', n.pide.nivelAnterior ? requisito(`Nivel ${n.pide.nivelAnterior} completo`, n.cumple.nivelAnterior) : ''].join('');
  return `<section class="tarjeta-del-celular nivel ${n.completo ? 'completo' : n.enCurso ? 'en-curso' : 'cerrado'}"><header><b>${n.nivel}</b><div><h2>${limpio(n.alcance)}</h2><small>${n.completo ? 'Completo' : `${n.modulosHechos} de ${n.modulosTotales} módulos · ${n.costoPorModulo.texto} cada uno`}</small></div></header><span class="modulos">${modulos}</span>
    ${n.completo ? '' : `<ul>${pide}</ul>`}${n.habilita.length ? `<p><b>Habilita:</b> ${limpio(n.habilita.map((h, i) => (i ? h.texto[0].toLowerCase() + h.texto.slice(1) : h.texto)).join('; '))}.</p>` : '<p>Es el primer paso para dar clases como entrenador.</p>'}</section>`;
}

export const cursos = ({ cursos: c }) => `${proximo(c)}<h2 class="titulo-de-lista">Los tres niveles</h2>${c.niveles.map((n) => nivel(n, c)).join('')}`;
