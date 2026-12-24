// Cómo es el personaje del usuario (v0.111.0; opciones en data/aspecto.js): `usuario.aspecto` = { cuerpo, cara, piel, pelo, colorDePelo, anteojos }, elegido al crear la vida.
// Lo que no se elige sale de la semilla, el id y el nombre, sin gastar el azar de la partida: el mundo da igual que sin esto.

import { ANTEOJOS, ASPECTO, SE_HEREDA } from '../../data/aspecto.js';
import { crearAzar } from '../azar.js';
import { hashDeTexto } from '../util.js';

/** Por qué no sirve lo que eligió (null si sirve). Puede faltar todo o una parte. */
export function motivoDeNoAspecto(elegido) {
  if (elegido === undefined || elegido === null) return null;
  if (typeof elegido !== 'object' || Array.isArray(elegido)) return 'El aspecto va como { cuerpo, cara, piel, pelo, colorDePelo, anteojos }';
  for (const [parte, valor] of Object.entries(elegido)) {
    if (valor === undefined || valor === null) continue;
    if (parte === 'anteojos') { if (typeof valor !== 'boolean') return 'Los anteojos van con sí (true) o no (false)'; continue; }
    if (!Object.hasOwn(ASPECTO, parte)) return `El aspecto no tiene "${parte}"`;
    if (!Object.hasOwn(ASPECTO[parte].opciones, valor)) return `${ASPECTO[parte].texto}: no existe "${valor}"`;
  }
  return null;
}

/**
 * El aspecto completo: lo elegido, lo que hereda y el resto al azar.
 * @param {object} usuario el personaje recién creado (id, nombre y sexo)
 * @param {{ semilla: number, elegido?: object|null, padre?: object|null }} op semilla: la de la partida; padre: el aspecto del que hereda
 */
export function crearAspecto({ id, nombre, sexo }, { semilla, elegido, padre = null }) {
  const azar = crearAzar(hashDeTexto(`${semilla}|${id}|${nombre}`));
  const hereda = (parte) => (padre && SE_HEREDA.includes(parte) && padre[parte] !== 'canas' ? padre[parte] : null);
  const alAzar = (opciones) => azar.elegirPonderado(Object.fromEntries(Object.entries(opciones).map(([clave, { alAzar: peso = 1 }]) => [clave, peso[sexo] ?? peso])));
  const partes = Object.entries(ASPECTO).map(([parte, { opciones }]) => {
    const sorteado = alAzar(opciones); // se sortea siempre, así elegir una parte no cambia las otras
    return [parte, elegido?.[parte] ?? hereda(parte) ?? sorteado];
  });
  return { ...Object.fromEntries(partes), anteojos: elegido?.anteojos ?? azar.chance(ANTEOJOS.alAzar) };
}
