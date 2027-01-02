// Quién es: la planilla de inscripción. Lo impreso va en negro y lo que se elige, a mano: el nombre escrito y un redondel de lapicera.
// De ayudante no se toca ninguna familia ni se paga cuota: en su lugar va el pasado que trae como jugador.

import { limpio } from '../../comun/objetos/piezas.js';

export const EDADES = { deChico: 10, deAdolescente: 15, deGrande: 20 };
const EDAD_MAXIMA = 60;
/** Los arranques en que la edad se elige, entre cuál y cuál. */
export const rangosDeEdad = ({ deAyudante }) => ({ deGrande: { min: EDADES.deGrande, max: EDAD_MAXIMA }, [deAyudante.arranque]: deAyudante.edad });
export const esDeAyudante = ({ arranque }, { deAyudante }) => arranque === deAyudante.arranque;
export const edadDe = ({ arranque, edades }) => edades[arranque] ?? EDADES[arranque];
export const LARGO_DEL_NOMBRE = 26;
const TEXTOS = {
  arranque: { deChico: ['De {chico}', '10 años', 'El camino más largo y el techo más alto'], deAdolescente: ['De adolescente', '15 años', 'Aprende rápido, con un techo algo más bajo'], deGrande: ['De grande', '20 o más', 'Sabe jugar un poco, pero tiene menos por crecer'] },
  estilo: { atacante: 'Busca definir el punto', allround: 'Hace de todo un poco', defensor: 'Devuelve hasta que el otro falle' },
};

/** Una pregunta con sus opciones. En el celular van en una fila y se explica solo la elegida: abajo o, si es corta, al lado del título (`alLado`). */
function pregunta(que, titulo, opciones, elegida, { extra = '', alLado = false, abajo = '' } = {}) {
  const { cuando, detalle } = opciones.find((o) => o.clave === elegida);
  const explica = `<p>${cuando ? `${cuando}. ` : ''}${detalle}.</p>`;
  return `<div class="pregunta ${que}"><header><h3>${titulo}${extra}</h3>${alLado ? explica : ''}</header><div>${opciones.map((o) => `<button class="opcion" data-a="${que}:${o.clave}" aria-pressed="${o.clave === elegida}"><b>${limpio(o.texto)}${o.cuando ? `<span>, ${o.cuando}</span>` : ''}</b><small>${o.detalle}</small></button>`).join('')}</div>${alLado ? '' : explica}${abajo}</div>`;
}
const dosLados = ({ beneficio, contra }) => `<p><i aria-label="A favor">+</i><span>${limpio(beneficio)}</span></p><p><i aria-label="En contra">−</i><span>${limpio(contra)}</span></p>`;
/** La familia no se elige: es la que toca (la del heredero sale de lo que dejó el anterior), con su lado bueno y su lado malo. */
const laQueToca = (familia, heredada) => `<div class="familia"><h3>Familia <em>${heredada ? 'Sale de lo que dejaste' : 'Te tocó esta: no se elige'}</em></h3><section><b>${limpio(familia.nombre)}</b>${dosLados(familia)}</section></div>`;
const edadElegida = (edad, { min, max }) => `<span class="edad"><button data-a="edad:-1" aria-label="Un año menos"${edad <= min ? ' disabled' : ''}>−</button><output>${edad} años</output><button data-a="edad:1" aria-label="Un año más"${edad >= max ? ' disabled' : ''}>+</button></span>`;

/** De grande ya se mantiene solo: con qué trabajo y con cuánto guardado arranca. */
const conQueArranca = ({ trabajo, ahorros }) => (trabajo ? `<p class="arranca">Arranca con <b>${limpio(trabajo.texto.toLowerCase())}</b> y <b>${limpio(ahorros.texto).replace(' ', '\u00a0')}</b> ahorrados.</p>` : '');

/** Lo que fue como jugador quien empieza de ayudante: se elige, con su lado bueno, su lado malo y lo que le quedó ahorrado. */
const elPasado = ({ pasados }, elegido, { ahorros }) => {
  const suyo = pasados.find((p) => p.clave === elegido);
  return `<div class="pregunta pasado"><header><h3>Qué pasado trae</h3></header><div>${pasados.map((p) => `<button class="opcion" data-a="pasado:${p.clave}" aria-pressed="${p.clave === elegido}"><b>${limpio(p.texto)}</b></button>`).join('')}</div>
    <section>${dosLados(suyo)}<p class="arranca">Arranca con <b>${limpio(ahorros.texto).replace(' ', '\u00a0')}</b> ahorrados.</p></section></div>`;
};

export function quienEs({ vida, opciones, familia, arranca, zona, club }) {
  const deChico = vida.sexo === 'f' ? 'chica' : 'chico'; const ayudante = esDeAyudante(vida, opciones); const { deAyudante } = opciones; const rango = rangosDeEdad(opciones)[vida.arranque];
  const comienzos = [
    ...opciones.arranques.map(({ clave }) => { const [texto, cuando, detalle] = TEXTOS.arranque[clave]; return { clave, texto: texto.replace('{chico}', deChico), cuando, detalle }; }),
    { clave: deAyudante.arranque, texto: deAyudante.texto, cuando: `${deAyudante.edad.min} a ${deAyudante.edad.max}`, detalle: 'Ya no compite: empieza enseñando' },
  ];
  return `<h2>Planilla de inscripción</h2>
    <div class="renglones"><label><span>Nombre y apellido</span><input name="nombre" maxlength="${LARGO_DEL_NOMBRE}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${limpio(vida.nombre)}"></label>
      <div><span id="club">Club</span><button class="escrito" data-a="clubes" aria-labelledby="club elegido"><b id="elegido">${limpio(club.nombre)}</b><i>Cambiar</i></button><small>${limpio(zona.texto)}.${club.alcance ? ` ${limpio(club.alcance.texto).replaceAll('$ ', '$\u00a0')}` : ''}</small></div></div>
    ${ayudante ? '' : laQueToca(familia, vida.modo === 'heredero')}
    ${pregunta('arranque', 'Cómo empieza', comienzos, vida.arranque, { extra: rango ? edadElegida(edadDe(vida), rango) : '', abajo: ayudante ? '' : conQueArranca(arranca) })}
    ${ayudante ? elPasado(deAyudante, vida.pasado, arranca) : ''}
    ${pregunta('estilo', ayudante ? 'Estilo que enseña' : 'Estilo', opciones.estilos.map(({ clave, texto }) => ({ clave, texto, detalle: TEXTOS.estilo[clave] })), vida.estilo, { alLado: true })}`;
}
