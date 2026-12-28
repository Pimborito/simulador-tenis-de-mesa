// La pieza del jugador: a donde se entra con una vida (`vida`: 1, 2 o 3). Cada cosa que se toca abre su pantalla; qué es cada una se descubre jugando, así que no llevan nombre.
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { DE_DONDE_SALE } from '../comun/menu/pendientes.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { ponerPieza, vistaDeAhora } from '../comun/pieza/armado.js';
import { tarjeta } from '../comun/pieza/tarjeta.js';
import { etapaDe } from '../comun/vidas/vidas.js';
import { piezaALaVista, TORNEOS_QUE_SE_MIRAN } from './datos.js';
import { armarPieza, fotosDeLaPieza } from './pieza.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
/** A qué pantalla lleva cada cosa, si no se llama igual. */
const A_DONDE = { jugador: ['perfil'], bandera: ['club'] };
const cabecera = ({ persona, nivel, club, donde, fecha, saldo }) => tarjeta({ persona, club, fecha, saldo, renglon: `${persona.edad} años${donde ? ` · ${donde}` : ''} · Nivel <b>${nivel}</b>` });

async function leer({ enviar, ver }) {
  const claves = { ...DE_DONDE_SALE, historial: 'historialEconomia' };
  const [{ datos: jugados }, ...vistas] = await Promise.all([enviar('ver', { pantalla: 'torneosJugados', porPagina: TORNEOS_QUE_SE_MIRAN }), ...Object.values(claves).map((p) => ver(p))]);
  return piezaALaVista({ jugados, ...Object.fromEntries(Object.keys(claves).map((k, i) => [k, vistas[i]])) });
}

async function preparar({ vidas, datos: { vida } }) {
  const { estado: { etapa, persona } } = await vidas.abrir(Number(vida));
  if (etapa !== 'jugador') throw new Error(`${etapaDe({ etapa, sexo: persona.sexo })}: por ahora solo está la habitación del jugador.`);
  const datos = await leer(vidas.servicio); return { vida: Number(vida), datos, pieza: await armarPieza(vistaDeAhora(), datos) };
}

function montar({ vida, datos, pieza }, { ir, senal }) {
  document.querySelector('body > header').innerHTML = cabecera(datos);
  const tocar = (que) => { const [clave, suyos] = A_DONDE[que] ?? [que]; ir(clave, { vida, ...suyos }); };
  ponerPieza({ lugar: document.querySelector('#habitacion'), pieza, armar: (vista) => armarPieza(vista, datos), tocar, senal });
}

export const pantalla = {
  hojas: [...HOJAS_DEL_BOTON, ...['../comun/objetos/base', '../comun/pieza/pieza', '../comun/pieza/movimiento', 'estilos/habitacion'].map((h) => aca(`${h}.css`))].map((href) => ({ href })),
  cuerpo: `${BOTON_DEL_MENU}<main id="habitacion" class="lugar"></main><header></header><p id="aviso" role="status"></p>`,
  despues: ['cuaderno', 'laptop', 'perfil', 'club', 'lata', 'album', 'celular', 'portada'],
  fotos: () => fotosDeLaPieza(vistaDeAhora()), adelantar: async () => bajarFotos([aca(`imagenes/${vistaDeAhora()}/cuarto.webp`)]), preparar, montar,
};
