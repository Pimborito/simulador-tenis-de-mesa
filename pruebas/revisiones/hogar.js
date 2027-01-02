// La pareja y los hijos (v0.177.0): se conocen, conviven, se decide el hijo y nace; la relación baja sin tiempo en familia y llega la crisis; la jugadora embarazada
// para, conserva el ranking y vuelve de a poco; el mensaje del entrenador, la pantalla y la migración. Uso: node pruebas/revisiones/hogar.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { avanzarEventos, responderEvento, eventoPendiente } from '../../engine/eventos.js';
import { licenciaDeLaJugadora, conElEmbarazo, nacer } from '../../engine/carrera/hogar.js';
import { arreglarCasa, comprarBien, descansarEnSuCasa, faltaLugar, gastosDeSuVida, hacerLugar, semanaDeLaCasa } from '../../engine/economia/bienes.js';
import { motivoPorQuienEs } from '../../engine/carrera/inscripciones.js';
import { registrarResultadoMundial } from '../../engine/internacional/rankingMundial.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';
import { planDelProfe } from '../../engine/carrera/planDelProfe.js';
import { DIAS } from '../../data/actividades.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

const nueva = (sexo) => { const p = crearPartida({ semilla, arranque: 'deGrande', edad: 25, sexo, familia: 'media' }); p.economia.saldo = 5e7; return p; };
const contestar = (p, id, opcion) => { p.eventos.pendiente = { id, anio: p.mundo.anio, semana: p.mundo.semana }; return responderEvento(p, opcion); };
const pasar = (p) => { p.mundo.semana += 1; if (p.mundo.semana > 52) { p.mundo.semana = 1; p.mundo.anio += 1; } };
/** Pasa semanas sin jugar hasta que sale ese evento (o se cansa). */
function hasta(p, id, momentos, tope = 200) {
  for (let s = 1; s <= tope; s++) {
    pasar(p);
    if (avanzarEventos(p, momentos).some((f) => f.evento.id === id)) return s;
  }
  return null;
}

console.log('1. Pareja, hijo y tiempo en familia');
const p = nueva('m');
contestar(p, 'conocesAAlguien', 'salir');
contestar(p, 'vivirJuntos', 'aceptar');
verificar(p.hogar.pareja?.conviven && p.hogar.pareja.sexo === 'f', 'conviven');
const alTema = hasta(p, 'tenerUnHijo', 2);
verificar(alTema >= 52 && eventoPendiente(p).texto.includes(p.hogar.pareja.nombre), `al año se habla de tener un hijo (${alTema} semanas), con el nombre de la pareja`);
responderEvento(p, 'si');
const alNacer = hasta(p, 'nacimiento', 2);
verificar(alNacer >= 39 && alNacer <= 51 && p.hogar.hijos.length === 1 && p.eventos.marcas.hijo, `nace a las ${alNacer} semanas: ${p.hogar.hijos[0]?.nombre}`);
verificar(eventoPendiente(p).titulo === `Nació ${p.hogar.hijos[0].nombre}`, 'el aviso dice su nombre');
verificar(licenciaDeLaJugadora(p) === null, 'si el embarazo es de la pareja, él sigue compitiendo');
const crisis = hasta(p, 'crisisDeLaPareja', 0);
verificar(crisis !== null && p.hogar.pareja.relacion < 30, `sin tiempo en familia llega la crisis (${crisis} semanas)`);
const antes = p.hogar.pareja.relacion;
responderEvento(p, 'hacerTiempo');
verificar(p.hogar.pareja.relacion === antes + 20, 'hacer tiempo la mejora');
verificar(hasta(p, 'separacion', 0) !== null && !p.hogar.pareja && p.eventos.marcas.ruptura && p.hogar.hijos.length === 1, 'si no la cuida se separan y el hijo sigue');

