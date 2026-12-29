// La semana del entrenador (v0.26): lo que decide (el plan del grupo y de cada alumno, qué pedidos acepta, las charlas, los videos,
// el scouting, un módulo de curso) y después el mundo avanza sin él como jugador. Cada acción gasta del tiempo libre de la
// El técnico de la Selección arma sus convocatorias antes que el resto de las acciones (v0.41.1).
// semana (accionesDelEntrenador de equipoPropio.js). Los alumnos entrenan con su profe, que es el usuario (ver profeDelUsuario.js).
//
// Decisiones (todas opcionales):
//   plan: { grupo: [ejercicios] | null, porAlumno: { id: [ejercicios] } }   las sesiones del club (hasta 3 ejercicios)
//   planes: { id: { inicial, siPierde } } y planGeneral: { inicial, siPierde }   el plan del time-out (PLANES_TACTICOS o 'auto')
//   aceptarPedidos: [ids de alumnos] | 'todos'
//   charlas: [ids], psicologo: [ids], kinesiologia: [ids], videos: [ids], scouting: [ids de chicos]
//   publicar: cuántas veces publica en sus redes (v0.41; una acción cada vez, hasta REDES.publicar.maximoPorSemana)
//   presencia: [claves de evento] | 'importantes' | 'todas'   (los que queden en provincias distintas no se combinan) a qué competencias de sus alumnos va (v0.45; opcionesDePresencia); sin decidir está en todas gratis
//   decidirEnVivo: (paso, { alumno, rival, lado }) => { timeOut } | { coucheo } | nada   lo que hace desde el banco en los importantes (sin esto no sigue en vivo)
//   curso: true (el módulo de esta semana), capacitacion: true o el tema (un atributo)
//   pasantia: [tema, tema] se va afuera varias semanas (v0.164; ver pasantia.js)
//   reventa: true (vender material), organizarTmt: true (un TMT propio, solo el principal), prestamo: { origen, monto }
//   reclutar: [ids]    (principal)
//   vacaciones: true   la semana entera sin trabajar, una vez por año (v0.100; ver nivelDeVida.js)
//   giras: [{ alumnoId, torneoId }], beca: id de alumno   lo que le paga a un alumno: un torneo de afuera o una temporada en Mirandela (v0.98; ver becas.js)
//   tecnico: { convocatoria: { clave: [ids] }, alineacion: { clave: [ids] }, anotar: { id del torneo: [ids] }, mirar: [ids], dejar: true }   quien dirige una categoría
//     de la Selección (v0.34; ver engine/entrenador/seleccionTecnica.js)
//   club: decisiones del dueño de un club propio (ver engine/club/decisiones.js)
//
// Lo que no se decide cada semana pero le lleva tiempo: la facultad y su otro trabajo (v0.117.0; ver engine/carrera/estudioYTrabajo.js).
//
// Frenos: seRecibio (v0.117), talentoDeLaEscuelita, escuelitaSinClases y escuelitaCierra (v0.102), estresAlto y bienesVendidos (v0.100), equipoSeVa (v0.99), becas (v0.98), seleccionProxima, seleccionTorneo, seleccionAviso, seleccionDespido y ofertaSeleccion (v0.34), eventoDeVida y metaCumplida (v0.32), retiroDisponible y retiroForzado (v0.31), pedidoDeAlumno, alumnoSeVa, alumnoLesionado, alumnoEstresado, cursoDisponible, cursoCompleto, ofertaEntrenador,
// finDeAnio, sinClub, y los de la economía (sinPlata, ayudaDeLaFamilia, semanaDeAjuste, deuda; ver engine/economia/) y los de las redes
// (v0.41: momentoViral, ofertaSponsor, sponsorIncumplido, sponsorRescindido, sponsorVencido y communityManagerSeVa; los de los auspicios del club llevan titular: 'club').

