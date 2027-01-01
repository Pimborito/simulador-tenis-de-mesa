// Eventos de vida (v0.32): al final de cada semana del usuario (de jugador o de entrenador) puede pasar algo fuera de la cancha
// (data/eventosDeVida.js). El evento frena la simulación con `eventoDeVida { evento }`; se contesta con `responderEvento` y,
// si no se contesta, vale la opción por defecto al empezar la semana siguiente. Todo el estado está en `partida.eventos`
// (pendiente, historial y cuándo pasó cada uno), así que se guarda con la partida.
//
//   partida.eventos = { pendiente: { id, anio, semana } | null, ultimaSemana: n, ultimos: { [id]: anio }, marcas: { [marca]: { anio } },
//                       historial: [{ id, opcion, anio, edad, ignorado? }] }
//
// Las marcas (v0.38) son la memoria entre eventos: una opción puede dejar una marca (`marca`) o sacarla (`quitarMarca`) y otros
// eventos piden tenerla (`conMarca`), no tenerla (`sinMarca`) o que haya pasado cierto tiempo (`marcaDesde`; `marcaVieja` vale también sin la marca). Así lo que se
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
import { aplicarAlHogar, nombresDelHogar, semanaDelHogar } from './carrera/hogar.js';
import { llenar } from './textos.js';
import { faltaLugar } from './economia/bienes.js';
import { HOGAR } from '../data/hogar.js';

const DEFINICIONES = new Map([...EVENTOS.lista, ...EVENTOS.delHogar].map((e) => [e.id, e]));

/** El estado inicial de los eventos de una vida (lo que va en `partida.eventos`). */
export function crearEstadoDeEventos() {
  return { pendiente: null, ultimaSemana: -99, ultimos: {}, marcas: {}, historial: [] };
}

const semanaAbsoluta = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;

const relacionConSuPrincipal = (partida) => { const principal = principalDelAyudante(partida); return principal && seguimientoDelPrincipal(partida.entrenador, principal).relacion; };

/** Cada condición de `cuando`: si se cumple hoy con el valor que pide el evento. */
const CONDICIONES = {
  edadMin: ({ usuario }, edad) => usuario.edad >= edad,
  edadMax: ({ usuario }, edad) => usuario.edad <= edad,
  reputacionLocalMin: ({ usuario }, minimo) => reputacionEn(usuario, 'local') >= minimo,
  relacionProfeMin: ({ usuario }, minimo) => relacionActual(usuario) >= minimo,
  estresMin: ({ usuario }, minimo) => usuario.estado.estres >= minimo,
  prestigioMin: ({ entrenador }, minimo) => (entrenador?.prestigio ?? 0) >= minimo,
  saldoRealMax: ({ economia }, maximo) => economia.saldo / economia.indice <= maximo,
  ocupacion: ({ usuario }, cuales) => loQueHace(usuario).some((que) => cuales.includes(que)),
  clubPropio: ({ club }, si) => Boolean(club) === si,
  europa: ({ usuario }, si) => Boolean(usuario.residencia) === si,
  enSeleccion: ({ mundo, usuario }, si) => idsDeLaSeleccion(mundo, mundo.anio).has(usuario.id) === si,
  tecnico: ({ entrenador }, si) => Boolean(entrenador?.tecnico) === si,
  alumnosMin: ({ mundo, entrenador }, minimo) => Boolean(entrenador) && alumnosDelEntrenador(mundo, entrenador).length >= minimo,
  ayudante: (partida, si) => Boolean(principalDelAyudante(partida)) === si,
  relacionPrincipalMax: (partida, maximo) => (relacionConSuPrincipal(partida) ?? Infinity) <= maximo,
  sinLesion: ({ usuario }) => !usuario.estado.lesion,
  sinVacaciones: (partida) => !estaDeVacaciones(partida),
  seguidoresMin: ({ usuario }, minimo) => (usuario.seguidores ?? 0) >= minimo,
  conSponsor: ({ redes }, si) => Boolean(redes?.contratos.length) === si,
  conMarca: ({ eventos }, cuales) => cuales.every((m) => eventos.marcas[m]),
  sinMarca: ({ eventos }, cuales) => !cuales.some((m) => eventos.marcas[m]),
  marcaDesde: ({ eventos, mundo }, desde) => Object.entries(desde).every(([m, anios]) => eventos.marcas[m] && mundo.anio - eventos.marcas[m].anio >= anios),
  // Como marcaDesde, pero sin la marca también vale: solo frena mientras sea reciente.
  marcaVieja: ({ eventos, mundo }, desde) => Object.entries(desde).every(([m, anios]) => !eventos.marcas[m] || mundo.anio - eventos.marcas[m].anio >= anios),
};

