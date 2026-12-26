// Eventos de vida (v0.32): al final de cada semana del usuario (de jugador o de entrenador) puede pasar algo fuera de la cancha
// (data/eventosDeVida.js). El evento frena la simulación con `eventoDeVida { evento }`; se contesta con `responderEvento` y,
// si no se contesta, vale la opción por defecto al empezar la semana siguiente. Todo el estado está en `partida.eventos`
// (pendiente, historial y cuándo pasó cada uno), así que se guarda con la partida.
//
//   partida.eventos = { pendiente: { id, anio, semana } | null, ultimaSemana: n, ultimos: { [id]: anio }, marcas: { [marca]: { anio } },
//                       historial: [{ id, opcion, anio, edad, ignorado? }] }
//
// Las marcas (v0.38) son la memoria entre eventos: una opción puede dejar una marca (`marca`) o sacarla (`quitarMarca`) y otros
// eventos piden tenerla (`conMarca`), no tenerla (`sinMarca`) o que haya pasado cierto tiempo (`marcaDesde`). Así lo que se
// contesta en un evento llega años después como otro (una pareja, una beca a un alumno). Valen para una sola vida.

import { estaDeVacaciones } from './carrera/escuela.js';
import { EVENTOS } from '../data/eventosDeVida.js';
import { SEMANAS_POR_ANIO } from '../data/calendario.js';
import { asentar, margenDeDeuda } from './economia/cuenta.js';
import { cambiarRelacion, relacionActual } from './carrera/profe.js';
import { estudiarYTrabajar, loQueHace, motivoDeNoCambiar, cambioCompleto } from './carrera/estudioYTrabajo.js';
import { reputacionEn, sumarLogro } from './reputacion.js';
import { GRAVEDADES_LESION } from '../data/lesiones.js';
import { generarLesion, aplicarLesion } from './lesiones.js';
import { idsDeLaSeleccion } from './internacional/seleccion.js';
import { alumnosDelEntrenador } from './entrenador/profeDelUsuario.js';
import { sumarPrestigio } from './entrenador/prestigio.js';
import { moverPorUnaSituacion, principalDelAyudante, seguimientoDelPrincipal } from './entrenador/relacionConElPrincipal.js';
import { limitar } from './util.js';
import { aplicarEfectosDeRedes } from './redes/redes.js';
import { sumarVisibilidadDelClub } from './redes/club.js';

const DEFINICIONES = new Map(EVENTOS.lista.map((e) => [e.id, e]));

/** El estado inicial de los eventos de una vida (lo que va en `partida.eventos`). */
export function crearEstadoDeEventos() {
  return { pendiente: null, ultimaSemana: -99, ultimos: {}, marcas: {}, historial: [] };
}

const semanaAbsoluta = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;

/** Si el evento puede pasarle hoy a esta partida. */
export function cumpleLasCondiciones(partida, evento) {
  const { usuario, economia, entrenador, club, mundo } = partida;
  if (!evento.etapas.includes(partida.etapa)) return false;
  const c = evento.cuando ?? {};
  if (c.edadMin != null && usuario.edad < c.edadMin) return false;
  if (c.edadMax != null && usuario.edad > c.edadMax) return false;
  if (c.reputacionLocalMin != null && reputacionEn(usuario, 'local') < c.reputacionLocalMin) return false;
  if (c.relacionProfeMin != null && relacionActual(usuario) < c.relacionProfeMin) return false;
  if (c.estresMin != null && usuario.estado.estres < c.estresMin) return false;
  if (c.prestigioMin != null && (entrenador?.prestigio ?? 0) < c.prestigioMin) return false;
  if (c.saldoRealMax != null && economia.saldo / economia.indice > c.saldoRealMax) return false;
  if (c.ocupacion && !loQueHace(usuario).some((que) => c.ocupacion.includes(que))) return false;
  if (c.clubPropio != null && Boolean(club) !== c.clubPropio) return false;
  if (c.europa != null && Boolean(usuario.residencia) !== c.europa) return false;
  if (c.enSeleccion != null && idsDeLaSeleccion(mundo, mundo.anio).has(usuario.id) !== c.enSeleccion) return false;
  if (c.tecnico != null && Boolean(entrenador?.tecnico) !== c.tecnico) return false;
  if (c.alumnosMin != null && (!entrenador || alumnosDelEntrenador(mundo, entrenador).length < c.alumnosMin)) return false;
  const principal = c.ayudante != null || c.relacionPrincipalMax != null ? principalDelAyudante(partida) : null;
  if (c.ayudante != null && Boolean(principal) !== c.ayudante) return false;
  if (c.relacionPrincipalMax != null && (!principal || seguimientoDelPrincipal(entrenador, principal).relacion > c.relacionPrincipalMax)) return false;
  if (c.sinLesion && usuario.estado.lesion) return false;
  if (c.sinVacaciones && estaDeVacaciones(partida)) return false;
  if (c.seguidoresMin != null && (usuario.seguidores ?? 0) < c.seguidoresMin) return false;
  if (c.conSponsor != null && Boolean(partida.redes?.contratos.length) !== c.conSponsor) return false;
  const marcas = partida.eventos.marcas;
  if (c.conMarca && !c.conMarca.every((m) => marcas[m])) return false;
  if (c.sinMarca && c.sinMarca.some((m) => marcas[m])) return false;
  for (const [m, anios] of Object.entries(c.marcaDesde ?? {})) if (!marcas[m] || mundo.anio - marcas[m].anio < anios) return false;
  const ultimo = partida.eventos.ultimos[evento.id];
  return !(ultimo != null && mundo.anio - ultimo < evento.enfriamiento);
}

