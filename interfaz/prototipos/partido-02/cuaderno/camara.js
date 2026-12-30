// Lo que se acerca la hoja y lo que se oscurece alrededor en los puntos que aprietan. Mientras la pelota va y viene se mira solo la mesa; para elegir, la hoja entera.

import { esperar } from '../tiempo.js';

/** Cuánto se acerca según la tensión, mirando la hoja entera y mirando la mesa, y a qué punto del cuaderno (de 0 a 1). Con la hoja entera los botones tienen que entrar. */
const CERCA = {
  pc: { todo: [1, 1.02, 1.045, 1.07], mesa: [1, 1.05, 1.13, 1.24], frena: 1.7, todoEn: [0.4, 0.46], mesaEn: [0.31, 0.52] },
  celular: { todo: [1, 1.01, 1.025, 1.04], mesa: [1, 1.03, 1.08, 1.14], frena: 1.75, todoEn: [0.5, 0.6], mesaEn: [0.5, 0.39] },
};
const QUIETO = 950; // lo que se frena el lápiz

export function crearCamara(escenario, libro, vista) {
  const C = CERCA[vista]; let mira = 'todo'; const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const acercar = (k, [x, y]) => { if (!quieto) libro.style.transform = `translate(${(1 - k) * x * 100}%, ${(1 - k) * y * 100}%) scale(${k})`; };
  const poner = () => { escenario.dataset.mira = mira; delete escenario.dataset.frenado; acercar(C[mira][Number(escenario.dataset.tension) || 0], C[`${mira}En`]); };
  return {
    /** @param {number} tension la de momentos.js */
    tension(tension) { escenario.dataset.tension = tension; poner(); },
    /** @param {'todo'|'mesa'} que */
    mirar(que) { mira = que; poner(); },
    /** Se va encima del lugar donde va a caer la pelota (en la pantalla) y espera. */
    async frenar([x, y]) {
      const r = libro.getBoundingClientRect(); mira = 'mesa'; escenario.dataset.mira = mira; escenario.dataset.frenado = ''; acercar(C.frena, [(x - r.left) / r.width, (y - r.top) / r.height]); await esperar(QUIETO);
    },
    /** Deja ver dónde cayó y vuelve atrás, si se había ido encima: recién ahí entra el cartel de cómo terminó el punto. */
    async soltar() { if (!('frenado' in escenario.dataset)) return; await esperar(450); poner(); await esperar(620); },
  };
}
