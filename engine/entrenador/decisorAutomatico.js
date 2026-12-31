// Decisor automático del entrenador (v0.26): toma por el usuario las decisiones de la semana y contesta los frenos como lo haría un
// entrenador dedicado. Lo usa la prueba de vidas (pruebas/vidas.js) y sirve de sugerencia para las pantallas. No es parte
// de las reglas: cualquier decisión se puede tomar a mano.

import { PEDIDOS, SESION_DEL_PROFE } from '../../data/carrera.js';
import { CUPO_ARGENTINO } from '../../data/internacional/circuito.js';
import { eventosDeLaSemana, clubDe } from '../mundo.js';
import { decidirDesdeElBanco } from './presencia.js';
import { aceptarPropuesta, rechazarPropuestas } from './etapa.js';
import { alumnosDelEntrenador } from './profeDelUsuario.js';
import { candidatosDeLaSemana, informeDe, lugaresParaReclutar } from './scouting.js';
import { puedeAnotarseAlModulo } from './cursos.js';
import { convieneAflojar, costoDeLasVacaciones, motivoDeNoVacaciones } from './nivelDeVida.js';
import { gastosDeSuVida, comprarBien, loPrimeroQuePuedeComprar } from '../economia/bienes.js';
import { contratarEnSuEquipo, despedirDeSuEquipo, tieneEnSuEquipo, sueldoDe } from './equipoPropio.js';
import { motivoDeNoAbrir, abrirEscuelita, cambiarEscuelita, cerrarEscuelita, costoDeAbrir, costoSemanalDeLaEscuelita, motivoDeNoSumarlo, sumarTalento, DIAS_DE_ESCUELITA } from './escuelita.js';
import { PUESTOS_DEL_EQUIPO } from '../../data/equipoPropio.js';
import { motivoDeNoBecar, motivoDeNoIrDeGira, girasPosibles, costoDeLaBeca } from './becas.js';
import { TORNEOS_DE_AFUERA } from '../../data/torneosDeAfuera.js';
import { torneosParaAnotarse } from '../internacional/mundoExterior.js';
import { tiempoDeLaSemana } from './tiempoDeLaSemana.js';
import { nivelGeneral } from '../jugador.js';
import { cuentaDelClub, gastosFijosDelClub, noCubreHaceRato } from '../club/caja.js';
import {
  TIPOS_DE_ENTRENADOR, abrirElCentro, anotarEnLaClinica, cambiarEntrenador, centroDe, cerrarElCentro, costoSemanalDelCentro, interesadosEnLaClinica, motivoDeNoAbrirElCentro,
  motivoDeNoEntrar, quienPagaElCentro, sacarDelCentro, sueldoDelEntrenador, sumarAlCentro,
} from '../club/altoRendimiento.js';
import { ALTO_RENDIMIENTO } from '../../data/altoRendimiento.js';
import { decisionesDelClub, responderFrenosDelClub } from '../club/decisorAutomatico.js';
import { publicacionesDeLaSemana, responderSponsors } from '../redes/decisor.js';
import { atributoDelEntrenador, topeDelAtributo, elegirTipo, tipoNatural } from './atributosDelEntrenador.js';
import { ATRIBUTOS_DE_ENTRENADOR } from '../../data/atributosDeEntrenador.js';
import { PRECIOS } from '../../data/economia.js';
import { RETIRO } from '../../data/retiro.js';
import { KINESIOLOGIA } from '../../data/lesiones.js';
import { estadoDelRetiro, retirarseDeEntrenador } from '../carrera/retiro.js';
import { precioDeVenta } from '../club/fundar.js';
import { sociosDelClub } from '../club/lugar.js';
import { precio } from '../economia/cuenta.js';
import { SELECTIVOS } from '../../data/internacional/seleccion.js';
import {
  aceptarSeleccion, rechazarSeleccion, categoriasQuePuedeDirigir, candidatosDeLaSeleccion, integrantesDeSuSeleccion,
  proximosDeLaSeleccion, clavesDelTecnico, fichaDelJugador,
} from './seleccionTecnica.js';
import { HOGAR } from '../../data/hogar.js';