import { llenar } from '../textos.js';
import { costoDeLaPasantia, temasDeLaPasantia, motivoDeNoPasantia, empezarPasantia, cerrarSemanaDePasantia } from './pasantia.js';
import { ATRIBUTOS_DE_ENTRENADOR, CAPACITACION_CON_TEMA, PASANTIA } from '../../data/atributosDeEntrenador.js';
import { trabaja } from './equipoPropio.js';
import { ROLES, ALUMNOS, ACCIONES, CURSOS, PRESENCIA } from '../../data/entrenador.js';
import { competenciasElegidas, costoDeViaje, prepararPresencia, seCombinan } from './presencia.js';
import { RELACION_PROFE } from '../../data/carrera.js';
import { avanzarSemanaMundo, eventosDeLaSemana } from '../mundo.js';
import { observarEntrenamientoDeAlumnos } from './entrenamientoDeAlumnos.js';
import { torneosDeLosAlumnos } from './torneosDeAlumnos.js';
import { quitarOfertasDeClubesCerrados } from '../vidaDeClubes.js';
import { RETIRO } from '../../data/retiro.js';
import { avanzarEventos } from '../eventos.js';
import { revisarMetas } from '../metas.js';
import { retirarseDeEntrenador } from '../carrera/retiro.js';
import { aplicarActividad } from '../estado.js';
import { aplicarAnalisisVideo } from '../semana.js';
import { multiplicadorDeVideos } from '../club/local.js';
import { desgastarLocal } from '../club/desgaste.js';
import { cambiarRelacion } from '../carrera/profe.js';
import { puedeAnotarseAlModulo, registrarModulo, aporteDeLaFormacion, moduloDelEvento } from './cursos.js';
import { alumnosDelEntrenador, alumnoDeNuevo, profeDelEntrenador, sincronizarProfe, asignarAlumnosAlAyudante } from './profeDelUsuario.js';
import { semanaDeEstudioDelEntrenador, formasDeTrabajarMas } from '../carrera/estudioYTrabajo.js';
import { cumpleElPlan } from './timeout.js';
import { consejosDelPrincipal, contarConsejosDelPrincipal } from './consejosDelPrincipal.js';
import { cerrarSemanaConElPrincipal } from './relacionConElPrincipal.js';
import { competenciasParaAcompanar } from './miradaDeAlumnos.js';
import { anotarLaMejora } from './loQueMejoraron.js';
import { aprenderDeLaSemana, atributoDelEntrenador, efectoDelAtributo, conSuTrato } from './atributosDelEntrenador.js';
import { candidatosDeLaSemana, observar, reclutar } from './scouting.js';
import { accionesDelEntrenador, factorDeSusVideos, losDeMasDelVideo, planQueSumaElAnalista, cuidarALosAlumnos } from './equipoPropio.js';
import { costoDeUnViaje, cerrarSemanaDeEstres, motivoDeNoVacaciones, costoDeLasVacaciones, tomarseVacaciones } from './nivelDeVida.js';
import { prepararBecas, cerrarBecas } from './becas.js';
import { registrarSemanaDeAlumnos, revisarFormados } from './prestigio.js';
import { anotarHastaDonde } from '../carrera/hastaDonde.js';
import { ofertasDePrincipal } from './ofertas.js';
import {
  aplicarDecisionesDelTecnico, contextoDelTecnico, evaluarTorneos, evaluarCircuito, proximosDeLaSeleccion, ofertaDeSeleccion,
} from './seleccionTecnica.js';
import { ventasDeMaterial, organizarTmt, costoFijoDelTmt } from './negocios.js';
import { ENTRENADOR, PRECIOS } from '../../data/economia.js';
import { REDES } from '../../data/redes.js';
import { crearPresupuesto, precio } from '../economia/cuenta.js';
import { costoDelModulo } from '../economia/costos.js';
import { pedirPrestamo } from '../economia/prestamos.js';
import { liquidarSemana } from '../economia/semanaDelEntrenador.js';
import { aplicarDecisionesDelClub } from '../club/decisiones.js';
import { sesionesDelKinesiologo } from '../club/personal.js';
import { KINESIOLOGIA } from '../../data/lesiones.js';
import { sesionDeKinesiologia } from '../lesiones.js';
import { sociosDelClub } from '../club/lugar.js';
import { moverSocios, prepararEntrada } from '../club/socios.js';

/** Las acciones con las que un ayudante se ocupa de sus alumnos: las mira el principal. */
const POR_SUS_ALUMNOS = new Set(['charla', 'psicologo', 'kinesiologia', 'video']);
const PLAN_POR_DEFECTO = { inicial: 'auto', siPierde: 'auto' };

/**
 * Juega una semana del entrenador.
 * @returns {{ acciones, avisos, mundo, titulos, frenos, alumnos }}
 */
