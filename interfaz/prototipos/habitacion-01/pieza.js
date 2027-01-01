// La habitación armada con la partida: el cuarto con lo del club y lo que ganó, el jugador sentado en la cama y el borde de todo lo que se toca, él incluido. Todo se pinta antes de mostrarla.
import { limpio } from '../comun/objetos/piezas.js';
import { etapaDe } from '../comun/persona/edad.js';
import { archivosSentados, ropaDe, sentada } from '../comun/persona/persona.js';
import { banderaDelClub, elemento, entrePuntas, escudoPintado, foto, juntarPieza, lienzo, pintarSobre, porcentajes } from '../comun/pieza/armado.js';
import { pintarRetrato } from '../comun/pieza/familia.js';
import { MEDIDAS } from './medidas.js';
import { PERSONAS } from './personas.js';

const aca = (ruta) => new URL(ruta, import.meta.url).href;
/** Lo que se toca. El jugador va primero y el celular, que lo tiene en la mano, último: cada uno se toca por encima de los de antes. */
export const OBJETOS = { jugador: 'Mi perfil', bandera: 'Mi club', lata: 'Ahorros', laptop: 'Laptop', cuaderno: 'Cuaderno', album: 'Álbum', retrato: 'Mi familia', celular: 'Celular' };
const SIN_CLUB = ['8a7f70', 'e9dcc0'];
const NUBES = [1, 2, 3]; const MOTAS = 12;
const DE_LA_LAPTOP = ['luz', 'banda', 'encima'].map((n) => aca(`imagenes/pantalla-${n}.webp`));
const deVista = (vista, n) => aca(`imagenes/${vista}/${n}.webp`);

/** Todas las fotos de una forma de pantalla. */
export const fotosDeLaPieza = async (vista) => [...['cuarto', ...Object.keys(MEDIDAS[vista].parches)].map((n) => deVista(vista, n)), ...DE_LA_LAPTOP, ...NUBES.map((n) => aca(`imagenes/nube-${n}.webp`)), ...await archivosSentados(vista)];

/** El escritorio de la laptop con los colores del club. */
function escritorio([tela, detalle], [luz, banda, encima]) {
  const l = lienzo(luz.naturalWidth, luz.naturalHeight); const c = l.getContext('2d'); const b = lienzo(l.width, l.height); const cb = b.getContext('2d'); cb.fillStyle = `#${detalle}`; cb.fillRect(0, 0, b.width, b.height); cb.globalCompositeOperation = 'destination-in'; cb.drawImage(banda, 0, 0);
  c.fillStyle = `#${tela}`; c.fillRect(0, 0, l.width, l.height); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(luz, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(encima, 0, 0); return l;
}

/** El cuarto en una sola imagen, con lo que cambia ya puesto. */
async function pintarCuarto(vista, { club, ganado, lata, familia, persona }, colores, ropa) {
  const { foto: [w, h], puntas, parches } = MEDIDAS[vista]; const van = [...ganado, ...(lata ? [`lata-${lata}`] : [])];
  const [fondo, tela, bolsillo, escudo, laptop, ...puestos] = await Promise.all([foto(deVista(vista, 'cuarto')), foto(deVista(vista, 'tela')), foto(deVista(vista, 'bolsillo')), club && escudoPintado(club, 480), Promise.all(DE_LA_LAPTOP.map(foto)), ...van.map((n) => foto(deVista(vista, n)))]);
  const l = lienzo(w, h); const c = l.getContext('2d'); c.drawImage(fondo, 0, 0); van.forEach((n, i) => c.drawImage(puestos[i], parches[n][0], parches[n][1]));
  c.globalCompositeOperation = 'multiply'; // por encima de los pliegues de cada tela
  pintarSobre(c, parches.tela, tela, { fondo: `#${colores[0]}`, que: banderaDelClub(colores, escudo), puntas: puntas.bandera }); pintarSobre(c, parches.bolsillo, bolsillo, { fondo: `#${colores[0]}`, que: escudo, puntas: puntas.parche });
  c.globalCompositeOperation = 'source-over'; entrePuntas(c, escritorio(colores, laptop), puntas.pantalla);
  if (familia) await pintarRetrato(c, puntas.retrato, { ...persona, ropa }, familia);
  return l;
}

let ultima = null; // la que se armó recién: volver a la pieza con todo igual no la pinta de nuevo
/**
 * @param {'celular'|'pc'} vista @param {ReturnType<import('./datos.js').piezaALaVista>} datos
 * @returns {Promise<HTMLElement>} lista para poner en la pantalla, con un botón `data-a` por objeto
 */
export async function armarPieza(vista, datos) {
  const clave = JSON.stringify([vista, datos.persona, datos.club, datos.ganado, datos.lata, datos.lesion, datos.pendientes, datos.familia]); if (ultima?.clave === clave) return ultima.pieza;
  const m = MEDIDAS[vista]; const { aspecto, sexo, edad } = datos.persona; const suya = PERSONAS[vista][etapaDe(edad)]; const zonas = { ...m.zonas, ...suya?.zonas }; const ropa = await ropaDe(datos.club); const colores = datos.club ? ropa : SIN_CLUB;
  const [cuarto, p] = await Promise.all([pintarCuarto(vista, datos, colores, ropa), sentada({ aspecto, sexo, edad, ropa }, vista)]); const [w, h] = m.foto; const cielo = m.parches.cielo;
  const contornos = { ...m.contornos, lata: m.contornos.lata[datos.lata], celular: (suya?.celular ?? m.contornos.celular)[aspecto.cuerpo] };
  const adornos = [
    elemento(`<div class="cielo" style="${porcentajes([cielo[0] / w, cielo[1] / h, cielo[2] / w, cielo[3] / h])};--por-donde:url(${deVista(vista, 'cielo')})">${NUBES.map((n) => `<i style="background-image:url(${aca(`imagenes/nube-${n}.webp`)})"></i>`).join('')}</div>`),
    elemento('<div class="sol"></div>'), elemento(`<div class="polvo">${Array.from({ length: MOTAS }, (_, i) => `<i style="--i:${i};--x:${(i * 37) % 44};--y:${(i * 23) % 26}"></i>`).join('')}</div>`),
  ];
  const carteles = datos.lesion ? { jugador: `<span class="alerta">${datos.lesion.map(limpio).join('<br>')}</span>` } : {};
  const pieza = juntarPieza({ vista, medidas: m, cuarto, persona: p, cosas: Object.fromEntries(Object.entries(OBJETOS).filter(([n]) => n !== 'retrato' || datos.familia)), contornos, zonas, pendientes: datos.pendientes, adornos, carteles });
  ultima = { clave, pieza }; return pieza;
}