/** La primera condición del evento que hoy no se cumple, sin contar que ya le haya pasado hace poco. @returns {{ que: string, valor: * }|null} */
export function condicionQueFalta(partida, evento) {
  const falta = Object.entries(evento.cuando ?? {}).find(([que, valor]) => !CONDICIONES[que](partida, valor));
  return falta ? { que: falta[0], valor: falta[1] } : null;
}

function fueHacePoco(partida, evento) {
  const ultimo = partida.eventos.ultimos[evento.id];
  return ultimo != null && partida.mundo.anio - ultimo < evento.enfriamiento;
}

/** Si el evento puede pasarle hoy a esta partida. */
export function cumpleLasCondiciones(partida, evento) {
  return evento.etapas.includes(partida.etapa) && !fueHacePoco(partida, evento) && !condicionQueFalta(partida, evento);
}

/** Si tiene algo para elegir: con una sola opción de las varias que trae, no se ofrece. */
export const sePuedeElegir = (partida, evento) => opcionesDisponibles(partida, evento).length >= Math.min(2, evento.opciones.length);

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
 * Al final de la semana: contesta lo pendiente con la opción por defecto; después pasa la semana en su casa y, si de ahí no sale nada, con cierta chance se sortea
 * un evento nuevo.
 * @param {number} [momentos] los momentos en familia que tuvo la semana (ver engine/carrera/hogar.js)
 * @returns {Array} frenos (a lo sumo `eventoDeVida`)
 */
export function avanzarEventos(partida, momentos = 0) {
  const { eventos, azar, mundo } = partida;
  if (eventos.pendiente) resolverPendiente(partida, null);
  const deCasa = semanaDelHogar(partida, momentos, (id) => !fueHacePoco(partida, DEFINICIONES.get(id)));
  if (deCasa) return [dejarPendiente(partida, DEFINICIONES.get(deCasa))];
  if (semanaAbsoluta(mundo) - eventos.ultimaSemana < EVENTOS.semanasDeEnfriamientoGlobal) return [];
  if (azar.siguiente() >= EVENTOS.chanceSemanal) return [];
  const candidatos = EVENTOS.lista.filter((e) => cumpleLasCondiciones(partida, e) && sePuedeElegir(partida, e));
  if (!candidatos.length) return [];
  let punto = azar.siguiente() * candidatos.reduce((s, e) => s + e.peso, 0);
  const elegido = candidatos.find((e) => (punto -= e.peso) < 0) ?? candidatos.at(-1);
  return [dejarPendiente(partida, elegido)];
}

/** Le pasa ese evento: queda esperando respuesta. @returns {object} el freno */
export function dejarPendiente(partida, evento) {
  const { eventos, mundo } = partida;
  eventos.pendiente = { id: evento.id, anio: mundo.anio, semana: mundo.semana };
  eventos.ultimaSemana = semanaAbsoluta(mundo);
  eventos.ultimos[evento.id] = mundo.anio;
  return { tipo: 'eventoDeVida', evento: describir(partida, evento) };
}

/** El evento como lo ve el jugador: título, texto y las opciones que puede elegir. */
export function describir(partida, evento) {
  const nombres = { ...nombresDelHogar(partida), lugar: faltaLugar(partida, 1) ? HOGAR.textos.sinLugar : '' };
  return {
    id: evento.id, titulo: llenar(evento.titulo, nombres), texto: llenar(evento.texto, nombres),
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
  if (efectos.hogar) aplicarAlHogar(partida, efectos.hogar);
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
      + (e.capacitacion ?? 0) * D.porCapacitacion - (e.lesion ? D.porLesion : 0) + (e.marca && !e.quitarMarca ? D.porMarca : 0) + (['buscarHijo', 'tiempoParaLaPareja', 'tiempoParaElHijo'].includes(e.hogar) ? D.porMarca : 0) + (e.aprobacion ?? 0) * D.porAprobacion
      + ((e.relacionAlumnos ?? 0) + (e.relacionPrincipal ?? 0)) * D.porRelacion / 5 - (e.estresAlumnos ?? 0) * D.porEstres / 20 + (o.porDefecto ? 0.01 : 0) + (e.vida?.trabajo ? 0.5 : 0)
      + (e.seguidores ?? 0) * D.porSeguidores - (e.faltaDeSponsor ?? 0) * D.porFalta + (e.visibilidadDelClub ?? 0) * D.porVisibilidad;
  };
  return [...opcionesDisponibles(partida, DEFINICIONES.get(evento.id))].sort((a, b) => puntos(b) - puntos(a))[0].id;
}
