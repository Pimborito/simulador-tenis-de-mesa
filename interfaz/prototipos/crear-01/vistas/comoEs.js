// Cómo es: cada opción es una copia de la foto con esa pieza cambiada, y los colores van en muestras.

import { limpio } from '../../comun/objetos/piezas.js';
import { pintarPersona } from '../../comun/persona/persona.js';

/** En qué orden van los grupos, con qué se muestran y qué parte de la persona se ve en la copia. */
export const GRUPOS = [
  { clave: 'pelo', texto: 'Pelo', encuadre: 'cara' }, { clave: 'colorDePelo', texto: 'Color de pelo', corto: 'Color', muestras: { negro: '#2a2026', castanio: '#74402a', claro: '#b87b48', rubio: '#e6b765', pelirrojo: '#b5512a', canas: '#d5d3dc' } },
  { clave: 'cuerpo', texto: 'Cuerpo', encuadre: 'entero' }, { clave: 'cara', texto: 'Cara', encuadre: 'cara' },
  { clave: 'piel', texto: 'Piel', muestras: { tono1: '#f3c6a6', tono2: '#ecb58d', tono3: '#dfa277', tono4: '#c4805a', tono5: '#a05f3f', tono6: '#74452f' } }, { clave: 'anteojos', texto: 'Anteojos', encuadre: 'cara' },
];
const NOMBRES = { rulosDegrade: 'Degradé', costado: 'De costado', colaDeCaballo: 'Cola', rulosLargos: 'Rulos largos', false: 'Sin', true: 'Con' };

const muestra = (g, o) => `<button class="tono" style="--tono: ${g.muestras[o.clave]}" data-a="aspecto:${g.clave}:${o.clave}" aria-label="${limpio(o.texto)}" title="${limpio(o.texto)}"></button>`;
const copia = (g, o) => `<button class="copia" data-a="aspecto:${g.clave}:${o.clave}"><canvas data-parte="${g.clave}" data-valor="${o.clave}" aria-hidden="true"></canvas><span>${NOMBRES[o.clave] ?? limpio(o.texto)}</span></button>`;

export const comoEs = (opciones) => `<nav>${GRUPOS.map((g) => `<button data-a="grupo:${g.clave}">${g.corto ?? g.texto}</button>`).join('')}</nav>
  ${GRUPOS.map((g) => `<div class="grupo" data-grupo="${g.clave}"><h3>${g.texto}</h3><div>${opciones.aspecto[g.clave].map((o) => (g.muestras ? muestra : copia)(g, o)).join('')}</div></div>`).join('')}`;

/** Marca lo elegido y qué grupo se ve en el celular. */
export function marcar(raiz, aspecto, grupo) {
  raiz.querySelectorAll('[data-a^="aspecto:"]').forEach((b) => { const [, parte, valor] = b.dataset.a.split(':'); b.setAttribute('aria-pressed', String(aspecto[parte]) === valor); });
  raiz.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.a === `grupo:${grupo}`)); raiz.querySelectorAll('.grupo').forEach((g) => g.classList.toggle('a-la-vista', g.dataset.grupo === grupo));
  const fila = raiz.querySelector('.a-la-vista > div'); const elegida = fila.querySelector('[aria-pressed=true]'); // en el celular la fila se desliza: lo elegido, a la vista
  if (elegida && fila.scrollWidth > fila.clientWidth) fila.scrollLeft = elegida.offsetLeft - fila.offsetLeft - (fila.clientWidth - elegida.offsetWidth) / 2;
}

let tanda = 0;
/** Pinta las copias de un grupo, o de todos, con lo que se eligió y su pieza cambiada. Se pintan aparte y cambian todas juntas; si mientras tanto se pide otra tanda, vale la última. */
export async function pintarCopias(raiz, quien, grupo) {
  const esta = ++tanda; const lienzos = [...raiz.querySelectorAll(`${grupo ? `[data-grupo="${grupo}"] ` : ''}canvas[data-parte]`)];
  await Promise.all(lienzos.map((lienzo) => {
    const { parte, valor } = lienzo.dataset; const aspecto = { ...quien.aspecto, [parte]: parte === 'anteojos' ? valor === 'true' : valor };
    lienzo.aparte ??= document.createElement('canvas'); return pintarPersona(lienzo.aparte, { ...quien, aspecto, gesto: 'neutral' }, { encuadre: GRUPOS.find((g) => g.clave === parte).encuadre, enChico: true });
  }));
  if (esta === tanda) for (const lienzo of lienzos) { Object.assign(lienzo, { width: lienzo.aparte.width, height: lienzo.aparte.height }); lienzo.getContext('2d').drawImage(lienzo.aparte, 0, 0); }
}
