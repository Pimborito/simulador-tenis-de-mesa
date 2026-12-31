// Una pantalla que es una ficha con pestañas (el perfil, el club): a un costado, el dibujo de la pestaña y, al otro, su papel. Se usa con `crearPantalla` y `primero`.

import { limpio } from './piezas.js';

/**
 * @param {Record<string, { nombre: string | ((datos: object) => string), alLado: (dato: object, s: object) => string, ficha: (dato: object, s: object) => string, avisa?: (dato: object) => boolean, esta?: (dato: object) => boolean }>} cuales
 *   qué va en cada pestaña: `dato` es lo suyo y `s`, el estado de la pantalla, con todos los datos en `s.datos`; `avisa` le pone el punto rojo y, si `esta` dice que no, la pestaña no aparece
 * @returns {object} los `objetos` de `crearPantalla`
 */
export function conPestanas(cuales) {
  const nombreDe = ({ nombre }, datos) => limpio(typeof nombre === 'function' ? nombre(datos) : nombre);
  const pestanas = (elegida, datos) => `<nav class="pestanas">${Object.entries(cuales).filter(([clave, p]) => p.esta?.(datos[clave]) ?? true).map(([clave, p]) => `<button data-a="abrir:${clave}" aria-pressed="${clave === elegida}"${p.avisa?.(datos[clave]) ? ' class="avisa"' : ''}>${nombreDe(p, datos)}</button>`).join('')}</nav>`;
  return Object.fromEntries(Object.entries(cuales).map(([clave, { alLado, ficha }]) => [clave, { vista: (dato, s) => `<div class="vitrina">${alLado(dato, s)}</div><div class="ficha">${pestanas(clave, s.datos)}<article class="papel">${ficha(dato, s)}</article></div>` }]));
}

/** El jugador de pie, con cosas alrededor. @param {{ foto: string, mano: string }} figura */
export const deCuerpoEntero = ({ foto, mano }, ...alrededor) => `<div class="objeto figura ${mano}"><img class="cuerpo-entero" src="${foto}" alt="" decoding="sync">${alrededor.join('')}</div>`;
