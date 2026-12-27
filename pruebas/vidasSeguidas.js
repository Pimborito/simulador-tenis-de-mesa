// Prueba de vidas seguidas (v0.31): una sola partida que pasa por varias vidas con los decisores automáticos: jugador,
// entrenador (con club propio si puede), retiro y renacer (alternando persona nueva y heredero) sin cortar el mundo.
// Mide la velocidad por semana, el tamaño del guardado y la estabilidad (sin excepciones, sin jugadores sueltos de clubes
// cerrados, el guardado cargado sigue igual) a lo largo de más de cien años de juego. Tarda: unos 25 s por año de juego.
//
// Uso: node pruebas/vidasSeguidas.js [vidas] [semilla] [ninguno|fundar|comprar|mezcla] [edad]
//   mezcla: la primera vida sin club propio, la segunda funda uno, la tercera compra uno, y así.
//   edad: para comprobar en pocos minutos lo que imprime: la primera vida juega un año, está por recibirse y a esa edad pasa a entrenador (con 63 se retira a los dos años). Con
//     `ninguno` empieza de ayudante, para ver cómo llega a principal; si no, de principal con plata, para abrir el club.
// Cada vida estudia una carrera distinta (CARRERA_DE_LA_VIDA), para ver qué da cada título, aunque a los 18 el decisor haya elegido otra: la segunda, que en `mezcla` funda un club, Administración. Lo demás lo decide el
// decisor automático, que si le falta plata estudia a medio ritmo y trabaja.
// El decisor automático nunca se va a vivir a Europa: desde la segunda vida, ya recibido, acepta la primera oferta de temporada y la renueva mientras lo quieran (VIVE_EN_EUROPA).
// Qué tiene que dar: ninguna excepción; cada vida cierra con retiro; el guardado no crece sin freno (partida.vidas son resúmenes);
// la velocidad por semana no se degrada; al final "vidas N" y "errores 0". Cada 5 años y al terminar cada vida imprime lo que mira pruebas/seguimientoDeVidas.js
// (la plata, el entrenador y todo lo que tiene, su club, los clubes del mundo, la Selección y de qué sale el puntaje); las líneas "OJO" son para mirar, no errores.

import { crearPartida, retirarse } from '../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../engine/entrenador/etapa.js';
import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos, decidirRenacer } from '../engine/carrera/decisorAutomatico.js';
import { abrirUnClub } from '../engine/club/decisorAutomatico.js';
import { estudiarYTrabajar, titulosDe, vaALaEscuela } from '../engine/carrera/estudioYTrabajo.js';
import { FRANJAS_DE_LA_CARRERA } from '../data/estudioYTrabajo.js';
import { empaquetar, desempaquetar } from '../guardado/formato.js';
import { SEMANAS_POR_ANIO } from '../engine/mundo.js';
import { crearSeguimiento } from './seguimientoDeVidas.js';

const cantidad = Number(process.argv[2] ?? 3);
const semilla = Number(process.argv[3] ?? 21);
const modo = process.argv[4] ?? 'ninguno';
const edadDeArranque = process.argv[5] ? Number(process.argv[5]) : null;
/** Qué hace con el club propio la vida de ese número (desde 1). */
const clubDeLaVida = (numero) => (modo === 'mezcla' ? ['ninguno', 'fundar', 'comprar'][(numero - 1) % 3] : modo);
/** Qué estudia la vida de ese número: primero la que rinde sin club, después la del dueño de un club y después la que cuida a los alumnos. */
const CARRERA_DE_LA_VIDA = ['otra', 'administracion', 'kinesiologia', 'educacionFisica'];
function queEstudie(partida) {
  // De entrenador, con el título que se lo permite, tiene su medio trabajo.
  if (partida.etapa === 'entrenador') { if (partida.usuario.vida.trabajo === 'nada') estudiarYTrabajar(partida, { trabajo: 'medio' }); return; }
  const carrera = CARRERA_DE_LA_VIDA[partida.vidas.length % CARRERA_DE_LA_VIDA.length];
  const { usuario } = partida;
  if (vaALaEscuela(usuario) || usuario.vida.carrera === carrera || titulosDe(usuario.formacion).length) return;
  estudiarYTrabajar(partida, { estudio: usuario.vida.trabajo === 'completo' ? 'medio' : 'completo', carrera });
}
/** Si esa vida se va a Europa cuando la llaman: la primera no, para poder comparar. */
const VIVE_EN_EUROPA = (numero) => numero > 1;
function conEuropa(decisiones) {
  const { usuario, mundo, vidas, etapa } = partida;
  if (etapa !== 'jugador' || !VIVE_EN_EUROPA(vidas.length + 1) || !titulosDe(usuario.formacion).length) return decisiones;
  const oferta = mundo.internacional.europa.ofertasUsuario.find((o) => o.tipo === 'temporada');
  if (!oferta) return decisiones;
  return { ...decisiones, inscripciones: { ...decisiones.inscripciones, europa: { ...decisiones.inscripciones?.europa, mercado: { acepta: oferta.id } } } };
}
let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };

const partida = crearPartida({ semilla, arranque: 'deGrande', familia: 'media', ...(edadDeArranque ? { edad: edadDeArranque } : {}) });
if (edadDeArranque) {
  partida.usuario.edad = edadDeArranque - 1;
  queEstudie(partida);
  partida.usuario.vida.avances[partida.usuario.vida.carrera] = FRANJAS_DE_LA_CARRERA - 90;
}
/** Con `edad`: después de un año de jugador pasa a entrenador: con club propio, de principal, con cursos y plata; sin club, de ayudante con el curso. */
let faltaPasar = Boolean(edadDeArranque);
function pasarAEntrenador() {
  faltaPasar = false;
  if (partida.etapa === 'jugador') retirarse(partida);
  if (modo === 'ninguno') { partida.entrenador.formacion.nivel = 2; return; }
  iniciarComoPrincipal(partida, partida.ofertasPendientes.entrenador[0].clubId);
  Object.assign(partida.entrenador, { semanasEnElRol: 200, prestigio: 40 });
  partida.entrenador.formacion.nivel = 3;
  partida.economia.saldo = 6e7;
}
const seguimiento = crearSeguimiento(partida);
const inicio = Date.now();
let desde = Date.now();
let semanasDesde = 0;
let aniosDeJuego = 0;
const filas = [];
let abrioClub = false;