// Cómo trabaja: desde qué estrés conversa o deriva, de ayudante hasta qué relación con un alumno conversa todas las semanas (la miran los clubes), cuántos videos mira por semana, cuándo recluta (potencial mínimo y
// observaciones), a quién beca y con cuánta plata guardada (tantas veces lo que cuesta), con cuántas semanas de sueldos guardadas suma o saca gente de su equipo, con cuántas semanas de todo lo que paga guardadas compra una casa o un auto, desde qué estrés se va de vacaciones, cuántas acciones se deja libres cuando le conviene aflojar y qué saca para eso, en orden, con cuántas semanas pagas abre, agranda o cierra la escuelita, cuándo abre el centro de alto rendimiento, qué estudia (sus atributos más flojos, con plata guardada: tantas veces lo que cuesta) y cuántos cursos hace (nivel 2 desde cierta práctica).
const PERFIL = { kinesiologiasPorSemana: 2, charlaDesdeEstres: 60, charlaHastaRelacion: 80, psicologoDesdeEstres: 80, videosPorSemana: 2, potencialParaReclutar: 66, observacionesParaReclutar: 3, nivelParaBecar: 45, vecesElCosto: { beca: 3, gira: 4, capacitacion: 4 }, semanasDeSueldo: { contratar: 104, despedir: 6 }, semanasGuardadasParaElClub: 52, semanasDeGastosAlComprar: 26, vacacionesDesdeEstres: 60, accionesLibresAlAflojar: 2, loQueSacaAlAflojar: ['videos', 'scouting', 'organizarTmt', 'charlas'], semanasDeEscuelita: { abrir: 104, cerrar: 6 }, centro: { semanasGuardadas: 13, margen: 1.15, semanasParaRevisar: 26, porAnioQueLeFalta: 3 } };

/** Una lesión media o grave, o la vuelta de una (las leves se curan solas rápido), y plata para pagarla. */
const necesitaKinesiologia = (a) => (a.estado.lesion ? a.estado.lesion.gravedad !== 'leve' : (a.estado.volviendo?.semanasRestantes ?? 0) >= 2) && a.edad >= KINESIOLOGIA.edadMinima;

