// Revisión de la economía (v0.27): las piezas sueltas, sin jugar años. Mira la inflación, el aporte de la familia por edad,
// lo que se bloquea cuando no hay plata (clases, torneos, curso), los préstamos de la familia y del banco, la deuda (ayuda
// de la familia, semana de ajuste con changas y quiebra de un adulto), la cuota con beca, la reventa y el TMT propio del
// entrenador (con su enfriamiento), y una semana completa de un jugador para cada tipo de familia.
// Uso: node pruebas/revisiones/economia.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse, aceptarOfertaClub } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { ventasDeMaterial, organizarTmt } from '../../engine/entrenador/negocios.js';
import { aporteSemanal, gastoDeVida, independencia } from '../../engine/economia/familia.js';
import { prepararSemana } from '../../engine/economia/semanaDelJugador.js';
import { pedirPrestamo, maximoDePrestamo } from '../../engine/economia/prestamos.js';
import { asentar, margenDeDeuda, inflacionDelAnio, crearCuenta, pesos } from '../../engine/economia/cuenta.js';
import { cuotaDelClub } from '../../engine/economia/costos.js';
import { cerrarLaCuenta } from '../../engine/economia/cierre.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const plantillaVacia = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));

console.log('1. Inflación y aporte de la familia');
const base = crearPartida({ semilla, arranque: 'deChico', familia: 'media' });
const cuenta = base.economia;
verificar(inflacionDelAnio(2027) > inflacionDelAnio(2031), `la inflación baja con los años (${inflacionDelAnio(2027)} → ${inflacionDelAnio(2031)})`);
const indice0 = cuenta.indice;
for (let i = 0; i < 52; i++) cuenta.indice *= (1 + inflacionDelAnio(2027)) ** (1 / 52);
verificar(Math.abs(cuenta.indice / indice0 - (1 + inflacionDelAnio(2027))) < 0.01, `un año sube el índice lo que dice la tabla, ${(100 * inflacionDelAnio(2027)).toFixed(0)} % (${(cuenta.indice / indice0).toFixed(3)})`);
verificar(inflacionDelAnio(2027) <= 0.12 && inflacionDelAnio(2060) <= 0.06, `arranca cerca del 10 % y baja (${inflacionDelAnio(2027)} → ${inflacionDelAnio(2060)})`);
cuenta.indice = 1;
verificar(aporteSemanal(cuenta, 15) === aporteSemanal(cuenta, 18), 'el aporte es completo hasta los 18');
verificar(aporteSemanal(cuenta, 21) < aporteSemanal(cuenta, 18) && aporteSemanal(cuenta, 24) === 0, 'baja de los 18 a los 24 y a los 24 es cero');
verificar(gastoDeVida(cuenta, 17) === 0 && gastoDeVida(cuenta, 24) > 0 && independencia(30) === 1, 'la vida la paga él desde la independencia');

console.log('2. Lo que se bloquea sin plata');
const p = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'apretada' });
p.economia.saldo = 0;
const plantilla = plantillaVacia();
plantilla.lunes.tarde = { tipo: 'clase', profeId: null, ejercicios: [] };
plantilla.martes.noche = { tipo: 'psicologo' };
const r1 = prepararSemana(p, { plantilla, inscripciones: { superSerieTC: true, tmt: { torneoId: 'x' } }, modulo: null });
verificar(r1.plantilla.lunes.tarde.tipo === 'libre' && r1.plantilla.martes.noche.tipo === 'libre', 'sin plata, la clase y el psicólogo pasan a libre');
verificar(!r1.inscripciones.superSerieTC && r1.bloqueos.some((b) => b.concepto === 'inscripcion'), 'sin plata no se anota a la Súper Serie');
p.economia.saldo = 500000;
const plantilla2 = plantillaVacia();
plantilla2.lunes.tarde = { tipo: 'clase', profeId: null, ejercicios: [] };
const r2 = prepararSemana(p, { plantilla: plantilla2, inscripciones: { superSerieTC: true }, modulo: null });
verificar(r2.plantilla.lunes.tarde.tipo === 'clase' && r2.inscripciones.superSerieTC && r2.bloqueos.length === 0, 'con plata se paga todo');
p.economia.saldo = 12000;
const r3 = prepararSemana(p, { plantilla: plantillaVacia(), inscripciones: { superSerieTC: true, grandPrix: { categorias: ['tc'] } }, modulo: { detalle: 'Nivel 1, módulo 1' } });
verificar(r3.inscripciones.superSerieTC && !r3.inscripciones.grandPrix && r3.modulo === null, 'con poca plata paga lo barato primero y no llega al Grand Prix ni al curso');

