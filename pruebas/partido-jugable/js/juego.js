// El orden del partido: muestra lo que pasó de a una cosa, y cuando hay que decidir, pregunta. No sabe cómo se dibuja: eso es de la vista (mesa/ o cuaderno/).

import { crearPartido, efectoDelSaque } from './partido.js';
import { crearNotas } from './notas.js';
import { loQueSeJuega } from './textos.js';
import { saltear } from './tiempo.js';

const terminaElSet = ([a, b]) => Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;
const SAQUE_AL_AZAR = ['cortado', 'ninguno', 'lateral', 'topeado'];

/**
 * @param {object} vista empezar, arrancaElPunto, golpe, cierraElPunto, elegirGolpe, leer, elegirPlan, terminar
 * @param {object} opciones las de crearPartido
 * @returns {Promise<string>} qué quiere hacer al terminar: `otra`, `cambiar` o `menu`
 */
export async function jugar(vista, opciones) {
  const partido = crearPartido(opciones);
  const notas = crearNotas();
  let ahora = partido.avanzar();
  ahora.previos.forEach(notas.anotar);
  const antes = ahora.previos.at(-1);
  let marcador = antes?.marcador ?? [0, 0]; let sets = antes?.sets ?? [0, 0];
  let vistos = 0; let golpes = 0; let quiere = false;
  const tanto = () => ({ marcador, sets, set: sets[0] + sets[1] + 1, enJuego: loQueSeJuega(marcador, sets) });
  const alCerrarElSet = () => ({ marcador, sets, set: sets[0] + sets[1], enJuego: null }); // el tanteador del set que terminó, con los sets ya sumados

  await vista.empezar({ ...ahora, notas, tanto: tanto(), ultimos: ahora.previos.slice(-10), quieroJugar: () => { quiere = true; } });

  for (;;) {
    while (vistos < ahora.puntos.length) {
      const punto = ahora.puntos[vistos]; const rapido = !punto.suyo;
      if (!golpes) await vista.arrancaElPunto({ ...tanto(), sacaElUsuario: punto.sacaElUsuario, rapido });
      for (; golpes < punto.golpes.length; golpes++) await vista.golpe(punto.golpes, golpes, { rapido, punto });
      notas.anotar(punto); marcador = punto.marcador;
      const cierraSet = terminaElSet(marcador); if (cierraSet) sets = sets.map((n, i) => n + Number(marcador[i] > marcador[1 - i]));
      await vista.cierraElPunto(punto, { ...(cierraSet ? alCerrarElSet() : tanto()), cierraSet, rapido });
      if (cierraSet) marcador = [0, 0];
      vistos += 1; golpes = 0;
      // "Este lo juego yo": desde el punto que sigue, si ya no era suyo.
      if (quiere) { quiere = false; saltear(false); partido.pedirPunto(partido.arranca + vistos); ahora = partido.avanzar(); }
    }
    if (ahora.resultado) return vista.terminar(ahora.resultado);

    const { decision } = ahora; saltear(false);
    if (decision.tipo === 'plan') { partido.contestar({ plan: await vista.elegirPlan(decision, tanto()) }); ahora = partido.avanzar(); continue; }

    const { puntoEnCurso, sacaElUsuario, posicion } = decision.situacion;
    if (!golpes) await vista.arrancaElPunto({ ...tanto(), sacaElUsuario, rapido: false });
    let mostrada = decision;
    if (decision.tipo === 'recepcion') {
      const cree = await vista.leer?.(puntoEnCurso[0], { efecto: efectoDelSaque(puntoEnCurso[0].golpe), opciones: SAQUE_AL_AZAR, lectura: ahora.lectura });
      if (cree) mostrada = { ...decision.creyendo(cree), cree };
    }
    for (; golpes < puntoEnCurso.length; golpes++) await vista.golpe(puntoEnCurso, golpes, { rapido: false, espera: golpes === puntoEnCurso.length - 1 ? posicion : undefined });
    partido.contestar(await vista.elegirGolpe(mostrada, tanto()));
    ahora = partido.avanzar();
  }
}