const no = nueva('m');
contestar(no, 'conocesAAlguien', 'salir');
contestar(no, 'vivirJuntos', 'aceptar');
hasta(no, 'tenerUnHijo', 2);
responderEvento(no, 'noQuiero');
verificar(hasta(no, 'tenerUnHijo', 2, 400) === null, 'con "no quiero" no se pregunta más');

console.log('2. La jugadora embarazada');
const f = nueva('f');
contestar(f, 'conocesAAlguien', 'salir');
contestar(f, 'vivirJuntos', 'aceptar');
hasta(f, 'tenerUnHijo', 2);
responderEvento(f, 'si');
const semanas = { parada: 0, volviendo: 0 };
for (let s = 0; s < 110; s++) { pasar(f); avanzarEventos(f, 2); const l = licenciaDeLaJugadora(f); if (l) semanas[l] += 1; }
verificar(semanas.parada === 36 && semanas.volviendo === 12, `para ${semanas.parada} semanas y vuelve de a poco ${semanas.volviendo}`);

const g = nueva('f');
g.hogar.embarazo = { llega: g.mundo.anio * 52 + g.mundo.semana + 10 };
verificar(motivoPorQuienEs(g, 'grandPrix') !== null && conElEmbarazo(g, { grandPrix: true }).grandPrix === undefined, 'no se anota en torneos');
registrarResultadoMundial(g.mundo.internacional.ranking, 'mayores', g.usuario.id, { puntos: 100, semana: g.mundo.anio * 52 + g.mundo.semana, evento: 'prueba' });
const suyo = () => g.mundo.internacional.ranking.resultados.mayores[g.usuario.id][0];
const semanaDelResultado = suyo().semana;
const jugados = g.carrera.torneos.length;
for (let s = 0; s < 4; s++) responderFrenos(g, jugarSemana(g, decisionesDeLaSemana(g)).frenos);
verificar(g.carrera.torneos.length === jugados, 'en cuatro semanas jugadas no compite en nada');
verificar(suyo().semana === semanaDelResultado + 4, 'su resultado del ranking mundial no envejece');

console.log('3. API y guardado');
const e = nueva('m');
const juego = crearJuego({ partida: e });
const enSemana = () => juego.enviar({ tipo: 'poner', dia: 'domingo', franja: 'noche', actividad: { tipo: 'familia' } });
verificar(!enSemana().ok, 'sin pareja no se puede poner la franja en familia');
contestar(e, 'conocesAAlguien', 'salir');
verificar(enSemana().ok, 'con pareja sí');
const vista = juego.enviar({ tipo: 'ver', pantalla: 'familia' });
verificar(vista.ok && vista.datos.pareja.nombre === e.hogar.pareja.nombre && vista.datos.pareja.estado, 'la pantalla familia la muestra');
const vieja = desempaquetar(empaquetar({ ...e, version: 35, hogar: undefined }));
verificar(vieja.version === VERSION_PARTIDA && vieja.hogar.pareja?.nombre && vieja.hogar.hijos.length === 0, 'una partida del formato 35 arma su hogar con las marcas');