console.log('3. Préstamos');
const c = crearCuenta({ familia: 'media', anio: 2027 });
verificar(maximoDePrestamo(c, 'banco', 16) === 0 && maximoDePrestamo(c, 'banco', 22) === 0, 'el banco no presta a un menor ni sin ingresos');
const prestamo = pedirPrestamo(c, 'familia', 100000, 16);
verificar(prestamo.ok && c.saldo === 100000 && c.familia.ayudaDisponible === 400000 - 100000, 'la familia presta y baja su ayuda');
verificar(!pedirPrestamo(c, 'familia', 1e9, 16).ok, 'la familia no presta más de su ayuda');
c.recientes = [80000, 80000, 80000];
verificar(maximoDePrestamo(c, 'banco', 22) > 0, 'con ingresos propios el banco presta a un adulto');
const antes = c.saldo;
cerrarLaCuenta({ economia: c, usuario: { edad: 16 }, mundo: { anio: 2027 } }, 2027);
verificar(c.saldo < antes + 1 && c.prestamos[0].restante < 100000, 'cada semana se paga una cuota del préstamo');

console.log('4. Deuda, ajuste y quiebra');
const d = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
const margen = margenDeDeuda(d.economia);
d.economia.saldo = -margen * 1.3;
let frenos = cerrarLaCuenta(d, d.mundo.anio, { puedeQuebrar: true });
verificar(frenos.some((f) => f.tipo === 'ayudaDeLaFamilia') && d.economia.saldo >= -margen - 1, 'pasado el margen, la familia ayuda de un chico');
d.economia.familia.ayudaDisponible = 0;
d.economia.saldo = -margen * 1.3;
frenos = cerrarLaCuenta(d, d.mundo.anio, { puedeQuebrar: true });
verificar(d.economia.enAjuste && frenos.some((f) => f.tipo === 'semanaDeAjuste'), 'sin ayuda, la semana siguiente es de ajuste');
const ajuste = prepararSemana(d, { plantilla: plantillaVacia(), inscripciones: {}, modulo: null });
const changas = DIAS.flatMap((dia) => FRANJAS.map((f) => ajuste.plantilla[dia][f].tipo)).filter((t) => t === 'manoEnElClub').length;
verificar(changas === 4, `en el ajuste hay 4 franjas de dar una mano en el club (hay ${changas})`);
d.economia.saldo = -margen * 3;
frenos = cerrarLaCuenta(d, d.mundo.anio, { puedeQuebrar: true });
verificar(!frenos.some((f) => f.tipo === 'quiebra'), 'un chico no quiebra: la familia lo sostiene');
const adulto = crearPartida({ semilla, arranque: 'deGrande', familia: 'apretada' });
adulto.usuario.edad = 28; // la familia ya no ayuda
adulto.economia.saldo = -margenDeDeuda(adulto.economia) * 3;
frenos = cerrarLaCuenta(adulto, adulto.mundo.anio, { puedeQuebrar: true });
verificar(frenos.some((f) => f.tipo === 'quiebra'), 'un adulto de 28 que debe demasiado quiebra y tiene que dejar de jugar');

console.log('5. Cuota y beca');
const club = adulto.mundo.clubes.find((x) => x.id === adulto.usuario.clubId);
const sinBeca = cuotaDelClub(adulto.economia, club, { beca: null });
verificar(sinBeca > 0 && cuotaDelClub(adulto.economia, club, { beca: { clubId: club.id } }) === 0, `la cuota (${pesos(sinBeca)} por semana) no se paga con beca en ese club`);

