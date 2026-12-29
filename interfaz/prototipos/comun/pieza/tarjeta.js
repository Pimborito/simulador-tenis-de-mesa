// La tarjeta de quién es, arriba a la izquierda, y la fecha con la plata, arriba a la derecha: van sobre la habitación y sobre la oficina.
import { escudoDe } from '../escudo.js';
import { limpio } from '../objetos/piezas.js';

/** @param {{ persona: object, renglon: string, club: object|null, abajo?: string, fecha: string, saldo: string }} de `renglon`: lo que va debajo del nombre, ya escrito en HTML; `abajo`: lo que va en lugar del nombre del club */
export const tarjeta = ({ persona, renglon, club, abajo, fecha, saldo }) => `<div class="persona">${club ? escudoDe(club.id, club.nombre, club.identidad) : ''}<div><h1>${limpio(persona.completo)}</h1><p>${renglon}</p><p>${limpio(abajo || (club?.nombre ?? 'Sin club'))}</p></div></div><p class="hoy"><span>${limpio(fecha)}</span><b id="saldo">${limpio(saldo)}</b></p>`;