console.log('4. La casa: el gasto de los hijos, el lugar y los arreglos');
const c = nueva('m');
contestar(c, 'conocesAAlguien', 'salir');
contestar(c, 'vivirJuntos', 'aceptar');
nacer(c);
verificar(gastosDeSuVida(c).hijos === 12000 * c.economia.indice && !faltaLugar(c) && semanaDeLaCasa(c).length === 0, 'un hijo cuesta por semana y entra en el alquiler');
contestar(c, 'conocesAAlguien', 'salir');
contestar(c, 'vivirJuntos', 'aceptar');
c.eventos.pendiente = { id: 'tenerUnHijo', anio: c.mundo.anio, semana: c.mundo.semana };
verificar(eventoPendiente(c).texto.includes('no hay lugar'), 'antes de buscar otro se avisa que no hay lugar');
c.eventos.pendiente = null;
nacer(c);
const avisos = semanaDeLaCasa(c);
verificar(faltaLugar(c) && avisos[0]?.tipo === 'lugarEnLaCasa' && semanaDeLaCasa(c).length === 0, 'con dos en alquiler falta lugar y se avisa una vez');
const estres = c.usuario.estado.estres = 40;
descansarEnSuCasa(c);
verificar(c.usuario.estado.estres === estres + 1, 'apretados suma estrés');
verificar(hacerLugar(c).ok && !faltaLugar(c) && gastosDeSuVida(c).vivienda === 12000 * c.economia.indice, 'alquilar más grande da el lugar y se paga por semana');
nacer(c);
verificar(faltaLugar(c) && semanaDeLaCasa(c)[0]?.nombre === 'Alquilar algo todavía más grande', 'con el tercero se avisa otra vez: hay algo todavía más grande');
verificar(hacerLugar(c).ok && !faltaLugar(c) && gastosDeSuVida(c).vivienda === 36000 * c.economia.indice && !hacerLugar(c).ok, 'alquilando entran los tres y no hay más para sumar');
c.hogar.hijos.pop();
verificar(gastosDeSuVida(c).vivienda === 12000 * c.economia.indice, 'con dos en casa vuelve a pagar el primer paso');
c.economia.saldo = 3e8;
verificar(comprarBien(c, 'casa').ok && !c.usuario.bienes.ampliada && !faltaLugar(c) && gastosDeSuVida(c).vivienda === 24000 * c.economia.indice, 'en la casa propia entran dos');
nacer(c);
const antesDeRemodelar = c.economia.saldo;
verificar(faltaLugar(c) && hacerLugar(c).ok && !faltaLugar(c) && antesDeRemodelar - c.economia.saldo === 15e6 * c.economia.indice, 'con el tercero se remodela la casa');
semanaDeLaCasa(c);
let semanasHasta = 0;
let pide = null;
while (!pide && semanasHasta < 260) { semanasHasta += 1; pasar(c); pide = semanaDeLaCasa(c).find((f) => f.tipo === 'arregloDeLaCasa'); }
verificar(semanasHasta >= 104 && semanasHasta <= 208 && pide?.costo === Math.round(2.8e6 * c.economia.indice), `la casa pide un arreglo a las ${semanasHasta} semanas`);
c.usuario.estado.estres = 40;
descansarEnSuCasa(c);
verificar(c.usuario.estado.estres === 40, 'sin pagarlo no se descansa mejor');
c.economia.saldo = 5e7;
verificar(arreglarCasa(c).ok && !c.usuario.bienes.arreglo.pendiente, 'al pagarlo vuelve a la normalidad');
const guardada = desempaquetar(empaquetar(c));
verificar(guardada.usuario.bienes.ampliada && guardada.usuario.bienes.arreglo.toca === c.usuario.bienes.arreglo.toca, 'el guardado conserva el lugar y el arreglo');
for (const h of c.hogar.hijos) h.nacio -= 22 * 52;
verificar(gastosDeSuVida(c).hijos === 0, 'desde los 22 ya no cuestan ni ocupan lugar');

console.log('== La semana que arma el profe (v0.180.4)');
const d = nueva('m');
const enFamilia = () => { const { plantilla } = planDelProfe(d); return DIAS.reduce((n, dia) => n + Object.values(plantilla[dia]).filter((x) => x.tipo === 'familia').length, 0); };
verificar(enFamilia() === 0, 'sin pareja ni hijos no pone momentos en familia');
contestar(d, 'conocesAAlguien', 'salir');
verificar(enFamilia() === 1, 'con pareja pone uno por semana');
d.usuario.semanaDelProfe = true;
d.hogar.pareja.conviven = true;
const antesDeLasSemanas = d.hogar.pareja.relacion;
for (let i = 0; i < 12; i++) responderFrenos(d, jugarSemana(d, {}).frenos);
verificar(d.hogar.pareja && d.hogar.pareja.relacion >= antesDeLasSemanas, `con el profe armando la semana la relación no se enfría (${antesDeLasSemanas} a ${d.hogar.pareja?.relacion})`);

console.log(`errores ${errores}`);
