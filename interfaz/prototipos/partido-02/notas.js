// Lo que se vio del rival hasta ahora: dónde saca y qué le pasa según a qué lado se la mandan. Sale solo de los puntos ya mostrados.

import { dondeSaca } from './textos.js';

const MINIMO = 4; // cuántas veces hay que verlo para decirlo

/** @param {boolean} dobles cambia cómo se dice dónde sacan */
export function crearNotas(dobles) {
  const saques = new Map(); const lados = { derecha: [0, 0], medio: [0, 0], reves: [0, 0] }; const piques = [];
  return {
    anotar({ golpes, ganoElUsuario }) {
      const [saque] = golpes;
      if (saque.quien === 'rival' && saque.pelota) { const donde = dondeSaca(saque, dobles); saques.set(donde, (saques.get(donde) ?? 0) + 1); piques.push(saque); }
      const mio = golpes.filter((g) => g.quien === 'usuario' && g.pelota && g.fase !== 'saque').at(-1);
      if (mio) lados[mio.zona][ganoElUsuario ? 0 : 1] += 1;
    },
    /** Los saques que más usa: [dónde, cuántas veces]. */
    saques: (cuantos = 3) => [...saques].sort((a, b) => b[1] - a[1]).slice(0, cuantos),
    /** Los últimos saques, para dibujar dónde caen. */
    piques: (cuantos = 9) => piques.slice(-cuantos),
    /** El lado que más le cuesta, si ya se nota: `derecha`, `medio`, `reves` o null. */
    ladoFlojo() {
      const parte = ([a, b]) => a / (a + b);
      const [zona, cuenta] = Object.entries(lados).filter(([, [a, b]]) => a + b >= MINIMO).sort((x, y) => parte(y[1]) - parte(x[1]))[0] ?? [];
      return zona && parte(cuenta) > 0.52 ? zona : null;
    },
  };
}