/** Las decisiones de la semana del entrenador. */
export function decisionesDelEntrenador(partida) {
  const { mundo, entrenador, usuario } = partida;
  if (!entrenador.rol) return {};
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const decisiones = { aceptarPedidos: alumnos.filter((a) => a.edad >= 15).map((a) => a.id) };

  // Sesiones: el ayudante arma la de cada alumno con el ejercicio de su estilo y dos del club; el principal deja que su
  // enfoque (estilo y especialidad) arme el grupo.
  if (entrenador.rol === 'ayudante') {
    const comunes = SESION_DEL_PROFE.base.filter((id) => id !== 'partidoDesde8a8');
    decisiones.plan = { grupo: null, porAlumno: Object.fromEntries(alumnos.map((a) => [a.id, [PEDIDOS.ejercicioPorEstilo[a.estilo], comunes[(a.edad + mundo.semana) % comunes.length]]])) };
  }

  // Presencia (v0.45): va a las competencias importantes de sus alumnos y los sigue desde el banco; en el resto los deja con el plan previo.
  if (alumnos.length) { decisiones.presencia = 'importantes'; decisiones.decidirEnVivo = decidirDesdeElBanco; }

  decisiones.publicar = publicacionesDeLaSemana(partida);
  const mas = (lista, n) => lista.slice(0, n).map((a) => a.id);
  decisiones.psicologo = mas(alumnos.filter((a) => a.estado.estres >= PERFIL.psicologoDesdeEstres).sort((a, b) => b.estado.estres - a.estado.estres), 1);
  decisiones.kinesiologia = mas(alumnos.filter(necesitaKinesiologia).sort((a, b) => (b.estado.lesion?.semanasRestantes ?? 0) - (a.estado.lesion?.semanasRestantes ?? 0)), PERFIL.kinesiologiasPorSemana);
  const leVieneBien = (a) => a.estado.estres >= PERFIL.charlaDesdeEstres || (entrenador.rol === 'ayudante' && a.relacionProfe < PERFIL.charlaHastaRelacion);
  decisiones.charlas = mas(alumnos.filter((a) => leVieneBien(a) && !decisiones.psicologo.includes(a.id)).sort((a, b) => b.estado.estres - a.estado.estres), 2);
  decisiones.videos = mas(alumnos.filter((a) => a.edad >= 15).sort((a, b) => b.edad - a.edad), PERFIL.videosPorSemana);

  // Scouting: mira a los candidatos de la semana; recluta (el principal) al que ya vio varias veces y promete.
  if (entrenador.rol === 'principal') {
    const candidatos = candidatosDeLaSemana(mundo, entrenador);
    const vistos = candidatos.filter((j) => (entrenador.informes[j.id]?.observaciones ?? 0) >= 1);
    decisiones.scouting = (vistos.length ? vistos : candidatos).slice(0, 1).map((j) => j.id);
    decisiones.reclutar = lugaresParaReclutar(mundo, entrenador).quedan
      ? Object.keys(entrenador.informes).filter((id) => {
        const j = mundo.jugadores.find((x) => x.id === id);
        const informe = j && informeDe(entrenador, j);
        return informe && !j.retirado && j.clubId !== entrenador.clubId && informe.observaciones >= PERFIL.observacionesParaReclutar && informe.potencial[1] >= PERFIL.potencialParaReclutar;
      }).slice(0, 1)
      : [];
  }

  // Técnico de la Selección: la convocatoria y la alineación cuando se acercan, y de vez en cuando va a ver a alguien.
  if (entrenador.tecnico) decisiones.tecnico = decisionesDelTecnico(partida);

  if (entrenador.rol === 'principal') ajustarSuEquipo(partida);
  mejorarSuVida(partida);
  llevarLaEscuelita(partida);
  Object.assign(decisiones, becasDeLaSemana(partida, alumnos));

  // Negocios: vende material siempre y, de principal, organiza un TMT cuando el enfriamiento lo deja.
  decisiones.reventa = true;
  if (entrenador.rol === 'principal') decisiones.organizarTmt = true;

  // Club propio: lo maneja con las reglas del decisor del club (y aplica lo que decidió en un freno).
  if (partida.club) {
    llevarElCentro(partida);
    decisiones.club = { ...decisionesDelClub(partida), ...(partida.club.decisionPendiente ?? {}) };
    partida.club.decisionPendiente = null;
  }

  // Cursos: va a todos los módulos del nivel que cursa.
  const eventos = eventosDeLaSemana(mundo);
  if (eventos.some((e) => puedeAnotarseAlModulo(entrenador.formacion, e, { edad: usuario.edad, practica: entrenador.practica }).ok)) decisiones.curso = true;
  else if (eventos.some((e) => e.tipo === 'capacitacion') && partida.economia.saldo >= precio(partida.economia, PRECIOS.capacitacion) * PERFIL.vecesElCosto.capacitacion) decisiones.capacitacion = losMasFlojos(entrenador)[0];
  else if (usuario.estado.estres >= PERFIL.vacacionesDesdeEstres && !motivoDeNoVacaciones(partida) && partida.economia.saldo >= costoDeLasVacaciones(partida) * 2) decisiones.vacaciones = true;
  const enCasa = [partida.hogar.pareja, ...partida.hogar.hijos].filter(Boolean);
  if (!decisiones.vacaciones && enCasa.some((q) => q.relacion < HOGAR.relacionInicial)) decisiones.familia = true;
  if (convieneAflojar(usuario) && !decisiones.vacaciones) dejarseTiempo(partida, decisiones);
  return decisiones;
}

/** Sus atributos, del que más le falta para su tope al que menos. */
const losMasFlojos = (entrenador) => {
  const falta = (clave) => topeDelAtributo(entrenador, clave) - atributoDelEntrenador(entrenador, clave);
  return Object.keys(ATRIBUTOS_DE_ENTRENADOR).sort((a, b) => falta(b) - falta(a));
};

/** Saca de la semana, de a una, las cosas que pueden esperar hasta quedarse con un rato libre (v0.112.0). Los torneos, la Selección, el club, las marcas y los lesionados no se tocan. */
function dejarseTiempo(partida, decisiones) {
  const leQueda = () => { const { quedan, noEntran } = tiempoDeLaSemana(partida, decisiones); return quedan - noEntran >= PERFIL.accionesLibresAlAflojar; };
  for (const clave of PERFIL.loQueSacaAlAflojar) {
    while (Array.isArray(decisiones[clave]) ? decisiones[clave].length : decisiones[clave]) {
      if (leQueda()) return;
      if (Array.isArray(decisiones[clave])) decisiones[clave].pop(); else delete decisiones[clave];
    }
  }
}

/** La plata que puede gastar en él, en su equipo y en sus alumnos: con club propio, guarda un año de gastos del club por si lo tiene que sostener. */
const plataLibre = (partida) => partida.economia.saldo - (partida.club ? gastosFijosDelClub(partida) * PERFIL.semanasGuardadasParaElClub : 0);

