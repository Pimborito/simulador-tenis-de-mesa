// Revisión de "A dónde vas" y los torneos de la semana (v0.48): la sede de cada evento, la regla de las provincias (dos competencias en
// provincias distintas no se combinan), cuántos alumnos pueden jugar cada una, lo que decide la sesión (acciones, plata, regla) y lo que
// hace el motor con lo decidido (y con nada decidido: no va a ninguna).
// Uso: node pruebas/revisiones/a-donde-vas.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { partidaDeMuestra } from '../../api/partidaDeMuestra.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { opcionesDePresencia, alumnosQuePuedenJugar, seCombinan } from '../../engine/entrenador/presencia.js';
import { ROLES } from '../../data/entrenador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const vista = (s, pantalla) => s.enviar({ tipo: 'ver', pantalla }).datos;
const ir = (s, clave) => { s.enviar({ tipo: 'presencia', clave }); return vista(s, 'presencia'); };
const elegidas = (s) => s._partida() && vista(s, 'presencia').competencias.filter((c) => c.vas).map((c) => c.clave);

const semilla = argumento(0, 5);
// La semana 26 del juego tiene la Liga, la Copa y un Regional (Córdoba) a la vez.
const nueva = () => { const partida = partidaDeMuestra(semilla, 24); partida.economia.saldo = 200000; return { partida, s: crearJuego({ partida }) }; };

console.log('1. Dónde se juega cada evento');
let { partida, s } = nueva();
const opciones = opcionesDePresencia(partida.mundo);
const de = (tipo) => opciones.find((o) => o.tipo === tipo);
verificar(opciones.length >= 3 && de('ligaEquipos') && de('copaClubes') && de('regionalAbierto'), `la semana trae ${opciones.map((o) => o.tipo).join(', ')}`);
verificar(de('ligaEquipos').afiliada === 'fetemba' && de('copaClubes').afiliada === 'fetemba', 'la Liga y la Copa son en tu zona (FeTeMBA)');
verificar(de('regionalAbierto').afiliada === 'fecoteme' && de('regionalAbierto').provincia === 'Córdoba', `el Regional es en la afiliada de su sede (${de('regionalAbierto').provincia})`);
verificar(seCombinan(de('ligaEquipos'), de('copaClubes')) && !seCombinan(de('ligaEquipos'), de('regionalAbierto')), 'la Liga y la Copa se combinan; la Liga y un Regional de otra provincia, no');
verificar(seCombinan({ afiliada: null }, de('regionalAbierto')) && seCombinan(de('ligaEquipos'), { afiliada: null }), 'una sede sin definir (se sortea al jugarse) no bloquea');
const semanas = [];
const recorrido = partidaDeMuestra(semilla, 0);
for (let i = 0; i < 52; i++) { semanas.push(...opcionesDePresencia(recorrido.mundo).filter((o) => ['challenger', 'grandPrix'].includes(o.tipo)).map((o) => o.afiliada)); jugarSemanaEntrenador(recorrido, {}); }
verificar(semanas.length > 0 && semanas.every((a) => a === null), 'el Challenger y el Grand Prix no tienen sede conocida de antemano');

console.log('2. Cuántos alumnos pueden jugar');
const alumnos = alumnosDelEntrenador(partida.mundo, partida.entrenador);
const antes = JSON.stringify(partida);
const cuenta = Object.fromEntries(opciones.map((o) => [o.tipo, alumnosQuePuedenJugar(partida.mundo, alumnos, o)?.length ?? null]));
verificar(JSON.stringify(partida) === antes, 'contar no cambia la partida');
verificar(Object.values(cuenta).every((n) => n === null || (Number.isInteger(n) && n >= 0 && n <= alumnos.length)), `nunca más que los alumnos: ${JSON.stringify(cuenta)}`);
alumnos[0].estado.lesion = { zona: 'tobillo', gravedad: 'leve', semanasRestantes: 2, recaida: false };
const lesionado = alumnosQuePuedenJugar(partida.mundo, alumnos, de('copaClubes'))?.length ?? null;
verificar(cuenta.copaClubes === null || lesionado === cuenta.copaClubes - (cuenta.copaClubes > 0 ? 1 : 0), `un lesionado no cuenta (${cuenta.copaClubes} → ${lesionado})`);
alumnos[0].estado.lesion = null;
verificar(alumnosQuePuedenJugar(partida.mundo, alumnos, { tipo: 'superSerieTC' }) === null, 'sin regla confiable (Súper Serie) no hay número');