export function jugarSemanaEntrenador(partida, decisiones = {}) {
  const { mundo, azar, entrenador, usuario } = partida;
  const anio = mundo.anio;
  const semanaJugada = { anio, semana: mundo.semana };
  if (decisiones.prestamo) partida.ultimoPrestamo = pedirPrestamo(partida.economia, decisiones.prestamo.origen, decisiones.prestamo.monto, usuario.edad);
  const caja = crearPresupuesto(partida.economia);
  const bloqueos = [];
  const frenos = [];
  const avisos = [];
  const rol = entrenador.rol ? ROLES[entrenador.rol] : null;
  const presupuesto = { libre: rol ? accionesDelEntrenador(partida) : ROLES.ayudante.accionesPorSemana, usadas: 0 };
  const hacer = (costo, motivo) => {
    if (presupuesto.usadas + costo > presupuesto.libre) { avisos.push(`Sin tiempo para ${motivo}`); return false; }
    presupuesto.usadas += costo;
    return true;
  };

  const efectivas = []; // lo que pidió y qué pasó con cada acción: `hecha`, `sinTiempo`, `sinPlata`, `sinEdad` o `noDisponible` (v0.68.0)
  const anotar = (tipo, alumnoId, estado, motivo = null) => efectivas.push({ tipo, alumnoId, estado, ...(motivo ? { motivo } : {}) });
  const pagable = (monto, concepto) => caja.pedir(monto) || !bloqueos.push({ concepto, monto });

  // Vacaciones (v0.100): toda la semana sin trabajar.
  let pagoDeLaPasantia = 0;
  const vacaciones = Boolean(decisiones.vacaciones) && seVaDeVacaciones(partida, { pagable, anotar });
  if (vacaciones) presupuesto.usadas = presupuesto.libre;

  // La pasantía (v0.164): mientras está afuera no trabaja, no estudia ni acompaña, y sus alumnos entrenan con un suplente.
  if (!vacaciones && decisiones.pasantia) seVaDePasantia(partida, decisiones.pasantia, { pagable, anotar, avisos, acciones: (a) => (pagoDeLaPasantia = a) });
  const afuera = Boolean(entrenador.pasantia);
  if (afuera) { presupuesto.usadas = presupuesto.libre; sincronizarProfe(mundo, entrenador); }
  const libre = !vacaciones && !afuera; // en su semana de siempre

  // La facultad y su otro trabajo (v0.117.0) van primero: son de todas las semanas.
  const deEstudio = !libre ? { recibido: null, ganado: 0 } : semanaDeEstudioDelEntrenador(usuario, entrenador.rol, { hacer, anotar });
  if (deEstudio.recibido) frenos.push({ tipo: 'seRecibio', carrera: deEstudio.recibido, opciones: formasDeTrabajarMas(partida) });

  const deClub = aplicarDecisionesDelClub(partida, decisiones.club, hacer);
  avisos.push(...deClub.avisos);

  // Técnico de la Selección: convocatorias, alineaciones y a quién va a mirar (cada viaje se paga como el del scouting).
  // Va antes que todo lo demás del tiempo de la semana: lo que le debe a la federación no se queda sin acciones (v0.41.1).
  const pagarViaje = () => pagable(costoDeUnViaje(partida), 'viajesDeScouting');
  const deSeleccion = aplicarDecisionesDelTecnico(partida, decisiones.tecnico, { hacer, pagarViaje, avisos });

  const profe = profeDelEntrenador(mundo, entrenador);
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const delPrincipal = consejosDelPrincipal(partida); // lo que le aconseja si es ayudante, con el estado de antes de la semana (v0.83)
  aplicarPlanes(entrenador, profe, alumnos, afuera ? {} : decisiones);

  // Curso o capacitación del fin de semana: ocupa lo que quede del tiempo.
  const hechoDeCurso = libre && (decisiones.curso || decisiones.capacitacion) ? haceElCurso(partida, decisiones, frenos, avisos, caja, bloqueos) : null;
  if (hechoDeCurso) presupuesto.usadas = presupuesto.libre;

  // Presencia en las competencias de los alumnos (v0.45): sin decisión está en todas sin costo; si decide, cada una cuesta la acción y el viaje.
  const { presentes, gasto: gastoDePresencia } = decideLaPresencia(partida, !libre ? [] : decisiones.presencia, alumnos, { hacer, pagable, avisos });

  const acciones = { club: deClub, charlas: 0, psicologo: 0, kinesiologia: 0, kinesiologoDelClub: 0, publicadas: 0, videos: 0, scouting: [], reclutados: [], reventa: false, tmt: null, vacaciones, pasantia: pagoDeLaPasantia, curso: hechoDeCurso, seleccion: deSeleccion, ganadoConSuTitulo: deEstudio.ganado };
  const deAlumno = (id) => alumnos.find((a) => a.id === id);
  for (const id of decisiones.charlas ?? []) {
    const a = deAlumno(id);
    if (!a) { anotar('charla', id, 'noDisponible'); continue; }
    if (!hacer(ACCIONES.charla.costo, 'una charla')) { anotar('charla', id, 'sinTiempo'); continue; }
    anotar('charla', id, 'hecha');
    aplicarActividad(a, 'charlaProfe');
    cambiarRelacion(a, conSuTrato(entrenador, ALUMNOS.relacion.porCharla));
    acciones.charlas += 1;
  }
  for (const id of decisiones.psicologo ?? []) {
    const a = deAlumno(id);
    if (!a) { anotar('psicologo', id, 'noDisponible'); continue; }
    if (!pagable(precio(partida.economia, ENTRENADOR.psicologoDeAlumno), 'psicologoDeAlumnos')) { anotar('psicologo', id, 'sinPlata'); continue; }
    if (!hacer(ACCIONES.psicologo.costo, 'derivar al psicólogo')) { anotar('psicologo', id, 'sinTiempo'); continue; }
    anotar('psicologo', id, 'hecha');
    aplicarActividad(a, 'psicologo');
    acciones.psicologo += 1;
  }
  for (const id of decisiones.kinesiologia ?? []) {
    const a = deAlumno(id);
    if (!a) { anotar('kinesiologia', id, 'noDisponible'); continue; }
    if (a.edad < KINESIOLOGIA.edadMinima) { anotar('kinesiologia', id, 'sinEdad'); continue; }
    if (!pagable(precio(partida.economia, ENTRENADOR.kinesiologiaDeAlumno), 'kinesiologiaDeAlumnos')) { anotar('kinesiologia', id, 'sinPlata'); continue; }
    if (!hacer(ACCIONES.kinesiologia.costo, 'derivar al kinesiólogo')) { anotar('kinesiologia', id, 'sinTiempo'); continue; }
    anotar('kinesiologia', id, 'hecha');
    aplicarActividad(a, 'kinesiologia');
    sesionDeKinesiologia(a);
    acciones.kinesiologia += 1;
  }
  acciones.kinesiologoDelClub = sesionesDelKinesiologo(partida);
  // Publicar en sus redes (v0.41): cumple lo que piden los sponsors y amplía el alcance; va antes de los videos y del scouting.
  for (let i = 0; i < Math.min(decisiones.publicar ?? 0, REDES.publicar.maximoPorSemana); i++) {
    if (!hacer(ACCIONES.publicar.costo, 'publicar en sus redes')) { anotar('publicar', null, 'sinTiempo'); break; }
    anotar('publicar', null, 'hecha');
    acciones.publicadas += 1;
  }
  const clubPropio = partida.club ? mundo.clubes.find((c) => c.id === partida.club.clubId) : null;
  // La sala de video del club propio (v0.72) y su analista (v0.99) hacen que rinda más; con el analista, además, le llega a otros.
  const multiplicador = (clubPropio ? multiplicadorDeVideos(clubPropio) : 1) * factorDeSusVideos(entrenador);
  const conVideo = new Set(decisiones.videos ?? []);
  const pasarElVideo = (a) => { conVideo.add(a.id); aplicarAnalisisVideo(a, { conProfe: true, multiplicador }); };
  for (const id of decisiones.videos ?? []) {
    const a = deAlumno(id);
    if (!a) { anotar('video', id, 'noDisponible'); continue; }
    if (a.edad < 14) { anotar('video', id, 'sinEdad'); continue; }
    if (!hacer(ACCIONES.video.costo, 'analizar un video')) { anotar('video', id, 'sinTiempo'); continue; }
    anotar('video', id, 'hecha');
    pasarElVideo(a);
    cambiarRelacion(a, conSuTrato(entrenador, ALUMNOS.relacion.porVideo));
    losDeMasDelVideo(entrenador, alumnos, conVideo).forEach(pasarElVideo);
    acciones.videos += 1;
  }
  const candidatos = new Map(candidatosDeLaSemana(mundo, entrenador).map((j) => [j.id, j]));
  for (const id of decisiones.scouting ?? []) {
    const j = candidatos.get(id);
    if (!j) { anotar('scouting', id, 'noDisponible'); continue; }
    if (!pagable(costoDeUnViaje(partida), 'viajesDeScouting')) { anotar('scouting', id, 'sinPlata'); continue; }
    if (!hacer(ACCIONES.scouting.costo, 'ir a ver a un chico')) { anotar('scouting', id, 'sinTiempo'); continue; }
    anotar('scouting', id, 'hecha');
    observar(entrenador, j, azar);
    acciones.scouting.push(id);
  }
  for (const id of decisiones.reclutar ?? []) {
    const j = mundo.jugadores.find((x) => x.id === id);
    if (!j) { anotar('reclutar', id, 'noDisponible'); continue; }
    const r = reclutar(mundo, azar, entrenador, j);
    if (r.ok) { acciones.reclutados.push(id); anotar('reclutar', id, 'hecha'); } else { avisos.push(`${j.nombre}: ${r.motivo}`); anotar('reclutar', id, 'noDisponible', r.motivo); }
  }

  // Las giras y la beca que les paga a sus alumnos (v0.98): el becado ya entrena esta semana en Mirandela.
  const deBecas = prepararBecas(partida, decisiones, alumnos, { hacer, pagable, anotar });

  // Negocios: vender material y, si es principal, un TMT propio (el fin de semana, sin curso).
  if (decisiones.reventa) {
    if (hacer(ENTRENADOR.reventa.acciones, 'vender material')) { acciones.reventa = true; anotar('reventa', null, 'hecha'); } else anotar('reventa', null, 'sinTiempo');
  }
  if (decisiones.organizarTmt) {
    if (hechoDeCurso) anotar('tmt', null, 'sinTiempo', 'El curso ocupa el fin de semana');
    else if (!caja.pedir(costoFijoDelTmt(partida))) anotar('tmt', null, 'sinPlata');
    else if (!hacer(ENTRENADOR.tmtPropio.acciones, 'organizar un TMT')) anotar('tmt', null, 'sinTiempo');
    else {
      acciones.tmt = organizarTmt(partida, alumnos);
      if (acciones.tmt.ok) anotar('tmt', null, 'hecha'); else { avisos.push(acciones.tmt.motivo); anotar('tmt', null, 'noDisponible', acciones.tmt.motivo); }
    }
  }

  // Lo que el principal del club ve de su ayudante: los resultados se saben cuando avanza el mundo (v0.140).
  const antePrincipal = delPrincipal.principal && {
    consejos: contarConsejosDelPrincipal(partida, delPrincipal.principal, delPrincipal.consejos, { efectivas, presentes, profe }),
    atendio: !libre || Boolean(hechoDeCurso) || Boolean(decisiones.plan) || Boolean(profe?.pedidosAceptados.length) || Boolean(presentes?.size) || efectivas.some((e) => e.estado === 'hecha' && POR_SUS_ALUMNOS.has(e.tipo)),
    acompano: Boolean(presentes?.size),
    dejoSolos: libre && !hechoDeCurso && Boolean(presentes) && !competenciasElegidas(mundo, decisiones.presencia).length && competenciasParaAcompanar(mundo, alumnos).length > 0,
    curso: hechoDeCurso?.tipo === 'capacitacion' ? 'capacitacion' : hechoDeCurso?.completoNivel ? 'curso' : null,
  };

  cuidarALosAlumnos(entrenador, alumnos); // su preparador físico (v0.99)

  prepararEntrada(partida); // cuántos llegan solos a su club propio (v0.103)

  // El mundo avanza (el usuario ya no es jugador).
  const idsAntes = new Set(alumnosDelEntrenador(mundo, entrenador).map((a) => a.id));
  const presencia = prepararPresencia(alumnos, presentes, { azar, decidirEnVivo: decisiones.decidirEnVivo ?? null });
  const observador = observarEntrenamientoDeAlumnos(idsAntes);
  const r = avanzarSemanaMundo(mundo, azar, { tecnico: contextoDelTecnico(entrenador, anio), enviados: deBecas.giras, alAbrirEvento: presencia.alAbrirEvento, jugarPartidoDe: presencia.jugarPartidoDe, alEntrenarUnJugador: observador.alEntrenar });
  presencia.cerrar();
  acciones.presencia = { eventos: [...(presentes ?? [])], gasto: gastoDePresencia, enVivo: presencia.enVivo };
  if (r.vidaDeClubes) quitarOfertasDeClubesCerrados(partida.ofertasPendientes, r.vidaDeClubes.cerraron);

  // Lo que pasó con los alumnos y con él.
  const delMundo = alumnosDelEntrenador(mundo, entrenador);
  const { titulos, podios } = registrarSemanaDeAlumnos(entrenador, delMundo, r);
  const torneos = { ...semanaJugada, porAlumno: torneosDeLosAlumnos(r, alumnos, semanaJugada), titulos };
  const { gastoDeGiras, frenos: frenosDeBecas } = cerrarBecas(partida, deBecas, r.internacional, semanaJugada);
  frenos.push(...frenosDeBecas);
  acciones.becas = { giras: gastoDeGiras, beca: deBecas.gastoDeLaBeca };
  if (rol) {
    entrenador.semanasEnElRol += 1;
    entrenador.practica += rol.practicaPorSemana;
    const aprendidos = afuera ? cerrarSemanaDePasantia(entrenador) : null;
    if (aprendidos) avisos.push(llenar(PASANTIA.textos.volvio, { temas: aprendidos.map((t) => ATRIBUTOS_DE_ENTRENADOR[t].nombre).join(' y ') }));
    sincronizarProfe(mundo, entrenador);
  }
  novedadesDeAlumnos(partida, idsAntes, delMundo, r, frenos);
  anotarLaMejora(entrenador, delMundo);
  if (antePrincipal) cerrarSemanaConElPrincipal(partida, delPrincipal.principal, { ...antePrincipal, alumnos: delMundo, titulos, podios });
  if (rol && libre) {
    aprenderDeLaSemana(entrenador, {
      alumnos: delMundo, plan: profe?.plan, efectivas, seleccion: deSeleccion, presencias: presentes ? presentes.size : Number(Object.keys(torneos.porAlumno).length > 0),
      coucheos: presencia.enVivo.reduce((s, p) => s + p.timeOuts + p.coucheos, 0), siguioAlPrincipal: antePrincipal?.consejos.consejosSeguidos > 0,
      pedidosAceptados: delMundo.some((a) => a.pedidoAlProfe?.aceptado), relacionConElPrincipal: entrenador.principal?.relacion,
      club: Boolean(partida.club), escuelita: Boolean(entrenador.escuelita), centro: Boolean(clubPropio?.altoRendimiento), tmt: Boolean(acciones.tmt?.ok),
      preparador: trabaja(entrenador, 'preparador'), analista: trabaja(entrenador, 'analista'), capacitacion: hechoDeCurso?.tema,
    });
    sincronizarProfe(mundo, entrenador);
  }
  if (entrenador.rol === 'ayudante') asignarAlumnosAlAyudante(mundo, azar, entrenador);
  if (!rol) frenos.push({ tipo: 'sinClub' });

  // Lo que pasó con su categoría de la Selección y lo que viene la semana que sigue.
  frenos.push(...evaluarTorneos(partida, r.continentales), ...evaluarCircuito(partida, r.internacional));
  const proximos = proximosDeLaSeleccion(partida);
  if (proximos.convocatoria || proximos.selectivo || proximos.torneos.length || proximos.circuito.length) frenos.push({ tipo: 'seleccionProxima', categoria: entrenador.tecnico.categoria, ...proximos });

  // Con club propio, los socios se mueven cuando abre el libro de pases.
  const sociosQueSeMovieron = partida.club && r.libroDePases ? moverSocios(partida) : null;
  if (sociosQueSeMovieron) acciones.socios = sociosQueSeMovieron;

  // Ofertas de principal cuando abre el libro de pases (el dueño de un club no recibe); el curso de la semana, si lo puede hacer.
  if (r.libroDePases && !partida.club) {
    const ofertas = ofertasDePrincipal(partida);
    if (ofertas.length) {
      partida.ofertasPendientes.entrenador = ofertas;
      frenos.push({ tipo: 'ofertaEntrenador', ofertas });
    }
  }
  // La federación también le ofrece una categoría de la Selección (al dueño de un club también).
  if (r.libroDePases) {
    const oferta = ofertaDeSeleccion(azar, entrenador);
    if (oferta) {
      partida.ofertasPendientes.seleccion = oferta;
      frenos.push({ tipo: 'ofertaSeleccion', ...oferta });
    }
  }
  if (!hechoDeCurso && !entrenador.pasantia) {
    for (const evento of eventosDeLaSemana(mundo)) {
      if (evento.tipo === 'capacitacion') frenos.push({ tipo: 'cursoDisponible', evento: evento.detalle, capacitacion: true });
      else if (puedeAnotarseAlModulo(entrenador.formacion, evento, { edad: usuario.edad, practica: entrenador.practica }).ok) frenos.push({ tipo: 'cursoDisponible', evento: evento.detalle });
    }
  }

  // Fin de año: cumple, los formados y el cierre.
  if (mundo.anio !== anio) {
    usuario.edad += 1;
    const formados = revisarFormados(entrenador, alumnosDelEntrenador(mundo, entrenador));
    frenos.push({ tipo: 'finDeAnio', anio, formados });
    frenos.push(...revisarMetas(partida));
  }
  // Retiro (v0.31): desde la edad voluntaria se avisa cada fin de año; desde la obligatoria, todas las semanas.
  const finDeAnio = mundo.anio !== anio;
  if ((finDeAnio && usuario.edad >= RETIRO.edadVoluntaria) || usuario.edad >= RETIRO.edadObligatoria) {
    frenos.push({ tipo: 'retiroDisponible', obligatorio: usuario.edad >= RETIRO.edadObligatoria });
  }
  if (partida.club) desgastarLocal(partida); // el local se gasta con la semana (v0.73)
  frenos.push(...liquidarSemana(partida, { acciones, curso: hechoDeCurso, ventas: acciones.reventa ? ventasDeMaterial(partida.economia, entrenador, partida.club ? sociosDelClub(mundo, partida.club.clubId) : delMundo, { propio: !!partida.club }) : 0, titulos, anioAntes: anio }));
  frenos.push(...cerrarSemanaDeEstres(partida, { usadas: presupuesto.usadas, libre: presupuesto.libre, torneos: presentes?.size ?? 0, clubEnApuros: frenos.some((f) => f.tipo === 'clubEnApuros'), vacaciones }));
  if (bloqueos.length) frenos.push({ tipo: 'sinPlata', bloqueos });
  // La plata lo obliga a dejar (v0.31): la vida termina con el club cerrado y la deuda en el legado.
  if (frenos.some((f) => f.tipo === 'quiebra')) {
    const salida = retirarseDeEntrenador(partida, { forzado: 'quiebra' });
    if (salida.ok) frenos.push({ tipo: 'retiroForzado', motivo: 'quiebra' });
  }
  if (partida.etapa === 'entrenador') frenos.push(...avanzarEventos(partida));
  anotarHastaDonde(partida);
  // Qué se hizo de lo que pidió (v0.68.0): cada acción con su estado y el tiempo que tenía; se sobreescribe cada semana. Es lo ya decidido: no gasta azar.
  partida.ultimaSemana = { anio: mundo.anio, semana: mundo.semana, frenos: frenos.map((f) => f.tipo), alumnos: { ...semanaJugada, porAlumno: observador.resumen() }, torneos, acciones: { ...semanaJugada, tiempo: { libre: presupuesto.libre, usadas: presupuesto.usadas }, efectivas } };
  return { acciones, avisos, mundo: r, titulos, frenos, alumnos: delMundo.length };
}

