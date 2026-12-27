// Revisión de faltar a la fecha del equipo para ir a un torneo (v0.95.0).
// Uso: node pruebas/revisiones/falta-al-equipo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que la Liga tenga prioridad si no se decide nada, que faltar pida estar anotado en el torneo, que el equipo
// juegue sin él, que la relación con el profe baje (más en un play-off y más si falta seguido) y que, si al final no puede ir al torneo, juegue con su equipo.
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { crearJuego } from '../../api/juego.js';
import { semanaAbsoluta } from '../../engine/internacional/mundoExterior.js';
import { FALTA_AL_EQUIPO as F } from '../../data/faltaAlEquipo.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const cruces = EVENTOS_CALENDARIO.filter((e) => e.tipo === 'ligaEquipos' && EVENTOS_CALENDARIO.some((x) => x.semana === e.semana && TORNEOS_ABIERTOS[x.tipo]));
const comun = cruces.find((e) => e.etapa !== 'playoff'), playoff = cruces.find((e) => e.etapa === 'playoff');
console.log(`Fechas de la Liga que se cruzan con un torneo abierto: ${cruces.map((e) => `semana ${e.semana} (${e.detalle})`).join('; ')}`);

/** Una partida de un jugador que está en la lista de su club, parada en la semana pedida. */
function partidaEn(semana, { nivel = 75 } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'pudiente' });
  for (const k of Object.keys(p.usuario.atributos)) { p.usuario.atributos[k] = nivel; p.usuario.techos[k] = 99; }
  p.usuario.tmt.rating = 1500;
  pasarAFetemba(p, { sigueEnTmt: true });
  p.economia.saldo = 5e6;
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const yo = () => juego._partida();
  const ver = (pantalla) => juego.enviar({ tipo: 'ver', pantalla }).datos;
  const jugar = () => {
    Object.assign(yo().usuario.estado, { lesion: null, cansancio: 5 });
    const semanaJugada = yo().mundo.semana;
    const antes = yo().usuario.relacionProfe;
    let r = juego.enviar({ tipo: 'continuar' });
    const avisos = [];
    while (r.ok && r.estado.freno) { avisos.push(r.estado.freno); r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); }
    const de = (tipo) => avisos.filter((f) => f.tipo === tipo).flatMap((f) => f.datos.avisos);
    return { faltas: de('faltaAlEquipo'), sinJugar: de('inscripcionesSinJugar'), relacion: yo().usuario.relacionProfe - antes, torneos: ver('torneosJugados').torneos.filter((t) => t.semana === semanaJugada).map((t) => t.tipo) };
  };
  // Arranca el semestre (queda en la lista de buena fe) y va a la semana pedida.
  yo().mundo.semana = EVENTOS_CALENDARIO.find((e) => e.tipo === 'ligaEquipos').semana;
  jugar();
  yo().mundo.semana = semana;
  return {
    juego, yo, ver, jugar,
    anotarse: () => { const t = ver('inscripciones').torneos.find((x) => TORNEOS_ABIERTOS[x.tipo]); return juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: ['tc'] }); },
    faltar: (faltar = true) => juego.enviar({ tipo: 'faltarAlEquipo', faltar }), equipo: () => ver('inscripciones').fechaDelEquipo,
  };
}

/** La semana faltando y cuánto pesa la falta sola: la relación con el profe comparada con la misma semana sin faltar (la semana también la mueve). */
function semanaFaltando(semana, opciones) {
  const [falta, juega] = [true, false].map((faltar) => { const s = partidaEn(semana, opciones); s.anotarse(); if (faltar) s.faltar(); return s.jugar(); });
  return { ...falta, pesa: falta.relacion - juega.relacion };
}

console.log('\n1. La Liga tiene prioridad');
{
  const s = partidaEn(comun.semana);
  verificar(s.equipo()?.puedeFaltar === false && !s.faltar().ok, `sin torneo no se puede faltar ("${s.equipo()?.motivo}")`);
  s.anotarse();
  verificar(s.equipo().puedeFaltar && !s.equipo().falta, 'anotado, puede faltar, pero no falta si no lo elige');
  const r = s.jugar();
  verificar(r.torneos.includes('ligaSerie') && !r.torneos.includes('abierto') && !r.faltas.length && r.sinJugar.length === 1, 'sin decidir nada, juega la Liga');
}

console.log('\n2. Faltar a propósito');
{
  const s = partidaEn(comun.semana);
  s.anotarse();
  verificar(s.faltar().ok && s.equipo().falta, 'avisa que falta');
  verificar(s.ver('inscripciones').torneos.every((t) => !/tenés que avisar/.test(t.advertencia ?? '')), 'el torneo ya no advierte del cruce');
  const r = s.jugar();
  verificar(r.torneos.includes('abierto') && !r.torneos.includes('ligaSerie') && !r.sinJugar.length, 'juega el torneo y no la Liga');
  verificar(r.faltas.length === 1 && r.relacion < F.relacion.fecha + 1.5, `le cuentan cómo le fue al equipo y baja la relación ${r.relacion.toFixed(1)} ("${r.faltas[0]?.texto}")`);
  const x = partidaEn(comun.semana);
  x.yo().usuario.faltasAlEquipo = [semanaAbsoluta(x.yo().mundo.anio, comun.semana) - 10, semanaAbsoluta(x.yo().mundo.anio, comun.semana) - 60];
  x.anotarse(); x.faltar();
  const otra = x.jugar();
  verificar(otra.relacion < r.relacion - 1 && otra.faltas[0]?.faltas === 2, `la segunda en el año pesa más, y las de hace más de un año se olvidan: ${otra.relacion.toFixed(1)} ("${otra.faltas[0]?.texto}")`);
}
{
  const s = partidaEn(comun.semana);
  s.anotarse(); s.faltar();
  const clave = s.ver('inscripciones').torneos.find((t) => t.inscripto).clave;
  s.juego.enviar({ tipo: 'inscribir', clave, anotado: false });
  verificar(!s.equipo().falta && s.jugar().torneos.includes('ligaSerie'), 'si se desanota del torneo, juega con su equipo');
}
{
  const s = partidaEn(comun.semana);
  s.anotarse(); s.faltar(); s.faltar(false);
  verificar(s.jugar().torneos.includes('ligaSerie'), 'se puede arrepentir');
  const pobre = partidaEn(comun.semana);
  pobre.anotarse(); pobre.faltar();
  pobre.yo().economia.saldo = 0;
  const r = pobre.jugar();
  verificar(r.torneos.includes('ligaSerie') && !r.faltas.length, 'si no le alcanza para el torneo, juega con su equipo');
}

console.log('\n3. El play-off');
if (playoff) {
  let pesa = null;
  for (let nivel = 60; nivel <= 90 && pesa === null; nivel += 5) {
    const r = semanaFaltando(playoff.semana, { nivel });
    if (r.faltas.some((f) => f.playoff)) pesa = r.pesa;
  }
  const unaFecha = semanaFaltando(comun.semana).pesa;
  verificar(pesa !== null && pesa < unaFecha - 2, `faltar a un play-off pesa más que a una fecha común (${pesa?.toFixed(1)} contra ${unaFecha.toFixed(1)})`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
