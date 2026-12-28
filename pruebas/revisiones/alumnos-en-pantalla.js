// Revisión de lo que la interfaz del entrenador sabe de sus alumnos (v0.156.0): cómo se ven, la sesión que se le arma a cada uno, por qué no se
// puede hacer algo, quiénes pueden jugar cada competencia, cómo les fue en los torneos y los peinados de cada sexo.
// Uso: node pruebas/revisiones/alumnos-en-pantalla.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador, profeDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { crearAspecto } from '../../engine/carrera/aspecto.js';
import { decisionesVacias, elegirSesion } from '../../api/entrenador.js';
import { vistaDeLaFicha } from '../../api/vistas/ficha.js';
import { vistaDelPlantel } from '../../api/vistas/plantel.js';
import { vistaDePresencia } from '../../api/vistas/presencia.js';
import { vistaDeTorneosDeAlumnos } from '../../api/vistas/torneosDeAlumnos.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const semilla = argumento(0, 5);
const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30, estilo: 'allround' });
retirarse(p);
iniciarComoPrincipal(p, p.mundo.clubes.find((c) => c.id !== p.usuario.clubId && !c.cerrado).id);
for (let i = 0; i < 3; i++) jugarSemanaEntrenador(p, {});
p.economia.saldo = 5e7;
const alumnos = () => alumnosDelEntrenador(p.mundo, p.entrenador);
const [uno, otro] = alumnos();

console.log('1. Cómo se ven');
const plantel = vistaDelPlantel(p, {});
const ficha = () => vistaDeLaFicha(p, uno.id, decisiones);
let decisiones = decisionesVacias();
verificar(plantel.alumnos.every((a) => a.aspecto && ['diestra', 'zurda'].includes(a.mano) && a.estilo), `los ${plantel.alumnos.length} traen aspecto, mano y estilo`);
const enElPlantel = plantel.alumnos.find((a) => a.id === uno.id);
verificar(igual(enElPlantel.aspecto, ficha().aspecto) && igual(ficha().aspecto, ficha().aspecto), 'el mismo en la ficha y cada vez');
verificar(plantel.alumnos.every((a) => (a.sexo === 'm' && a.edad >= 18) || a.aspecto.barba === 'ninguna'), 'sin barba los chicos y las chicas');

console.log('2. La sesión');
const { opciones, maximo } = ficha().sesion;
verificar(ficha().sesion.ejercicios.length === 0 && opciones.length >= maximo && opciones.every((o) => o.nombre && o.trabaja.length), `sin armar va vacía; ${opciones.length} opciones`);
const tres = opciones.slice(0, maximo).map((o) => o.clave);
verificar(elegirSesion(p, decisiones, { id: uno.id, ejercicios: tres }).ok && igual(ficha().sesion.ejercicios.map((e) => e.clave), tres), 'se le arma la suya');
verificar(elegirSesion(p, decisiones, { id: otro.id, ejercicios: tres.slice(0, 1) }).ok && decisiones.plan.porAlumno[uno.id].length === maximo, 'sin tocar la del otro');
verificar([opciones.map((o) => o.clave), [tres[0], tres[0]], ['fisicoFondo'], 'x'].every((ejercicios) => !elegirSesion(p, decisiones, { id: uno.id, ejercicios }).ok) && !elegirSesion(p, decisiones, { id: 'nadie', ejercicios: tres }).ok, 'de más, repetidos, de otra cosa o sin ser alumno, no');
jugarSemanaEntrenador(p, decisiones);
decisiones = decisionesVacias();
verificar(igual(profeDelEntrenador(p.mundo, p.entrenador).plan.porAlumno[uno.id], tres) && igual(ficha().sesion.ejercicios.map((e) => e.clave), tres), 'queda para las semanas siguientes');
verificar(elegirSesion(p, decisiones, { id: uno.id, ejercicios: null }).ok && ficha().sesion.ejercicios.length === 0 && decisiones.plan.porAlumno[otro.id].length === 1, 'con null vuelve con el grupo');

console.log('3. Por qué no se puede');
decisiones = decisionesVacias();
verificar(ficha().haceres.every((h) => (h.disponible ? h.motivo === null : typeof h.motivo === 'string')), 'motivo escrito solo en lo que no se puede');
decisiones.charlas = alumnos().filter((a) => a.id !== uno.id).map((a) => a.id);
verificar(ficha().haceres.every((h) => !h.disponible && h.motivo), `sin acciones: ${ficha().haceres[0].motivo}`);

console.log('4. Quiénes pueden jugar y cómo les fue');
decisiones = decisionesVacias();
let competencias = 0, conTorneos = 0, malas = 0, titulos = 0;
const ejemplos = new Map();
for (let i = 0; i < 52; i++) {
  for (const c of vistaDePresencia(p, {}).competencias) {
    competencias += 1;
    if (!(c.puedenJugar === null ? c.quienes === null : c.quienes.length === c.puedenJugar && c.quienes.every((id) => alumnos().some((a) => a.id === id)))) malas += 1;
  }
  jugarSemanaEntrenador(p, {});
  const v = vistaDeTorneosDeAlumnos(p);
  titulos += v.titulos.filter((t) => t.texto && t.alumno).length;
  for (const a of v.alumnos) for (const t of a.torneos) {
    conTorneos += 1;
    if (!a.nombre || !t.titulo || !t.resultado || !t.tipoTexto) malas += 1;
    if (!ejemplos.has(t.tipo)) ejemplos.set(t.tipo, `${t.titulo} · ${t.categoria ?? '—'} · ${t.resultado}`);
  }
}
verificar(malas === 0, `${competencias} competencias y ${conTorneos} torneos de alumnos en un año, todo escrito (${titulos} títulos)`);
verificar(ejemplos.size >= 3, `de ${ejemplos.size} tipos`);
for (const texto of ejemplos.values()) console.log(`        ${texto}`);
const vuelta = desempaquetar(empaquetar(p));
verificar(igual(vistaDeTorneosDeAlumnos(vuelta.partida ?? vuelta), vistaDeTorneosDeAlumnos(p)), 'y queda al guardar');

console.log('5. Peinados');
const deUno = { m: new Set(), f: new Set() };
for (let i = 0; i < 3000; i++) { const sexo = i % 2 ? 'f' : 'm'; deUno[sexo].add(crearAspecto({ id: `j-${i}`, nombre: 'Igual', sexo }, { semilla }).pelo); }
verificar(deUno.m.size === 8 && deUno.f.size === 6 && [...deUno.m].every((x) => !deUno.f.has(x)), `${deUno.m.size} de varones y ${deUno.f.size} de mujeres, sin repetir`);
console.log(`errores ${errores}`);