/** Se va de vacaciones si puede y le alcanza. */
function seVaDeVacaciones(partida, { pagable, anotar }) {
  const motivo = motivoDeNoVacaciones(partida);
  if (motivo) { anotar('vacaciones', null, 'noDisponible', motivo); return false; }
  if (!pagable(costoDeLasVacaciones(partida), 'vacaciones')) { anotar('vacaciones', null, 'sinPlata'); return false; }
  anotar('vacaciones', null, 'hecha');
  tomarseVacaciones(partida);
  return true;
}

/** Se va de pasantía si puede y le alcanza. */
function seVaDePasantia(partida, pedidos, { pagable, anotar, avisos, acciones }) {
  const temas = temasDeLaPasantia(pedidos);
  const motivo = motivoDeNoPasantia(partida) ?? (temas.length ? null : 'Falta elegir qué estudiar');
  if (motivo) { anotar('pasantia', null, 'noDisponible', motivo); return; }
  const costo = costoDeLaPasantia(partida);
  if (!pagable(costo, 'pasantia')) { anotar('pasantia', null, 'sinPlata'); return; }
  anotar('pasantia', null, 'hecha');
  empezarPasantia(partida, temas);
  acciones(costo);
  avisos.push(llenar(PASANTIA.textos.salio, { semanas: PASANTIA.semanas }));
}

