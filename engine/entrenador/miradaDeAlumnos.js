// Lo que ve un profe de los alumnos del usuario entrenador (v0.84; números en data/miradaDeAlumnos.js): lesiones, cansancio, estrés, ánimo, qué le falta a
// cada uno, qué pedido vale la pena y a qué competencia acompañarlos. Lo usan los consejos del principal a su ayudante (consejosDelPrincipal.js) y la
// propuesta de la semana del principal con su propio ojo (propuestaDeLaSemana.js). Mira con el ruido de engine/carrera/consejos.js, así que puede
// equivocarse. Son funciones puras: no gastan azar ni guardan nada.

import { MIRADA_DE_ALUMNOS as M } from '../../data/miradaDeAlumnos.js';
import { CONSEJOS } from '../../data/consejos.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ACTIVIDADES } from '../../data/actividades.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { SESION_DEL_PROFE } from '../../data/carrera.js';
import { miradaDelProfe, debilidadDelJugador, loQueLeFaltaEn, ejercicioParaTrabajar } from '../carrera/consejos.js';
import { nivelGeneral } from '../jugador.js';
import { enCondicionesDeJugar } from '../nacional/torneoAbierto.js';
import { nombreDeZona } from '../lesiones.js';
import { juegaFederacion } from '../tmt.js';
import { opcionesDePresencia, alumnosQuePuedenJugar } from './presencia.js';

const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const primerNombre = (jugador) => jugador.nombre.split(' ')[0];
const nombreDelEjercicio = (id) => minuscula(EJERCICIOS[id].nombre);

/** Las variables de los textos sobre un alumno: su nombre y cómo concuerdan {o} y {lo}. */
export const variablesDelAlumno = (alumno) => ({ alumno: primerNombre(alumno), ...(alumno.sexo === 'f' ? { o: 'a', lo: 'la' } : { o: 'o', lo: 'lo' }) });

/** Los ejercicios del club que menos cansan, para una semana liviana. */
function ejerciciosLivianos(edad) {
  return SESION_DEL_PROFE.base.filter((id) => edad >= (EJERCICIOS[id].edadMinima ?? 0)).sort((a, b) => EJERCICIOS[a].carga - EJERCICIOS[b].carga).slice(0, M.ejerciciosLivianos);
}

/** Si un plan es el de una semana liviana (el que se le arma a quien está cansado). */
const esLiviano = (plan, edad) => plan.length > 0 && ejerciciosLivianos(edad).every((id) => plan.includes(id));

/**
 * Lo que ve un profe de un alumno, con todos los temas que le llaman la atención.
 * @param {{ mundo, profe, relacion, factor, plan: string[] }} op `relacion` y `factor` son los de miradaDelProfe; `plan`: los ejercicios que ya tiene puestos
 * @returns {Array<{ tema, alumnoId, que, ruido, visto, vars, base }>} `que` es lo que hay que hacer (ver consejosDelPrincipal); `visto`, cuánto vio de
 *   ese problema (con su ruido), para comparar entre alumnos
 */
