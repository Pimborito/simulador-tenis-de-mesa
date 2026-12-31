// Revisión de los eventos de vida (v0.32). Mira con miles de semanas simuladas (sin jugar el mundo: solo el sorteo con una
// partida fija) cuántos eventos salen por año y cuáles, que ninguno se repita antes de su enfriamiento, que lo que no se puede
// pagar no se ofrezca, que contestar y no contestar apliquen los efectos, y con partidas de verdad que el evento frena la semana
// de un jugador y de un entrenador, que se guarda y se carga igual, que la migración 3→4 deja la partida sin eventos y (v0.38)
// que las marcas arman las cadenas (pareja, hijo, beca), que las condiciones nuevas (Europa, Selección, técnico, alumnos, lesión)
// filtran y que la migración 7→8 deja la partida sin marcas.
// Uso: node pruebas/revisiones/eventos.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { cumpleLasCondiciones, avanzarEventos, responderEvento, eventoPendiente, opcionesDisponibles, opcionAutomatica } from '../../engine/eventos.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { idsDeLaSeleccion } from '../../engine/internacional/seleccion.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const definicion = (id) => [...EVENTOS.lista, ...EVENTOS.delHogar].find((e) => e.id === id);

/** Pasa `anios` años de semanas sin jugar nada (solo avanza la fecha) y contesta como el decisor; la relación con el profe vuelve cada año a la del principio, porque acá nadie
 * entrena y se iría sola. Cuenta lo que salió. */
function sortear(partida, anios) {
  const cuenta = {};
  const salidas = [];
  const { relacionProfe } = partida.usuario;
  for (let s = 0; s < anios * 52; s++) {
    partida.mundo.semana += 1;
    if (partida.mundo.semana > 52) { partida.mundo.semana = 1; partida.mundo.anio += 1; partida.usuario.relacionProfe = relacionProfe; }
    for (const f of avanzarEventos(partida)) {
      cuenta[f.evento.id] = (cuenta[f.evento.id] ?? 0) + 1;
      salidas.push({ id: f.evento.id, anio: partida.mundo.anio });
      responderEvento(partida, opcionAutomatica(partida, f.evento));
    }
  }
  return { cuenta, salidas };
}

console.log('1. Cuántos salen y cuáles (jugador, 300 años de sorteo)');
const j = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
j.usuario.vida = { ...j.usuario.vida, estudio: 'completo', carrera: 'otra' };
j.usuario.relacionProfe = 70;
j.usuario.reputacion.valores.local = 60;
const { cuenta, salidas } = sortear(j, 300);
const total = Object.values(cuenta).reduce((a, b) => a + b, 0);
console.log('   ', JSON.stringify(cuenta));
verificar(total / 300 > 0.8 && total / 300 < 4, `entre 1 y 4 por año (salen ${(total / 300).toFixed(1)})`);
const sueltos = (e) => !e.cuando.conMarca && !e.cuando.europa && !e.cuando.enSeleccion && !e.cuando.tecnico && !e.cuando.sinLesion && !e.cuando.seguidoresMin && !e.cuando.conSponsor && !e.cuando.club;
verificar(EVENTOS.lista.filter((e) => e.etapas.includes('jugador') && sueltos(e)).every((e) => cuenta[e.id] > 0 || !!e.cuando.ocupacion?.includes('dedicacion') || e.cuando.edadMax < 22), 'salen casi todos los eventos de jugador que no dependen de una marca o de un contexto');
console.log(`   marcas al final: ${JSON.stringify(Object.keys(j.eventos.marcas))}`);
let repetido = false;
const ultimo = {};
for (const s of salidas) {
  if (ultimo[s.id] != null && s.anio - ultimo[s.id] < definicion(s.id).enfriamiento) repetido = true;
  ultimo[s.id] = s.anio;
}
verificar(!repetido, 'ningún evento se repite antes de su enfriamiento');
verificar(!Object.keys(cuenta).some((id) => !definicion(id).etapas.includes('jugador')), 'de jugador no salen eventos de entrenador');

