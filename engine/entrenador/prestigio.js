// Prestigio y legado del entrenador (v0.26): lo que ganan sus alumnos mientras los tiene (títulos y podios) suma prestigio, que
// baja de a poco y abre ofertas. Los alumnos formados son los que llevan un año con él y llegan a cierto nivel. Valores en
// data/entrenador.js.

import { titulosDe } from '../carrera/estudioYTrabajo.js';
import { PRESTIGIO, ALUMNOS } from '../../data/entrenador.js';
import { nivelGeneral } from '../jugador.js';
import { limitar } from '../util.js';
import { resultadosDeLaSemana } from '../carrera/legado.js';
import { esDeGrandes } from '../carrera/hastaDonde.js';

// Los títulos de la semana y los de las otras claves (nacionales, abiertos, Europa) que cuentan en el prestigio.
const CLAVES_DE_TITULO = Object.keys(PRESTIGIO.porTitulo);

/**
 * Suma lo que ganaron los alumnos esta semana al prestigio y a los títulos del entrenador. Los del Campeonato Argentino desde Sub-19 se cuentan aparte (`titulosNacionalesDeAlumnos`,
 * opcional; v0.106.0): no suman prestigio ni puntaje.
 * @returns {{ titulos: Array<{ alumnoId, titulo }>, podios: number }}
 */
export function registrarSemanaDeAlumnos(entrenador, alumnos, semanaDelMundo) {
  const titulos = [];
  let podios = 0;
  for (const a of alumnos) {
    const r = resultadosDeLaSemana(semanaDelMundo, a.id);
    for (const t of r.titulos) {
      if (!CLAVES_DE_TITULO.includes(t)) continue;
      entrenador.titulosDeAlumnos[t] = (entrenador.titulosDeAlumnos[t] ?? 0) + 1;
      entrenador.prestigio += PRESTIGIO.porTitulo[t];
      titulos.push({ alumnoId: a.id, titulo: t });
    }
    if (r.podio && !r.titulos.length) { entrenador.prestigio += PRESTIGIO.porPodio; podios += 1; }
  }
  const campeones = (semanaDelMundo.nacional?.competencias ?? []).filter((c) => esDeGrandes(c.clave)).flatMap((c) => c.podio?.find((p) => p.puesto === 'Campeón')?.ids ?? []);
  const nacionales = campeones.filter((id) => alumnos.some((a) => a.id === id)).length;
  if (nacionales) entrenador.titulosNacionalesDeAlumnos = (entrenador.titulosNacionalesDeAlumnos ?? 0) + nacionales;
  entrenador.prestigio = limitar(entrenador.prestigio * (1 - PRESTIGIO.bajaPorSemana), 0, 100);
  return { titulos, podios };
}

/**
 * Alumnos formados: los que llevan ALUMNOS.formado.semanas con el entrenador y llegaron al nivel pedido.
 * @returns {Array<string>} los ids de los que se sumaron ahora
 */
export function revisarFormados(entrenador, alumnos) {
  const nuevos = [];
  for (const a of alumnos) {
    if (entrenador.formados.includes(a.id)) continue;
    if ((a.alumnoDe?.semanas ?? 0) >= ALUMNOS.formado.semanas && nivelGeneral(a) >= ALUMNOS.formado.nivel) {
      entrenador.formados.push(a.id);
      entrenador.alumnosFormados += 1;
      entrenador.prestigio = limitar(entrenador.prestigio + PRESTIGIO.porAlumnoFormado, 0, 100);
      nuevos.push(a.id);
    }
  }
  return nuevos;
}

/** El resumen del legado del entrenador (se arma a pedido; no guarda nada). */
export function resumenDelEntrenador(partida) {
  const e = partida.entrenador;
  return {
    nombre: e.nombre,
    roles: e.roles.map((r) => ({ ...r })),
    rolActual: e.rol, clubActual: e.clubId,
    formacion: { nivel: e.formacion.nivel, capacitaciones: e.formacion.capacitaciones, titulos: [...titulosDe(e.formacion)] },
    prestigio: Math.round(e.prestigio * 10) / 10,
    alumnosFormados: e.alumnosFormados,
    titulosDeAlumnos: { ...e.titulosDeAlumnos },
    practica: e.practica,
    contactos: { clubes: [...e.contactos.clubes] },
  };
}