/** Plata en pesos de hoy que cuesta una opción (0 si no cuesta). */
export function costoDeLaOpcion(partida, opcion) {
  const e = opcion.efectos;
  return Math.max(0, -(e.plata ?? 0)) * partida.economia.indice;
}

/** Si un cambio de estudio o de trabajo se puede hacer y deja algo distinto. */
function cambiaAlgo(partida, vida) {
  return !motivoDeNoCambiar(partida, cambioCompleto(partida.usuario, vida)) && Object.entries(vida).some(([que, ritmo]) => partida.usuario.vida[que] !== ritmo);
}

/** Las opciones que puede elegir ahora: no se ofrece lo que no puede pagar ni una capacitación de más. */
export function opcionesDisponibles(partida, evento) {
  const { economia, entrenador } = partida;
  return evento.opciones.filter((o) => {
    if (costoDeLaOpcion(partida, o) > 0 && economia.saldo + margenDeDeuda(economia) - costoDeLaOpcion(partida, o) < 0) return false;
    if (o.efectos.capacitacion && (entrenador?.formacion.capacitaciones ?? 3) >= 3) return false;
    if (o.efectos.ayudaDeLaFamilia && (partida.usuario.edad >= 24 || economia.familia.ayudaDisponible < o.efectos.ayudaDeLaFamilia * economia.indice)) return false;
    if (o.efectos.vida && !cambiaAlgo(partida, o.efectos.vida)) return false;
    if (o.efectos.lesion && partida.usuario.estado.lesion) return false;
    return true;
  });
}

/**
 * Al final de la semana: contesta lo pendiente con la opción por defecto y, con cierta chance, sortea un evento nuevo.
 * @returns {Array} frenos (a lo sumo `eventoDeVida`)
 */
export function avanzarEventos(partida) {
  const { eventos, azar, mundo } = partida;
  if (eventos.pendiente) resolverPendiente(partida, null);
  const ahora = semanaAbsoluta(mundo);
  if (ahora - eventos.ultimaSemana < EVENTOS.semanasDeEnfriamientoGlobal) return [];
  if (azar.siguiente() >= EVENTOS.chanceSemanal) return [];
  const candidatos = EVENTOS.lista.filter((e) => cumpleLasCondiciones(partida, e) && opcionesDisponibles(partida, e).length >= Math.min(2, e.opciones.length));
  if (!candidatos.length) return [];
  let punto = azar.siguiente() * candidatos.reduce((s, e) => s + e.peso, 0);
  const elegido = candidatos.find((e) => (punto -= e.peso) < 0) ?? candidatos.at(-1);
  eventos.pendiente = { id: elegido.id, anio: mundo.anio, semana: mundo.semana };
  eventos.ultimaSemana = ahora;
  eventos.ultimos[elegido.id] = mundo.anio;
  return [{ tipo: 'eventoDeVida', evento: describir(partida, elegido) }];
}

/** El evento como lo ve el jugador: título, texto y las opciones que puede elegir. */
export function describir(partida, evento) {
  return {
    id: evento.id, titulo: evento.titulo, texto: evento.texto,
    opciones: opcionesDisponibles(partida, evento).map((o) => ({ id: o.id, texto: o.texto, costo: Math.round(costoDeLaOpcion(partida, o)) })),
  };
}

/** El evento que espera respuesta (o null). */
export function eventoPendiente(partida) {
  const p = partida.eventos.pendiente;
  return p ? describir(partida, DEFINICIONES.get(p.id)) : null;
}

/**
 * Contesta el evento pendiente.
 * @returns {{ ok: boolean, motivo?: string, efectos?: object }}
 */
export function responderEvento(partida, opcionId) {
  if (!partida.eventos.pendiente) return { ok: false, motivo: 'No hay ningún evento esperando' };
  const evento = DEFINICIONES.get(partida.eventos.pendiente.id);
  if (!opcionesDisponibles(partida, evento).some((o) => o.id === opcionId)) return { ok: false, motivo: 'Esa opción no se puede elegir ahora' };
  return { ok: true, efectos: resolverPendiente(partida, opcionId) };
}

