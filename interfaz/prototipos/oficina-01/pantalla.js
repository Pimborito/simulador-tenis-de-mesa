// La oficina del entrenador: a donde se entra con una vida de esa etapa. Cada cosa que se toca abre su pantalla; las que todavía no están, lo avisan.
import { avisar } from '../comun/pantalla/avisar.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { ponerPieza, vistaDeAhora } from '../comun/pieza/armado.js';
import { tarjeta } from '../comun/pieza/tarjeta.js';
import { limpio } from '../comun/objetos/piezas.js';
import { oficinaALaVista } from './datos.js';
import { armarPieza, fotosDeLaPieza } from './pieza.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
/** Las cosas que ya abren algo. */
const A_DONDE = { jugador: 'perfilDeEntrenador', pizarra: 'pizarra', tablilla: 'planilla', laptop: 'laptopDeEntrenador', lata: 'lataDeEntrenador', album: 'albumDeEntrenador', celular: 'celularDeEntrenador' };
const TODAVIA_NO = { bandera: 'Lo del club' };

async function leer({ enviar, ver }) {
  const [[inicio, plantel, economia, historial, tecnico, legado, redes, cursos], { estado }] = await Promise.all([Promise.all(['inicio', 'plantel', 'economia', 'historialEconomia', 'tecnico', 'legado', 'redes', 'cursos'].map(ver)), enviar('estado')]);
  const fichas = await Promise.all(plantel.alumnos.map(async ({ id }) => (await enviar('ver', { pantalla: 'ficha', id })).datos));
  return oficinaALaVista({ estado, inicio, plantel, fichas, economia, historial, tecnico, legado, redes, cursos });
}

async function preparar({ vidas, datos: { vida } }) {
  await vidas.abrir(Number(vida));
  const datos = await leer(vidas.servicio); return { vida: Number(vida), datos, pieza: await armarPieza(vistaDeAhora(), datos) };
}

function montar({ vida, datos, pieza }, { ir, senal }) {
  const { persona, puesto, club, fecha, saldo } = datos;
  document.querySelector('body > header').innerHTML = tarjeta({ persona, club, fecha, saldo, renglon: `${persona.edad} años · ${limpio(puesto)}` });
  const tocar = (que) => (que in A_DONDE ? ir(A_DONDE[que], { vida }) : avisar(`${TODAVIA_NO[que]}: todavía no está, lo sumamos después.`, { bien: true }));
  ponerPieza({ lugar: document.querySelector('#oficina'), pieza, armar: (vista) => armarPieza(vista, datos), tocar, senal });
}

/** Las de las dos oficinas, la de ayudante y la de principal: cuál toca se sabe recién con la vida abierta. */
const fotosDeLasDos = async () => (await Promise.all([false, true].map((principal) => fotosDeLaPieza(vistaDeAhora(), { principal })))).flat();

export const pantalla = {
  etapa: 'entrenador',
  hojas: [...HOJAS_DEL_BOTON, ...['../comun/objetos/base', '../comun/pieza/pieza', '../comun/pieza/movimiento', 'estilos/oficina'].map((h) => aca(`${h}.css`))].map((href) => ({ href })),
  cuerpo: `${BOTON_DEL_MENU}<main id="oficina" class="lugar"></main><header></header><p id="aviso" role="status"></p>`,
  despues: ['pizarra', 'planilla', 'perfilDeEntrenador', 'portada'], fotos: fotosDeLasDos, adelantar: async () => bajarFotos([aca(`imagenes/${vistaDeAhora()}/cuarto.webp`)]), preparar, montar,
};
