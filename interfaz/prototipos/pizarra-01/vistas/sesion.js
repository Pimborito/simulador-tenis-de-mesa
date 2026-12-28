// La sesión del alumno: hace la del grupo o la que le arma su entrenador, con hasta tres ejercicios.

import { limpio } from '../../comun/objetos/piezas.js';

const opcion = (o, elegidos, maximo) => {
  const puesto = elegidos.includes(o.clave);
  return `<button data-a="ejercicio:${o.clave}" aria-pressed="${puesto}" ${puesto || elegidos.length < maximo ? '' : 'disabled'}><b>${limpio(o.nombre)}</b><small>${limpio(o.trabaja.join(', '))}</small></button>`;
};

export function suSesion({ nombre, sesion }, { eligiendo }) {
  if (!sesion) return '';
  if (eligiendo) {
    return `<h2 data-parte="sesion">Su sesión</h2><p class="nota">Elegí hasta ${sesion.maximo} ejercicios. Los trabaja en cada turno, hasta que se lo cambies.</p><div class="lista-de-ejercicios">${sesion.opciones.map((o) => opcion(o, eligiendo, sesion.maximo)).join('')}</div>
      <div class="dos-caminos pegado-abajo"><button class="linea" data-a="armar">Dejarla como estaba</button><button class="tinta" data-a="guardarSesion" ${eligiendo.length ? '' : 'disabled'}>Listo${eligiendo.length ? ` (${eligiendo.length})` : ''}</button></div>`;
  }
  return `<h2 data-parte="sesion">Su sesión</h2>${sesion.ejercicios.length ? `<ol class="su-sesion">${sesion.ejercicios.map((e) => `<li>${limpio(e.nombre)}</li>`).join('')}</ol>` : `<p class="nota">Hace la del grupo. Si querés que ${limpio(nombre)} trabaje algo puntual, armale una.</p>`}
    <div class="botones"><button class="tinta" data-a="armar">${sesion.ejercicios.length ? 'Cambiarla' : 'Armarle una'}</button>${sesion.ejercicios.length ? '<button class="linea" data-a="conElGrupo">Que vuelva con el grupo</button>' : ''}</div>`;
}
