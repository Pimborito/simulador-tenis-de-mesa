// Los consejos del principal del club cuando el usuario es su ayudante (v0.83; datos y textos en data/consejosDelPrincipal.js): a quién ve
// cansado, estresado o lesionado, qué trabajar con cada alumno, qué pedido aceptar y a qué competencia acompañarlos. Los mira con
// engine/entrenador/miradaDeAlumnos.js: con ruido, según su nivel, su especialidad, su carácter y la relación con el ayudante.
//
// `consejosDelPrincipal` es una función pura del estado (no gasta azar). Lo único que se guarda es el seguimiento, en `entrenador.principal`
// (opcional): { profeId, relacion, dados, seguidos, ignorados, rachas }; si cambia de club o de principal, arranca de nuevo.

import { CONSEJOS_DEL_PRINCIPAL, TEXTOS_DEL_PRINCIPAL, DUDAS_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { CONSEJOS } from '../../data/consejos.js';
import { RELACION_PROFE } from '../../data/carrera.js';
import { seguridadDe, variante } from '../carrera/consejos.js';
import { limitar } from '../util.js';
import { alumnosDelEntrenador, profeDelEntrenador } from './profeDelUsuario.js';
import { llenarOraciones } from '../textos.js';
import { loQueVeDelAlumno, competenciasParaAcompanar } from './miradaDeAlumnos.js';

const P = CONSEJOS_DEL_PRINCIPAL;

/** El principal de un club donde también trabaja el usuario, o null si no hay otro profe. */
export const principalDelClub = (mundo, clubId) => mundo.clubes.find((c) => c.id === clubId)?.profes.find((p) => !p.usuario) ?? null;

/** El principal del club donde el usuario es ayudante, o null si no lo es (o el club no tiene otro profe). */
export function principalDelAyudante({ etapa, mundo, entrenador }) {
  return etapa === 'entrenador' && entrenador?.rol === 'ayudante' ? principalDelClub(mundo, entrenador.clubId) : null;
}

/** El seguimiento con ese principal: el guardado o, si es otro, uno nuevo. */
export function seguimientoDelPrincipal(entrenador, principal) {
  const guardado = entrenador.principal;
  return guardado?.profeId === principal.id ? guardado : { profeId: principal.id, relacion: P.relacionInicial, dados: 0, seguidos: 0, ignorados: 0, rachas: {} };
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
  const candidatos = alumnos.flatMap((a) => loQueVeDelAlumno(a, { mundo, profe: principal, relacion, factor: P.factorDeRuido, plan: planes[a.id] ?? [] })).filter((c) => P.prioridad[c.tema]);
  const [torneo] = competenciasParaAcompanar(mundo, alumnos);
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
  const llenar = (texto) => llenarOraciones(texto, vars);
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
