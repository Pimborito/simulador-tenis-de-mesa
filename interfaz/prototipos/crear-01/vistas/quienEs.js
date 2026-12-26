// Quién es: la planilla de inscripción. Lo impreso va en negro y lo que se elige, a mano: el nombre escrito y un redondel de lapicera.

import { limpio } from '../../comun/objetos/piezas.js';

export const EDADES = { deChico: 10, deAdolescente: 15, deGrande: 20 };
const EDAD_MAXIMA = 60;
export const LARGO_DEL_NOMBRE = 26;
const TEXTOS = {
  arranque: { deChico: ['De {chico}', '10 años', 'El camino más largo y el techo más alto'], deAdolescente: ['De adolescente', '15 años', 'Aprende rápido, con un techo algo más bajo'], deGrande: ['De grande', '20 o más', 'Sabe jugar un poco, pero tiene menos por crecer'] },
  estilo: { atacante: 'Busca definir el punto', allround: 'Hace de todo un poco', defensor: 'Devuelve hasta que el otro falle' },
};

/** Una pregunta con sus opciones. En el celular van en una fila y se explica solo la elegida: abajo o, si es corta, al lado del título (`alLado`). */
function pregunta(que, titulo, opciones, elegida, { extra = '', alLado = false, abajo = '' } = {}) {
  const { cuando, detalle } = opciones.find((o) => o.clave === elegida);
  const explica = `<p>${cuando ? `${cuando}. ` : ''}${detalle}.</p>`;
  return `<div class="pregunta"><header><h3>${titulo}${extra}</h3>${alLado ? explica : ''}</header><div>${opciones.map((o) => `<button class="opcion" data-a="${que}:${o.clave}" aria-pressed="${o.clave === elegida}"><b>${limpio(o.texto)}${o.cuando ? `<span>, ${o.cuando}</span>` : ''}</b><small>${o.detalle}</small></button>`).join('')}</div>${alLado ? '' : explica}${abajo}</div>`;
}
/** La familia no se elige: es la que toca, con su lado bueno y su lado malo. */
const laQueToca = ({ nombre, beneficio, contra }) => `<div class="familia"><h3>Familia <em>Te tocó esta: no se elige</em></h3><section><b>${limpio(nombre)}</b><p><i aria-label="A favor">+</i><span>${limpio(beneficio)}</span></p><p><i aria-label="En contra">−</i><span>${limpio(contra)}</span></p></section></div>`;
const edadDeGrande = (edad) => `<span class="edad"><button data-a="edad:-1" aria-label="Un año menos"${edad <= EDADES.deGrande ? ' disabled' : ''}>−</button><output>${edad} años</output><button data-a="edad:1" aria-label="Un año más"${edad >= EDAD_MAXIMA ? ' disabled' : ''}>+</button></span>`;

/** De grande ya se mantiene solo: con qué trabajo y con cuánto guardado arranca. */
const conQueArranca = ({ trabajo, ahorros }) => (trabajo ? `<p class="arranca">Arranca con <b>${limpio(trabajo.texto.toLowerCase())}</b> y <b>${limpio(ahorros.texto).replace(' ', '\u00a0')}</b> ahorrados.</p>` : '');

export function quienEs({ vida, opciones, familia, arranca, zona, club }) {
  const deChico = vida.sexo === 'f' ? 'chica' : 'chico';
  return `<h2>Planilla de inscripción</h2>
    <div class="renglones"><label><span>Nombre y apellido</span><input name="nombre" maxlength="${LARGO_DEL_NOMBRE}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${limpio(vida.nombre)}"></label>
      <div><span id="club">Club</span><button class="escrito" data-a="clubes" aria-labelledby="club elegido"><b id="elegido">${limpio(club.nombre)}</b><i>Cambiar</i></button><small>${limpio(zona.texto)}. ${limpio(club.alcance.texto).replaceAll('$ ', '$\u00a0')}</small></div></div>
    ${laQueToca(familia)}
    ${pregunta('arranque', 'Cómo empieza', opciones.arranques.map(({ clave }) => { const [texto, cuando, detalle] = TEXTOS.arranque[clave]; return { clave, texto: texto.replace('{chico}', deChico), cuando, detalle }; }), vida.arranque, { extra: vida.arranque === 'deGrande' ? edadDeGrande(vida.edad) : '', abajo: conQueArranca(arranca) })}
    ${pregunta('estilo', 'Estilo', opciones.estilos.map(({ clave, texto }) => ({ clave, texto, detalle: TEXTOS.estilo[clave] })), vida.estilo, { alLado: true })}`;
}
