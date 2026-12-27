// Cómo es el personaje del usuario (v0.111.0; opciones en data/aspecto.js): `usuario.aspecto` = { cuerpo, cara, piel, pelo, colorDePelo, anteojos, barba }, elegido al crear la vida.
// La barba (v0.142.0) empieza en ninguna y se cambia después, cuando quiera (`cambiarBarba`).
// Lo que no se elige sale de la semilla, el id y el nombre, sin gastar el azar de la partida: el mundo da igual que sin esto.

import { ANTEOJOS, ASPECTO, BARBA, SE_HEREDA } from '../../data/aspecto.js';
import { crearAzar } from '../azar.js';
import { hashDeTexto } from '../util.js';

/** Por qué no sirve lo que eligió (null si sirve). Puede faltar todo o una parte. */
export function motivoDeNoAspecto(elegido) {
  if (elegido === undefined || elegido === null) return null;
  if (typeof elegido !== 'object' || Array.isArray(elegido)) return 'El aspecto va como { cuerpo, cara, piel, pelo, colorDePelo, anteojos }';
  for (const [parte, valor] of Object.entries(elegido)) {
    if (valor === undefined || valor === null) continue;
    if (parte === 'anteojos') { if (typeof valor !== 'boolean') return 'Los anteojos van con sí (true) o no (false)'; continue; }
    if (parte === 'barba') { if (valor !== BARBA.alEmpezar) return `La barba no se elige al empezar: se cambia durante la vida, desde los ${BARBA.desdeEdad} años`; continue; }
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
  return { ...Object.fromEntries(partes), anteojos: elegido?.anteojos ?? azar.chance(ANTEOJOS.alAzar), barba: BARBA.alEmpezar };
}

/** Por qué no puede cambiarse la barba hoy (null si puede). */
export const motivoDeNoBarba = ({ edad }) => (edad < BARBA.desdeEdad ? `La barba se elige desde los ${BARBA.desdeEdad} años` : null);

/** Le cambia la barba. @param {string} barba clave de BARBA.opciones */
export function cambiarBarba(usuario, barba) {
  const motivo = motivoDeNoBarba(usuario); if (motivo) return { ok: false, motivo };
  if (!Object.hasOwn(BARBA.opciones, barba ?? '')) return { ok: false, motivo: 'Elegí una de las barbas que hay' };
  usuario.aspecto.barba = barba;
  return { ok: true };
}
