// Los carteles de la pantalla principal: confirmar que se borra una vida y los ajustes.
import { limpio } from '../../comun/objetos/piezas.js';

export const deBorrar = (v) => `<h2>¿Borrar la vida de ${limpio(v.nombre)}?</h2><p>Se borra del todo y no se puede recuperar. Si la querés conservar, antes guardá una copia desde Ajustes.</p>
  <button class="oro" data-a="cerrar">No, dejarla</button><button class="borde rojo" data-a="borrarYa:${v.lugar}">Borrar esta vida</button>`;

export const deAjustes = (ajustes, vidas) => `<h2>Ajustes</h2>
  <h3>Dificultad</h3><p>Cuánto te leen el juego los rivales. Vale para todas tus vidas.</p>
  ${ajustes.dificultades.map((d) => `<button class="caso" data-a="dificultad:${d.clave}" aria-current="${d.clave === ajustes.dificultad}">${d.nombre}<small>${d.texto}</small></button>`).join('')}
  <h3>Copia de seguridad</h3><p>Las vidas se guardan en este navegador: si se borran sus datos, se pierden. Con una copia las podés recuperar o pasar a otro aparato.</p>
  ${vidas.filter(Boolean).map((v) => `<button class="caso" data-a="copiar:${v.lugar}">Guardar una copia de ${limpio(v.nombre)}<small>Semana ${v.semana} de ${v.anio}</small></button>`).join('')}
  <label class="caso">Traer una copia<small>${vidas.includes(null) ? 'Se suma en un lugar libre de la mesa' : 'Los tres lugares están ocupados: primero borrá una vida'}</small><input type="file" ${vidas.includes(null) ? '' : 'disabled'}></label>
  <button class="borde" data-a="cerrar">Cerrar</button>`;