function resolverPendiente(partida, opcionId) {
  const { eventos, mundo, usuario } = partida;
  const evento = DEFINICIONES.get(eventos.pendiente.id);
  const disponibles = opcionesDisponibles(partida, evento);
  const opcion = disponibles.find((o) => o.id === opcionId)
    ?? disponibles.find((o) => o.porDefecto) ?? disponibles.find((o) => !costoDeLaOpcion(partida, o)) ?? disponibles[0];
  aplicarEfectos(partida, opcion.efectos);
  eventos.historial.push({ id: evento.id, opcion: opcion.id, anio: mundo.anio, edad: usuario.edad, ...(opcionId ? {} : { ignorado: true }) });
  eventos.pendiente = null;
  return opcion.efectos;
}

/** Aplica los efectos de una opción sobre la partida. */
export function aplicarEfectos(partida, efectos) {
  const { usuario, economia, entrenador, mundo } = partida;
  const indice = economia.indice;
  if (efectos.plata) asentar(economia, efectos.plata > 0 ? 'ingreso' : 'gasto', 'eventoDeVida', Math.abs(efectos.plata) * indice);
  if (efectos.ayudaDeLaFamilia) economia.familia.ayudaDisponible = Math.max(0, economia.familia.ayudaDisponible - efectos.ayudaDeLaFamilia * indice);
  if (efectos.estres) usuario.estado.estres = Math.min(100, Math.max(0, usuario.estado.estres + efectos.estres));
  if (efectos.relacionProfe) cambiarRelacion(usuario, efectos.relacionProfe);
  if (efectos.reputacion) sumarLogro(usuario, efectos.reputacion.ambito, efectos.reputacion.bono, 1);
  if (efectos.vida) estudiarYTrabajar(partida, efectos.vida);
  if (efectos.prestigio && entrenador) sumarPrestigio(entrenador, efectos.prestigio);
  if (efectos.capacitacion && entrenador) entrenador.formacion.capacitaciones += efectos.capacitacion;
  if (efectos.marca) partida.eventos.marcas[efectos.marca] = { anio: mundo.anio };
  if (efectos.quitarMarca) delete partida.eventos.marcas[efectos.quitarMarca];
  if (efectos.lesion) {
    const lesion = generarLesion(usuario, partida.azar);
    lesion.gravedad = efectos.lesion;
    lesion.semanasRestantes = partida.azar.entero(...GRAVEDADES_LESION[efectos.lesion].semanas);
    aplicarLesion(usuario, lesion, partida.azar);
  }
  if (entrenador && (efectos.estresAlumnos || efectos.relacionAlumnos)) {
    for (const a of alumnosDelEntrenador(mundo, entrenador)) {
      if (efectos.estresAlumnos) a.estado.estres = limitar(a.estado.estres + efectos.estresAlumnos);
      if (efectos.relacionAlumnos) cambiarRelacion(a, efectos.relacionAlumnos);
    }
  }
  if (efectos.relacionPrincipal) moverPorUnaSituacion(partida, efectos.relacionPrincipal);
  if (efectos.aprobacion && entrenador?.tecnico) entrenador.tecnico.aprobacion = limitar(entrenador.tecnico.aprobacion + efectos.aprobacion, 0, 100);
  if (efectos.seguidores || efectos.faltaDeSponsor) aplicarEfectosDeRedes(partida, efectos);
  if (efectos.visibilidadDelClub) sumarVisibilidadDelClub(partida, efectos.visibilidadDelClub);
}

/** La opción que elegiría el decisor automático (para las pruebas): lo que más suma con pesos que dependen del estrés. */
export function opcionAutomatica(partida, evento) {
  const D = EVENTOS.decisor;
  const estresAlto = partida.usuario.estado.estres >= D.estresAltoDesde;
  const puntos = (o) => {
    const e = o.efectos;
    return (e.plata ?? 0) / D.plataDeReferencia * D.porPlata - (e.estres ?? 0) * (estresAlto ? D.porEstresAlto : D.porEstres) / 10
      + (e.relacionProfe ?? 0) * D.porRelacion / 5 + (e.reputacion?.bono ?? 0) * D.porReputacion + (e.prestigio ?? 0) * D.porPrestigio
      + (e.capacitacion ?? 0) * D.porCapacitacion - (e.lesion ? D.porLesion : 0) + (e.marca && !e.quitarMarca ? D.porMarca : 0) + (e.aprobacion ?? 0) * D.porAprobacion
      + ((e.relacionAlumnos ?? 0) + (e.relacionPrincipal ?? 0)) * D.porRelacion / 5 - (e.estresAlumnos ?? 0) * D.porEstres / 20 + (o.porDefecto ? 0.01 : 0) + (e.vida?.trabajo ? 0.5 : 0)
      + (e.seguidores ?? 0) * D.porSeguidores - (e.faltaDeSponsor ?? 0) * D.porFalta + (e.visibilidadDelClub ?? 0) * D.porVisibilidad;
  };
  return [...opcionesDisponibles(partida, DEFINICIONES.get(evento.id))].sort((a, b) => puntos(b) - puntos(a))[0].id;
}
