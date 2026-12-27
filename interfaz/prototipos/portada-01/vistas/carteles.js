// Los carteles de la pantalla principal: confirmar que se borra una vida, elegir desde dónde seguir y los ajustes.
import { deAjustes } from '../../comun/ajustes/ajustes.js';
import { limpio } from '../../comun/objetos/piezas.js';

export const deBorrar = (v) => `<h2>¿Borrar la vida de ${limpio(v.nombre)}?</h2><p>Se borra del todo y no se puede recuperar. Si la querés conservar, antes guardá una copia desde Ajustes.</p>
  <button class="oro" data-a="cerrar">No, dejarla</button><button class="borde rojo" data-a="borrarYa:${v.lugar}">Borrar esta vida</button>`;

const semana = ({ semana: s, anio }) => `Semana ${s} de ${anio}`;
/** Se cerró el juego con algo sin guardar: se sigue desde ahí o desde lo guardado. */
export const deRetomar = (v) => `<h2>${limpio(v.nombre)} tenía cosas sin guardar</h2><p>El juego se cerró antes de que guardaras. ¿Desde dónde seguís?</p>
  <button class="oro" data-a="retomar:${v.lugar}">Desde donde estaba<small>${semana(v.rescate)}</small></button><button class="borde" data-a="desdeLoGuardado:${v.lugar}">Desde lo que guardé<small>${semana(v)}. Lo de después se pierde</small></button>`;

export function ajustesDeLaMesa(ajustes, { automatico, automaticos }, enLaMesa) {
  const traer = `<label class="caso">Traer una copia<small>${enLaMesa.includes(null) ? 'Se suma en un lugar libre de la mesa' : 'Los tres lugares están ocupados: primero borrá una vida'}</small><input type="file" ${enLaMesa.includes(null) ? '' : 'disabled'}></label>`;
  return `${deAjustes({ ajustes, automatico, automaticos, vidas: enLaMesa.filter(Boolean), traer }, 'a')}<button class="borde" data-a="cerrar">Cerrar</button>`;
}