console.log('2. Entrenador');
const e = crearPartida({ semilla, arranque: 'deGrande', edad: 30, estilo: 'defensor', familia: 'media' });
e.etapa = 'entrenador';
e.entrenador = { prestigio: 20, formacion: { capacitaciones: 0 }, rol: 'principal' };
e.usuario.estado.estres = 80;
const r2 = sortear(e, 300);
console.log('   ', JSON.stringify(r2.cuenta));
verificar(Object.keys(r2.cuenta).length >= 3 && !Object.keys(r2.cuenta).some((id) => !definicion(id).etapas.includes('entrenador')), 'salen eventos de entrenador y solo de entrenador');
verificar(e.entrenador.formacion.capacitaciones <= 3, 'las capacitaciones no pasan de 3');

console.log('3. Responder y no responder');
const p = crearPartida({ semilla, arranque: 'deGrande', edad: 25, familia: 'media' });
p.eventos.pendiente = { id: 'viajeConAmigos', anio: 2027, semana: 3 };
p.usuario.estado.estres = 50;
p.economia.saldo = 2e6;
const saldoAntes = p.economia.saldo;
verificar(eventoPendiente(p).opciones.length === 2, 'el evento pendiente muestra sus dos opciones');
verificar(responderEvento(p, 'noExiste').ok === false && p.eventos.pendiente !== null, 'una opción inexistente se rechaza');
const rr = responderEvento(p, 'ir');
verificar(rr.ok && p.usuario.estado.estres === 35 && p.economia.saldo < saldoAntes && p.eventos.pendiente === null, 'ir al viaje baja el estrés y cuesta plata');
verificar(p.eventos.historial.at(-1).id === 'viajeConAmigos' && p.eventos.historial.at(-1).opcion === 'ir', 'el historial lo anota');
p.eventos.pendiente = { id: 'epocaDeExamenes', anio: 2027, semana: 5 };
p.usuario.estado.estres = 30;
avanzarEventos(p);
verificar(p.eventos.pendiente === null && p.usuario.estado.estres >= 38 && p.eventos.historial.at(-1).ignorado === true, 'si no contesta, vale la opción por defecto y queda anotado como ignorado');
p.economia.saldo = -p.economia.indice * 5e9;
p.eventos.pendiente = { id: 'viajeConAmigos', anio: 2027, semana: 7 };
verificar(opcionesDisponibles(p, definicion('viajeConAmigos')).map((o) => o.id).join() === 'quedarse', 'con deuda grave no se ofrece lo que cuesta plata');

console.log('4. En partidas jugadas');
const q = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
let frenos = 0;
for (let s = 0; s < 40; s++) {
  const r = jugarSemana(q, decisionesDeLaSemana(q));
  if (s === 5) { q.eventos.ultimaSemana = -99; }
  frenos += r.frenos.filter((f) => f.tipo === 'eventoDeVida').length;
  responderFrenos(q, r.frenos);
}
verificar(q.eventos.pendiente === null || q.eventos.pendiente.id, 'el jugador juega 40 semanas con eventos sin errores');
const k = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
for (let s = 0; s < 3; s++) responderFrenos(k, jugarSemana(k, decisionesDeLaSemana(k)).frenos);
retirarse(k);
iniciarComoAyudante(k, k.ofertasPendientes.entrenador[0].clubId);
k.eventos.ultimaSemana = -99;
let visto = null;
for (let s = 0; s < 60 && !visto; s++) {
  const r = jugarSemana(k, decisionesDeLaSemana(k));
  visto = r.frenos.find((f) => f.tipo === 'eventoDeVida') ?? null;
  if (!visto) responderFrenos(k, r.frenos);
}
console.log(`   evento visto: ${visto ? visto.evento.id : 'ninguno en 60 semanas'}`);
if (visto) {
  verificar(k.eventos.pendiente?.id === visto.evento.id, 'el freno trae el evento y queda pendiente');
  const copia = desempaquetar(empaquetar(k));
  verificar(JSON.stringify(copia.eventos) === JSON.stringify(k.eventos), 'guardar y cargar conserva el evento pendiente');
  const a = jugarSemana(k, decisionesDeLaSemana(k));
  const b = jugarSemana(copia, decisionesDeLaSemana(copia));
  verificar(JSON.stringify(k.eventos) === JSON.stringify(copia.eventos) && k.usuario.estado.estres === copia.usuario.estado.estres && a.frenos.length === b.frenos.length, 'la cargada y la original resuelven igual el evento');
}