/** Aplica el plan de sesiones, los pedidos aceptados y el plan del time-out de cada alumno. */
function aplicarPlanes(entrenador, profe, alumnos, decisiones) {
  if (profe) {
    if (decisiones.plan) profe.plan = { grupo: decisiones.plan.grupo ?? null, porAlumno: decisiones.plan.porAlumno ?? {} };
    const aceptados = decisiones.aceptarPedidos;
    profe.pedidosAceptados = aceptados === 'todos' ? alumnos.map((a) => a.id) : aceptados ?? [];
    if (entrenador.rol === 'ayudante') profe.plan.grupo = null; // el ayudante solo arma el plan de cada alumno
  }
  const lectura = atributoDelEntrenador(entrenador, 'lectura');
  const banco = efectoDelAtributo(entrenador, 'banco');
  const extra = aporteDeLaFormacion(entrenador.formacion).cumplePlan + planQueSumaElAnalista(entrenador);
  for (const a of alumnos) {
    const plan = decisiones.planes?.[a.id] ?? decisiones.planGeneral ?? a.planDelEntrenador ?? PLAN_POR_DEFECTO;
    const cumple = cumpleElPlan(a.relacionProfe ?? RELACION_PROFE.inicial, lectura, extra);
    a.planDelEntrenador = { inicial: plan.inicial ?? 'auto', siPierde: plan.siPierde ?? 'auto', lectura, cumple, cumpleEnElBanco: Math.min(ALUMNOS.cumplePlan.maximo, cumple * (1 + banco)) };
  }
}