while (partida.vidas.length < cantidad || partida.etapa === 'retirado') {
  if (partida.etapa === 'retirado') {
    const v = partida.vidas.at(-1);
    console.log(`\n--- vida ${partida.vidas.length} terminada: ${v.nombre}, ${v.retiro.edad} años (${v.retiro.motivo}), puntaje ${v.puntaje}, títulos ${JSON.stringify(v.titulos)}, formados ${v.entrenador?.alumnosFormados}, patrimonio real ${Math.round(v.retiro.patrimonioReal / 1000)}k`);
    seguimiento.finDeVida(v);
    if (clubDeLaVida(partida.vidas.length) !== 'ninguno' && !abrioClub) console.log(`   OJO nunca llegó a ${clubDeLaVida(partida.vidas.length)} un club: esta vida no mide el club propio`);
    if (v.retiro.motivo === 'quiebra') {
      const miles = (n) => `${Math.round(n / 1000)}k`;
      console.log('  economía de los últimos años:');
      for (const a of partida.economia.anios.slice(-6)) console.log(`   ${a.anio} saldo ${miles(a.saldo)} ingresos ${JSON.stringify(Object.fromEntries(Object.entries(a.ingresos).map(([k, m]) => [k, miles(m)])))} gastos ${JSON.stringify(Object.fromEntries(Object.entries(a.gastos).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, m]) => [k, miles(m)])))}`);
      console.log('  clubes propios:', JSON.stringify(partida.entrenador?.clubesPropios ?? []).slice(0, 400), '| cierre del jugador:', JSON.stringify(partida.carrera.cierre), '| préstamos', JSON.stringify(partida.economia.prestamos).slice(0, 300));
    }
    if (partida.vidas.length >= cantidad) break;
    const r = decidirRenacer(partida);
    verificar(r.ok, `renace (${partida.vidas.length % 2 === 1 ? 'heredero' : 'nuevo'}): ${r.usuario?.nombre}, ${r.usuario?.edad} años`);
    abrioClub = false;
    continue;
  }
  const conClub = clubDeLaVida(partida.vidas.length + 1);
  if (conClub !== 'ninguno' && !abrioClub && partida.etapa === 'entrenador' && partida.entrenador.rol === 'principal' && !partida.club) {
    if (abrirUnClub(partida, conClub)) abrioClub = true;
  }
  const anio = partida.mundo.anio;
  const r = jugarSemana(partida, conEuropa(decisionesDeLaSemana(partida)));
  seguimiento.semana(r, { cerroElAnio: partida.mundo.anio !== anio });
  responderFrenos(partida, r.frenos);
  queEstudie(partida);
  if (faltaPasar && partida.usuario.edad >= edadDeArranque) pasarAEntrenador();
  semanasDesde += 1;
  if (partida.mundo.anio !== anio) {
    aniosDeJuego += 1;
    const ms = (Date.now() - desde) / semanasDesde;
    const activos = partida.mundo.clubes.filter((c) => !c.cerrado).length;
    filas.push({ anio: partida.mundo.anio, ms });
    if (aniosDeJuego % 5 === 0) {
      const mb = (empaquetar(partida).length / 1048576).toFixed(1);
      console.log(`${partida.mundo.anio} (${aniosDeJuego} años) vida ${partida.vidas.length + 1} ${partida.etapa} ${partida.usuario.edad}a | ${ms.toFixed(0)} ms/semana | guardado ${mb} MB | jugadores ${partida.mundo.jugadores.length} clubes ${activos}`);
      seguimiento.parcial();
      desde = Date.now(); semanasDesde = 0;
    }
  }
}

console.log('\nResumen');
const mundo = partida.mundo;
const sueltos = mundo.jugadores.filter((j) => !j.retirado && j.clubId && mundo.clubes.find((c) => c.id === j.clubId)?.cerrado);
verificar(sueltos.length === 0, 'ningún jugador activo en un club cerrado');
verificar(partida.vidas.length === cantidad && partida.vidas.every((v) => v.retiro && Number.isFinite(v.puntaje)), `${cantidad} vidas terminadas con retiro y puntaje`);
const texto = empaquetar(partida);
const copia = desempaquetar(texto);
verificar(JSON.stringify(copia.vidas) === JSON.stringify(partida.vidas) && copia.etapa === 'retirado', 'el guardado final se carga y conserva las vidas');
const primeras = filas.slice(0, 10).reduce((s, f) => s + f.ms, 0) / Math.min(10, filas.length);
const ultimas = filas.slice(-10).reduce((s, f) => s + f.ms, 0) / Math.min(10, filas.length);
verificar(ultimas < primeras * 1.6, `la velocidad no se degrada (primeros años ${primeras.toFixed(0)} ms/semana, últimos ${ultimas.toFixed(0)})`);
console.log(`vidas ${partida.vidas.length}; ${aniosDeJuego} años de juego en ${((Date.now() - inicio) / 60000).toFixed(1)} minutos; guardado ${(texto.length / 1048576).toFixed(1)} MB`);
seguimiento.resumen(texto.length / 1048576);
console.log(`errores ${errores}`);
process.exit(errores ? 1 : 0);