console.log('3. Lo que decide la API');
({ partida, s } = nueva());
verificar(elegidas(s).length === 0 && vista(s, 'torneos').vas === 0, 'sin elegir no vas a ninguna');
const liga = de('ligaEquipos').clave; const copa = de('copaClubes').clave; const regional = de('regionalAbierto').clave;
let p = ir(s, liga);
verificar(p.competencias.find((c) => c.clave === liga).vas && p.acciones.quedan === p.acciones.total - 1, 'ir a la Liga gasta una acción');
p = ir(s, regional);
verificar(!p.competencias.find((c) => c.clave === regional).vas && elegidas(s).length === 1, 'el Regional de otra provincia no entra');
verificar(/otra provincia que Liga/.test(p.competencias.find((c) => c.clave === regional).motivoDeNo), `y dice por qué (${p.competencias.find((c) => c.clave === regional).motivoDeNo})`);
verificar(!s.enviar({ tipo: 'presencia', clave: regional }).ok, 'y el mensaje responde con el motivo del error');
p = ir(s, copa);
verificar(elegidas(s).length === 2 && p.viajes !== '$ 0', `la Copa sí (misma zona): viajes ${p.viajes}`);
verificar(vista(s, 'torneos').vas === 2, 'Torneos cuenta a cuántas vas');
p = ir(s, liga);
verificar(elegidas(s).join() === copa, 'tocar de nuevo la Liga deja de ir');
p = ir(s, liga);
verificar(!s.enviar({ tipo: 'presencia', clave: 'liga:inventada' }).ok && elegidas(s).length === 2, 'una clave que no existe da error y no hace nada');
// Con pocos alumnos no hay en qué gastar 8 acciones: el ayudante tiene 5 para esta prueba (se restituye al final).
const accionesOriginales = ROLES.ayudante.accionesPorSemana;
ROLES.ayudante.accionesPorSemana = 5;
({ partida, s } = nueva());
// Con una sola acción libre va a una competencia; a la otra, ya no.
const alumnosConEdad = vista(s, 'plantel').alumnos;
let gastadas = 0;
for (const clave of ['charlas', 'psicologo', 'videos', 'kinesiologia']) for (const a of alumnosConEdad) { if (vista(s, 'inicio').acciones.quedan <= 1) break; if (s.enviar({ tipo: 'alternar', clave, id: a.id }).ok) gastadas += 1; }
verificar(vista(s, 'inicio').acciones.quedan === 1 && gastadas > 0, `se gastan todas las acciones menos una (${gastadas} acciones con ${alumnosConEdad.length} alumnos)`);
p = ir(s, liga); p = ir(s, copa);
verificar(elegidas(s).join() === liga && /Sin acciones/.test(p.competencias.find((c) => c.clave === copa).motivoDeNo), 'con una sola acción libre va a una; a la otra, sin acciones');
ROLES.ayudante.accionesPorSemana = accionesOriginales;
({ partida, s } = nueva());
partida.economia.saldo = 100;
p = ir(s, liga);
verificar(elegidas(s).length === 0 && /No te alcanza/.test(p.competencias.find((c) => c.clave === liga).motivoDeNo), 'sin plata para el viaje no va');

console.log('4. Lo que hace el motor');
({ partida, s } = nueva());
const r0 = jugarSemanaEntrenador(partida, { presencia: [] });
verificar(r0.acciones.presencia.eventos.length === 0 && r0.acciones.presencia.gasto === 0, 'sin ir a ninguna (lo que manda la API por defecto): ninguna, sin gasto');
({ partida, s } = nueva());
ir(s, liga); ir(s, copa);
const saldoAntes = partida.economia.saldo;
const jugada = s.enviar({ tipo: 'continuar' });
verificar(jugada.ok && partida.economia.saldo < saldoAntes, 'va a la Liga y a la Copa y el viaje sale de la plata');
verificar(elegidas(s).length === 0, 'al jugar la semana la elección se borra');
({ partida, s } = nueva());
const r2 = jugarSemanaEntrenador(partida, { presencia: [liga, regional, copa] });
verificar(r2.acciones.presencia.eventos.join() === `${liga},${copa}` && r2.avisos.some((a) => /otra provincia/.test(a)), 'el motor también rechaza lo que queda lejos');
({ partida, s } = nueva());
const r3 = jugarSemanaEntrenador(partida, {});
verificar(r3.acciones.presencia.gasto === 0 && r3.avisos.every((a) => !/No pudo ir/.test(a)), 'sin decisión alguna (decisiones vacías del motor) no cobra nada ni rechaza nada: sigue en todas gratis');

console.log('5. Los datos');
({ partida, s } = nueva());
ir(s, liga);
const t = vista(s, 'torneos'); const d = vista(s, 'presencia');
for (const [nombre, datos] of Object.entries({ torneos: t, presencia: d })) verificar(!/undefined|NaN|\[object|null"/.test(JSON.stringify(datos)), `${nombre}: sin textos rotos`);
verificar(t.masAdelante.length > 0 && d.competencias.every((c) => typeof c.costo === 'string'), 'Torneos lista las que vienen y A dónde vas trae el costo escrito');
verificar(!JSON.stringify(t).includes('Juegan:') && t.competencias.every((c) => c.puedenJugar === null || Number.isInteger(c.puedenJugar)), 'no se listan los nombres de los alumnos (solo cuántos pueden jugar)');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