/** Suma a alguien a su equipo (v0.99) si le sobra para pagar a todos un buen rato, y lo saca antes de quedarse sin plata: de a uno, en el orden de los puestos. */
function ajustarSuEquipo(partida) {
  const { entrenador, economia } = partida;
  const tiene = PUESTOS_DEL_EQUIPO.filter((puesto) => tieneEnSuEquipo(entrenador, puesto));
  const sueldos = tiene.reduce((s, puesto) => s + sueldoDe(economia, puesto), 0);
  const libre = plataLibre(partida);
  if (tiene.length && libre < sueldos * PERFIL.semanasDeSueldo.despedir) { despedirDeSuEquipo(partida, tiene.at(-1)); return; }
  const falta = PUESTOS_DEL_EQUIPO.find((puesto) => !tiene.includes(puesto));
  if (falta && libre >= (sueldos + sueldoDe(economia, falta)) * PERFIL.semanasDeSueldo.contratar) contratarEnSuEquipo(partida, falta);
}

/** Compra (v0.100) lo primero que pueda pagar dejando guardado medio año de lo que paga: el departamento, el auto o la casa. */
function mejorarSuVida(partida) {
  const { entrenador, economia } = partida;
  const sueldos = PUESTOS_DEL_EQUIPO.filter((puesto) => tieneEnSuEquipo(entrenador, puesto)).reduce((s, puesto) => s + sueldoDe(economia, puesto), 0);
  const escuelita = entrenador.escuelita ? costoSemanalDeLaEscuelita(economia, entrenador.escuelita.dias) : 0;
  const { vida, vivienda, auto, hijos } = gastosDeSuVida(partida);
  const que = loPrimeroQuePuedeComprar(partida, { disponible: plataLibre(partida), guardar: (sueldos + escuelita + vida + vivienda + auto + hijos) * PERFIL.semanasDeGastosAlComprar });
  if (que) comprarBien(partida, que);
}

/** La escuelita (v0.102): la abre un día por semana y suma días mientras le sobre para pagarla un buen rato; la cierra antes de quedarse sin plata y suma a los chicos que aparecen. */
function llevarLaEscuelita(partida) {
  const { entrenador, economia } = partida;
  const libre = plataLibre(partida);
  const guardando = (dias, semanas) => costoSemanalDeLaEscuelita(economia, dias) * semanas;
  const { abrir, cerrar } = PERFIL.semanasDeEscuelita;
  if (!entrenador.escuelita) {
    if (!motivoDeNoAbrir(partida) && libre >= costoDeAbrir(economia) + guardando(1, abrir)) abrirEscuelita(partida);
    return;
  }
  const { dias } = entrenador.escuelita;
  if (libre < guardando(dias, cerrar)) { if (dias > 1) cambiarEscuelita(partida, { dias: dias - 1 }); else cerrarEscuelita(partida); return; }
  if (DIAS_DE_ESCUELITA.includes(dias + 1) && libre >= guardando(dias + 1, abrir)) cambiarEscuelita(partida, { dias: dias + 1 });
  if (!motivoDeNoSumarlo(partida)) sumarTalento(partida);
}

/** El mejor entrenador para el centro que el club puede pagar con margen, con `sobra` por semana sin contar a ninguno (null si no puede con ninguno). */
const mejorEntrenador = (economia, sobra) => [...TIPOS_DE_ENTRENADOR].reverse().find((tipo) => sobra >= sueldoDelEntrenador(economia, tipo) * PERFIL.centro.margen) ?? null;

/**
 * El centro de alto rendimiento (v0.129.0): lo abre si le sobra para pagarlo y el club lo puede mantener, y si el club no cubre lo que gasta baja de entrenador o lo cierra. Abrirlo es una obra (v0.176.0): los lugares se llenan cuando termina. Dos veces por año mira si le
 * conviene otro entrenador. Los lugares y la clínica son para los que más prometen; el que ya aprovechó todo lo deja cuando hay otro.
 */
