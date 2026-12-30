// El orden de un partido en la pantalla: muestra lo que pasó de a una cosa y, cuando el motor pregunta algo, se lo pregunta al jugador y le contesta. No sabe cómo se dibuja: eso es de la
// vista (cuaderno/). Los puntos, el resultado y lo que se puede elegir salen de la API (api/LEEME.md, «Partidos en vivo»).

import { marcaDelPlan, marcaDelSet } from './marcas.js';
import { DEMORA, seFrena, tensionDe } from './momentos.js';
import { crearNotas } from './notas.js';
import { ponerNivel } from './llegada.js';
import { pistasDe } from './lectura.js';
import { RITMOS } from './ritmo.js';
import { loQueSeJuega } from './textos.js';
import { saltear } from './tiempo.js';

const terminaElSet = ([a, b]) => Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;
const SE_MIRAN = ['mirar', 'hastaLoImportante']; // las formas en que el partido se juega solo y el jugador puede pedir un punto
const AL_MEJOR_DE = { 3: 'tres', 5: 'cinco', 7: 'siete' };
/**
 * La planilla con el partido recién jugado anotado. `resumen`: el `serie` de `partidoTerminado`. Si la serie terminó, de los partidos que vinieron después del suyo no llega cómo
 * salieron (pedido anotado): quedan sin anotar.
 */
function serieDespues(serie, { gano, sets, resumen }) {
  const partidos = serie.partidos.map((p) => {
    if (p.numero === serie.numeroDePartido) return { ...p, estado: 'jugado', ganado: gano, sets };
    return resumen.terminada && p.estado === 'falta' ? { ...p, estado: 'sinDato' } : p;
  });
  const texto = resumen.terminada ? `Tu equipo ${resumen.ganada ? 'ganó' : 'perdió'} la serie.` : null;
  return { ...serie, partidos, marcador: resumen.marcador, define: { texto }, respuestaDelCapitan: null };
}

/**
 * Juega en pantalla el partido del freno que llega, hasta que termina.
 * @param {object} vista la del cuaderno
 * @param {{ freno: object, cancha: object, responder: (freno: object, clave: string) => Promise<object>, cortado: () => boolean, ritmo: object, profe: string|null, jugador: { nivel: number, lecturaTactica: number } }} partido
 *   `cancha`: quién es quién (cancha.js); `responder` manda la respuesta y devuelve lo que contesta la API
 * @returns {Promise<object>} el estado que queda al terminar el partido
 */
