// Los consejos del principal del club cuando el usuario es su ayudante (v0.83; datos y textos en data/consejosDelPrincipal.js): a quién ve
// cansado, estresado o lesionado, qué trabajar con cada alumno, qué pedido aceptar y a qué competencia acompañarlos. Usa la misma mirada que el profe
// con su jugador (engine/carrera/consejos.js): con ruido, según su nivel, su especialidad, su carácter y la relación con el ayudante.
//
// `consejosDelPrincipal` es una función pura del estado (no gasta azar). Lo único que se guarda es el seguimiento, en `entrenador.principal`
// (opcional): { profeId, relacion, dados, seguidos, ignorados, rachas }; si cambia de club o de principal, arranca de nuevo.

import { CONSEJOS_DEL_PRINCIPAL, TEXTOS_DEL_PRINCIPAL, DUDAS_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { CONSEJOS } from '../../data/consejos.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ACTIVIDADES } from '../../data/actividades.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { SESION_DEL_PROFE, RELACION_PROFE } from '../../data/carrera.js';
import { miradaDelProfe, debilidadDelJugador, ejercicioParaTrabajar, seguridadDe, variante } from '../carrera/consejos.js';
import { nivelGeneral } from '../jugador.js';
import { enCondicionesDeJugar } from '../nacional/torneoAbierto.js';
import { nombreDeZona } from '../lesiones.js';
import { juegaFederacion } from '../tmt.js';
import { limitar } from '../util.js';
import { alumnosDelEntrenador, profeDelEntrenador } from './profeDelUsuario.js';
import { opcionesDePresencia, alumnosQuePuedenJugar } from './presencia.js';

const P = CONSEJOS_DEL_PRINCIPAL;
const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const primerNombre = (jugador) => jugador.nombre.split(' ')[0];
const nombreDelEjercicio = (id) => minuscula(EJERCICIOS[id].nombre);

/** El principal del club donde el usuario es ayudante, o null si no lo es (o el club no tiene otro profe). */
export function principalDelAyudante({ etapa, mundo, entrenador }) {
  if (etapa !== 'entrenador' || entrenador?.rol !== 'ayudante') return null;
  return mundo.clubes.find((c) => c.id === entrenador.clubId)?.profes.find((p) => !p.usuario) ?? null;
}

/** El seguimiento con ese principal: el guardado o, si es otro, uno nuevo. */
export function seguimientoDelPrincipal(entrenador, principal) {
  const guardado = entrenador.principal;
  return guardado?.profeId === principal.id ? guardado : { profeId: principal.id, relacion: P.relacionInicial, dados: 0, seguidos: 0, ignorados: 0, rachas: {} };
}

/** Los ejercicios del club que menos cansan, para una semana liviana. */
function ejerciciosLivianos(edad) {
  return SESION_DEL_PROFE.base.filter((id) => edad >= (EJERCICIOS[id].edadMinima ?? 0)).sort((a, b) => EJERCICIOS[a].carga - EJERCICIOS[b].carga).slice(0, P.ejerciciosLivianos);
}

/** Lo que le diría de un alumno, con todos los temas que ve: [{ tema, alumnoId, que, ruido, vars }]. */
function loQueVeDelAlumno(alumno, { mundo, principal, relacion, plan }) {
  const U = CONSEJOS.umbrales;
  const m = miradaDelProfe({ mundo, profe: principal, jugador: alumno, relacion, factor: P.factorDeRuido });
  const { estado, edad } = alumno;
  const candidatos = [];
  const decir = (tema, que, { ruido = 0, vars = {} } = {}) => candidatos.push({ tema, alumnoId: alumno.id, que, ruido, vars: { alumno: primerNombre(alumno), ...(alumno.sexo === 'f' ? { o: 'a', lo: 'la' } : { o: 'o', lo: 'lo' }), ...vars } });
  const accion = (tipo) => ({ tipo, alumnoId: alumno.id });

  const cuerpo = estado.lesion ?? estado.volviendo;
  if (cuerpo && edad >= ACTIVIDADES.kinesiologia.edadMinima) decir(estado.lesion ? 'lesionado' : 'volviendo', accion('kinesiologia'), { vars: { zona: nombreDeZona(cuerpo.zona).toLowerCase() } });
  if (!estado.lesion) {
    const cansancio = m.ver('cansancio', estado.cansancio);
    const livianos = ejerciciosLivianos(edad);
    if (cansancio.valor >= U.cansancio && !livianos.every((id) => plan.includes(id))) decir('cansado', { tipo: 'plan', alumnoId: alumno.id, ejercicios: livianos }, { ruido: cansancio.ruido });
    else if (cansancio.valor < U.cansancio) loQueLeFalta(alumno, m, plan, decir, accion);
  }
  const estres = m.ver('estres', estado.estres);
  if (estres.valor >= U.estres) decir('estres', accion('charla'), { ruido: estres.ruido });
  else {
    const animo = m.ver('animo', estado.animo);
    if (animo.valor <= P.animoBajo) decir('animo', accion('charla'), { ruido: animo.ruido });
  }

  // Un pedido vale la pena si trabaja algo que no le sobra.
  const pedido = alumno.pedidoAlProfe?.ejercicio;
  if (pedido && Object.keys(EJERCICIOS[pedido].atributos).some((clave) => alumno.atributos[clave] <= nivelGeneral(alumno) + P.margenDelPedido)) {
    decir('pedido', accion('pedido'), { vars: { ejercicio: nombreDelEjercicio(pedido) } });
  }
  return candidatos.map((c) => ({ ...c, base: m.base }));
}

/** El atributo que le falta y cómo trabajarlo: con un video si es la lectura del juego o con un ejercicio que todavía no esté en su plan. */
function loQueLeFalta(alumno, m, plan, decir, accion) {
  const debil = debilidadDelJugador(alumno, m);
  if (!debil) return;
  if (debil.clave === 'lecturaTactica' && alumno.edad >= ACTIVIDADES.analisisVideo.edadMinima) { decir('video', accion('video'), { ruido: debil.ruido }); return; }
  const ejercicio = ejercicioParaTrabajar(debil.clave, alumno.edad);
  if (!ejercicio || plan.includes(ejercicio)) return;
  const otros = plan.filter((id) => id !== ejercicio).slice(0, SESION_DEL_PROFE.ejercicios - 1);
  decir('debilidad', { tipo: 'plan', alumnoId: alumno.id, ejercicios: [ejercicio, ...otros] }, { ruido: debil.ruido, vars: { atributo: ATRIBUTOS[debil.clave].nombre.toLowerCase(), ejercicio: nombreDelEjercicio(ejercicio) } });
}

/** La competencia importante de la semana en la que pueden jugar sus alumnos, si hay. */
function competenciaParaAcompanar(mundo, alumnos) {
  const federados = alumnos.some((a) => enCondicionesDeJugar(a) && juegaFederacion(a));
  return opcionesDePresencia(mundo).find((o) => {
    if (!o.importante) return false;
    const cuantos = alumnosQuePuedenJugar(mundo, alumnos, o);
    return cuantos === null ? federados : cuantos > 0;
  }) ?? null;
}

/**
 * Lo que le aconseja el principal esta semana (como mucho `maximoPorSemana`, los de más prioridad). Función pura.
 * @returns {{ principal: object|null, consejos: Array<{ tema, alumnoId: string|null, titulo, texto, seguridad, prioridad, que }> }} `que` es lo que hay
 *   que hacer: `{ tipo: 'charla' | 'kinesiologia' | 'video' | 'pedido', alumnoId }`, `{ tipo: 'plan', alumnoId, ejercicios }` o
 *   `{ tipo: 'presencia', clave }`
 */
export function consejosDelPrincipal(partida) {
  const principal = principalDelAyudante(partida);
  if (!principal) return { principal: null, consejos: [] };
  const { mundo, entrenador } = partida;
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const { relacion } = seguimientoDelPrincipal(entrenador, principal);
  const planes = profeDelEntrenador(mundo, entrenador)?.plan?.porAlumno ?? {};
  const candidatos = alumnos.flatMap((a) => loQueVeDelAlumno(a, { mundo, principal, relacion, plan: planes[a.id] ?? [] }));
  const torneo = competenciaParaAcompanar(mundo, alumnos);
  if (torneo) candidatos.push({ tema: 'acompanar', alumnoId: null, que: { tipo: 'presencia', clave: torneo.clave }, ruido: 0, vars: { torneo: torneo.nombre }, base: `${principal.id}|${mundo.anio}|${mundo.semana}` });

  candidatos.sort((a, b) => P.prioridad[b.tema] - P.prioridad[a.tema]);
  const porAlumno = {};
  const dichos = [];
  for (const c of candidatos) {
    if (dichos.length >= P.maximoPorSemana) break;
    if (c.alumnoId && (porAlumno[c.alumnoId] = (porAlumno[c.alumnoId] ?? 0) + 1) > P.maximoPorAlumno) continue;
    dichos.push(redactar(c, principal));
  }
  return { principal, consejos: dichos };
}

/** El texto de un consejo: la variante del carácter del principal y, si no está seguro, con una duda adelante. */
function redactar({ tema, alumnoId, que, ruido, vars, base }, principal) {
  const t = TEXTOS_DEL_PRINCIPAL[tema];
  const llenar = (texto) => texto.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '').replace(/^./, (l) => l.toUpperCase()).replace(/\. ([a-záéíóú])/g, (_, l) => `. ${l.toUpperCase()}`);
  const seguridad = ruido ? seguridadDe(ruido) : 1;
  const texto = llenar(variante(t[principal.caracter] ?? t.equilibrado, `${base}|${tema}`));
  const conDuda = seguridad < CONSEJOS.seguridad.umbralDeDuda ? `${variante(DUDAS_DEL_PRINCIPAL, `${base}|${tema}|duda`)} ${texto}` : texto;
  return { tema, alumnoId, titulo: llenar(t.titulo), texto: conDuda, seguridad: Math.round(seguridad * 100) / 100, prioridad: P.prioridad[tema], que };
}

