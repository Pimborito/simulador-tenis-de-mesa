// Quién es: la planilla de inscripción. Lo impreso va en negro y lo que se elige, a mano: el nombre escrito y un redondel de lapicera.

import { limpio } from '../../comun/objetos/piezas.js';

export const EDADES = { deChico: 10, deAdolescente: 15, deGrande: 20 };
const EDAD_MAXIMA = 60;
export const LARGO_DEL_NOMBRE = 26;
const TEXTOS = {
  arranque: { deChico: ['De {chico}, 10 años', 'El camino más largo y el techo más alto'], deAdolescente: ['De adolescente, 15 años', 'Aprende rápido, con un techo algo más bajo'], deGrande: ['De grande, 20 o más', 'Sabe jugar un poco, pero tiene menos por crecer'] },
  estilo: { atacante: 'Busca definir el punto', allround: 'Hace de todo un poco', defensor: 'Devuelve hasta que el otro falle' },
  familia: { apretada: ['Con lo justo', 'Cada viaje cuesta'], media: ['Clase media', 'Ayuda con lo de todos los días'], pudiente: ['Buena situación', 'La plata casi no preocupa'] },
};

const opcion = (que, clave, elegida, [texto, detalle]) => `<button class="opcion" data-a="${que}:${clave}" aria-pressed="${clave === elegida}"><b>${limpio(texto)}</b><small>${detalle}</small></button>`;
const pregunta = (texto, opciones, extra = '') => `<div class="pregunta"><h3>${texto}${extra}</h3><div>${opciones.join('')}</div></div>`;
const edadDeGrande = (edad) => `<span class="edad"><button data-a="edad:-1" aria-label="Un año menos"${edad <= EDADES.deGrande ? ' disabled' : ''}>−</button><output>${edad} años</output><button data-a="edad:1" aria-label="Un año más"${edad >= EDAD_MAXIMA ? ' disabled' : ''}>+</button></span>`;

export function quienEs({ vida, opciones, club }) {
  const deChico = vida.sexo === 'f' ? 'chica' : 'chico';
  return `<h2>Planilla de inscripción</h2>
    <div class="renglones"><label><span>Nombre y apellido</span><input name="nombre" maxlength="${LARGO_DEL_NOMBRE}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${limpio(vida.nombre)}"></label>
      <div><span id="zona">Zona</span><button class="escrito" data-a="zonas" aria-labelledby="zona elegida"><b id="elegida">${limpio(opciones.zonas.find((z) => z.clave === vida.zona).texto)}</b><i>Cambiar</i></button><small>Su primer club: ${limpio(club.nombre)}</small></div></div>
    ${pregunta('Cómo empieza', opciones.arranques.map((o) => { const [t, d] = TEXTOS.arranque[o.clave]; return opcion('arranque', o.clave, vida.arranque, [t.replace('{chico}', deChico), d]); }), vida.arranque === 'deGrande' ? edadDeGrande(vida.edad) : '')}
    ${pregunta('Estilo', opciones.estilos.map((o) => opcion('estilo', o.clave, vida.estilo, [o.texto, TEXTOS.estilo[o.clave]])))}
    ${pregunta('Familia', opciones.familias.map((o) => opcion('familia', o.clave, vida.familia, TEXTOS.familia[o.clave])))}`;
}
