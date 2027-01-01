// La repisa de los retratos: la pareja, los hijos y la casa, del jugador y del entrenador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { retratoDe } from '../comun/persona/persona.js';
import { mayuscula } from '../perfil-01/datos.js';
import { conCara, repisaALaVista, ropaDeFamiliar } from './datos.js';
import { IMAGENES } from './vistas/cuadro.js';
import { papelDeLaCasa, papelDelEmbarazo, papelDePersona } from './vistas/papeles.js';
import { vistaDeLaRepisa } from './vistas/repisa.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** La fecha y lo de esta semana, según la etapa. */
const DE_LA_ETAPA = {
  async jugador({ ver }) { const [{ fecha }, plantilla] = await Promise.all([ver('inicioJugador'), ver('plantilla')]); return { fecha, plantilla }; },
  async entrenador({ enviar, ver }) { const [{ estado }, { acciones }] = await Promise.all([enviar('estado'), ver('inicio')]); return { fecha: mayuscula(estado.fechaEscrita), acciones }; },
};

/** La cara de cada uno, ya pintada. Quien no la tiene va con su silueta o su dibujo. */
const conSuCara = async (p, edad) => p && { ...p, cara: conCara(p) ? await retratoDe({ aspecto: p.aspecto, sexo: p.sexo, edad: edad ?? p.edad, ropa: ropaDeFamiliar(p) }, { encuadre: 'cara' }) : null };

const leerDe = (etapa) => async (servicio) => {
  const [deLaEtapa, { saldo }, familia, bienes] = await Promise.all([DE_LA_ETAPA[etapa](servicio), ...['economia', 'familia', 'bienes'].map((p) => servicio.ver(p))]);
  const datos = repisaALaVista({ etapa, saldo, familia, bienes, ...deLaEtapa });
  const [pareja, ...hijos] = await Promise.all([conSuCara(datos.pareja, datos.pareja?.edad), ...datos.hijos.map((h) => conSuCara(h))]);
  return { ...datos, pareja, hijos };
};

const OBJETOS = {
  pareja: { vista: (pareja, { datos }) => papelDePersona(pareja, datos.tiempo) },
  hijo: { vista: (_, { datos }, cual) => papelDePersona(datos.hijos[Number(cual)], datos.tiempo) },
  embarazo: { vista: papelDelEmbarazo },
  casa: { vista: papelDeLaCasa },
};

const armar = (etapa, ahorros) => crearPantalla({
  etapa,
  lugar: { titulo: 'Mi familia', nombre: 'La repisa con las fotos de tu casa' },
  hojas: ['repisa', 'papeles'].map((h) => aca(`estilos/${h}.css`)),
  leer: leerDe(etapa), vista: vistaDeLaRepisa, objetos: OBJETOS,
  fotos: () => IMAGENES,
  acciones: ({ mandar, irA }) => ({
    cuaderno: () => irA('cuaderno'),
    ahorros: () => irA(ahorros),
    familia: (va) => mandar('familia', { ir: va === 'si' }, va === 'si' ? 'Anotado: esta semana es para ellos.' : 'Sacado de la semana.'),
    sumar: () => mandar('hacerLugar', {}, 'Listo: ya hay lugar.'),
    arreglar: () => mandar('arreglarCasa', {}, 'Arreglado.'),
  }),
});

export const pantalla = armar('jugador', 'lata');
export const pantallaDelEntrenador = armar('entrenador', 'lataDeEntrenador');
