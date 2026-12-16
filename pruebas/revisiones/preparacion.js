// Preparador físico y nutricionista (v0.54): los dos gastos opcionales del jugador desde los 12 años.
// Qué mira: que el preparador rinda más que un físico común (y deje de rendir más pasadas las sesiones útiles), que el nutricionista
// proteja unas semanas (riesgo de lesión menor, mejor recuperación) y se acabe, que se paguen y se bloqueen sin plata, que no se
// puedan antes de los 12 años y que el decisor automático solo los use con plata de sobra.
// Uso: node pruebas/revisiones/preparacion.js [semilla]   Qué tiene que dar: "errores 0".

import { crearPartida } from '../../engine/carrera/partida.js';
import { simularSemana } from '../../engine/semana.js';
import { prepararSemana, liquidarSemana } from '../../engine/economia/semanaDelJugador.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { riesgoPorEstado, avanzarLesion } from '../../engine/lesiones.js';
import { crearAzar } from '../../engine/azar.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { PREPARACION } from '../../data/preparacion.js';
import { PRECIOS } from '../../data/economia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const plantillaCon = (franja) => {
  const p = Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
  for (const [dia, f, actividad] of franja) p[dia][f] = actividad;
  return p;
};
const jugar = (tipo, veces, jugadorBase, { edad } = {}) => {
  const j = structuredClone(jugadorBase);
  if (edad) j.edad = edad;
  const franjas = DIAS.slice(0, veces).map((d) => [d, 'tarde', { tipo, ejercicios: ['fisicoFondo'], intensidad: 'normal' }]);
  return { jugador: j, resumen: simularSemana(j, plantillaCon(franjas), { azar: crearAzar(7) }) };
};

const partida = crearPartida({ semilla, arranque: 'deChico', familia: 'pudiente' }); // un chico, que todavía sube
const base = partida.usuario;
base.edad = 13;

console.log('1. El preparador físico');
const mejora = (r) => Object.values(r.resumen.ganancias).reduce((suma, g) => suma + g, 0);
const comun = mejora(jugar('fisico', 1, base));
const conPreparador = mejora(jugar('preparador', 1, base));
verificar(conPreparador > comun, `una sesión con preparador rinde más que un físico común (${conPreparador.toFixed(3)} contra ${comun.toFixed(3)} de mejora)`);
const cinco = jugar('preparador', 5, base).resumen;
verificar(cinco.consumos.franjas.preparador === 5, 'cuenta cada sesión para cobrarla');
const cincoComunes = jugar('fisico', 5, base).resumen;
verificar(cinco.sesionesHechas === cincoComunes.sesionesHechas, 'las cinco sesiones se hacen (las de más de 3 rinden como un físico común)');
const chico = jugar('preparador', 1, base, { edad: 11 }).resumen;
verificar(!chico.consumos.franjas.preparador && chico.sesionesHechas === 0, 'antes de los 12 la franja pasa a libre y no se cobra');

console.log('2. El nutricionista');
const nutri = jugar('nutricionista', 1, base).jugador;
verificar(nutri.estado.nutri === PREPARACION.nutricionista.semanasDeProteccion - 1, 'una sesión lo protege la semana siguiente (la de la sesión ya pasó)');
const sinNutri = structuredClone(base); sinNutri.estado.nutri = 0;
verificar(Math.abs(riesgoPorEstado(nutri) / riesgoPorEstado(sinNutri) - PREPARACION.nutricionista.riesgoLesion) < 1e-9, 'baja el riesgo de lesión');
avanzarLesion(nutri);
verificar(!(nutri.estado.nutri > 0), 'la protección se acaba con las semanas');
verificar(!(jugar('nutricionista', 1, base, { edad: 11 }).jugador.estado.nutri > 0), 'antes de los 12 no hace nada');

console.log('3. Lo que cuestan');
const p = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'apretada' });
p.economia.saldo = 0;
const plantilla = plantillaCon([['lunes', 'tarde', { tipo: 'preparador', ejercicios: ['fisicoFondo'] }], ['martes', 'noche', { tipo: 'nutricionista' }]]);
const sin = prepararSemana(p, { plantilla, inscripciones: {}, modulo: null });
verificar(sin.plantilla.lunes.tarde.tipo === 'libre' && sin.plantilla.martes.noche.tipo === 'libre', 'sin plata pasan a libre');
p.economia.saldo = 500000;
const con = prepararSemana(p, { plantilla: plantillaCon([['lunes', 'tarde', { tipo: 'preparador', ejercicios: ['fisicoFondo'] }], ['martes', 'noche', { tipo: 'nutricionista' }]]), inscripciones: {}, modulo: null });
verificar(con.plantilla.lunes.tarde.tipo === 'preparador' && con.plantilla.martes.noche.tipo === 'nutricionista', 'con plata se pagan');
const precioPreparador = precio(p.economia, PRECIOS.preparadorFisico);
const precioNutricionista = precio(p.economia, PRECIOS.nutricionista);
const entrenamiento = { sesiones: [], ganancias: {}, hobbies: {}, clases: 0, consumos: { viajeUnidades: 0, franjas: { preparador: 2, nutricionista: 1 } } };
liquidarSemana(p, { entrenamiento, inscripciones: {}, modulo: null, titulos: [], viajesAntes: 0, anioAntes: 2027, bloqueos: [] });
const esperado = 2 * precioPreparador + precioNutricionista;
const casi = (a, b) => Math.abs(a - b) <= 1;
verificar(casi(p.economia.semana.gastos.preparador, 2 * precioPreparador) && casi(p.economia.semana.gastos.nutricionista, precioNutricionista), `la semana cobra 2 preparadores y 1 nutricionista (${esperado})`);

console.log('4. El decisor automático');
const pobre = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'apretada' });
pobre.economia.saldo = 10000;
const tipos = (d) => DIAS.flatMap((dia) => FRANJAS.map((f) => d.plantilla[dia][f].tipo));
verificar(!tipos(decisionesDeLaSemana(pobre)).some((t) => t === 'preparador' || t === 'nutricionista'), 'sin plata de sobra no gasta en esto');
const rico = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'pudiente' });
rico.economia.saldo = 50000000;
verificar(tipos(decisionesDeLaSemana(rico)).includes('nutricionista') || tipos(decisionesDeLaSemana(rico)).includes('preparador'), 'con plata de sobra lo usa');

console.log(`== preparacion errores ${errores}`);
process.exitCode = errores ? 1 : 0;
