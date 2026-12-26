// La pieza del jugador: a donde se entra con una vida (`vida`: 1, 2 o 3). Cada cosa que se toca abre su pantalla; qué es cada una se descubre jugando, así que no llevan nombre.
import { cartelito } from '../comun/objetos/cartelito.js';
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { etapaDe } from '../comun/vidas/vidas.js';
import { piezaALaVista, TORNEOS_QUE_SE_MIRAN } from './datos.js';
import { armarPieza, fotosDeLaPieza, OBJETOS } from './pieza.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
/** A qué pantalla lleva cada cosa, si no se llama igual. */
const A_DONDE = { jugador: ['perfil'], bandera: ['club'] };
const parada = matchMedia('(max-aspect-ratio: 1/1)');
const vista = () => (parada.matches ? 'celular' : 'pc');

const cabecera = ({ persona, nivel, club, donde, fecha, saldo }) => `<div class="persona">${club ? escudoDe(club.id, club.nombre, club.identidad) : ''}<div><h1>${limpio(persona.completo)}</h1><p>${persona.edad} años${donde ? ` · ${donde}` : ''} · Nivel <b>${nivel}</b></p><p>${limpio(club?.nombre ?? 'Sin club')}</p></div></div><p class="hoy"><span>${limpio(fecha)}</span><b id="saldo">${limpio(saldo)}</b></p>`;

async function leer({ enviar, ver }) {
  const claves = { inicio: 'inicioJugador', plantilla: 'plantilla', inscripciones: 'inscripciones', redes: 'redes', cursos: 'cursos', seleccion: 'seleccion', economia: 'economia', historial: 'historialEconomia', legado: 'legado' };
  const [{ datos: jugados }, ...vistas] = await Promise.all([enviar('ver', { pantalla: 'torneosJugados', porPagina: TORNEOS_QUE_SE_MIRAN }), ...Object.values(claves).map((p) => ver(p))]);
  return piezaALaVista({ jugados, ...Object.fromEntries(Object.keys(claves).map((k, i) => [k, vistas[i]])) });
}

async function preparar({ vidas, datos: { vida } }) {
  const { estado: { etapa, persona } } = await vidas.abrir(Number(vida));
  if (etapa !== 'jugador') throw new Error(`${etapaDe({ etapa, sexo: persona.sexo })}: por ahora solo está la habitación del jugador.`);
  const datos = await leer(vidas.servicio); return { vida: Number(vida), datos, pieza: await armarPieza(vista(), datos) };
}

function montar({ vida, datos, pieza }, { ir, senal }) {
  const lugar = document.querySelector('#habitacion'); document.querySelector('body > header').innerHTML = cabecera(datos); lugar.replaceChildren(pieza);
  parada.addEventListener('change', async () => { const otra = await armarPieza(vista(), datos); if (!senal.aborted) { lugar.replaceChildren(otra); acomodarBoton(); } }, { signal: senal });
  /** En la PC, el botón de abajo va al lado de los pies del jugador. */
  const acomodarBoton = () => document.querySelector('body > footer').style.setProperty('--pies', `${lugar.querySelector('.cosa.jugador').getBoundingClientRect().right}px`);
  acomodarBoton(); addEventListener('resize', acomodarBoton, { signal: senal });
  const elDe = (boton) => lugar.querySelector(`.objeto.${boton.dataset.a}`);
  for (const [que, encendido] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) lugar.addEventListener(que, ({ target, pointerType }) => { if (target.matches('.cosa') && pointerType !== 'touch') elDe(target).classList.toggle('encendido', encendido); }, { signal: senal });
  addEventListener('click', ({ target }) => {
    const boton = target.closest('[data-a]'); const que = boton?.dataset.a; if (!que) return;
    if (que === 'salir') { ir('portada'); return; }
    if (que in OBJETOS) { elDe(boton).classList.add('salta'); const [clave, datos] = A_DONDE[que] ?? [que]; ir(clave, { vida, ...datos }); }
  }, { signal: senal });
  senal.addEventListener('abort', () => { for (const o of pieza.querySelectorAll('.salta, .encendido')) o.classList.remove('salta', 'encendido'); });
}

export const pantalla = {
  hojas: ['../comun/objetos/base', 'estilos/habitacion', 'estilos/movimiento'].map((h) => ({ href: aca(`${h}.css`) })),
  cuerpo: `<main id="habitacion"></main><header></header><footer>${cartelito({ dibujo: 'atras', texto: 'Pantalla principal', accion: 'salir' })}</footer><p id="aviso" role="status"></p>`,
  despues: ['cuaderno', 'laptop', 'perfil', 'club', 'lata', 'album', 'celular', 'portada'],
  fotos: () => fotosDeLaPieza(vista()), adelantar: async () => bajarFotos([aca(`imagenes/${vista()}/cuarto.webp`)]), preparar, montar,
};
