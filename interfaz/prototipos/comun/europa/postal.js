// La postal de la mudanza: la de Mirandela al llegar y la del barrio al volver.

import { escudoDe } from '../escudo.js';
import { limpio } from '../objetos/piezas.js';
import { equipoDe } from './equipos.js';

const foto = (nombre) => new URL(`./imagenes/postal-${nombre}.webp`, import.meta.url).href;
/** La foto de una postal, para abrirla antes de mostrarla. */
export const fotoDe = ({ cual }) => foto(cual);

const LLEGA = ({ equipo, tipo, hasta }) => ({
  llega: true, cual: 'mirandela', saludo: 'Mirandela', escudo: equipo, titulo: '¡Llegaste a Mirandela!',
  texto: `Desde hoy vivís y entrenás en el centro, y jugás para ${equipo}${tipo === 'medioAnio' ? '. En medio año volvés' : ` hasta ${hasta.texto.split(' · ')[1].toLowerCase().replace(' ', ' de ')}`}.`,
});
const VUELVE = { llega: false, cual: 'barrio', saludo: 'Argentina', escudo: null, titulo: '¡De vuelta en casa!', texto: 'Se terminó tu tiempo en Mirandela. Volvés a tu club y a los torneos de acá.' };

/** Qué postal toca entre una semana y la otra, o `null`. @param {object|null} antes `europa` de `inicioJugador` antes de avanzar @param {object|null} despues y después */
export function mudanzaDe(antes, despues) {
  if (despues && antes?.equipo !== despues.equipo) return LLEGA(despues);
  return antes && !despues ? VUELVE : null;
}

export function postal({ cual, saludo, escudo, titulo, texto }) {
  const equipo = escudo && equipoDe(escudo);
  return `<article class="postal"><figure style="background-image:url(${foto(cual)})"><b>Saludos desde</b><strong>${saludo}</strong></figure>
    <div class="dorso"><div><h2>${titulo}</h2><p>${limpio(texto)}</p></div><i class="estampilla">${equipo ? escudoDe(equipo.id, equipo.nombre, equipo.identidad) : '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M0 0h60v60H0z" fill="#7cc0ea"/><path d="M0 20h60v20H0z" fill="#fff"/><circle cx="30" cy="30" r="7" fill="#f2b01e"/></svg>'}</i></div></article>`;
}