export async function jugarPartido(vista, { freno, cancha, responder, cortado, ritmo, profe, jugador }) {
  const { partido } = freno.datos; const paraGanar = Math.ceil(partido.mejorDe / 2);
  const notas = crearNotas(cancha.dobles);
  const llegan = (puntos = []) => puntos.map(cancha.punto); // los puntos como los dibuja la cancha
  const porSet = [[]]; // los puntos ya mostrados, set por set
  let marcador = [0, 0]; let sets = [0, 0]; let ultimo = 0; // el número del último punto sumado
  let pendientes = []; // los que llegaron y todavía no se mostraron
  let golpes = 0; // los ya dibujados del punto en curso
  let mirando = SE_MIRAN.includes(partido.intervencion); // el partido se juega solo, salvo lo que pida
  let quiere = false; let salteando = false; let marca = null;

  const terminado = () => Math.max(...sets) >= paraGanar;
  const tanto = () => { const enJuego = loQueSeJuega(marcador, sets, paraGanar); return { marcador, sets, set: sets[0] + sets[1] + 1, enJuego, tension: tensionDe(marcador, enJuego) }; };
  /** Cómo se ve el punto que se está jugando: el que no juega él va a la velocidad que eligió; los suyos, más lentos cuanto más aprietan. */
  function comoVa(solo) { const { tension } = tanto(); const { normal } = RITMOS; return { solo, tension, ritmo: solo ? ritmo.actual : { ...normal, vuelo: normal.vuelo * DEMORA[tension] } }; }
  const marcar = (nueva) => { marca = nueva; vista.marcar(nueva); };

  /** Los puntos que llegan reemplazan a los que hubiera desde el primero de ellos: al pedir un punto, lo que sigue puede cambiar. */
  function encolar(nuevos) { if (nuevos?.length) pendientes = [...pendientes.filter((p) => p.numero < nuevos[0].numero), ...llegan(nuevos)]; }

  /** Suma un punto al tanteador. Devuelve si cerró el set. */
  function sumar(punto) {
    notas.anotar(punto); porSet.at(-1).push(punto); marcador = punto.marcador; ultimo = punto.numero; if (!terminaElSet(marcador)) return false;
    sets = sets.map((n, i) => n + Number(marcador[i] > marcador[1 - i])); return true;
  }
  /** Antes de lo que sigue, si el set anterior terminó: su hoja, con lo que diga el profe para el que viene (jugando llega con la decisión; mirando, con el punto que cerró el set). */
  async function pasarDeSet(consejo) {
    if (!terminaElSet(marcador) || terminado()) return;
    const puntos = porSet.at(-1); const final = marcador; marcador = [0, 0]; porSet.push([]);
    const delProfe = consejo ?? puntos.at(-1).consejoDelSet ?? null;
    if (delProfe?.saque) marcar(marcaDelSet(delProfe, marca)); // lo que corrigió queda marcado aunque se saltee; un «seguí igual» no borra lo anterior
    if (salteando) return;
    saltear(false);
    await vista.entreSets({ marcador: final, sets, set: sets[0] + sets[1], puntos, gano: final[0] > final[1], profe: delProfe ? { nombre: profe, renglones: [delProfe.texto] } : null });
  }
  /** Suma puntos sin dibujarlos: lo que se saltea, lo que se simula o lo que ya se había jugado al retomar. */
  async function sumarSinMostrar(puntos) {
    const antes = salteando; salteando = true;
    for (const punto of puntos) { await pasarDeSet(null); sumar(punto); }
    salteando = antes;
  }
  /** Deja de saltear: la hoja del set en el que quedó. Si ya se terminó el partido, no hace falta. */
  async function frenarElSalteo() {
    if (!salteando) return;
    await pasarDeSet(null); salteando = false; saltear(false); if (!terminado()) await vista.hoja({ ...tanto(), puntos: porSet.at(-1) });
  }

  const puedeJugar = () => Boolean(mirando && freno?.datos.partido.jugarDesde && Math.max(ultimo + 1, freno.datos.partido.jugarDesde.desde) <= freno.datos.partido.jugarDesde.hasta);

  /** Muestra lo que llegó. Si en el medio pide jugar un punto, corta y devuelve su número. */
  async function mostrar() {
    while (pendientes.length && !cortado()) {
      if (salteando && pendientes[0].momento) await frenarElSalteo(); // el punto con el que empieza un momento que define
      if (salteando) { await sumarSinMostrar([pendientes.shift()]); continue; }
      await pasarDeSet(null);
      const punto = pendientes.shift(); const solo = mirando && golpes === 0; const como = () => comoVa(solo);
      if (!golpes) await vista.arrancaElPunto({ ...tanto(), rueda: cancha.turnos(punto.orden), sacaElUsuario: punto.sacaElUsuario, ...como() });
      for (; golpes < punto.golpes.length; golpes++) await vista.golpe(punto.golpes, golpes, { ...como(), frena: !solo && seFrena(como().tension, punto.golpes, golpes) });
      const antes = tanto(); const cierraSet = sumar(punto); await vista.cierraElPunto(punto, { ...(cierraSet ? { ...antes, marcador, sets, enJuego: null } : tanto()), cierraSet, ...como() });
      golpes = 0; if (salteando) continue;
      if (punto.minuto?.quien === 'rival') await vista.minutoDelRival();
      if (quiere && puedeJugar()) { quiere = false; saltear(false); pendientes = []; return Math.max(ultimo + 1, freno.datos.partido.jugarDesde.desde); }
    }
    quiere = false; return null;
  }

  /** La hoja de antes de salir, con lo que dice el profe. */
  function antesDelPartido({ elecciones, consejoDelProfe }) {
    marcar(marcaDelPlan(consejoDelProfe));
    const { ronda, torneo, mejorDe, serie, modalidad } = partido;
    const conQuien = cancha.dobles && `con ${cancha.delLado('usuario')[1].nombre}`;
    return vista.antesDelPartido({
      titulo: cancha.dobles ? (modalidad === 'mixto' ? 'Mixto' : 'Dobles') : ronda === 'Serie' ? 'Por equipos' : ronda ?? torneo, bajada: [ronda && torneo, conQuien, `al mejor de ${AL_MEJOR_DE[mejorDe] ?? mejorDe}`, serie && `la serie va ${serie.marcador.join(' a ')}`].filter(Boolean).join(' · '),
      serie, profe: consejoDelProfe ? { nombre: profe, renglones: [consejoDelProfe.texto] } : null, opciones: elecciones.planes, sugerida: consejoDelProfe?.plan?.clave ?? null,
    });
  }
  /** Lo que se le pregunta ahora. Devuelve la clave con la que se contesta. */
  async function contestar() {
    const { decision } = freno.datos; const { situacion } = decision;
    if (decision.tipo === 'plan') { const plan = await antesDelPartido(decision); return plan === 'simular' ? plan : `plan:${plan}`; }
    if (decision.tipo === 'mirar') return 'mirar:terminar';
    saltear(false);
    if (decision.tipo === 'entrar') {
      await pasarDeSet(decision.consejoDelProfe);
      const clave = await vista.preguntar({ titulo: freno.titulo, texto: freno.texto, opciones: freno.opciones.filter((o) => o.clave.startsWith('entrar:')) });
      if (clave === 'entrar:si') mirando = false; return clave;
    }
    if (decision.tipo === 'minuto') { await pasarDeSet(null); const que = await vista.minuto({ profe: profe ?? 'Tu profe', ...situacion.minuto }); return `minuto:${que}`; }
    if (decision.tipo === 'abandono') { await pasarDeSet(null); return vista.preguntar({ titulo: freno.titulo, texto: freno.texto, opciones: freno.opciones.filter((o) => o.clave !== 'simular') }); }
    await pasarDeSet(decision.consejoDelProfe);
    const { sacaElUsuario, posicion, posicionRival, dobles } = situacion; const como = comoVa(false);
    const puntoEnCurso = cancha.golpes(situacion.puntoEnCurso, dobles?.orden);
    if (!golpes) await vista.arrancaElPunto({ ...tanto(), rueda: cancha.turnos(dobles?.orden), sacaElUsuario, ...como });
    for (; golpes < puntoEnCurso.length; golpes++) await vista.golpe(puntoEnCurso, golpes, { ...como, frena: seFrena(como.tension, puntoEnCurso, golpes), espera: golpes === puntoEnCurso.length - 1 ? { posicion, posicionRival } : undefined });
    return vista.elegirGolpe({ ...decision, situacion: { ...situacion, puntoEnCurso } }, tanto());
  }
  /** El partido terminó: lo que falte ver y la hoja del final. Si es de una serie y no le queda otro partido en ella, la planilla con el suyo anotado. */
  async function terminar({ puntosNuevos, sets: porParciales, ganoElUsuario, abandono, serie: resumen }, simulado, sigueLaSerie) {
    freno = null;
    if (simulado) { await sumarSinMostrar(llegan(puntosNuevos)); salteando = false; } else { encolar(puntosNuevos); await mostrar(); salteando = false; }
    saltear(false);
    await vista.terminar({ marcador, porSet: porSet.filter((puntos) => puntos.length), sets: porParciales, gano: ganoElUsuario, abandono });
    if (partido.serie && resumen && !sigueLaSerie) await vista.verSerie(serieDespues(partido.serie, { gano: ganoElUsuario, sets: porParciales, resumen }));
  }

  ponerNivel(jugador.nivel);
  vista.empezar({ pistas: pistasDe(jugador.lecturaTactica), detalle: partido.detalle, ritmo, notas, puedeJugar, quieroJugar: () => { quiere = true; }, saltear: () => { salteando = true; quiere = false; saltear(true); } });

  // Si no empieza por el plan es un partido que se está retomando: la hoja del set en el que iba. Mirando, se vuelve a ver desde el principio.
  if (freno.datos.decision.tipo !== 'plan') {
    if (!mirando) { await sumarSinMostrar(llegan(partido.puntosNuevos)); freno = { ...freno, datos: { ...freno.datos, partido: { ...partido, puntosNuevos: [] } } }; }
    await vista.hoja({ ...tanto(), puntos: porSet.at(-1) });
  }

  for (;;) {
    encolar(freno.datos.partido.puntosNuevos);
    const pedido = await mostrar();
    let clave;
    if (pedido === null) { await frenarElSalteo(); clave = await contestar(); } else clave = `jugar:${pedido}`;
    const respuesta = await responder(freno, clave);
    if (respuesta.partidoTerminado) {
      const siguiente = respuesta.estado.freno?.datos.partido?.serie;
      await terminar(respuesta.partidoTerminado, clave === 'simular', Boolean(siguiente && siguiente.rival.id === partido.serie?.rival.id)); return respuesta.estado;
    }
    freno = respuesta.estado.freno;
  }
}