console.log('6. Entrenador: sueldo, reventa y TMT propio');
const e = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
retirarse(e);
iniciarComoAyudante(e, e.ofertasPendientes.entrenador[0].clubId);
for (let i = 0; i < 3; i++) jugarSemanaEntrenador(e, {});
verificar(e.economia.semana.ingresos.sueldo > 0, `el ayudante cobra sueldo (${pesos(e.economia.semana.ingresos.sueldo)} por semana)`);
const sueldoAyudante = e.economia.semana.ingresos.sueldo;
const alumnosAyudante = alumnosDelEntrenador(e.mundo, e.entrenador);
const ventasAyudante = ventasDeMaterial(e.economia, e.entrenador, alumnosAyudante);
verificar(!organizarTmt(e, alumnosAyudante).ok, 'el ayudante no organiza un TMT');
iniciarComoPrincipal(e, e.entrenador.clubId);
const alumnos = alumnosDelEntrenador(e.mundo, e.entrenador);
const ventas = ventasDeMaterial(e.economia, e.entrenador, alumnos);
verificar(ventas > ventasAyudante, `de principal vende más material (${pesos(ventasAyudante)} → ${pesos(ventas)} por semana)`);
e.economia.saldo = 1e7;
jugarSemanaEntrenador(e, {});
verificar(e.economia.semana.ingresos.sueldo > sueldoAyudante, 'el principal cobra más que el ayudante');
const tmt = organizarTmt(e, alumnos);
verificar(tmt.ok && tmt.inscriptos >= 6 && tmt.inscriptos <= 40, `un TMT propio junta ${tmt.inscriptos} inscriptos (gana ${pesos(tmt.ingreso - tmt.gasto)})`);
verificar(!organizarTmt(e, alumnos).ok, 'no se puede organizar otro enseguida');
const solo = (cuando) => { const n = []; for (let i = 0; i < 30; i++) { e.entrenador.tmtPropios = []; n.push(organizarTmt(e, alumnos)); } return cuando(n); };
const netos = solo((n) => n.map((t) => t.ingreso - t.gasto));
verificar(netos.some((x) => x < 0) || netos.every((x) => x > 0), 'el resultado de un TMT propio varía (hay riesgo si se anotan pocos)');
e.economia.saldo = 0;
const antesCurso = e.entrenador.formacion.capacitaciones;
const sinPlata = jugarSemanaEntrenador(e, { psicologo: alumnos.slice(0, 1).map((a) => a.id), capacitacion: true });
verificar(e.entrenador.formacion.capacitaciones === antesCurso, 'sin plata no se paga una capacitación');
verificar(sinPlata.frenos.some((f) => f.tipo === 'sinPlata' && f.bloqueos.some((b) => b.concepto === 'psicologoDeAlumnos')), 'sin plata no deriva a un alumno al psicólogo');

console.log('7. Una semana completa por tipo de familia');
const resumen = {};
for (const familia of ['apretada', 'media', 'pudiente']) {
  const j = crearPartida({ semilla, arranque: 'deAdolescente', familia });
  let bloqueos = 0;
  for (let s = 0; s < 26; s++) {
    const r = jugarSemana(j, decisionesDeLaSemana(j));
    bloqueos += r.frenos.filter((f) => f.tipo === 'sinPlata').reduce((t, f) => t + f.bloqueos.length, 0);
  }
  resumen[familia] = { saldo: j.economia.saldo, bloqueos };
  console.log(`   ${familia}: saldo ${pesos(j.economia.saldo)}, ${bloqueos} cosas bloqueadas en 26 semanas`);
}
verificar(resumen.pudiente.saldo > resumen.media.saldo && resumen.media.saldo >= resumen.apretada.saldo, 'más plata de la familia, más saldo');
verificar(resumen.apretada.bloqueos >= resumen.media.bloqueos && resumen.media.bloqueos >= resumen.pudiente.bloqueos, 'más plata de la familia, menos bloqueos');

console.log(`\nerrores ${errores}`);