function llevarElCentro(partida) {
  const { mundo, economia, entrenador, club: propio } = partida;
  const { sobra } = cuentaDelClub(partida);
  const centro = centroDe(partida);
  if (!centro) {
    if (motivoDeNoAbrirElCentro(partida)) return;
    const tipo = mejorEntrenador(economia, sobra - precio(economia, ALTO_RENDIMIENTO.costoSemanal));
    if (!tipo) return;
    const guardado = (gastosFijosDelClub(partida) + costoSemanalDelCentro(economia, tipo)) * PERFIL.centro.semanasGuardadas; // el club se paga solo: alcanza con menos que en plataLibre
    if (economia.saldo < quienPagaElCentro(partida).dueño + guardado) return;
    abrirElCentro(partida, tipo);
  } else if (noCubreHaceRato(partida)) {
    // Primero prueba con un entrenador más barato; con el más barato, lo cierra.
    const masBarato = TIPOS_DE_ENTRENADOR[TIPOS_DE_ENTRENADOR.indexOf(centro.entrenador.tipo) - 1];
    if (!masBarato || !cambiarEntrenador(partida, masBarato).ok) { cerrarElCentro(partida); return; }
  } else if (mundo.semana % PERFIL.centro.semanasParaRevisar === 0) {
    const tipo = mejorEntrenador(economia, sobra + sueldoDelEntrenador(economia, centro.entrenador.tipo)) ?? TIPOS_DE_ENTRENADOR[0];
    if (tipo !== centro.entrenador.tipo) cambiarEntrenador(partida, tipo);
  }
  if (!centroDe(partida)) return; // todavía en obra (v0.176.0)
  const promete = (a) => { const informe = informeDe(entrenador, a); return informe ? (informe.potencial[0] + informe.potencial[1]) / 2 : nivelGeneral(a) + PERFIL.centro.porAnioQueLeFalta * (18 - a.edad); };
  const losQueMasPrometen = (chicos) => chicos.sort((a, b) => promete(b) - promete(a));
  for (const a of losQueMasPrometen(sociosDelClub(mundo, propio.clubId).filter((j) => !motivoDeNoEntrar(partida, j, { mirarLugares: false })))) {
    const { alumnos: adentro } = centroDe(partida);
    if (adentro.length >= ALTO_RENDIMIENTO.lugares) {
      const completo = adentro.find((x) => x.completo);
      if (!completo) break;
      sacarDelCentro(partida, completo.id);
    }
    sumarAlCentro(partida, a.id);
  }
  if (centroDe(partida).clinica.length < ALTO_RENDIMIENTO.clinica.anotados) {
    for (const j of losQueMasPrometen(interesadosEnLaClinica(partida))) if (!anotarEnLaClinica(partida, j.id).ok) break;
  }
}

/** A quién le paga algo (v0.98): solo con plata de sobra, a los de más nivel, y una gira solo si es probable que entre. */
function becasDeLaSemana(partida, alumnos) {
  const { mundo } = partida;
  const libre = plataLibre(partida);
  const mejores = alumnos.filter((a) => nivelGeneral(a) >= PERFIL.nivelParaBecar).sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
  const beca = libre >= costoDeLaBeca(partida) * PERFIL.vecesElCosto.beca ? mejores.find((a) => !motivoDeNoBecar(partida, a))?.id ?? null : null;
  if (!torneosParaAnotarse(mundo.anio).some((t) => t.semana === mundo.semana)) return { beca, giras: [] };
  const probable = TORNEOS_DE_AFUERA.entrada.find((e) => e.clave === 'probable').desde;
  for (const alumno of mejores.filter((a) => a.id !== beca && !motivoDeNoIrDeGira(partida, a)).slice(0, 2)) {
    const posible = girasPosibles(partida, alumno, { semanas: 1 }).find((t) => !t.motivo && libre >= t.costo * PERFIL.vecesElCosto.gira && t.categorias.some((c) => c.chance >= probable));
    if (posible) return { beca, giras: [{ alumnoId: alumno.id, torneoId: posible.torneo.id }] };
  }
  return { beca, giras: [] };
}

/**
 * Lo que decide el técnico de la Selección: cuando se cierra la lista del selectivo convoca a los de mayor valor que ve (el motor toma los que
 * no entraron por el Ranking Nacional), antes de un torneo alinea a su selección de mayor a menor nivel que ve y, si no
 * hay nada cerca, va a ver a quien todavía no miró (una rama por semana, alternando). En los torneos del circuito que no son
 * por selección (los WTT) anota a los de mayor nivel que ve, tantos como el cupo argentino.
 */