/** Si lo que hizo en la semana cumple un consejo: true, false o null (no contó: no le alcanzó la plata). */
function loHizo({ tipo, alumnoId, ejercicios, clave }, { efectivas, presentes, profe }) {
  if (tipo === 'presencia') return presentes === null || presentes.has(clave);
  if (tipo === 'plan') return ejercicios.some((id) => profe?.plan?.porAlumno?.[alumnoId]?.includes(id));
  if (tipo === 'pedido') return Boolean(profe?.pedidosAceptados?.includes(alumnoId));
  const suyas = efectivas.filter((e) => e.tipo === tipo && e.alumnoId === alumnoId);
  if (suyas.some((e) => e.estado === 'hecha')) return true;
  return suyas.some((e) => e.estado === 'sinPlata') ? null : false;
}

/**
 * Cierra la semana del ayudante: cuenta qué consejos siguió y mueve la relación con el principal (los números son los de los consejos del profe:
 * CONSEJOS.seguimiento). La relación vuelve de a poco a la inicial.
 * @param {Array} consejos los que le dio al empezar la semana
 * @param {{ efectivas: Array, presentes: Set|null, profe: object|null }} hecho las acciones con su estado, a qué competencias fue (null: a todas) y su
 *   profe en el club, con el plan y los pedidos que aceptó
 */
