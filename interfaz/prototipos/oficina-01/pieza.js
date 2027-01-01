// La oficina armada con la partida: la de ayudante o la de principal, con lo del club (bandera, escudo de la laptop y del bolso), los alumnos en la pizarra,
// la plata en la lata, el entrenador atrás del escritorio y el borde de todo lo que se toca. Todo se pinta antes de mostrarla.
import { etapaDe } from '../comun/persona/edad.js';
import { archivosSentados, ropaDe, sentada } from '../comun/persona/persona.js';
import { banderaDelClub, entrePuntas, escudoPintado, foto, juntarPieza, lienzo, pintarSobre } from '../comun/pieza/armado.js';
import { pintarRetrato } from '../comun/pieza/familia.js';
import { MEDIDAS } from './medidas.js';
import { PERSONAS } from './personas.js';
import { pintarPizarra } from './pizarra.js';

const aca = (ruta) => new URL(ruta, import.meta.url).href;
/** Lo que se toca, cada uno por encima de los de antes: él, delante de la bandera, y el celular, que lo tiene en la mano, último. */
export const COSAS = { bandera: 'Mi club', jugador: 'Mi perfil', pizarra: 'Mis alumnos', lata: 'Ahorros', album: 'Álbum', laptop: 'Laptop', tablilla: 'La semana', retrato: 'Mi familia', celular: 'Celular' };
const EN_EL_ESCRITORIO = ['laptop', 'tablilla', 'retrato'];
const SIN_CLUB = ['8a7f70', 'e9dcc0'];
/** Cuál de las dos oficinas: `-p`, la de principal. */
export const cualDe = (vista, { principal }) => `${vista}${principal ? '-p' : ''}`;
const deLa = (cual, n) => aca(`imagenes/${cual}/${n}.webp`);

/** Las fotos de una oficina y de la persona sentada en ella. */
export const fotosDeLaPieza = async (vista, datos) => [...['cuarto', ...Object.keys(MEDIDAS[cualDe(vista, datos)].parches)].map((n) => deLa(cualDe(vista, datos), n)), ...await archivosSentados(`oficina-${vista}`)];

/** El escudo en su lugar de la tapa de la laptop, con la luz que le llega. */
function calco(c, escudo, puntas, luz) {
  const l = lienzo(escudo.width, escudo.height); const cl = l.getContext('2d'); cl.drawImage(escudo, 0, 0); cl.globalCompositeOperation = 'source-atop'; cl.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - luz)})`; cl.fillRect(0, 0, l.width, l.height); entrePuntas(c, l, puntas);
}

/** La oficina en una sola imagen, con lo que cambia ya puesto. */
async function pintarCuarto(cual, { club, lata, seleccion, alumnos, familia, persona }, colores, ropa) {
  const { foto: [w, h], puntas, parches, luzDeLaLaptop } = MEDIDAS[cual]; const van = [...(seleccion ? ['argentina'] : []), ...(lata ? [`lata-${lata}`] : []), ...(familia ? ['retrato'] : [])]; const mascaras = ['tela', 'hoja', ...(parches.bolsillo ? ['bolsillo'] : [])];
  const [fondo, escudo, pizarra, puestos, telas] = await Promise.all([foto(deLa(cual, 'cuarto')), club && escudoPintado(club, 480), pintarPizarra(alumnos, ropa), Promise.all(van.map((n) => foto(deLa(cual, n)))), Promise.all(mascaras.map((n) => foto(deLa(cual, n))))]);
  const l = lienzo(w, h); const c = l.getContext('2d'); c.drawImage(fondo, 0, 0); van.forEach((n, i) => c.drawImage(puestos[i], parches[n][0], parches[n][1]));
  const tela = `#${colores[0]}`; const pintado = { tela: { fondo: tela, que: banderaDelClub(colores, escudo), puntas: puntas.bandera }, hoja: { que: pizarra, puntas: puntas.pizarra }, bolsillo: { fondo: tela, que: escudo, puntas: puntas.parche } };
  c.globalCompositeOperation = 'multiply'; mascaras.forEach((n, i) => pintarSobre(c, parches[n], telas[i], pintado[n])); c.globalCompositeOperation = 'source-over';
  if (escudo) calco(c, escudo, puntas.calco, luzDeLaLaptop);
  if (familia) await pintarRetrato(c, puntas.retrato, { ...persona, ropa }, familia);
  return l;
}

let ultima = null; // la que se armó recién: volver a la oficina con todo igual no la pinta de nuevo
/**
 * @param {'celular'|'pc'} vista @param {ReturnType<import('./datos.js').oficinaALaVista>} datos
 * @returns {Promise<HTMLElement>} lista para poner en la pantalla, con un botón `data-a` por cosa
 */
export async function armarPieza(vista, datos) {
  const cual = cualDe(vista, datos); const clave = JSON.stringify([cual, datos.persona, datos.club, datos.seleccion, datos.lata, datos.alumnos, datos.pendientes, datos.familia]); if (ultima?.clave === clave) return ultima.pieza;
  const m = MEDIDAS[cual]; const { aspecto, sexo, edad } = datos.persona; const suya = PERSONAS[vista][etapaDe(edad)]; const ropa = await ropaDe(datos.club); const colores = datos.club ? ropa : SIN_CLUB; // sin club, la remera es la de siempre
  const [cuarto, persona] = await Promise.all([pintarCuarto(cual, datos, colores, ropa), sentada({ aspecto, sexo, edad, ropa }, vista, 'oficina')]);
  const contornos = { ...m.contornos, lata: m.contornos.lata[datos.lata], celular: suya.celular[aspecto.cuerpo] };
  const pieza = juntarPieza({ vista, medidas: m, cuarto, persona, cosas: Object.fromEntries(Object.entries(COSAS).filter(([n]) => n !== 'retrato' || datos.familia)), contornos, zonas: { ...m.zonas, ...suya.zonas }, pendientes: datos.pendientes, delante: EN_EL_ESCRITORIO });
  pieza.classList.add(datos.principal ? 'principal' : 'ayudante');
  ultima = { clave, pieza }; return pieza;
}
