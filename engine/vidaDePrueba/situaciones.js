// Las situaciones listas (v0.151.0; textos en data/vidaDePrueba.js): cada una arma una vida de prueba nueva que ya empieza ahí, con las mismas funciones con que se llega jugando.

import { elegirTipo, tipoNatural } from '../entrenador/atributosDelEntrenador.js';
import { FUNDAR, REQUISITOS } from '../../data/club.js';
import { decisionesDeLaSemana } from '../carrera/decisorAutomatico.js';
import { crearPartida, retirarse } from '../carrera/partida.js';
import { jugarSemana } from '../carrera/semanaDelUsuario.js';
import { costoDeFundar, fundarClub } from '../club/fundar.js';
import { margenDeDeuda } from '../economia/cuenta.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../entrenador/semanaDelEntrenador.js';
import { seleccionDe, semanaDeLaConvocatoria } from '../internacional/seleccion.js';
import { cambiar } from './editar.js';

/** Cambia varias cosas de una vez; falla si alguna no se puede, porque la situación no sería la que dice. */
function con(partida, cambios) {
  for (const [que, valor] of Object.entries(cambios)) {
    const r = cambiar(partida, que, valor);
    if (!r.ok) throw new Error(`${que}: ${r.motivo}`);
  }
  return partida;
}

const SELECCION = 'mayores';

const unJugador = (op, edad, cambios) => con(crearPartida({ ...op, arranque: 'deGrande', edad }), cambios);

/** Deja de jugar y se queda de ayudante en su club. La primera semana ya está jugada: tiene a sus alumnos asignados, con sus pedidos. */
export function pasarAAyudante(partida) {
  retirarse(partida);
  elegirTipo(partida.entrenador, tipoNatural(partida.entrenador)); // las situaciones arrancan con el tipo ya elegido
  iniciarComoAyudante(partida, partida.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(partida, {});
  return partida;
}

function deAyudante(op, edad = 36) {
  return pasarAAyudante(unJugador(op, edad, { nivel: 70, division: 'primera' }));
}

function dePrincipal(op, edad = 40) {
  const partida = con(deAyudante(op, edad), { curso: 2, prestigio: 25, plata: 20e6 });
  iniciarComoPrincipal(partida, partida.entrenador.clubId);
  partida.entrenador.semanasEnElRol = REQUISITOS.semanasEnElRol;
  jugarSemanaEntrenador(partida, {});
  return partida;
}

const ARMAR = {
  convocado(op) {
    const partida = unJugador(op, 23, { nivel: 92, division: 'honor' });
    const { mundo, usuario } = partida;
    const { titulares } = seleccionDe(mundo, mundo.anio, SELECCION, usuario.sexo);
    titulares.splice(0, titulares.length, usuario.id, ...titulares.slice(0, -1));
    mundo.semana = semanaDeLaConvocatoria(SELECCION);
    return partida;
  },
  conDeuda(op) {
    const partida = unJugador({ ...op, familia: 'apretada' }, 25, { nivel: 60, division: 'tercera' });
    jugarSemana(partida, decisionesDeLaSemana(partida)); // con lo que cobra en una semana ya se sabe cuánto le aguantan
    return con(partida, { plata: -Math.round(margenDeDeuda(partida.economia) * 0.9) });
  },
  ayudante: (op) => deAyudante(op),
  principal: (op) => dePrincipal(op),
  clubPropio(op) {
    const partida = dePrincipal(op);
    const { zona } = partida.mundo.clubes.find((c) => c.id === partida.entrenador.clubId);
    const mesas = FUNDAR.mesasMaximas;
    const aporte = Math.round(costoDeFundar(partida, zona, mesas) * 1.5);
    con(partida, { plata: aporte + 20e6 });
    const r = fundarClub(partida, { nombre: 'Club de prueba', zona, mesas, aporte });
    if (!r.ok) throw new Error(r.motivo);
    return partida;
  },
  porRetirarse(op) {
    const partida = dePrincipal(op, 58);
    con(partida, { edad: 59 });
    partida.mundo.semana = 51;
    return partida;
  },
};

/** Una vida nueva en esa situación. @param {{ semilla: number, sexo?: string, nombre?: string }} op */
export const armarSituacion = (cual, op) => ARMAR[cual](op);
