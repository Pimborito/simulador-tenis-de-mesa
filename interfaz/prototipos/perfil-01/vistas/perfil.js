// La ficha con sus cuatro pestañas y, al lado, el jugador: su carnet o de cuerpo entero con sus cosas alrededor.

import { imagen } from '../imagenes.js';
import { foto, limpio } from '../../comun/objetos/piezas.js';
import { carnet, quienSoy } from './carnet.js';
import { comoEstoy, dondeDuele, esferaDelReloj, energiaDe } from './estado.js';
import { estudioYTrabajo } from './estudio.js';
import { comoJuego } from './juego.js';
import { nivelGeneral } from './nivel.js';

/** Una cosa al lado del jugador: se toca y lleva a su parte de la ficha. */
const cosa = (clave, parte, cartel, encima = '') => `<button class="suya ${clave}" data-a="parte:${parte}"><span>${foto(imagen(clave)).replace(' class="objeto"', '')}${encima}</span><b class="cartel">${cartel}</b></button>`;
const deCuerpoEntero = ({ foto: suya, mano }, ...alrededor) => `<div class="objeto figura ${mano}"><img class="cuerpo-entero" src="${suya}" alt="">${alrededor.join('')}</div>`;

/** Cada pestaña: cómo se llama, qué va al lado y qué dice la ficha. */
const CUALES = {
  quien: { nombre: 'Quién soy', alLado: (d) => carnet(d), ficha: (d, s) => quienSoy(d, s) },
  juego: { nombre: 'Cómo juego', alLado: (d, figura) => deCuerpoEntero(figura, nivelGeneral(d.nivel), cosa('vincha', 'mental', `Mental <i>${d.mental.promedio}</i>`), cosa('paleta', 'tecnica', `Técnica <i>${d.tecnica.promedio}</i>`), cosa('zapatillas', 'fisico', `Físico <i>${d.fisico.promedio}</i>`)), ficha: (d) => comoJuego(d) },
  estoy: { nombre: 'Cómo estoy', alLado: (d, figura) => deCuerpoEntero(figura, dondeDuele(d), cosa('reloj', 'estado', 'Energía', esferaDelReloj(energiaDe(d))), cosa('botiquin', 'lesiones', 'Lesiones')), ficha: (d) => comoEstoy(d), avisa: (d) => d.lesion || d.volviendo },
  estudio: { nombre: 'Estudio y trabajo', alLado: (d, figura) => deCuerpoEntero(figura), ficha: (d, s) => `<h2>Estudio y trabajo</h2>${estudioYTrabajo(d, s.vidaElegida)}` },
};

const pestanas = (elegida, datos) => `<nav class="pestanas">${Object.entries(CUALES).map(([clave, { nombre, avisa }]) => `<button data-a="abrir:${clave}" aria-pressed="${clave === elegida}"${avisa?.(datos[clave]) ? ' class="avisa"' : ''}>${limpio(nombre)}</button>`).join('')}</nav>`;

/** Para `crearPantalla`: cada pestaña es uno de sus objetos. */
export const PESTANAS = Object.fromEntries(Object.entries(CUALES).map(([clave, { alLado, ficha }]) => [clave, { vista: (dato, s) => `<div class="vitrina">${alLado(dato, s.datos.figura)}</div><div class="ficha">${pestanas(clave, s.datos)}<article class="papel">${ficha(dato, s)}</article></div>` }]));
