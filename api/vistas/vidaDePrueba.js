// Lo que se le puede hacer a una vida de prueba (v0.151.0): pantalla `vidaDePrueba`. Solo lee; los mensajes están en api/vidaDePrueba.js.

import { ADELANTAR, EDITAR } from '../../data/vidaDePrueba.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { proximaVez } from '../../engine/vidaDePrueba/adelantar.js';
import { loQueSePuedeCambiar } from '../../engine/vidaDePrueba/editar.js';
import { loQueSePuedeProvocar } from '../../engine/vidaDePrueba/provocar.js';
import { situacionesListas } from '../vidaDePrueba.js';
import { clubVisto } from './clubes.js';
import { fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const EN_PESOS = ['plata', 'cajaDelClub'];

/** Lo que la pantalla necesita de cada uno además de lo que dice el motor: los montos escritos, el nombre de cada división y el escudo de cada club. */
function campoVisto(partida, campo) {
  if (EN_PESOS.includes(campo.clave) && campo.puede) return { ...campo, textos: { valor: pesosEnPantalla(campo.valor), min: pesosEnPantalla(campo.min), max: pesosEnPantalla(campo.max) } };
  if (campo.clave === 'division' && campo.puede) return { ...campo, opciones: campo.opciones.map((o) => ({ ...o, texto: NOMBRES_DIVISION[o.clave] })) };
  if (campo.clave === 'club' && campo.puede) return { ...campo, opciones: campo.opciones.map((o) => ({ ...o, identidad: clubVisto(partida, o.clave).identidad })) };
  return campo;
}

export function vistaDeLaVidaDePrueba(partida) {
  if (!partida.dePrueba) return { dePrueba: false, grupos: [], hechos: [], provocar: null, situaciones: situacionesListas() };
  const campos = loQueSePuedeCambiar(partida).map((c) => campoVisto(partida, c));
  return {
    dePrueba: true,
    grupos: Object.entries(EDITAR.grupos).map(([clave, texto]) => ({ clave, texto, campos: campos.filter((c) => c.grupo === clave).map(({ grupo, ...c }) => c) })).filter((g) => g.campos.length),
    hechos: partida.etapa === 'retirado' ? [] : Object.entries(ADELANTAR.hechos).map(([clave, { texto }]) => ({ clave, texto, cuando: fechaDeLaSemana(proximaVez(partida, clave)) })),
    provocar: partida.etapa === 'retirado' ? null : loQueSePuedeProvocar(partida),
    situaciones: situacionesListas(),
  };
}
