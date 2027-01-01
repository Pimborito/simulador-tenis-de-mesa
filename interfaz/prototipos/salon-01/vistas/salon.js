// El salón como se ve al entrar: sobre el dibujo, un lugar para tocar en cada cosa y su cartel, y el escudo del club en la entrada y en la pared. Solo arma el HTML.

import { limpio } from '../../comun/objetos/piezas.js';
import { MEDIDAS } from '../medidas.js';

const pct = (n, de) => `${(n / de * 100).toFixed(2)}%`;
const enLaImagen = ([x, y, w, h], { ancho, alto }) => `--x:${pct(x, ancho)};--y:${pct(y, alto)};--w:${pct(w, ancho)};--h:${pct(h, alto)}`;
const enElPunto = ([x, y], { ancho, alto }) => `--x:${pct(x, ancho)};--y:${pct(y, alto)}`;
const semanas = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;

/** El escudo del club en un lugar del dibujo. */
const escudoEn = (dibujo, e, { ancho, alto }) => `<span class="escudo" style="--x:${pct(e.x, ancho)};--y:${pct(e.y, alto)};--w:${pct(e.ancho, ancho)};--h:${pct(e.alto, alto)};--giro:${e.giro}deg">${dibujo}</span>`;

/** Los escudos que se ven: el del cartel de la entrada y, con las paredes pintadas, el grande. */
export function escudos(dibujo, medidas, conParedNueva) {
  const { escudos: donde } = medidas;
  return (conParedNueva ? [donde.nuevo, donde.pared] : [donde.viejo]).map((e) => escudoEn(dibujo, e, medidas)).join('');
}

/** Lo que dice el cartel de un lugar, o nada si no hace falta ninguno. */
function queDice(l) {
  if (l.estado === 'obra') return { texto: l.quedan ? `Faltan ${semanas(l.quedan)}` : 'En obra', clase: 'en-obra' };
  if (l.estado === 'anotada') return { texto: `${l.corto}: anotada`, clase: 'anotada' };
  if (l.estado === 'puesta') return l.gastada ? { texto: 'Hay que renovar', clase: 'gastada' } : null;
  return { texto: l.motivo ? l.corto : `+ ${l.corto}`, clase: l.motivo ? 'no-se-puede' : 'nuevo' };
}
const cartelDe = (abre, dice, punto, medidas, nombre) => (dice && punto ? `<button class="marca ${dice.clase}" data-a="abrir:${abre}" style="${enElPunto(punto, medidas)}" aria-label="${limpio(nombre)}: ${limpio(dice.texto)}">${limpio(dice.texto)}</button>` : '');

/** Lo que ocupan las mesas que entran en el local, para tocar cualquiera de ellas. */
function todasLasMesas(cajas) {
  const x = Math.min(...cajas.map((c) => c[0])); const y = Math.min(...cajas.map((c) => c[1]));
  return [x, y, Math.max(...cajas.map((c) => c[0] + c[2])) - x, Math.max(...cajas.map((c) => c[1] + c[3])) - y];
}

function delasMesas(m, medidas) {
  const { anotadas } = m; const otra = medidas.mesas[m.hay + anotadas.mesas];
  const dice = anotadas.mesas || anotadas.torneo || anotadas.vender || anotadas.renovar ? { texto: 'Mesas: anotado', clase: 'anotada' } : m.gastadas ? { texto: 'Mesas: hay que renovar', clase: 'gastada' } : null;
  const lugar = m.hay < m.maximo && !dice && otra;
  const centro = (c) => [c[0] + c[2] / 2, c[1] + c[3] / 2];
  return `<button class="zona" data-a="abrir:mesas" style="${enLaImagen(todasLasMesas(medidas.mesas.slice(0, Math.max(2, m.hay))), medidas)}" aria-label="Las mesas: ${m.hay}"></button>
    ${lugar ? cartelDe('mesas', { texto: '+ Mesa', clase: 'nuevo' }, centro(otra), medidas, 'Sumar una mesa') : ''}
    ${dice ? cartelDe('mesas', dice, centro(medidas.mesas[0]), medidas, 'Las mesas') : ''}`;
}

function delCentro(centro, medidas) {
  const punto = medidas.carteles.centro;
  if (centro.estado === 'puesta') return cartelDe('centro', { texto: 'Alto rendimiento', clase: 'puesto' }, punto, medidas, 'El centro');
  if (centro.estado === 'obra') return cartelDe('centro', { texto: `Faltan ${semanas(centro.enObra.quedan)}`, clase: 'en-obra' }, punto, medidas, 'Alto rendimiento');
  return centro.abrir?.puede ? cartelDe('centro', { texto: '+ Alto rendimiento', clase: 'nuevo' }, punto, medidas, 'Abrirlo') : '';
}

/** Todo lo que va arriba del dibujo. */
export function marcas({ salon, escudo, vista }) {
  const medidas = MEDIDAS[vista];
  const lugares = salon.lugares.map((l) => {
    const caja = medidas.zonas[l.zona];
    const toque = caja ? `<button class="zona" data-a="abrir:lugar:${l.zona}" style="${enLaImagen(caja, medidas)}" aria-label="${limpio(l.nombre)}"></button>` : '';
    return { toque, cartel: cartelDe(`lugar:${l.zona}`, queDice(l), medidas.carteles[l.estado === 'obra' ? `obra-${l.zona}` : l.zona], medidas, l.nombre) };
  });
  const piso = salon.lugares.find((l) => l.zona === 'piso').estado === 'puesta';
  // primero todo lo que se toca y después los carteles, para que ninguno quede tapado
  return `${delasMesas(salon.mesas, medidas)}${lugares.map((l) => l.toque).join('')}${escudos(escudo, medidas, piso)}${lugares.map((l) => l.cartel).join('')}${delCentro(salon.centro, medidas)}`;
}