console.log('5. Migración');
const vieja = desempaquetar(empaquetar({ ...k, version: 3, eventos: undefined }));
verificar(vieja.version === VERSION_PARTIDA && vieja.eventos.pendiente === null && vieja.eventos.historial.length === 0, 'una partida del formato 3 se migra al 4 sin eventos');

const sinMarcas = desempaquetar(empaquetar({ ...k, version: 7, eventos: { ...k.eventos, marcas: undefined } }));
verificar(sinMarcas.version === VERSION_PARTIDA && JSON.stringify(sinMarcas.eventos.marcas) === '{}', 'una partida del formato 7 se migra al 8 sin marcas');

console.log('6. Marcas y cadenas (v0.38)');
const m = crearPartida({ semilla, arranque: 'deGrande', edad: 27, estilo: 'defensor', familia: 'media' });
m.economia.saldo = 5e7;
const contestar = (id, opcion) => { m.eventos.pendiente = { id, anio: m.mundo.anio, semana: m.mundo.semana }; return responderEvento(m, opcion); };
const hoy = (id) => cumpleLasCondiciones(m, definicion(id));
verificar(hoy('conocesAAlguien') && !hoy('cenaOEntrenar') && !hoy('rupturaDeLaPareja') && !hoy('vivirJuntos'), 'sin marcas solo se puede conocer a alguien');
verificar(contestar('conocesAAlguien', 'salir').ok && m.eventos.marcas.pareja?.anio === m.mundo.anio, 'salir deja la marca pareja');
verificar(hoy('cenaOEntrenar') && !hoy('conocesAAlguien') && !hoy('vivirJuntos') && !hoy('rupturaDeLaPareja'), 'con pareja salen sus eventos, no se conoce a otra persona y los desenlaces esperan');
m.mundo.anio += 2;
verificar(m.hogar.pareja?.nombre && m.hogar.pareja.sexo !== m.usuario.sexo, 'la pareja tiene nombre');
verificar(hoy('vivirJuntos') && hoy('rupturaDeLaPareja'), 'a los 2 años se puede vivir juntos o romper');
contestar('vivirJuntos', 'aceptar');
verificar(m.eventos.marcas.convivencia && m.hogar.pareja.conviven && !hoy('rupturaDeLaPareja'), 'al convivir ya no hay ruptura');
m.eventos.marcas.hijo = { anio: m.mundo.anio };
m.mundo.anio += 2;
verificar(hoy('tiempoEnFamilia'), 'con un hijo salen los eventos de familia');
const romper = crearPartida({ semilla, arranque: 'deGrande', edad: 27, familia: 'media' });
romper.economia.saldo = 5e7;
romper.eventos.pendiente = { id: 'conocesAAlguien', anio: 2027, semana: 1 };
responderEvento(romper, 'salir');
romper.mundo.anio += 2;
romper.eventos.pendiente = { id: 'rupturaDeLaPareja', anio: romper.mundo.anio, semana: 1 };
responderEvento(romper, 'terminar');
verificar(!romper.eventos.marcas.pareja && romper.eventos.marcas.ruptura && !cumpleLasCondiciones(romper, definicion('conocesAAlguien')), 'terminar saca la pareja, deja la ruptura y no se conoce a nadie de inmediato');
romper.mundo.anio += 2;
romper.eventos.ultimos = {};
verificar(cumpleLasCondiciones(romper, definicion('conocesAAlguien')), 'a los 2 años de separarse se puede volver a conocer a alguien');
romper.eventos.pendiente = { id: 'conocesAAlguien', anio: romper.mundo.anio, semana: 1 };
responderEvento(romper, 'salir');
verificar(romper.hogar.pareja?.nombre && !romper.hogar.pareja.conviven, 'y tiene pareja de nuevo');

const lesion = crearPartida({ semilla, arranque: 'deGrande', edad: 25, familia: 'media' });
verificar(cumpleLasCondiciones(lesion, definicion('partidoDeFutbol')), 'sin lesión sale el partido de fútbol');
lesion.eventos.pendiente = { id: 'partidoDeFutbol', anio: 2027, semana: 2 };
responderEvento(lesion, 'jugar');
verificar(lesion.usuario.estado.lesion?.gravedad === 'leve' && lesion.usuario.estado.lesion.semanasRestantes >= 1 && !cumpleLasCondiciones(lesion, definicion('partidoDeFutbol')), 'jugar deja una lesión leve y con lesión no vuelve a salir');

