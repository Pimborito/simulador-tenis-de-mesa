// Los ajustes, los mismos en la pantalla principal y en el menú de una vida: la dificultad, el guardado automático y las copias de seguridad.
import { limpio } from '../objetos/piezas.js';

const caso = ({ accion, elegido, texto, detalle = '' }, para) => `<button class="caso" data-${para}="${accion}"${elegido === undefined ? '' : ` aria-current="${elegido}"`}>${texto}${detalle && `<small>${detalle}</small>`}</button>`;

/**
 * @param {{ ajustes: object, automatico: string, automaticos: Array<{ clave: string, texto: string }>, vidas: object[], traer?: string }} d `ajustes`: los del motor; `vidas`: de las que se puede sacar una copia; `traer`, solo en la pantalla principal: el botón para traer una
 * @param {'a'|'menu'} para quién atiende los botones: la pantalla o el menú
 */
export const deAjustes = ({ ajustes, automatico, automaticos, vidas, traer = '' }, para) => `<h2 data-llave>Ajustes</h2>
  <h3>Dificultad</h3><p>Cuánto te leen el juego los rivales. Vale para todas tus vidas.</p>
  ${ajustes.dificultades.map((d) => caso({ accion: `dificultad:${d.clave}`, elegido: d.clave === ajustes.dificultad, texto: d.nombre, detalle: d.texto }, para)).join('')}
  <h3>Guardado automático</h3><p>Además de cuando guardás vos. Reemplaza lo que tenías guardado.</p>
  <div class="parejos">${automaticos.map((a) => caso({ accion: `automatico:${a.clave}`, elegido: a.clave === automatico, texto: a.texto }, para)).join('')}</div>
  <h3>Copia de seguridad</h3><p>Las vidas se guardan en este navegador: si se borran sus datos, se pierden. Con una copia las podés recuperar o pasar a otro aparato.</p>
  ${vidas.map((v) => caso({ accion: `copiar:${v.lugar}`, texto: `Guardar una copia de ${limpio(v.nombre)}`, detalle: `Semana ${v.semana} de ${v.anio}` }, para)).join('')}${traer}`;

/** Baja la copia de una vida a las descargas. Devuelve cómo se llama el archivo. */
export async function bajarCopia(vidas, lugar) {
  const { archivo, nombre } = await vidas.copiar(lugar); const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); return nombre;
}