export function loQueVeDelAlumno(alumno, { mundo, profe, relacion, factor, plan }) {
  const U = CONSEJOS.umbrales;
  const m = miradaDelProfe({ mundo, profe, jugador: alumno, relacion, factor });
  const { estado, edad } = alumno;
  const candidatos = [];
  const decir = (tema, que, { ruido = 0, visto = 0, vars = {} } = {}) => candidatos.push({ tema, alumnoId: alumno.id, que, ruido, visto, vars: { ...variablesDelAlumno(alumno), ...vars } });
  const accion = (tipo) => ({ tipo, alumnoId: alumno.id });

  const cuerpo = estado.lesion ?? estado.volviendo;
  if (cuerpo && edad >= ACTIVIDADES.kinesiologia.edadMinima) decir(estado.lesion ? 'lesionado' : 'volviendo', accion('kinesiologia'), { visto: cuerpo.semanasRestantes ?? 0, vars: { zona: nombreDeZona(cuerpo.zona).toLowerCase() } });
  if (!estado.lesion) {
    const cansancio = m.ver('cansancio', estado.cansancio);
    const liviano = esLiviano(plan, edad);
    if (cansancio.valor >= U.cansancio) {
      if (!liviano) decir('cansado', { tipo: 'plan', alumnoId: alumno.id, ejercicios: ejerciciosLivianos(edad) }, { ruido: cansancio.ruido, visto: cansancio.valor });
    } else {
      loQueLeFalta(alumno, m, liviano ? [] : plan, decir); // ya descansó: el plan liviano no cuenta
      if (liviano && !candidatos.some((c) => c.que.tipo === 'plan')) decir('recuperado', { tipo: 'plan', alumnoId: alumno.id, ejercicios: null }, { ruido: cansancio.ruido });
    }
  }
  const estres = m.ver('estres', estado.estres);
  if (estres.valor >= U.estres) decir('estres', accion('charla'), { ruido: estres.ruido, visto: estres.valor });
  else {
    const animo = m.ver('animo', estado.animo);
    if (animo.valor <= M.animoBajo) decir('animo', accion('charla'), { ruido: animo.ruido, visto: 100 - animo.valor });
  }

  // La lectura del juego no se entrena en la mesa: va con un video.
  const lectura = edad >= ACTIVIDADES.analisisVideo.edadMinima ? loQueLeFaltaEn(alumno, 'lecturaTactica', m) : null;
  if (lectura) decir('video', accion('video'), { ruido: lectura.ruido, visto: lectura.brecha });

  // Un pedido vale la pena si trabaja algo que no le sobra.
  const pedido = alumno.pedidoAlProfe?.ejercicio;
  if (pedido && Object.keys(EJERCICIOS[pedido].atributos).some((clave) => alumno.atributos[clave] <= nivelGeneral(alumno) + M.margenDelPedido)) {
    decir('pedido', accion('pedido'), { vars: { ejercicio: nombreDelEjercicio(pedido) } });
  }
  return candidatos.map((c) => ({ ...c, base: m.base }));
}

/** El atributo que le falta, con un ejercicio que lo trabaja y que todavía no está en su plan. */
function loQueLeFalta(alumno, m, plan, decir) {
  const debil = debilidadDelJugador(alumno, m);
  if (!debil) return;
  const ejercicio = ejercicioParaTrabajar(debil.clave, alumno.edad);
  if (!ejercicio || plan.includes(ejercicio)) return;
  const otros = plan.filter((id) => id !== ejercicio).slice(0, SESION_DEL_PROFE.ejercicios - 1);
  decir('debilidad', { tipo: 'plan', alumnoId: alumno.id, ejercicios: [ejercicio, ...otros] }, { ruido: debil.ruido, visto: debil.brecha, vars: { atributo: ATRIBUTOS[debil.clave].nombre.toLowerCase(), ejercicio: nombreDelEjercicio(ejercicio) } });
}

/** Las competencias importantes de la semana en las que pueden jugar sus alumnos. */
export function competenciasParaAcompanar(mundo, alumnos) {
  const federados = alumnos.some((a) => enCondicionesDeJugar(a) && juegaFederacion(a));
  return opcionesDePresencia(mundo).filter((o) => {
    if (!o.importante) return false;
    const cuantos = alumnosQuePuedenJugar(mundo, alumnos, o);
    return cuantos === null ? federados : cuantos > 0;
  });
}

/** Completa un texto con sus variables ({alumno}, {o}, {lo}...), con mayúscula al empezar cada oración. */
export const llenarTexto = (texto, vars) => texto.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '').replace(/^./, (l) => l.toUpperCase()).replace(/\. ([a-záéíóú])/g, (_, l) => `. ${l.toUpperCase()}`);
