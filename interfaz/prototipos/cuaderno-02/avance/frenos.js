// Qué frena a "Hasta que pase algo": lo que elige el jugador, lo que frena siempre y el papel donde se elige.

import { ESTADOS, escalon } from '../../comun/estados.js';

const OPCIONES = [
  { clave: 'tmtPropio', nombre: 'Un TMT en mi club' },
  { clave: 'tmtAjeno', nombre: 'Un TMT en otro club', detalle: 'Hay casi todas las semanas' },
  { clave: 'torneos', nombre: 'Los torneos más grandes', detalle: 'Si te podés anotar' },
];
const MAXIMOS = [4, 8, 12];
export const DE_ENTRADA = { tmtPropio: true, tmtAjeno: false, torneos: true, maximo: 12 };

const claseDe = ({ tipo, nombre }, club) => (tipo !== 'tmt' ? 'torneos' : nombre === `Torneo TMT en ${club}` ? 'tmtPropio' : 'tmtAjeno');
const dichoDe = { tmtPropio: () => 'Hay un TMT en tu club', tmtAjeno: ({ nombre }) => `Te podés anotar: ${nombre}`, torneos: ({ nombre }) => `Te podés anotar: ${nombre}` };
/** El primer torneo que frena, ya dicho. Los de mi club van antes que los otros TMT, y los grandes antes que todos. */
export function torneoQueFrena(torneos, elegidos, club) {
  for (const clase of ['torneos', 'tmtPropio', 'tmtAjeno']) {
    const t = elegidos[clase] && torneos.find((x) => x.puedeAnotarse && !x.inscripto && claseDe(x, club) === clase); if (t) return dichoDe[clase](t);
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

const llave = ({ clave, nombre, detalle }, elegidos) => `<button class="freno-opcion" role="switch" aria-checked="${elegidos[clave]}" data-a="freno:${clave}"><span>${nombre}${detalle ? `<small>${detalle}</small>` : ''}</span><i class="freno-llave"></i></button>`;
export const papelDeFrenos = (elegidos) => `<section class="papel-de-frenos" role="dialog" aria-label="Qué te frena"><h2>¿Qué te frena?</h2><h3>Elegís vos</h3>${OPCIONES.map((o) => llave(o, elegidos)).join('')}
  <div class="freno-opcion"><span>Semanas como máximo</span><span class="freno-maximos">${MAXIMOS.map((n) => `<button aria-pressed="${n === elegidos.maximo}" data-a="maximo:${n}">${n}</button>`).join('')}</span></div>
  <h3>Frena siempre</h3><p>Los avisos, las competencias que jugás, si algo no se pudo hacer por falta de plata y si la energía, el ánimo, el cansancio o el estrés llegan a rojo.</p><button class="goldbtn" data-a="sacarPapel">Listo</button></section>`;
/** Pone al día las llaves sin rehacer el papel. */
export function marcarFrenos(papel, elegidos) {
  for (const b of papel.querySelectorAll('[data-a^="freno:"]')) b.setAttribute('aria-checked', elegidos[b.dataset.a.slice(6)]);
  for (const b of papel.querySelectorAll('[data-a^="maximo:"]')) b.setAttribute('aria-pressed', Number(b.dataset.a.slice(7)) === elegidos.maximo);
}
