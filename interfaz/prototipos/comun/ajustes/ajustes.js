// Los ajustes, los mismos en la pantalla principal y en el menú de una vida: la dificultad, el guardado automático y las copias de seguridad.
import { limpio } from '../objetos/piezas.js';
import { CUALES, DETALLES, eligeGolpes, FORMAS, leerPartidos } from '../partidos/preferencia.js';

const caso = ({ accion, elegido, texto, detalle = '' }, para) => `<button class="caso" data-${para}="${accion}"${elegido === undefined ? '' : ` aria-current="${elegido}"`}>${texto}${detalle && `<small>${detalle}</small>`}</button>`;

/** Cómo se juegan sus partidos. Los textos y los tipos de partido son los del motor. */
function dePartidos({ intervenciones, tiposDePartido, detalles }, para) {
  const { forma, cuales, detalle, porTipo } = leerPartidos(); const del = Object.fromEntries(detalles.map((d) => [d.clave, d]));
  const deGolpes = [forma, ...Object.values(porTipo)].some(eligeGolpes) ? `<p>Cómo elegís cada golpe.</p>
  ${DETALLES.map((d) => caso({ accion: `partidos:detalle.${d}`, elegido: d === detalle, texto: del[d].nombre, detalle: del[d].texto }, para)).join('')}` : ''; const de = Object.fromEntries(intervenciones.map((i) => [i.clave, i.clave === 'todo' ? { ...i, nombre: 'Jugarlo completo' } : i]));
  return `<h3>Partidos</h3><p>Cómo jugás los tuyos. Vale para todas tus vidas. Por ahora, los singles.</p>
  ${FORMAS.map((f) => caso({ accion: `partidos:forma.${f}`, elegido: f === forma, texto: de[f].nombre, detalle: de[f].texto }, para)).join('')}
  ${deGolpes}
  <p>En cuáles. Los importantes: Liga, Copa, Argentino, República, Grand Slam, Super Series, Selección, WTT y Europa.</p>
  <div class="parejos">${CUALES.map((c) => caso({ accion: `partidos:cuales.${c.clave}`, elegido: c.clave === cuales, texto: c.nombre }, para)).join('')}</div>
  <p>Cada tipo de partido puede tener la suya: tocalo para cambiarla.</p>
  ${tiposDePartido.map((t) => caso({ accion: `partidos:tipo.${t.clave}`, elegido: Boolean(porTipo[t.clave]), texto: t.nombre, detalle: porTipo[t.clave] ? de[porTipo[t.clave]].nombre : 'Como los demás' }, para)).join('')}`;
}

/**
 * @param {{ ajustes: object, automatico: string, automaticos: Array<{ clave: string, texto: string }>, vidas: object[], traer?: string }} d `ajustes`: los del motor; `vidas`: de las que se puede sacar una copia; `traer`, solo en la pantalla principal: el botón para traer una
 * @param {'a'|'menu'} para quién atiende los botones: la pantalla o el menú
 */
export const deAjustes = ({ ajustes, automatico, automaticos, vidas, traer = '' }, para) => `<h2 data-llave>Ajustes</h2>
  <h3>Dificultad</h3><p>Cuánto te leen el juego los rivales. Vale para todas tus vidas.</p>
  ${ajustes.dificultades.map((d) => caso({ accion: `dificultad:${d.clave}`, elegido: d.clave === ajustes.dificultad, texto: d.nombre, detalle: d.texto }, para)).join('')}
  ${dePartidos(ajustes, para)}
  <h3>Guardado automático</h3><p>Además de cuando guardás vos. Reemplaza lo que tenías guardado.</p>
  <div class="parejos">${automaticos.map((a) => caso({ accion: `automatico:${a.clave}`, elegido: a.clave === automatico, texto: a.texto }, para)).join('')}</div>
  <h3>Copia de seguridad</h3><p>Las vidas se guardan en este navegador: si se borran sus datos, se pierden. Con una copia las podés recuperar o pasar a otro aparato.</p>
  ${vidas.map((v) => caso({ accion: `copiar:${v.lugar}`, texto: `Guardar una copia de ${limpio(v.nombre)}`, detalle: `Semana ${v.semana} de ${v.anio}` }, para)).join('')}${traer}`;

/** Baja la copia de una vida a las descargas. Devuelve cómo se llama el archivo. */
export async function bajarCopia(vidas, lugar) {
  const { archivo, nombre } = await vidas.copiar(lugar); const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); return nombre;
}