/** A qué eventos va: devuelve el conjunto de claves (null = a todos sin costo, cuando no decidió). Cada uno cuesta una acción y el viaje. */
function decideLaPresencia(partida, decision, alumnos, { hacer, pagable, avisos }) {
  if (decision === undefined || decision === null) return { presentes: null, gasto: 0 };
  const elegidas = competenciasElegidas(partida.mundo, decision);
  const presentes = new Set();
  let gasto = 0;
  if (!alumnos.length) return { presentes, gasto };
  for (const o of elegidas) {
    const lejos = elegidas.find((otra) => presentes.has(otra.clave) && !seCombinan(o, otra));
    if (lejos) { avisos.push(`No pudo ir a ${o.nombre}: queda en otra provincia que ${lejos.nombre}`); continue; }
    const costo = costoDeViaje(partida, o);
    if (!hacer(PRESENCIA.acciones, `ir a ${o.nombre}`) || !pagable(costo, 'viajesDeCompetencia')) { avisos.push(`No pudo ir a ${o.nombre}`); continue; }
    presentes.add(o.clave);
    gasto += costo;
  }
  return { presentes, gasto };
}

/** Un módulo del curso o una capacitación del fin de semana (si le alcanza la plata). @returns {object|null} lo que hizo */
function haceElCurso(partida, decisiones, frenos, avisos, caja, bloqueos) {
  const { entrenador, usuario, mundo, economia } = partida;
  const evento = eventosDeLaSemana(mundo).find((e) => (decisiones.curso && e.tipo === 'cursoEntrenadores') || (decisiones.capacitacion && e.tipo === 'capacitacion'));
  if (!evento) { avisos.push('No hay curso esta semana'); return null; }
  if (evento.tipo === 'capacitacion') {
    const costo = precio(economia, PRECIOS.capacitacion);
    if (!caja.pedir(costo)) { bloqueos.push({ concepto: 'capacitacion', monto: costo }); return null; }
    if (entrenador.formacion.ultimaCapacitacion !== mundo.anio) { // la lectura de los cursos y los contactos, una vez por año
      entrenador.formacion.capacitaciones += 1;
      entrenador.formacion.ultimaCapacitacion = mundo.anio;
      entrenador.contactos.capacitaciones = (entrenador.contactos.capacitaciones ?? 0) + CURSOS.capacitacion.contactos;
    }
    return { tipo: 'capacitacion', tema: ATRIBUTOS_DE_ENTRENADOR[decisiones.capacitacion] ? decisiones.capacitacion : CAPACITACION_CON_TEMA.temaPorDefecto };
  }
  const puede = puedeAnotarseAlModulo(entrenador.formacion, evento, { edad: usuario.edad, practica: entrenador.practica });
  if (!puede.ok) { avisos.push(puede.motivo); return null; }
  const nivel = moduloDelEvento(evento).nivel;
  const costo = costoDelModulo(economia, nivel, entrenador.formacion);
  if (!caja.pedir(costo)) { bloqueos.push({ concepto: 'curso', monto: costo, detalle: evento.detalle }); return null; }
  const { completoNivel } = registrarModulo(entrenador.formacion, evento);
  if (completoNivel) frenos.push({ tipo: 'cursoCompleto', nivel });
  return { tipo: 'modulo', nivel, completoNivel };
}

