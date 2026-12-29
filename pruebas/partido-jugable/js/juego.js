// El orden del partido: muestra lo que pasó de a una cosa, y cuando hay que decidir, pregunta. No sabe cómo se dibuja: eso es de la vista (cuaderno/).

import { crearPartido } from './partido.js';
import { crearNotas } from './notas.js';
import { crearProfe } from './profe.js';
import { DEMORA, seFrena, tensionDe } from './momentos.js';
import { RITMOS } from './ritmo.js';
import { loQueSeJuega } from './textos.js';
import { saltear } from './tiempo.js';

const terminaElSet = ([a, b]) => Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;

/**
 * @param {object} vista empezar, arrancaElPunto, golpe, cierraElPunto, elegirGolpe, minuto, minutoDelRival, antesDelPartido, entreSets, marcar, terminar
 * @param {object} opciones las de crearPartido, `lectura` (lectura.js), `ritmo` (ritmo.js) `profe`, su carácter, y `cualProfe`, si es bueno
 * @returns {Promise<string>} qué quiere hacer al terminar: `otra` o `menu`
 */
export async function jugar(vista, opciones) {
  const notas = crearNotas(); const profe = crearProfe(opciones.profe, opciones.cualProfe); const partido = crearPartido({ ...opciones, profe: profe.enElBanco });
  let ahora = partido.avanzar(); const { usuario, rival } = ahora;
  const porSet = [[]]; // los puntos ya mostrados, set por set
  let marcador = [0, 0]; let sets = [0, 0]; let vistos = 0; let golpes = 0; let quiere = false;
  const tanto = () => { const enJuego = loQueSeJuega(marcador, sets); return { marcador, sets, set: sets[0] + sets[1] + 1, enJuego, tension: tensionDe(marcador, enJuego) }; };

  /** Cómo se ve el punto que se está jugando: los que juega el usuario, más lentos cuanto más aprietan. */
  function comoVa(solo) { const { tension } = tanto(); const { normal } = RITMOS; return { solo, tension, ritmo: solo ? opciones.ritmo.actual : { ...normal, vuelo: normal.vuelo * DEMORA[tension] } }; }

  /** Suma un punto al tanteador. Devuelve si cerró el set. */
  function sumar(punto) {
    notas.anotar(punto); porSet.at(-1).push(punto); marcador = punto.marcador; if (!terminaElSet(marcador)) return false;
    sets = sets.map((n, i) => n + Number(marcador[i] > marcador[1 - i])); return true;
  }
  /** La hoja del set que terminó, con lo que dice el profe. Devuelve el plan elegido, si había que elegir. */
  async function entreSets(planes) {
    const puntos = porSet.at(-1); const gano = marcador[0] > marcador[1]; saltear(false);
    const { renglones, marca } = profe.entreSets({ usuario, puntos, gano, ladoFlojo: notas.ladoFlojo() });
    vista.marcar(marca);
    const plan = await vista.entreSets({ marcador, sets, set: sets[0] + sets[1], puntos, gano, profe: profe.nombre, consejo: renglones, opciones: planes });
    marcador = [0, 0]; porSet.push([]); return plan;
  }

  /** La hoja de antes de salir, con lo que dice el profe. */
  function antesDelPartido(planes) {
    const { renglones, marca } = profe.antes({ usuario, rival }); vista.marcar(marca);
    return vista.antesDelPartido({ profe: profe.nombre, consejo: renglones, opciones: planes });
  }

  vista.empezar({ lectura: opciones.lectura, ritmo: opciones.ritmo, notas, quieroJugar: () => { quiere = true; } });
  ahora.previos.forEach((punto, i) => { if (sumar(punto) && i < ahora.previos.length - 1) { marcador = [0, 0]; porSet.push([]); } });
  if (ahora.previos.length) await entreSets(null);

  for (;;) {
    while (vistos < ahora.puntos.length) {
      const punto = ahora.puntos[vistos]; const como = () => comoVa(!punto.suyo);
      if (!golpes) await vista.arrancaElPunto({ ...tanto(), sacaElUsuario: punto.sacaElUsuario, ...como() });
      for (; golpes < punto.golpes.length; golpes++) await vista.golpe(punto.golpes, golpes, { ...como(), frena: !como().solo && seFrena(como().tension, punto.golpes, golpes) });
      const antes = tanto(); const cierraSet = sumar(punto); await vista.cierraElPunto(punto, { ...(cierraSet ? { ...antes, marcador, sets, enJuego: null } : tanto()), cierraSet, ...como() });
      vistos += 1; golpes = 0; if (punto.minuto?.quien === 'rival') await vista.minutoDelRival();
      // "El que viene lo juego yo": desde el punto que sigue, si ya no era suyo.
      if (quiere) { quiere = false; saltear(false); partido.pedirPunto(partido.arranca + vistos); ahora = partido.avanzar(); }
    }
    if (ahora.resultado) { saltear(false); return vista.terminar({ marcador, porSet, ...ahora.resultado }); }

    const { decision } = ahora; saltear(false);
    if (decision.tipo === 'plan') {
      const { planes } = decision.elecciones; const plan = vistos ? await entreSets(planes) : await antesDelPartido(planes);
      partido.contestar({ plan }); ahora = partido.avanzar(); continue;
    }

    if (decision.tipo === 'minuto') { partido.contestar({ plan: await vista.minuto({ profe: profe.nombre, ...decision.situacion.minuto }) }); ahora = partido.avanzar(); continue; }

    const { puntoEnCurso, sacaElUsuario, posicion, posicionRival } = decision.situacion; const como = comoVa(false);
    if (!golpes) await vista.arrancaElPunto({ ...tanto(), sacaElUsuario, ...como });
    for (; golpes < puntoEnCurso.length; golpes++) await vista.golpe(puntoEnCurso, golpes, { ...como, frena: seFrena(como.tension, puntoEnCurso, golpes), espera: golpes === puntoEnCurso.length - 1 ? { posicion, posicionRival } : undefined });
    partido.contestar(await vista.elegirGolpe(decision, tanto()));
    ahora = partido.avanzar();
  }
}
