// Revisión de la etapa entrenador (v0.26): las piezas sueltas. Mira los cursos en tres niveles (cada módulo un fin de
// semana, cada nivel pide el anterior, la edad y la práctica), el arranque de ayudante con sus alumnos, el plan de
// sesiones (el que arma el usuario es el que se entrena), los pedidos de los alumnos, las acciones (charla, psicólogo,
// video), el scouting (el informe se afina con cada mirada), reclutar, las ofertas de principal después de un tiempo, el
// pasaje a principal y el plan del time-out.
// Uso: node pruebas/revisiones/entrenador.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea de verificación empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { crearFormacion, puedeAnotarseAlModulo, registrarModulo, puedeSerTecnicoDe } from '../../engine/entrenador/cursos.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador, profeDelEntrenador, cupoDeAlumnos } from '../../engine/entrenador/profeDelUsuario.js';
import { candidatosDeLaSemana, observar, informeDe } from '../../engine/entrenador/scouting.js';
import { ofertasDePrincipal, semanasMinimasParaPrincipal } from '../../engine/entrenador/ofertas.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { cumpleElPlan } from '../../engine/entrenador/timeout.js';
import { ejerciciosDeLaSesion } from '../../engine/carrera/profe.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const evento = (nivel, modulo) => ({ tipo: 'cursoEntrenadores', detalle: `Nivel ${nivel}, módulo ${modulo}` });

console.log('1. Cursos en tres niveles');
const f = crearFormacion();
verificar(!puedeAnotarseAlModulo(f, evento(2, 1), { edad: 25, practica: 999 }).ok, 'el nivel 2 no se puede sin el nivel 1');
verificar(!puedeAnotarseAlModulo(f, evento(1, 1), { edad: 14, practica: 0 }).ok, 'el nivel 1 pide edad mínima (16)');
let r;
for (let m = 1; m <= 4; m++) {
  verificar(puedeAnotarseAlModulo(f, evento(1, m), { edad: 17, practica: 0 }).ok, `nivel 1, módulo ${m}: se puede`);
  r = registrarModulo(f, evento(1, m));
}
verificar(r.completoNivel && f.nivel === 1, 'con los 4 módulos queda el nivel 1');
verificar(!puedeAnotarseAlModulo(f, evento(2, 1), { edad: 17, practica: 0 }).ok, 'el nivel 2 pide edad y práctica');
verificar(puedeAnotarseAlModulo(f, evento(2, 1), { edad: 19, practica: 130 }).ok, 'el nivel 2 con edad y práctica sí');
verificar(!puedeSerTecnicoDe(f, 'seleccionMayor') && !puedeSerTecnicoDe(f, 'seleccionJuvenil'), 'con el nivel 1 no puede dirigir selecciones');
for (const n of [2, 3]) for (let m = 1; m <= 4; m++) registrarModulo(f, evento(n, m));
verificar(f.nivel === 3 && puedeSerTecnicoDe(f, 'seleccionMayor') && puedeSerTecnicoDe(f, 'torneosInternacionales'), 'el nivel 3 habilita selección mayor y torneos internacionales');

console.log('2. Ayudante: arranque, alumnos y plan');
const partida = crearPartida({ semilla: argumento(0, 5), arranque: 'deGrande', edad: 24, estilo: 'defensor' });
retirarse(partida);
verificar(partida.etapa === 'entrenador' && partida.ofertasPendientes.entrenador.length >= 1, 'al retirarse hay una propuesta fija del club donde estaba');
const propuesta = partida.ofertasPendientes.entrenador[0];
iniciarComoAyudante(partida, propuesta.clubId);
const { entrenador, mundo } = partida;
verificar(entrenador.rol === 'ayudante' && entrenador.clubId === propuesta.clubId, `empieza de ayudante en ${propuesta.clubId}`);
for (let i = 0; i < 3; i++) jugarSemanaEntrenador(partida, {});
let alumnos = alumnosDelEntrenador(mundo, entrenador);
verificar(alumnos.length === cupoDeAlumnos(entrenador) && alumnos.length === 2, `el ayudante tiene 2 alumnos (tiene ${alumnos.length})`);
verificar(alumnos.every((a) => a.edad <= 17), 'los alumnos del ayudante tienen hasta 17 años');
const profe = profeDelEntrenador(mundo, entrenador);
verificar(profe?.usuario === true, 'el profe de los alumnos es el usuario');
const [a1] = alumnos;
const plan = { grupo: null, porAlumno: { [a1.id]: ['saqueTerceraBola', 'multibolaReves'] } };
jugarSemanaEntrenador(partida, { plan });
verificar(profe.plan.porAlumno[a1.id]?.[0] === 'saqueTerceraBola', 'el plan por alumno queda guardado');
const sesion = ejerciciosDeLaSesion(profe, a1, partida.azar);
const sesiones = Array.from({ length: 30 }, () => ejerciciosDeLaSesion(profe, a1, partida.azar));
verificar(sesiones.some((s) => s.includes('saqueTerceraBola')) && sesiones.every((s) => s.length > 0), `la sesión usa el plan (${sesion.join(', ')})`);