/** Pedidos, lesiones, estrés y los que se fueron: relaciones y frenos. */
function novedadesDeAlumnos(partida, idsAntes, alumnos, semanaDelMundo, frenos) {
  const { mundo, entrenador } = partida;
  const ahora = new Set(alumnos.map((a) => a.id));
  const sinPedido = [];
  const nuevosPedidos = [];
  for (const a of alumnos) {
    a.alumnoDe = a.alumnoDe ?? alumnoDeNuevo(a);
    a.alumnoDe.semanas += 1;
    cambiarRelacion(a, (RELACION_PROFE.inicial - (a.relacionProfe ?? RELACION_PROFE.inicial)) * RELACION_PROFE.vueltaPorSemana);
    const p = a.pedidoAlProfe;
    if (p) {
      cambiarRelacion(a, conSuTrato(entrenador, p.aceptado ? ALUMNOS.relacion.porPedidoAceptado : ALUMNOS.relacion.porPedidoRechazado));
      if (!p.aceptado && p.rechazosSeguidos === 1) nuevosPedidos.push({ alumnoId: a.id, ejercicio: p.ejercicio });
    } else sinPedido.push(a.id);
    const estresado = a.estado.estres >= ALUMNOS.estresDeAlerta;
    if (estresado && !a.alertaEstres) frenos.push({ tipo: 'alumnoEstresado', alumnoId: a.id });
    a.alertaEstres = estresado;
    if (a.estado.lesion && !a.alertaLesion) frenos.push({ tipo: 'alumnoLesionado', alumnoId: a.id, lesion: a.estado.lesion });
    a.alertaLesion = Boolean(a.estado.lesion);
  }
  if (nuevosPedidos.length) frenos.push({ tipo: 'pedidoDeAlumno', pedidos: nuevosPedidos });
  const idos = [...idsAntes].filter((id) => !ahora.has(id));
  if (idos.length) {
    const pases = semanaDelMundo.libroDePases?.pases ?? [];
    for (const id of idos) {
      const j = mundo.jugadores.find((x) => x.id === id);
      if (j) { j.planDelEntrenador = null; j.alumnoDe = null; j.alertaEstres = false; j.alertaLesion = false; }
    }
    frenos.push({ tipo: 'alumnoSeVa', alumnos: idos.map((id) => ({ id, pase: pases.find((p) => p.id === id) ?? null, retirado: Boolean(mundo.jugadores.find((x) => x.id === id)?.retirado) })) });
  }
}
