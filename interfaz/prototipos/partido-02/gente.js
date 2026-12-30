// Las dos personas del partido, como van en las fotos del cuaderno: el nombre y las tres caras.

import { NOMBRES } from '../../../data/nombres.js';
import { aspectoDelAlumno } from '../../../engine/carrera/aspecto.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';

const GESTOS = ['neutral', 'sonriente', 'concentrado'];
const ROPA_DEL_RIVAL = ['2b2f38', 'f5ecd7']; // grafito y marfil: la API todavía no dice de qué club es (está pedido)

async function caras(quien) {
  const fotos = await Promise.all(GESTOS.map((gesto) => retratoDe({ ...quien, gesto }, { encuadre: 'cara' })));
  return Object.fromEntries(GESTOS.map((gesto, i) => [gesto, fotos[i]]));
}

/**
 * Del rival la API solo trae el nombre y la mano: hasta que mande el resto (está pedido), el sexo sale de su nombre, la edad es la del jugador y la cara, de su id.
 * @param {{ inicio: object, rival: { id: string, nombre: string, mano: string }, manos?: { usuario: string, rival: string } }} partido `inicio`: la pantalla `inicioJugador`
 */
export async function armarGente({ inicio, rival, manos }) {
  const { persona, clubId, identidadDelClub } = inicio; const [nombre, ...apellido] = rival.nombre.split(' ');
  const sexo = NOMBRES.f.includes(nombre) ? 'f' : 'm';
  const [usuario, delRival] = await Promise.all([
    caras({ aspecto: persona.aspecto, sexo: persona.sexo, edad: persona.edad, mano: persona.mano, ropa: await ropaDe({ id: clubId, identidad: identidadDelClub }) }),
    caras({ aspecto: aspectoDelAlumno({ id: rival.id, nombre: rival.nombre, sexo, edad: persona.edad }, 1), sexo, edad: persona.edad, mano: rival.mano, ropa: ROPA_DEL_RIVAL }),
  ]);
  return {
    gente: { usuario: { nombre: persona.nombre, fotos: usuario }, rival: { nombre: apellido.join(' ') || nombre, fotos: delRival } },
    manos: manos ?? { usuario: persona.mano, rival: rival.mano },
  };
}
