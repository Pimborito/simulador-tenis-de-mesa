// Cómo es el personaje del usuario (v0.111.0; opciones en data/aspecto.js): `usuario.aspecto` = { cuerpo, cara, piel, pelo, colorDePelo, anteojos, barba }, elegido al crear la vida.
// La barba (v0.142.0) empieza en ninguna y se cambia después, cuando quiera (`cambiarBarba`).
// Lo que no se elige sale de la semilla, el id y el nombre, sin gastar el azar de la partida: el mundo da igual que sin esto.
// Los profes (v0.144.0, `personaDelProfe`) usan las mismas opciones, pero lo suyo no se guarda: sale siempre igual de su id y su nombre.

import { ANTEOJOS, ASPECTO, BARBA, PAREJA_VISTA, SE_HEREDA } from '../../data/aspecto.js';
import { NOMBRES } from '../../data/nombres.js';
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

/** Una clave de `opciones`, según el peso `alAzar` de cada una (1 si falta). */
const sortear = (azar, opciones, sexo) => azar.elegirPonderado(Object.fromEntries(Object.entries(opciones).map(([clave, { alAzar: peso = 1 }]) => [clave, peso[sexo] ?? peso])));

const barbaAlAzar = ({ id, nombre }, semilla) => sortear(crearAzar(hashDeTexto(`${semilla}|${id}|${nombre}|barba`)), BARBA.opciones);

/**
 * El aspecto completo: lo elegido, lo que hereda y el resto al azar.
 * @param {object} usuario el personaje recién creado (id, nombre y sexo)
 * @param {{ semilla: number, elegido?: object|null, padre?: object|null }} op semilla: la de la partida; padre: el aspecto del que hereda
 */
export function crearAspecto({ id, nombre, sexo }, { semilla, elegido, padre = null }) {
  const azar = crearAzar(hashDeTexto(`${semilla}|${id}|${nombre}`));
  const hereda = (parte) => (padre && SE_HEREDA.includes(parte) && padre[parte] !== 'canas' ? padre[parte] : null);
  const partes = Object.entries(ASPECTO).map(([parte, { opciones }]) => {
    const sorteado = sortear(azar, opciones, sexo); // se sortea siempre, así elegir una parte no cambia las otras
    return [parte, elegido?.[parte] ?? hereda(parte) ?? sorteado];
  });
  return { ...Object.fromEntries(partes), anteojos: elegido?.anteojos ?? azar.chance(ANTEOJOS.alAzar), barba: BARBA.alEmpezar };
}

/**
 * Cómo es un profe de un club, para dibujarlo: la edad, el sexo (el de su nombre) y el aspecto. El cuerpo técnico de un centro no es una persona: todo en null.
 * @param {{ id?: string, nombre: string, edad?: number }} profe @param {number} semilla la de la partida
 */
export function personaDelProfe({ id, nombre, edad }, semilla) {
  if (!edad) return { edad: null, sexo: null, aspecto: null };
  const sexo = NOMBRES.f.includes(nombre.split(' ')[0]) ? 'f' : 'm';
  const barba = sexo === BARBA.sexo ? barbaAlAzar({ id, nombre }, semilla) : BARBA.alEmpezar;
  return { edad, sexo, aspecto: { ...crearAspecto({ id, nombre, sexo }, { semilla }), barba } };
}

/**
 * Cómo es un alumno, para dibujarlo (v0.156.0): como los profes, sale de su id y su nombre y no se guarda; la barba, desde la edad en que se puede.
 * @param {{ id: string, nombre: string, sexo: string, edad: number }} alumno @param {number} semilla la de la partida
 */
export function aspectoDeUnJugador({ id, nombre, sexo, edad }, semilla, padre = null) {
  const barba = sexo === BARBA.sexo && edad >= BARBA.desdeEdad ? barbaAlAzar({ id, nombre }, semilla) : BARBA.alEmpezar;
  return { ...crearAspecto({ id, nombre, sexo }, { semilla, padre }), barba };
}

/**
 * Cómo se ve su pareja (v0.180.2): no se guarda; sale del usuario y de su nombre, así es siempre la misma y cumple años con él.
 * @returns {{ edad: number, aspecto: object }}
 */
export function parejaVista({ nombre, sexo }, usuario, semilla) {
  const id = `pareja|${usuario.id}`;
  const { diferenciaDeEdad: d, edadMinima } = PAREJA_VISTA;
  const edad = Math.max(edadMinima, usuario.edad + (hashDeTexto(`${semilla}|${id}|${nombre}|edad`) % (2 * d + 1)) - d);
  return { edad, aspecto: aspectoDeUnJugador({ id, nombre, sexo, edad }, semilla) };
}

/** Cómo se ve un hijo (v0.180.2): sale de su nombre y de cuándo nació, y hereda la piel y el color de pelo del usuario. */
export const aspectoDeUnHijo = ({ nombre, sexo, nacio }, edad, usuario, semilla) =>
  aspectoDeUnJugador({ id: `hijo|${usuario.id}|${nacio}`, nombre, sexo, edad }, semilla, usuario.aspecto);

/** Por qué no puede cambiarse la barba hoy (null si puede). */
export const motivoDeNoBarba = ({ edad }) => (edad < BARBA.desdeEdad ? `La barba se elige desde los ${BARBA.desdeEdad} años` : null);

/** Le cambia la barba. @param {string} barba clave de BARBA.opciones */
export function cambiarBarba(usuario, barba) {
  const motivo = motivoDeNoBarba(usuario); if (motivo) return { ok: false, motivo };
  if (!Object.hasOwn(BARBA.opciones, barba ?? '')) return { ok: false, motivo: 'Elegí una de las barbas que hay' };
  usuario.aspecto.barba = barba;
  return { ok: true };
}
