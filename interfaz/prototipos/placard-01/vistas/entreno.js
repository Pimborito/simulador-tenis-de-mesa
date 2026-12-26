// Cómo viene entrenando para su edad y su lugar entre los mejores del club, en el papel de la camiseta.

import { coloresDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const LUGARES = 8; // los que entrenan juntos en cada club
const SELLOS = { flojo: ['mal', 'Flojo'], normal: ['bien', 'Bien'], bueno: ['muy-bien', 'Muy bien'] };

/** Su lugar en el grupo de un club, en pocas palabras. */
export const enElGrupo = ({ clave, faltan }) => ({ adentro: 'Estás adentro', entraria: 'Entrarías' })[clave] ?? `Te ${faltan === 1 ? 'falta' : 'faltan'} ${plural(faltan, 'punto', 'puntos')}`;

const DICHOS = {
  adentro: () => ['Estás adentro', `Entrenás con los ${LUGARES} mejores del club.`],
  entraria: () => ['Te ganaste el lugar', `Desde esta semana entrenás con los ${LUGARES} mejores del club.`],
  afuera: (g) => [`${enElGrupo(g)} de nivel`, `Con ese nivel entrenarías con los ${LUGARES} mejores del club.`],
};
const pelotas = (cuantas, clase = '') => `<i class="${clase}"></i>`.repeat(cuantas);
/** Los lugares, uno por pelotita: la suya va con el color del club, en la fila o esperando al costado. */
function grupoDeLosMejores(grupo, escudo) {
  const adentro = grupo.clave !== 'afuera'; const [titulo, texto] = DICHOS[grupo.clave](grupo);
  return `<div class="los-mejores ${grupo.clave}" style="--mia:${coloresDe(escudo)[0]}"><div class="lugares" aria-hidden="true"><span>${pelotas(LUGARES - adentro)}${adentro ? pelotas(1, 'mia') : ''}</span>${adentro ? '' : pelotas(1, 'mia')}</div><p><b>${titulo}</b>${texto}</p></div>`;
}

/** @param {{ entrenamiento: { clave: string, texto: string }, grupo: object|null, escudo: string }} d sin `grupo` (viviendo afuera), solo cómo entrena */
export function comoEntreno({ entrenamiento, grupo, escudo }) {
  const [tono, sello] = SELLOS[entrenamiento.clave];
  return `<h3 data-parte="entreno">Cómo entreno</h3><div class="mi-entrenamiento"><p class="sello ${tono}">${sello}</p><p>${limpio(entrenamiento.texto)}</p></div>${grupo ? grupoDeLosMejores(grupo, escudo) : ''}`;
}
