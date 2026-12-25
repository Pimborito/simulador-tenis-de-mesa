// La habitación del jugador, provisoria: el cuarto de Inicio 04 en una foto quieta, los datos de la vida que se abrió (`vida`: 1, 2 o 3) y los seis objetos. Los de `CONECTADOS` ya abren su pantalla.
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { avisar } from '../comun/pantalla/avisar.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { etapaDe } from '../comun/vidas/vidas.js';
import { OBJETOS } from './medidas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const CARTELES = { placard: 'Placard', celular: 'Celular', album: 'Álbum', lata: 'Ahorros', laptop: 'Laptop', cuaderno: 'Cuaderno' };
const parada = matchMedia('(max-aspect-ratio: 1/1)');
const vista = () => (parada.matches ? 'celular' : 'pc');

const objetos = () => Object.entries(CARTELES).map(([cual, texto]) => { const [x, y, x2, y2] = OBJETOS[vista()][cual]; return `<button class="cosa ${cual}" data-a="${cual}" style="--x:${x};--y:${y};--w:${x2 - x};--h:${y2 - y}"><span class="cartel">${texto}</span></button>`; }).join('');
const cabecera = ({ persona, club, clubId, identidadDelClub, fecha, saldo }) => `<div class="persona">${clubId ? escudoDe(clubId, club, identidadDelClub) : ''}<div><h1>${limpio(persona.completo)}</h1><p>${persona.edad} años</p><p>${limpio(club ?? 'Sin club')}</p></div></div><p class="hoy"><span>${limpio(fecha)}</span><b id="saldo">${limpio(saldo)}</b></p>`;

const adelantar = () => bajarFotos([aca(`imagenes/cuarto-${vista()}.webp`)]);

async function preparar({ vidas, datos: { vida } }) {
  const [{ estado: { etapa, persona } }] = await Promise.all([vidas.abrir(Number(vida)), adelantar()]);
  if (etapa !== 'jugador') throw new Error(`${etapaDe({ etapa, sexo: persona.sexo })}: por ahora solo está la habitación del jugador.`);
  return { vida: Number(vida), inicio: await vidas.servicio.ver('inicioJugador') };
}

const CONECTADOS = new Set(['cuaderno', 'laptop', 'placard', 'lata', 'album']);

function montar({ vida, inicio }, { ir, senal }) {
  const poner = () => { document.querySelector('#escena').innerHTML = objetos(); };
  document.querySelector('body > header').innerHTML = cabecera(inicio); poner(); parada.addEventListener('change', poner, { signal: senal });
  addEventListener('click', ({ target }) => {
    const que = target.closest('[data-a]')?.dataset.a; if (!que) return;
    if (que === 'salir') ir('portada'); else if (CONECTADOS.has(que)) ir(que, { vida }); else avisar(`${CARTELES[que]}: todavía no está conectado.`, { bien: true });
  }, { signal: senal });
}

export const pantalla = {
  hojas: ['../comun/objetos/base', 'estilos/habitacion'].map((h) => ({ href: aca(`${h}.css`) })),
  cuerpo: '<main id="escena"></main><header></header><footer><button class="chico" data-a="salir">Salir a la pantalla principal</button></footer><p id="aviso" role="status"></p>',
  despues: ['cuaderno', 'laptop', 'placard', 'lata', 'album', 'portada'],
  adelantar, preparar, montar,
};
