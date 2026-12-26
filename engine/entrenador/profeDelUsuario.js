// El usuario como profe de un club (v0.26). Su "profe" es un objeto más de club.profes (con usuario: true), así el resto del
// motor (las sesiones del club, los pedidos, la calidad del entrenamiento, el libro de pases) lo trata como a cualquiera.
//   - Ayudante: se suma al club (soloAsignados: solo tiene los chicos que le asignan) y sigue el estilo del principal; arma
//     el plan de cada uno de sus alumnos.
//   - Principal: reemplaza a un profe del club, se queda con su grupo, elige el estilo que forma y la especialidad y arma el
//     plan del grupo y de cada alumno.
// El estado del entrenador está en partida.entrenador (ver engine/entrenador/etapa.js).

import { ROLES, NIVEL_DE_ENTRENADOR, ALUMNOS } from '../../data/entrenador.js';
import { crearProfe } from '../mundo.js';
import { aporteDeLaFormacion } from './cursos.js';
import { limitar } from '../util.js';

/** El nivel del entrenador como profe: su nivel de jugador, la lectura táctica, los cursos y la práctica (ver NIVEL_DE_ENTRENADOR). */
export function nivelDeEntrenador(entrenador) {
  const n = NIVEL_DE_ENTRENADOR;
  const aporte = aporteDeLaFormacion(entrenador.formacion);
  const nivel = n.base + entrenador.nivelComoJugador * n.porNivelComoJugador + (entrenador.lecturaTactica + aporte.lecturaTactica) * n.porLecturaTactica
    + aporte.nivelDeProfe + Math.min(n.maximoPorPractica, entrenador.practica * n.porPractica);
  return Math.round(limitar(nivel, n.minimo, n.maximo));
}

/** Cuántos alumnos puede tener según el rol y los cursos. */
export function cupoDeAlumnos(entrenador) {
  if (entrenador.rol === 'ayudante') return ROLES.ayudante.cupo;
  return ROLES.principal.cupoBase + ROLES.principal.cupoPorNivel * entrenador.formacion.nivel;
}

/** Los alumnos de hoy: los jugadores del mundo que tienen al usuario de profe. */
export function alumnosDelEntrenador(mundo, entrenador) {
  return entrenador.profeId ? mundo.jugadores.filter((j) => j.profeId === entrenador.profeId && !j.retirado) : [];
}

/** El objeto de profe del usuario dentro de su club (null si no tiene club). */
export function profeDelEntrenador(mundo, entrenador) {
  const club = mundo.clubes.find((c) => c.id === entrenador.clubId);
  return club?.profes.find((p) => p.id === entrenador.profeId) ?? null;
}

/**
 * Lo que sabe el entrenador y su profe: lo sincroniza (nivel, estilo, especialidad). Se llama al empezar y después de
 * cada cambio (un curso, más práctica, otro enfoque).
 */
export function sincronizarProfe(mundo, entrenador) {
  const profe = profeDelEntrenador(mundo, entrenador);
  if (!profe) return null;
  profe.nivel = nivelDeEntrenador(entrenador);
  profe.estiloQueForma = entrenador.estiloQueForma;
  profe.especialidad = entrenador.especialidad;
  profe.rol = entrenador.rol;
  profe.cupo = cupoDeAlumnos(entrenador);
  return profe;
}

/**
 * Se suma al club como ayudante: un profe más que sigue el estilo del principal y solo tiene los alumnos que le asignan.
 * @returns {object} el profe del usuario
 */
export function entrarComoAyudante(mundo, azar, entrenador, club) {
  const principal = club.profes.find((p) => !p.usuario) ?? club.profes[0];
  const profe = {
    id: `p-usuario`, usuario: true, soloAsignados: true, nombre: entrenador.nombre, edad: entrenador.edad,
    caracter: 'equilibrado', plan: { grupo: null, porAlumno: {} }, pedidosAceptados: [],
    estiloQueForma: principal?.estiloQueForma ?? entrenador.estiloQueForma, especialidad: entrenador.especialidad, nivel: 20, cupo: ROLES.ayudante.cupo, rol: 'ayudante',
  };
  entrenador.clubId = club.id;
  entrenador.profeId = profe.id;
  entrenador.rol = 'ayudante';
  entrenador.estiloQueForma = profe.estiloQueForma; // el del club: el ayudante no elige
  club.profes.push(profe);
  sincronizarProfe(mundo, entrenador);
  return profe;
}