console.log('3. Acciones de la semana');
partida.economia.saldo = 5e7;
const cons = jugarSemanaEntrenador(partida, { charlas: [a1.id], videos: [a1.id], psicologo: [a1.id] });
verificar(cons.acciones.charlas === 1 && cons.acciones.psicologo === 1, `charla y psicólogo hechos`);
const muchas = jugarSemanaEntrenador(partida, { charlas: alumnos.map((a) => a.id), scouting: candidatosDeLaSemana(mundo, entrenador).slice(0, 10).map((j) => j.id) });
verificar(muchas.avisos.length > 0 || muchas.acciones.scouting.length <= 4, 'no puede hacer más acciones que su tiempo');

console.log('4. Scouting');
const candidatos = candidatosDeLaSemana(mundo, entrenador);
verificar(candidatos.length > 0 && candidatos.every((j) => j.edad <= 17), `hay ${candidatos.length} candidatos de hasta 17 años`);
const c = candidatos[0];
const anchos = [];
for (let i = 0; i < 6; i++) { const inf = observar(entrenador, c, partida.azar); anchos.push(inf.potencial[1] - inf.potencial[0]); }
console.log(`   ancho del rango de potencial por mirada: ${anchos.join(' → ')}`);
verificar(anchos[5] < anchos[0], 'el informe se afina con cada observación');
verificar(informeDe(entrenador, c).observaciones === 6, 'las observaciones se cuentan');

console.log('5. Ofertas y principal');
const minimas = semanasMinimasParaPrincipal(entrenador);
verificar(minimas >= 52 && minimas <= 156, `semanas mínimas para ser principal: ${minimas}`);
verificar(ofertasDePrincipal(partida).length === 0, 'recién llegado no recibe ofertas de principal');
entrenador.semanasEnElRol = 200;
for (const a of alumnosDelEntrenador(mundo, entrenador)) { a.relacionProfe = 90; a.alumnoDe.semanas = 60; a.alumnoDe.atributosAlLlegar = Object.fromEntries(Object.entries(a.atributos).map(([k, v]) => [k, v - 15])); }
entrenador.formacion.nivel = 1;
const ofertas = ofertasDePrincipal(partida);
verificar(ofertas.some((o) => o.clubId === entrenador.clubId) || Array.from({ length: 30 }, () => ofertasDePrincipal(partida)).some((l) => l.some((o) => o.clubId === entrenador.clubId)), 'con tiempo, el club propio le ofrece ser principal');
iniciarComoPrincipal(partida, entrenador.clubId);
alumnos = alumnosDelEntrenador(mundo, entrenador);
verificar(entrenador.rol === 'principal' && alumnos.length > 2, `como principal tiene más alumnos (${alumnos.length})`);
verificar(profeDelEntrenador(mundo, entrenador)?.usuario === true, 'sigue siendo el profe del club');
for (let i = 0; i < 20; i++) jugarSemanaEntrenador(partida, { aceptarPedidos: 'todos', plan: { grupo: ['multibolaDerecha'], porAlumno: {} } });
verificar(alumnosDelEntrenador(mundo, entrenador).length > 0, 'después de 20 semanas sigue con alumnos');

console.log('6. Time-out');
const bajo = cumpleElPlan(20, 30), alto = cumpleElPlan(90, 80);
verificar(alto > bajo, `cumplir el plan sube con la relación y la lectura (${bajo.toFixed(2)} → ${alto.toFixed(2)})`);

console.log('7. Un jugador retirado puede jugar semanas de jugador');
let fallo = null;
try { jugarSemana(partida, {}); } catch (e) { fallo = e; }
verificar(!fallo, 'jugarSemana despacha a la etapa entrenador sin error');

console.log(`\nerrores ${errores}`);
