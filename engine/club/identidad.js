// La identidad de un club que no es del catálogo (v0.107.0; piezas en data/identidadDeClubes.js): `club.identidad` = { escudo: { forma, fondo, dibujo, iniciales, colores: [3] },
// camiseta: { patron, colores: [3] } }, todo claves. El escudo lleva un dibujo o las iniciales, nunca los dos. Los del catálogo no la llevan: la interfaz los dibuja por su id.
// La de los que nacen en la partida sale de su id y su nombre, sin gastar el azar de la partida: el mundo da igual que sin esto.

import { CLUBES } from '../../data/clubes.js';
import { COLORES, DIBUJOS, DISTANCIA_ENTRE_COLORES, FONDOS, FORMAS, INICIALES, PATRONES, SOLO_DE_DETALLE } from '../../data/identidadDeClubes.js';
import { crearAzar } from '../azar.js';
import { hashDeTexto } from '../util.js';

const DEL_CATALOGO = new Set(CLUBES.map((c) => c.id));
/** Si el club tiene su escudo y su camiseta dibujados. */
export const esDelCatalogo = (id) => DEL_CATALOGO.has(id);

const partes = (clave) => { const n = parseInt(COLORES[clave][1].slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Si dos colores se confunden cuando van juntos: la distancia pesa más el verde y el rojo, como el ojo (la misma cuenta que la interfaz). */
export function seConfunden(uno, otro) {
  const [a, b] = [partes(uno), partes(otro)];
  const rojo = (a[0] + b[0]) / 2;
  const [r, g, z] = a.map((v, i) => v - b[i]);
  return Math.sqrt((2 + rojo / 256) * r * r + 4 * g * g + (2 + (255 - rojo) / 256) * z * z) < DISTANCIA_ENTRE_COLORES;
}

/** Por qué no sirven esos tres colores (el principal, el segundo y el de los detalles), o null. */
function motivoDeNoColores(colores) {
  if (!Array.isArray(colores) || colores.length !== 3 || !colores.every((c) => Object.hasOwn(COLORES, c))) return 'Hacen falta tres colores de la paleta';
  const mal = colores.slice(0, 2).find((c) => SOLO_DE_DETALLE.includes(c));
  if (mal) return `El ${COLORES[mal][0].toLowerCase()} solo puede ir de tercer color`;
  const repetido = colores.find((c, i) => colores.indexOf(c) !== i);
  if (repetido) return `El color ${COLORES[repetido][0].toLowerCase()} está dos veces`;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (seConfunden(colores[i], colores[j])) return `${COLORES[colores[i]][0]} y ${COLORES[colores[j]][0].toLowerCase()} se confunden`;
  return null;
}

const limpias = (texto) => String(texto ?? '').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();

/**
 * Revisa una identidad elegida por el usuario.
 * @returns {{ ok: true, identidad: object } | { ok: false, motivo: string }} la identidad lista para guardar (solo con lo suyo y las iniciales en mayúscula)
 */
export function revisarIdentidad(elegida) {
  const no = (motivo) => ({ ok: false, motivo });
  const { escudo, camiseta } = elegida ?? {};
  if (!escudo || !camiseta) return no('Faltan el escudo o la camiseta');
  if (!Object.hasOwn(FORMAS, escudo.forma)) return no('Esa forma de escudo no existe');
  if (!Object.hasOwn(FONDOS, escudo.fondo)) return no('Ese fondo de escudo no existe');
  if (!Object.hasOwn(PATRONES, camiseta.patron)) return no('Ese patrón de camiseta no existe');
  const dibujo = escudo.dibujo ?? null;
  const iniciales = dibujo ? null : limpias(escudo.iniciales);
  if (dibujo && !Object.hasOwn(DIBUJOS, dibujo)) return no('Ese dibujo no existe');
  if (!dibujo && !iniciales) return no('El escudo lleva un dibujo o las iniciales');
  if (iniciales && [...iniciales].length > INICIALES.maximo) return no(`Entran hasta ${INICIALES.maximo} iniciales`);
  const motivo = motivoDeNoColores(escudo.colores) ?? motivoDeNoColores(camiseta.colores);
  if (motivo) return no(motivo);
  return { ok: true, identidad: { escudo: { forma: escudo.forma, fondo: escudo.fondo, dibujo, iniciales, colores: [...escudo.colores] }, camiseta: { patron: camiseta.patron, colores: [...camiseta.colores] } } };
}

/** Las iniciales de un nombre, sin las palabras chicas. */
function inicialesDe(nombre) {
  const palabras = nombre.split(/\s+/).map(limpias).filter((p) => p && !INICIALES.palabrasQueNoCuentan.includes(p.toLowerCase()));
  return palabras.slice(0, INICIALES.maximo).map((p) => [...p][0]).join('');
}

function sortear(club, azar) {
  const claves = Object.keys(COLORES);
  let colores;
  do { colores = azar.mezclar(claves).slice(0, 3); } while (motivoDeNoColores(colores));
  const iniciales = azar.chance(INICIALES.chanceAlAzar) ? inicialesDe(club.nombre) || null : null;
  return {
    escudo: { forma: azar.elegir(Object.keys(FORMAS)), fondo: azar.elegir(Object.keys(FONDOS)), dibujo: iniciales ? null : azar.elegir(Object.keys(DIBUJOS)), iniciales, colores },
    camiseta: { patron: azar.elegir(Object.keys(PATRONES)), colores: [...colores] },
  };
}

/** Si dos identidades se parecen de más: los mismos dos colores principales, o la misma figura en la misma forma. */
function seParecen({ escudo: a }, { escudo: b }) {
  const mismosColores = [...a.colores.slice(0, 2)].sort().join() === [...b.colores.slice(0, 2)].sort().join();
  return mismosColores || (a.forma === b.forma && a.dibujo === b.dibujo && a.iniciales === b.iniciales);
}

const VUELTAS = 200;
/** Le pone una identidad al azar, distinta de las que ya hay (también de las de los clubes que cerraron). No toca a los del catálogo ni a los que ya tienen. */
export function ponerIdentidadAlAzar(mundo, club) {
  if (esDelCatalogo(club.id) || club.identidad) return;
  const azar = crearAzar(hashDeTexto(`${club.id}|${club.nombre}`));
  const otras = mundo.clubes.filter((c) => c !== club && c.identidad).map((c) => c.identidad);
  let identidad;
  for (let i = 0; i < VUELTAS; i++) {
    identidad = sortear(club, azar);
    if (!otras.some((otra) => seParecen(identidad, otra))) break;
  }
  club.identidad = identidad;
}

/** El dueño le cambia el diseño de la camiseta a su club, cuando quiera y gratis. El escudo y los colores quedan como los tiene. @returns {{ ok: boolean, motivo?: string, identidad?: object }} */
export function cambiarIdentidad(partida, elegida) {
  if (!partida.club) return { ok: false, motivo: 'No tenés un club propio' };
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  if (esDelCatalogo(club.id)) return { ok: false, motivo: 'Este club ya tiene su escudo y su camiseta de siempre' };
  const r = revisarIdentidad(elegida);
  if (!r.ok) return r;
  const { escudo, camiseta } = r.identidad;
  if (JSON.stringify(escudo) !== JSON.stringify(club.identidad.escudo)) return { ok: false, motivo: 'El escudo del club no se cambia' };
  if (camiseta.colores.join() !== club.identidad.camiseta.colores.join()) return { ok: false, motivo: 'Los colores del club no se cambian' };
  club.identidad = r.identidad;
  return r;
}