/**
 * Pasa a principal de un club: reemplaza a un profe del club (el de menos nivel; los alumnos de ese profe quedan con el
 * usuario) y elige el enfoque. Si ya estaba de ayudante en el mismo club, deja ese lugar.
 * @returns {object} el profe del usuario
 */
export function pasarAPrincipal(mundo, azar, entrenador, club) {
  quitarDelClub(mundo, azar, entrenador);
  const reemplazado = [...club.profes].sort((a, b) => a.nivel - b.nivel)[0];
  const profe = {
    id: 'p-usuario', usuario: true, soloAsignados: false, nombre: entrenador.nombre, edad: entrenador.edad,
    caracter: 'equilibrado', plan: { grupo: null, porAlumno: {} }, pedidosAceptados: [],
    estiloQueForma: entrenador.estiloQueForma, especialidad: entrenador.especialidad, nivel: 20, cupo: 0, rol: 'principal',
  };
  const lugar = club.profes.indexOf(reemplazado);
  entrenador.clubId = club.id;
  entrenador.profeId = profe.id;
  entrenador.rol = 'principal';
  for (const j of mundo.jugadores) if (j.profeId === reemplazado.id) j.profeId = profe.id;
  club.profes.splice(lugar, 1, profe);
  entrenador.reemplazo = { clubId: club.id, profe: reemplazado.nombre };
  sincronizarProfe(mundo, entrenador);
  return profe;
}

/** Se va del club: su lugar lo cubre un profe nuevo y los alumnos quedan con el club. */
export function quitarDelClub(mundo, azar, entrenador) {
  const club = mundo.clubes.find((c) => c.id === entrenador.clubId);
  if (!club) return;
  const lugar = club.profes.findIndex((p) => p.id === entrenador.profeId);
  if (lugar < 0) return;
  const eraPrincipal = club.profes[lugar].rol === 'principal';
  if (eraPrincipal) club.profes.splice(lugar, 1, crearProfe(club, azar));
  else club.profes.splice(lugar, 1);
  for (const j of mundo.jugadores) if (j.profeId === entrenador.profeId) j.profeId = null;
  entrenador.clubId = null;
  entrenador.profeId = null;
}

/** Los chicos de un club que se le pueden dar a un ayudante. */
export const chicosParaUnAyudante = (mundo, clubId) => mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado && j.edad >= 8 && j.edad <= ROLES.ayudante.edadMaximaAlumno);

/**
 * Al ayudante el principal le asigna chicos (los más jóvenes del club que no tienen a nadie de ayudante) hasta completar
 * el cupo.
 */
export function asignarAlumnosAlAyudante(mundo, azar, entrenador) {
  const tiene = alumnosDelEntrenador(mundo, entrenador);
  const faltan = cupoDeAlumnos(entrenador) - tiene.length;
  if (faltan <= 0 || entrenador.rol !== 'ayudante') return [];
  const elegidos = azar.mezclar(chicosParaUnAyudante(mundo, entrenador.clubId).filter((j) => j.profeId !== entrenador.profeId)).slice(0, faltan);
  for (const j of elegidos) recibirAlumno(j, entrenador, azar);
  return elegidos;
}

/**
 * Lo que se guarda de un chico desde que es alumno del usuario: las semanas que lleva y cómo eran sus atributos al llegar
 * (v0.47, formato 12), para mostrar cuánto evolucionó con él.
 */
export const alumnoDeNuevo = (jugador) => ({ semanas: 0, atributosAlLlegar: { ...jugador.atributos } });

/** Los alumnos nuevos del principal: arrancan con la relación de un alumno nuevo. */
export function recibirAlumno(jugador, entrenador, azar) {
  jugador.profeId = entrenador.profeId;
  jugador.alumnoDe = alumnoDeNuevo(jugador);
  jugador.relacionProfe = Math.round(limitar(azar.normal(ALUMNOS.relacionInicial.media, ALUMNOS.relacionInicial.desvio), 25, 80));
}
