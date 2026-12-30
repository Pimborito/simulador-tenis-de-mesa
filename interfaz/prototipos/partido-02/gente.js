// Las dos personas del partido, como van en las fotos del cuaderno: el nombre y las tres caras.

import { retratoDe, ropaDe } from '../comun/persona/persona.js';

const GESTOS = ['neutral', 'sonriente', 'concentrado'];
const ROPA_SIN_CLUB = ['2b2f38', 'f5ecd7']; // grafito y marfil: quien no es de ningún club

async function caras(quien) {
  const fotos = await Promise.all(GESTOS.map((gesto) => retratoDe({ ...quien, gesto }, { encuadre: 'cara' })));
  return Object.fromEntries(GESTOS.map((gesto, i) => [gesto, fotos[i]]));
}

/** Cómo se dibuja a una persona de la API, con la remera de su club. */
async function aDibujar({ aspecto, sexo, edad, mano, clubId, identidadDelClub }) {
  return { aspecto, sexo, edad, mano, ropa: clubId ? await ropaDe({ id: clubId, identidad: identidadDelClub }) : ROPA_SIN_CLUB };
}

/** @param {{ inicio: object, rival: object, manos?: { usuario: string, rival: string } }} partido `inicio`: la pantalla `inicioJugador`; `rival`: el de `datos.partido` */
export async function armarGente({ inicio, rival, manos }) {
  const { persona, clubId, identidadDelClub } = inicio; const [nombre, ...apellido] = rival.nombre.split(' ');
  const [usuario, delRival] = await Promise.all([{ ...persona, clubId, identidadDelClub }, rival].map(async (quien) => caras(await aDibujar(quien))));
  return {
    gente: { usuario: { nombre: persona.nombre, fotos: usuario }, rival: { nombre: apellido.join(' ') || nombre, fotos: delRival } },
    manos: manos ?? { usuario: persona.mano, rival: rival.mano },
  };
}
