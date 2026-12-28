// Qué frena a "Hasta que pase algo": lo que elige el jugador, lo que frena siempre y lo que dice su papel.

import { ESTADOS, escalon } from '../../comun/estados.js';
import { papelDeFrenos } from '../../comun/frenos/papel.js';

const OPCIONES = [
  { clave: 'tmtPropio', nombre: 'Un TMT en mi club' },
  { clave: 'tmtAjeno', nombre: 'Un TMT en otro club', detalle: 'Hay casi todas las semanas' },
  { clave: 'torneos', nombre: 'Los torneos más grandes', detalle: 'Si te podés anotar' },
];
export const DE_ENTRADA = { tmtPropio: true, tmtAjeno: false, torneos: true, maximo: 12 };

const claseDe = ({ tipo, clubId }, miClub) => (tipo !== 'tmt' ? 'torneos' : clubId === miClub ? 'tmtPropio' : 'tmtAjeno');
const dichoDe = { tmtPropio: () => 'Hay un TMT en tu club', tmtAjeno: ({ nombre }) => `Te podés anotar: ${nombre}`, torneos: ({ nombre }) => `Te podés anotar: ${nombre}` };
/** El primer torneo que frena, ya dicho. Los de mi club van antes que los otros TMT, y los grandes antes que todos. */
export function torneoQueFrena(torneos, elegidos, miClub) {
  for (const clase of ['torneos', 'tmtPropio', 'tmtAjeno']) {
    const t = elegidos[clase] && torneos.find((x) => x.puedeAnotarse && !x.inscripto && claseDe(x, miClub) === clase); if (t) return dichoDe[clase](t);
  }
  return null;
}

/** Los estados que llegaron a rojo esta semana. Los que ya estaban no frenan de nuevo. */
export const enRojo = ({ antes, despues }) => ESTADOS.filter(({ clave, escalones }) => clave !== 'ritmo' && escalon(escalones, antes.estado[clave])[2] !== 'mal' && escalon(escalones, despues.estado[clave])[2] === 'mal').map(({ nombre }) => `${nombre} en rojo`);

/** Lo que no se pudo pagar, dicho una sola vez por actividad mientras siga sin alcanzar. */
export function crearSinPlata() {
  let avisadas = new Set();
  return {
    /** Anota lo de la semana y dice si hay algo que todavía no se había avisado. */
    esNuevo({ sinPagar }) { const nuevo = sinPagar.some((x) => !avisadas.has(x.concepto)); avisadas = new Set(sinPagar.map((x) => x.concepto)); return nuevo; },
  };
}
export const dichoSinPlata = ({ sinPagar }) => { const nombres = [...new Set(sinPagar.map((x) => x.nombre).filter(Boolean))]; return nombres.length ? `No te alcanzó para: ${nombres.join(', ')}` : 'No te alcanzó la plata'; };

const SIEMPRE = ['Los avisos, las competencias que jugás, si algo no se pudo hacer por falta de plata y si la energía, el ánimo, el cansancio o el estrés llegan a rojo.'];
export const papelDelJugador = (elegidos) => papelDeFrenos(OPCIONES, elegidos, { siempre: SIEMPRE });