export function registrarConsejosDelPrincipal({ entrenador }, principal, consejos, hecho) {
  const S = CONSEJOS.seguimiento;
  const s = (entrenador.principal = seguimientoDelPrincipal(entrenador, principal));
  let cambio = (P.relacionInicial - s.relacion) * RELACION_PROFE.vueltaPorSemana;
  for (const { que, tema, alumnoId, prioridad } of consejos) {
    const seguido = loHizo(que, hecho);
    if (seguido === null) continue;
    const racha = `${tema}|${alumnoId ?? ''}`;
    s.dados += 1;
    if (seguido) { s.seguidos += 1; delete s.rachas[racha]; cambio += S.relacionSiLoSigue; continue; }
    s.ignorados += 1;
    s.rachas[racha] = (s.rachas[racha] ?? 0) + 1;
    if (prioridad >= S.prioridadQueEnoja || s.rachas[racha] >= S.semanasSeguidasQueEnoja) cambio += S.relacionSiLoIgnora;
  }
  const activos = new Set(consejos.map((c) => `${c.tema}|${c.alumnoId ?? ''}`));
  for (const racha of Object.keys(s.rachas)) if (!activos.has(racha)) delete s.rachas[racha]; // lo que ya no le dice no se acumula
  s.relacion = limitar(s.relacion + cambio);
}
