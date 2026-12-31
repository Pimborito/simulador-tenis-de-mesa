// Elegir el escudo y la camiseta de un club que no es del catálogo: lo que ya está puesto, una al azar y los botones para cambiar cada parte.
// Los dos llevan los mismos tres colores, que se eligen de a uno (`lugar` es cuál). Los botones mandan `identidad:parte:clave`; quien usa esto aplica el cambio con `cambiarIdentidad`.

import { limpio } from '../objetos/piezas.js';
import { PATRONES } from './camiseta.js';
import { COLORES, SOLO_DE_DETALLE, seConfunden } from './colores.js';
import { DIBUJOS, FONDOS, FORMAS, escudoArmado } from './escudo.js';

export const HOJA_DE_ELEGIR = new URL('./elegir.css', import.meta.url);
const MAXIMO_DE_INICIALES = 3;
const PALABRAS_CHICAS = /^(club|de|del|la|el|los|las|y|a|e)$/i;

export const inicialesDe = (nombre) => String(nombre ?? '').split(/\s+/).filter((p) => p && !PALABRAS_CHICAS.test(p)).map((p) => [...p.replace(/[^\p{L}\p{N}]/gu, '')][0] ?? '').join('').slice(0, MAXIMO_DE_INICIALES).toUpperCase();

/** Si ese color puede ir en ese lugar (0 el principal, 1 el segundo, 2 los detalles) con los otros dos como están. */
const puede = (colores, lugar, color) => (lugar === 2 || !SOLO_DE_DETALLE.includes(color)) && colores.every((otro, i) => i === lugar || (otro !== color && !seConfunden(otro, color)));

const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];
export function identidadAlAzar() {
  const colores = [];
  for (let lugar = 0; lugar < 3; lugar++) colores.push(uno(Object.keys(COLORES).filter((c) => (lugar === 2 || !SOLO_DE_DETALLE.includes(c)) && colores.every((otro) => otro !== c && !seConfunden(otro, c)))) ?? 'marfil');
  return { forma: uno(Object.keys(FORMAS)), fondo: uno(Object.keys(FONDOS)), dibujo: uno(Object.keys(DIBUJOS)), patron: uno(Object.keys(PATRONES)), colores };
}

/** La identidad con un cambio. Un color que dejaba de verse con el nuevo se cambia por el primero que sí. */
export function cambiarIdentidad(elegida, parte, clave) {
  if (parte === 'azar') return identidadAlAzar();
  if (parte !== 'color0' && parte !== 'color1' && parte !== 'color2') return { ...elegida, [parte]: clave === 'iniciales' ? null : clave };
  const lugar = Number(parte.at(-1)); const colores = [...elegida.colores]; colores[lugar] = clave;
  for (const otro of [0, 1, 2]) if (otro !== lugar && !puede(colores, otro, colores[otro])) colores[otro] = Object.keys(COLORES).find((c) => puede(colores, otro, c)) ?? colores[otro];
  return { ...elegida, colores };
}

/** El escudo tal como se ve: con su dibujo o, sin él, con las iniciales del nombre. */
export const escudoElegido = (elegida, nombre) => escudoArmado({ ...elegida, iniciales: elegida.dibujo ? '' : inicialesDe(nombre) || 'CTM' });

/** Como la pide la API. */
export const paraLaApi = ({ forma, fondo, dibujo, patron, colores }, nombre) => ({
  escudo: { forma, fondo, dibujo, iniciales: dibujo ? null : inicialesDe(nombre) || 'CTM', colores }, camiseta: { patron, colores },
});

const boton = (parte, clave, puesto, texto, adentro, mas = '') => `<button data-a="identidad:${parte}:${clave}" aria-pressed="${puesto}" aria-label="${limpio(texto)}"${mas}>${adentro}</button>`;
const tira = (titulo, botones, clase) => `${titulo ? `<p class="que-elijo">${titulo}</p>` : ''}<div class="tira ${clase}">${botones.join('')}</div>`;

/** Los botones de cada parte. `alMedio`: lo que va entre el escudo y los colores (cómo está quedando). */
export function elegirIdentidad(elegida, nombre, alMedio = '') {
  const con = (cambio) => escudoElegido({ ...elegida, ...cambio }, nombre);
  // un solo juego de colores, para la parte que se esté eligiendo
  const lugar = elegida.lugar ?? 0;
  const punto = (c) => `<i style="background:${COLORES[c][1]}"></i>`;
  const partes = ['Principal', 'Segundo', 'Detalles'].map((texto, i) => boton('lugar', i, lugar === i, texto, `${punto(elegida.colores[i])}<span>${texto}</span>`));
  const paleta = Object.entries(COLORES).filter(([c]) => lugar === 2 || !SOLO_DE_DETALLE.includes(c)).map(([c, [texto]]) => boton(`color${lugar}`, c, elegida.colores[lugar] === c, texto, punto(c)));
  return `${alMedio}
    ${tira('Forma del escudo', Object.entries(FORMAS).map(([c, [texto]]) => boton('forma', c, elegida.forma === c, texto, con({ forma: c }))), 'de-escudos')}
    ${tira('Fondo', Object.entries(FONDOS).map(([c, [texto]]) => boton('fondo', c, elegida.fondo === c, texto, con({ fondo: c }))), 'de-escudos')}
    ${tira('Dibujo', [boton('dibujo', 'iniciales', !elegida.dibujo, 'Las iniciales', con({ dibujo: null })), ...Object.entries(DIBUJOS).map(([c, [texto]]) => boton('dibujo', c, elegida.dibujo === c, texto, con({ dibujo: c })))], 'de-escudos')}
    ${tira('Colores', partes, 'de-partes')}${tira('', paleta, 'de-colores')}
    ${tira('Camiseta', Object.entries(PATRONES).map(([c, texto]) => boton('patron', c, elegida.patron === c, texto, texto)), 'de-patrones')}`;
}