export function decisionesDelTecnico(partida) {
  const { mundo, entrenador } = partida;
  const claves = clavesDelTecnico(entrenador.tecnico);
  const proximos = proximosDeLaSeleccion(partida);
  const decision = { convocatoria: {}, alineacion: {}, anotar: {}, mirar: [] };
  if (proximos.convocatoria) {
    for (const clave of claves) decision.convocatoria[clave] = candidatosDeLaSeleccion(partida, clave, { siguienteAnio: true }).slice(0, SELECTIVOS.convocados).map((f) => f.id);
  }
  const delCircuito = proximos.circuito.filter((c) => !c.porSeleccion);
  if (proximos.torneos.length || delCircuito.length) {
    for (const clave of claves) {
      decision.alineacion[clave] = integrantesDeSuSeleccion(partida, clave).map((j) => fichaDelJugador(entrenador, j))
        .sort((a, b) => (b.nivel ?? 0) - (a.nivel ?? 0)).map((f) => f.id);
    }
    for (const { id } of delCircuito) {
      decision.anotar[id] = claves.flatMap((clave) => decision.alineacion[clave].slice(0, CUPO_ARGENTINO.mayores.local));
    }
  } else if (!proximos.selectivo) {
    const sinMirar = candidatosDeLaSeleccion(partida, claves[mundo.semana % claves.length], { siguienteAnio: true })
      .slice(0, 12).find((f) => f.observaciones < 3);
    if (sinMirar) decision.mirar.push(sinMirar.id);
  }
  return decision;
}

/**
 * Se retira a la edad del decisor (o a la obligatoria). Con club propio: lo traspasa a un alumno formado si hay (el mejor
 * de nivel), si no lo vende cuando le pagan algo y si no lo cierra.
 * @returns {boolean} si se retiró
 */
export function decidirRetiro(partida) {
  if (partida.etapa !== 'entrenador') return false;
  const estado = estadoDelRetiro(partida);
  if (!estado.puede || partida.usuario.edad < RETIRO.decisorAutomatico) return false;
  let op = {};
  if (partida.club) {
    const formados = [...estado.formados].sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
    op = formados.length ? { club: 'traspasar', alumnoId: formados[0].id } : { club: precioDeVenta(partida) > 0 ? 'vender' : 'cerrar' };
  }
  return retirarseDeEntrenador(partida, op).ok;
}

/**
 * Contesta los frenos: sin club acepta la propuesta del club propio; las ofertas de principal las acepta si son de un club
 * de más nivel (o del propio).
 * @returns {Array<string>} lo que decidió
 */
export function responderFrenosDelEntrenador(partida, frenos = []) {
  const { mundo, entrenador } = partida;
  const hechos = [...responderFrenosDelClub(partida, frenos), ...responderSponsors(partida)];
  if (!entrenador.tipo) elegirTipo(entrenador, tipoNatural(entrenador));
  if (!entrenador.rol && partida.ofertasPendientes.entrenador.length) {
    const propuesta = partida.ofertasPendientes.entrenador.find((o) => o.conChicos) ?? partida.ofertasPendientes.entrenador.find((o) => o.fija) ?? partida.ofertasPendientes.entrenador[0];
    aceptarPropuesta(partida, propuesta.clubId);
    hechos.push(`ayudante:${propuesta.clubId}`);
    return hechos;
  }
  if (frenos.some((f) => f.tipo === 'retiroDisponible') && decidirRetiro(partida)) { hechos.push('retiro'); return hechos; }
  // La Selección: acepta la oferta si todavía cumple lo que pide la categoría.
  if (partida.ofertasPendientes.seleccion) {
    if (categoriasQuePuedeDirigir(entrenador).includes(partida.ofertasPendientes.seleccion.categoria) && !entrenador.tecnico) {
      hechos.push(`seleccion:${partida.ofertasPendientes.seleccion.categoria}`);
      aceptarSeleccion(partida);
    } else rechazarSeleccion(partida);
  }
  for (const f of frenos) {
    if (f.tipo !== 'ofertaEntrenador') continue;
    const actual = clubDe(mundo, { clubId: entrenador.clubId });
    const mejor = f.ofertas.map((o) => ({ ...o, club: mundo.clubes.find((c) => c.id === o.clubId) }))
      .sort((a, b) => (b.propio ? 1000 : 0) + b.club.nivel - ((a.propio ? 1000 : 0) + a.club.nivel))[0];
    if (mejor && (mejor.propio || entrenador.rol === 'ayudante' || mejor.club.nivel >= (actual?.nivel ?? 0))) {
      aceptarPropuesta(partida, mejor.clubId);
      hechos.push(`principal:${mejor.clubId}`);
    } else { rechazarPropuestas(partida); }
  }
  return hechos;
}