const eu = crearPartida({ semilla, arranque: 'deGrande', edad: 25, familia: 'media' });
verificar(!cumpleLasCondiciones(eu, definicion('extranarLaCasa')) && cumpleLasCondiciones(eu, definicion('pruebaEnElExterior')) === false, 'sin vivir afuera no sale extrañar la casa');
eu.usuario.residencia = { liga: 'portugal', clubId: 'x' };
eu.usuario.reputacion.valores.local = 70;
verificar(cumpleLasCondiciones(eu, definicion('extranarLaCasa')) && !cumpleLasCondiciones(eu, definicion('pruebaEnElExterior')), 'viviendo afuera sale extrañar la casa y no la prueba en el exterior');

const sel = crearPartida({ semilla, arranque: 'deGrande', edad: 18, familia: 'media' });
const claves = Object.keys(sel.mundo.internacional.seleccion.porAnio[sel.mundo.anio] ?? {});
verificar(cumpleLasCondiciones(sel, definicion('concentracionEnLaSeleccion')) === idsDeLaSeleccion(sel.mundo, sel.mundo.anio).has(sel.usuario.id), 'la concentración sale solo si está entre los titulares');
if (claves.length) {
  sel.mundo.internacional.seleccion.porAnio[sel.mundo.anio][claves[0]].titulares.push(sel.usuario.id);
  verificar(cumpleLasCondiciones(sel, definicion('concentracionEnLaSeleccion')), 'poniéndolo de titular, sale la concentración');
}

const t = crearPartida({ semilla, arranque: 'deGrande', edad: 40, estilo: 'defensor', familia: 'media' });
t.etapa = 'entrenador';
t.entrenador = { prestigio: 30, formacion: { capacitaciones: 0 }, rol: 'principal', profeId: 'ninguno', tecnico: null };
t.economia.saldo = 5e7;
verificar(!cumpleLasCondiciones(t, definicion('reclamoDeLosPadres')) && !cumpleLasCondiciones(t, definicion('padreSeQueja')), 'sin cargo de técnico ni alumnos no salen sus eventos');
t.entrenador.tecnico = { categoria: 'sub15', aprobacion: 60 };
verificar(cumpleLasCondiciones(t, definicion('reclamoDeLosPadres')), 'con cargo de técnico sale el reclamo de los padres');
t.eventos.pendiente = { id: 'reclamoDeLosPadres', anio: 2027, semana: 4 };
responderEvento(t, 'sostener');
verificar(t.entrenador.tecnico.aprobacion === 56, 'sostener la decisión baja la aprobación');
t.eventos.pendiente = { id: 'reclamoDeLosPadres', anio: 2027, semana: 5 };
responderEvento(t, 'escuchar');
verificar(t.entrenador.tecnico.aprobacion === 59, 'escuchar a los padres la sube');

const beca = crearPartida({ semilla, arranque: 'deGrande', edad: 40, familia: 'media' });
beca.etapa = 'entrenador';
beca.entrenador = { prestigio: 30, formacion: { capacitaciones: 0 }, rol: 'principal', tecnico: null };
beca.economia.saldo = 5e7;
beca.eventos.pendiente = { id: 'talentoSinPlata', anio: 2027, semana: 6 };
responderEvento(beca, 'becarla');
verificar(beca.eventos.marcas.talentoBecado && !cumpleLasCondiciones(beca, definicion('elBecadoDevuelve')), 'becar deja la marca y el desenlace espera');
beca.mundo.anio += 2;
verificar(cumpleLasCondiciones(beca, definicion('elBecadoDevuelve')), 'a los 2 años la alumna gana un torneo');
const prestigioAntes = beca.entrenador.prestigio;
beca.eventos.pendiente = { id: 'elBecadoDevuelve', anio: beca.mundo.anio, semana: 6 };
responderEvento(beca, 'celebrar');
verificar(Math.abs(beca.entrenador.prestigio - prestigioAntes - 2) < 1e-9 && !beca.eventos.marcas.talentoBecado && beca.eventos.marcas.becadoTriunfo, 'el desenlace suma prestigio, cierra la beca y deja la marca de logro');
const copiaM = desempaquetar(empaquetar(m));
verificar(JSON.stringify(copiaM.eventos.marcas) === JSON.stringify(m.eventos.marcas), 'guardar y cargar conserva las marcas');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
