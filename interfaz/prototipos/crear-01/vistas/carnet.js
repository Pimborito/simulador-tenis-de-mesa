// El carnet que se va llenando: con la persona en grande mientras se elige cómo es, y con su foto, su nombre y su club mientras se completa la planilla.

import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';

export const deJugar = (sexo) => (sexo === 'f' ? 'jugadora' : 'jugador');
const deEntrenar = (sexo) => (sexo === 'f' ? 'entrenadora' : 'entrenador');

export function carnet({ paso, vida, opciones, zona, club, edad }) {
  const titulo = paso === 1 ? 'Una Vida de Mesa' : club.nombre;
  const abajo = paso === 1
    ? `<div class="sexo">${opciones.sexos.map((s) => `<button data-a="sexo:${s.clave}" aria-pressed="${s.clave === vida.sexo}">${s.texto}</button>`).join('')}</div>`
    : `<div class="datos"><h2>${limpio(vida.nombre.trim()) || '<i>Sin nombre</i>'}</h2><p>${edad} años</p><p>${opciones.estilos.find((e) => e.clave === vida.estilo).texto}</p><p>${zona.texto}</p></div>`;
  return `<header>${paso === 1 ? '' : escudoDe(club.id, club.nombre, club.identidad)}<div><small>Carnet de ${(vida.arranque === opciones.deAyudante.arranque ? deEntrenar : deJugar)(vida.sexo)}</small><b>${limpio(titulo)}</b></div></header>
    <div class="retrato"><canvas aria-hidden="true"></canvas></div>${abajo}`;
}
