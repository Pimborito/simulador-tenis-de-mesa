// Provocar algo en una vida de prueba (v0.152.0; nombres y motivos en PROVOCAR de data/vidaDePrueba.js): un aviso, una decisión o un evento de vida, elegido hoy, sale al terminar la
// semana. No es una pantalla vacía: deja la partida como quedaría si hubiera pasado (la lesión, la oferta, la deuda), así que lo que se contesta anda. Lo elegido espera en
// `partida.provocado` (opcional) hasta esa semana. Los que tienen su fecha en el calendario no se provocan: se llega adelantando.

import { semanaDeHoy } from '../club/camisetas.js';
import { ALTO_RENDIMIENTO } from '../../data/altoRendimiento.js';
import { BECAS } from '../../data/becas.js';
import { CAJA, PAGO_AL_VENDEDOR } from '../../data/club.js';
import { DEUDA } from '../../data/economia.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { ALUMNOS } from '../../data/entrenador.js';
import { CARRERAS } from '../../data/estudioYTrabajo.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import { FALTA_AL_EQUIPO } from '../../data/faltaAlEquipo.js';
import { INSCRIPCIONES } from '../../data/inscripciones.js';
import { GRAVEDADES_LESION } from '../../data/lesiones.js';
import { LESION_Y_EQUIPO } from '../../data/lesionYEquipo.js';
import { METAS } from '../../data/metas.js';
import { ESTRES_DEL_ENTRENADOR } from '../../data/nivelDeVida.js';
import { PAREJA_DE_DOBLES } from '../../data/parejaDeDobles.js';
import { REDES } from '../../data/redes.js';
import { RETIRO } from '../../data/retiro.js';
import { SELECCION_DEL_JUGADOR } from '../../data/seleccionDelJugador.js';
import { TECNICO } from '../../data/seleccionTecnica.js';
import { BECA_DE_PROYECCION } from '../../data/becaDeProyeccion.js';
import { TORNEOS_DE_AFUERA } from '../../data/torneosDeAfuera.js';
import { PROVOCAR as P } from '../../data/vidaDePrueba.js';
import { MERCADO_EUROPA } from '../../data/internacional/europa.js';
import { formasDeTrabajarMas, recibirse, terminarLaEscuela, titulosDe, vaALaEscuela } from '../carrera/estudioYTrabajo.js';
import { cerrarEtapaJugador } from '../carrera/partida.js';
import { retirarseDeEntrenador } from '../carrera/retiro.js';
import { centroDe, cerrarElCentro } from '../club/altoRendimiento.js';
import { margenDelClub } from '../club/caja.js';
import { salirDelClub } from '../club/fundar.js';
import { sociosDelClub } from '../club/lugar.js';
import { otraMesa } from '../club/otraMesa.js';
import { deudaConElVendedor, loQueFaltaParaPonerseAlDia } from '../club/pagoAlVendedor.js';
import { ventaForzosa } from '../club/venta.js';
import { bienesQueTiene, costoDelArreglo, faltaLugar, frenoDeLugar, venderBien, viviendaDe, proximoLugar } from '../economia/bienes.js';
import { nacer } from '../carrera/hogar.js';
import { HOGAR } from '../../data/hogar.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { asentar, margenDeDeuda, precio } from '../economia/cuenta.js';
import { edadMaximaDeAyuda } from '../economia/familia.js';
import { apareceUnChico, cerrarEscuelita } from '../entrenador/escuelita.js';
import { alumnosDelEntrenador, sincronizarProfe } from '../entrenador/profeDelUsuario.js';
import { categoriasQuePuedeDirigir, dejarSeleccion } from '../entrenador/seleccionTecnica.js';
import { condicionQueFalta, dejarPendiente, sePuedeElegir } from '../eventos.js';
import { ofrecerEnEuropa, ofrecerLaRenovacion, terminarElContrato } from '../internacional/mercadoEuropa.js';
import { viveAfuera } from '../jugador.js';
import { aplicarLesion } from '../lesiones.js';
import { cumplirMetas } from '../metas.js';
import { alClubLoPuedeBuscarUnaMarca, maximoDeAuspicios, recibirOfertaDeAuspicio } from '../redes/club.js';
import { hacerseViral, loPuedeBuscarUnaMarca, maximoDeSponsors, recibirOfertaDeMarca } from '../redes/redes.js';
import { describirOferta, incumplir, terminarContrato } from '../redes/sponsors.js';
import { concordancia, llenar } from '../textos.js';

const { motivos: M } = P;
const JUGADOR = ['jugador'];
const ENTRENADOR = ['entrenador'];
const LAS_DOS = ['jugador', 'entrenador'];

// ---------------------------------------------------------------------------------------------------
// Lo que hace falta para cada cosa: de la partida al motivo, o null si está.

const pide = (tiene, motivo) => (partida) => (tiene(partida) ? null : motivo);
const tieneEdad = ({ usuario }, edad) => (usuario.edad >= edad ? null : llenar(M.chico, { edad }));
const viveAca = pide(({ usuario }) => !viveAfuera(usuario), M.viveAfuera);
const viveAlla = pide(({ usuario }) => viveAfuera(usuario), M.viveAca);
const esAdulto = pide(({ usuario }) => !vaALaEscuela(usuario), M.vaALaEscuela);
const tieneClub = pide(({ club }) => club, M.sinClub);
const tieneAlumnos = pide((p) => alumnosDelEntrenador(p.mundo, p.entrenador).length, M.sinAlumnos);
const tieneCargo = pide(({ entrenador }) => entrenador.tecnico, M.sinCargo);
/** Si le entra otro contrato con una marca, de las que puede tener con su fama. */
const entraOtraMarca = (loBuscan, maximo) => (loBuscan ? null : maximo ? M.todosLosContratos : M.pocaFama);
const tieneContrato = pide(({ redes }) => redes.contratos.length, M.sinContrato);
const tieneEscuelita = pide(({ entrenador }) => entrenador.escuelita, M.sinEscuelita);
const tieneCentro = (p) => tieneClub(p) ?? (centroDe(p) ? null : M.sinCentro);
const debeElClub = (p) => tieneClub(p) ?? (deudaConElVendedor(p.club.caja) ? null : M.sinCuotas);

// ---------------------------------------------------------------------------------------------------
// Cómo se arma cada una: { etapas, motivo?, armar(partida) => freno }

const proximaMeta = ({ metas }) => METAS.find((m) => !metas.cumplidas.some((c) => c.id === m.id));
const primerAlumno = ({ mundo, entrenador }) => alumnosDelEntrenador(mundo, entrenador)[0];
const suClub = ({ mundo, club }) => mundo.clubes.find((c) => c.id === club.clubId);
const otrosClubes = ({ mundo }, clubId) => mundo.clubes.filter((c) => c.id !== clubId && !c.cerrado).sort((a, b) => b.nivel - a.nivel);
const ahora = ({ mundo }) => ({ anio: mundo.anio, semana: mundo.semana });
const { torneo, competencia, deAfuera } = P.ejemplos;

/** Deja la cuenta debiendo esa parte del margen que le aguantan. */
function endeudar({ economia }, margenes) { economia.saldo = Math.min(economia.saldo, -Math.round(margenDeDeuda(economia) * margenes)); }
/** Lo mismo con la caja del club. */
function endeudarElClub(partida, margenes) { const { caja } = partida.club; caja.saldo = Math.min(caja.saldo, -Math.round(margenDelClub(partida) * margenes)); }

/** El equipo del que hablan los avisos de la Liga: el suyo o, si no juega, su club. */
const suEquipo = ({ mundo, usuario }) => Object.values(mundo.liga.categorias).flatMap((c) => c.equipos).find((e) => e.jugadorIds.includes(usuario.id))?.nombre ?? mundo.clubes.find((c) => c.id === usuario.clubId).nombre;
const deSuEquipo = (partida, texto, extra = {}) => ({ competencia, equipo: suEquipo(partida), ganadas: 1, perdidas: 0, playoff: false, ...extra, texto });

const DE_JUGADOR = {
  ofertaClub: {
    motivo: viveAca,
    armar(partida) {
      const ofertas = otrosClubes(partida, partida.usuario.clubId).slice(0, 2).map((c, i) => ({ clubId: c.id, beca: i === 0 }));
      partida.ofertasPendientes.clubes = ofertas;
      return { tipo: 'ofertaClub', ofertas };
    },
  },
  ofertaEuropa: { motivo: (p) => viveAca(p) ?? tieneEdad(p, MERCADO_EUROPA.edadMedioAnio[0]), armar: ({ mundo, azar, usuario }) => ({ tipo: 'ofertaEuropa', ofertas: ofrecerEnEuropa(mundo, azar, usuario) }) },
  renovarEnEuropa: { motivo: (p) => viveAlla(p) ?? (p.usuario.residencia.tipo === 'temporada' ? null : M.aFormarse), armar: ({ mundo, azar, usuario }) => ({ tipo: 'renovarEnEuropa', oferta: ofrecerLaRenovacion(mundo, azar, usuario) }) },
  volvioDeEuropa: {
    motivo: viveAlla,
    armar({ mundo, azar, usuario }) { const { equipo, division } = terminarElContrato(mundo, azar, usuario); return { tipo: 'volvioDeEuropa', equipo, division, porSuCuenta: false }; },
  },
  elegirOcupacion: { motivo: (p) => esAdulto(p) ?? viveAca(p) ?? (titulosDe(p.usuario.formacion).length ? M.yaEligio : null), armar: ({ usuario }) => ({ tipo: 'elegirOcupacion', opciones: terminarLaEscuela(usuario) }) },
  salirDeLaDeuda: {
    motivo: (p) => esAdulto(p) ?? viveAca(p) ?? (formasDeTrabajarMas(p).length ? null : M.yaTrabaja),
    armar(partida) { endeudar(partida, 1.2); return { tipo: 'salirDeLaDeuda', saldo: Math.round(partida.economia.saldo), opciones: formasDeTrabajarMas(partida) }; },
  },
  grupoDeCompetencia: {
    motivo: viveAca,
    armar({ usuario }) {
      const entra = !usuario.grupoDeCompetencia;
      if (entra) usuario.grupoDeCompetencia = usuario.clubId; else delete usuario.grupoDeCompetencia;
      return { tipo: 'grupoDeCompetencia', entra, clubId: usuario.clubId };
    },
  },
  lesion: {
    motivo: pide(({ usuario }) => !usuario.estado.lesion, M.lesionado),
    armar({ usuario, azar }) {
      aplicarLesion(usuario, { zona: 'hombro', gravedad: 'media', semanasRestantes: azar.entero(...GRAVEDADES_LESION.media.semanas), recaida: false }, null);
      return { tipo: 'lesion', lesion: usuario.estado.lesion };
    },
  },
  carreraTerminada: {
    motivo: esAdulto,
    armar(partida) {
      aplicarLesion(partida.usuario, { zona: 'hombro', gravedad: 'grave', semanasRestantes: GRAVEDADES_LESION.grave.semanas[1], recaida: false, terminaCarrera: true }, null);
      cerrarEtapaJugador(partida, 'lesion');
      return { tipo: 'carreraTerminada', lesion: partida.usuario.estado.lesion };
    },
  },
  quiebra: { motivo: esAdulto, armar(partida) { endeudar(partida, DEUDA.quiebraMargenes + 0.2); cerrarEtapaJugador(partida, 'economia'); return { tipo: 'quiebra' }; } },
  equipoPersonalSeVa: {
    motivo: pide(({ usuario }) => usuario.equipoPersonal, M.sinEquipoPersonal),
    armar(partida) { const { usuario } = partida; const { nivel } = usuario.equipoPersonal; endeudar(partida, 0.3); delete usuario.equipoPersonal; return { tipo: 'equipoPersonalSeVa', nivel }; },
  },
  pedidoDeDobles: { armar: () => ({ tipo: 'pedidoDeDobles', respuestas: [{ acepta: true, texto: P.ejemplos.elDobles, torneo: competencia, rival: P.ejemplos.rival }] }) },
  inscripcionesSinJugar: {
    armar: ({ usuario }) => ({ tipo: 'inscripcionesSinJugar', avisos: [{ tipo: 'abiertoRepublica', torneo, motivo: 'sinCuadro', texto: llenar(INSCRIPCIONES.avisos.sinCuadro, { torneo, ...concordancia(usuario) }) }] }),
  },
  torneosDeAfuera: { armar: () => ({ tipo: 'torneosDeAfuera', avisos: [{ id: null, torneo: deAfuera, motivo: 'cuadroLleno', texto: llenar(TORNEOS_DE_AFUERA.avisos.cuadroLleno, { torneo: deAfuera }) }] }) },
  becaDeProyeccion: { armar: () => ({ tipo: 'becaDeProyeccion', que: 'perdida', texto: BECA_DE_PROYECCION.avisos.perdida }) },
  equipoSinEl: {
    motivo: viveAca,
    armar: (p) => ({ tipo: 'equipoSinEl', avisos: [deSuEquipo(p, llenar(LESION_Y_EQUIPO.avisos.gano, { competencia, equipo: suEquipo(p), ...concordancia(p.usuario) }))] }),
  },
  faltaAlEquipo: {
    motivo: viveAca,
    armar: (p) => ({ tipo: 'faltaAlEquipo', avisos: [deSuEquipo(p, `${llenar(FALTA_AL_EQUIPO.avisos.perdio, { competencia, equipo: suEquipo(p) })} ${FALTA_AL_EQUIPO.avisos.primera}`, { ganadas: 0, perdidas: 1, faltas: 1 })] }),
  },
  parejaDeDobles: {
    armar({ mundo, usuario }) {
      const companero = mundo.jugadores.find((j) => j.id === usuario.dobles?.pareja?.companeroId) ?? mundo.jugadores.find((j) => !j.retirado && j.clubId === usuario.clubId && j.sexo === usuario.sexo) ?? mundo.jugadores.find((j) => !j.retirado);
      const texto = llenar(PAREJA_DE_DOBLES.avisos.lesion, { nombre: companero.nombre, torneo, ...concordancia(companero) });
      return { tipo: 'parejaDeDobles', avisos: [{ motivo: 'lesion', termino: false, companero: { id: companero.id, nombre: companero.nombre }, texto }] };
    },
  },
  seleccion: {
    armar({ mundo }) {
      const { titulo, texto } = SELECCION_DEL_JUGADOR.resultado.titular;
      return { tipo: 'seleccion', avisos: [{ clave: 'selectivo:titular', categoria: 'mayores', titulo, texto: llenar(texto, { categoria: 'Mayores', anio: mundo.anio + 1 }) }] };
    },
  },
};

const DE_LAS_DOS = {
  ofertaEntrenador: {
    motivo: (p) => (p.etapa === 'jugador' ? esAdulto(p) : p.club ? M.conClub : null),
    armar(partida) {
      const { etapa, usuario, entrenador } = partida;
      const ofertas = otrosClubes(partida, etapa === 'jugador' ? null : entrenador.clubId).slice(0, 2).map((c) => ({ clubId: c.id, rol: etapa === 'jugador' ? 'ayudante' : 'principal' }));
      if (etapa === 'jugador') ofertas[1] = { clubId: usuario.clubId, rol: 'ayudante' };
      partida.ofertasPendientes.entrenador = ofertas;
      return { tipo: 'ofertaEntrenador', ofertas };
    },
  },
  seRecibio: {
    motivo: (p) => esAdulto(p) ?? (Object.keys(CARRERAS).some((c) => !titulosDe(p.usuario.formacion).includes(c)) ? null : M.todosLosTitulos),
    armar(partida) {
      const { usuario } = partida;
      const carrera = recibirse(usuario, usuario.vida.carrera ?? Object.keys(CARRERAS).find((c) => !titulosDe(usuario.formacion).includes(c)));
      return { tipo: 'seRecibio', carrera, opciones: formasDeTrabajarMas(partida) };
    },
  },
  ofertaSponsor: {
    motivo: (p) => tieneEdad(p, REDES.edadMinima) ?? entraOtraMarca(loPuedeBuscarUnaMarca(p), maximoDeSponsors(p)),
    armar(partida) { return recibirOfertaDeMarca(partida) ? { tipo: 'ofertaSponsor', ofertas: partida.redes.ofertas.map(describirOferta) } : null; },
  },
  sponsorVencido: { motivo: tieneContrato, armar: (p) => ({ tipo: 'sponsorVencido', marca: terminarContrato(p.redes, p.redes.contratos[0], 'vencio', ahora(p)).marca, renovacion: false }) },
  sponsorIncumplido: { motivo: tieneContrato, armar: ({ redes, economia }) => incumplir(redes.contratos[0], { libro: economia, indice: economia.indice }) },
  sponsorRescindido: { motivo: tieneContrato, armar: (p) => ({ tipo: 'sponsorRescindido', marca: terminarContrato(p.redes, p.redes.contratos[0], 'incumplimiento', ahora(p)).marca, motivo: 'incumplimiento' }) },
  communityManagerSeVa: { motivo: pide(({ redes }) => redes.communityManager, M.sinCommunityManager), armar(partida) { endeudar(partida, 0.3); partida.redes.communityManager = null; return { tipo: 'communityManagerSeVa' }; } },
  momentoViral: { armar: (partida) => hacerseViral(partida) },
  metaCumplida: { motivo: (p) => (proximaMeta(p) ? null : M.todasLasMetas), armar: (p) => cumplirMetas(p, [proximaMeta(p)]) },
  cursoCompleto: {
    motivo: (p) => ((p.entrenador ?? p.usuario).formacion.nivel < 3 ? null : M.todosLosCursos),
    armar({ mundo, usuario, entrenador }) {
      const { formacion } = entrenador ?? usuario;
      Object.assign(formacion, { nivel: formacion.nivel + 1, modulos: {} });
      if (entrenador) sincronizarProfe(mundo, entrenador);
      return { tipo: 'cursoCompleto', nivel: formacion.nivel };
    },
  },
  sinPlata: { armar: ({ economia }) => ({ tipo: 'sinPlata', bloqueos: [{ concepto: 'clases', monto: Math.round(precio(economia, 30000)) }] }) },
  ayudaDeLaFamilia: {
    motivo: pide(({ usuario }) => usuario.edad < edadMaximaDeAyuda(), M.sinAyuda),
    armar({ economia }) { const monto = Math.round(precio(economia, 100000)); asentar(economia, 'ingreso', 'ayudaDeLaFamilia', monto); return { tipo: 'ayudaDeLaFamilia', monto }; },
  },
  deuda: { armar(partida) { endeudar(partida, 0.9); return { tipo: 'deuda', saldo: Math.round(partida.economia.saldo), margen: margenDeDeuda(partida.economia) }; } },
  semanaDeAjuste: { armar(partida) { endeudar(partida, 1.1); partida.economia.enAjuste = true; partida.usuario.material = 'basico'; return { tipo: 'semanaDeAjuste' }; } },
  arregloDeLaCasa: {
    armar(partida) {
      const { usuario } = partida;
      if (viviendaDe(usuario) === 'alquiler') usuario.bienes = { ...usuario.bienes, vivienda: 'departamento' };
      usuario.bienes.arreglo = { toca: partida.mundo.anio * SEMANAS_POR_ANIO + partida.mundo.semana, pendiente: true };
      return { tipo: 'arregloDeLaCasa', vivienda: viviendaDe(usuario), costo: Math.round(costoDelArreglo(partida)) };
    },
  },
  lugarEnLaCasa: {
    motivo: ({ usuario }) => (usuario.residencia ? M.viveAfuera : proximoLugar(usuario) ? null : M.yaSumoLugar),
    armar(partida) {
      // Suma hijos hasta que no entren.
      while (!faltaLugar(partida) && partida.hogar.hijos.length < HOGAR.hijos.maximo) nacer(partida);
      return faltaLugar(partida) ? frenoDeLugar(partida) : null;
    },
  },
  bienesVendidos: {
    motivo: pide(({ usuario }) => bienesQueTiene(usuario).length, M.sinBienes),
    armar(partida) {
      endeudar(partida, 1.2);
      const vendidos = bienesQueTiene(partida.usuario).slice(0, 1).map((que) => ({ que, valor: Math.round(venderBien(partida, que).valor) }));
      return { tipo: 'bienesVendidos', vendidos, saldo: Math.round(partida.economia.saldo) };
    },
  },
};

const DE_ENTRENADOR = {
  ofertaSeleccion: {
    motivo: ({ entrenador }) => (entrenador.tecnico ? M.conCargo : categoriasQuePuedeDirigir(entrenador).length ? null : M.noPuedeDirigir),
    armar(partida) { const oferta = { categoria: categoriasQuePuedeDirigir(partida.entrenador).at(-1) }; partida.ofertasPendientes.seleccion = oferta; return { tipo: 'ofertaSeleccion', ...oferta }; },
  },
  seleccionTorneo: { motivo: tieneCargo, armar: ({ entrenador: { tecnico } }) => ({ tipo: 'seleccionTorneo', categoria: tecnico.categoria, torneo: P.ejemplos.deLaSeleccion, medallas: { oro: 1, plata: 0, bronce: 2 }, puntos: 5, esperados: 4, aprobacion: Math.round(tecnico.aprobacion) }) },
  seleccionAviso: { motivo: tieneCargo, armar({ entrenador: { tecnico } }) { Object.assign(tecnico, { aprobacion: Math.min(tecnico.aprobacion, TECNICO.aprobacion.avisaDebajoDe - 5), avisado: true }); return { tipo: 'seleccionAviso', categoria: tecnico.categoria, aprobacion: Math.round(tecnico.aprobacion) }; } },
  seleccionDespido: { motivo: tieneCargo, armar(partida) { const { categoria } = partida.entrenador.tecnico; dejarSeleccion(partida, 'despido'); return { tipo: 'seleccionDespido', categoria }; } },
  alumnoEstresado: { motivo: tieneAlumnos, armar(p) { const a = primerAlumno(p); a.estado.estres = Math.max(a.estado.estres, ALUMNOS.estresDeAlerta + 10); a.alertaEstres = true; return { tipo: 'alumnoEstresado', alumnoId: a.id }; } },
  alumnoLesionado: {
    motivo: (p) => tieneAlumnos(p) ?? (primerAlumno(p).estado.lesion ? M.alumnoLesionado : null),
    armar(p) {
      const a = primerAlumno(p);
      aplicarLesion(a, { zona: 'hombro', gravedad: 'media', semanasRestantes: GRAVEDADES_LESION.media.semanas[1], recaida: false }, null);
      a.alertaLesion = true;
      return { tipo: 'alumnoLesionado', alumnoId: a.id, lesion: a.estado.lesion };
    },
  },
  pedidoDeAlumno: {
    motivo: tieneAlumnos,
    armar(p) { const a = primerAlumno(p); const ejercicio = Object.keys(EJERCICIOS)[0]; a.pedidoAlProfe ??= { ejercicio, aceptado: false, rechazosSeguidos: 1 }; return { tipo: 'pedidoDeAlumno', pedidos: [{ alumnoId: a.id, ejercicio: a.pedidoAlProfe.ejercicio }] }; },
  },
  alumnoSeVa: {
    motivo: tieneAlumnos,
    armar(p) { const a = alumnosDelEntrenador(p.mundo, p.entrenador).at(-1); Object.assign(a, { profeId: null, planDelEntrenador: null, alumnoDe: null, alertaEstres: false, alertaLesion: false }); return { tipo: 'alumnoSeVa', alumnos: [{ id: a.id, pase: null, retirado: false }] }; },
  },
  estresAlto: { armar({ usuario }) { usuario.estado.estres = Math.max(usuario.estado.estres, ESTRES_DEL_ENTRENADOR.alto + 5); return { tipo: 'estresAlto', accionesDeMenos: ESTRES_DEL_ENTRENADOR.accionesDeMenos }; } },
  retiroForzado: { armar(partida) { endeudar(partida, DEUDA.quiebraMargenes + 0.2); retirarseDeEntrenador(partida, { forzado: 'quiebra' }); return { tipo: 'retiroForzado', motivo: 'quiebra' }; } },
  retiroDisponible: { motivo: pide(({ usuario }) => usuario.edad >= RETIRO.edadVoluntaria, llenar(M.edadDeRetiro, { edad: RETIRO.edadVoluntaria })), armar: ({ usuario }) => ({ tipo: 'retiroDisponible', obligatorio: usuario.edad >= RETIRO.edadObligatoria }) },
  equipoSeVa: { motivo: pide(({ entrenador }) => Object.keys(entrenador.equipo ?? {}).length, M.sinEquipo), armar(partida) { const quienes = Object.keys(partida.entrenador.equipo); endeudar(partida, 0.3); partida.entrenador.equipo = {}; return { tipo: 'equipoSeVa', quienes }; } },
  becas: { motivo: tieneAlumnos, armar(p) { const { nombre: alumno } = primerAlumno(p); return { tipo: 'becas', avisos: [{ alumno, texto: llenar(BECAS.textos.giraFloja, { alumno, torneo: deAfuera }) }] }; } },

  talentoDeLaEscuelita: { motivo: tieneEscuelita, armar: (partida) => apareceUnChico(partida) },
  escuelitaSinClases: { motivo: tieneEscuelita, armar(partida) { endeudar(partida, 0.3); partida.entrenador.escuelita.sinClases = true; return { tipo: 'escuelitaSinClases', nombre: partida.entrenador.escuelita.nombre }; } },
  escuelitaCierra: { motivo: tieneEscuelita, armar(partida) { const { nombre } = partida.entrenador.escuelita; cerrarEscuelita(partida); return { tipo: 'escuelitaCierra', nombre }; } },

  ofertaAuspicio: {
    motivo: (p) => tieneClub(p) ?? entraOtraMarca(alClubLoPuedeBuscarUnaMarca(p), maximoDeAuspicios(p)),
    armar(partida) { return recibirOfertaDeAuspicio(partida) ? { tipo: 'ofertaSponsor', titular: 'club', ofertas: partida.club.redes.ofertas.map(describirOferta) } : null; },
  },
  camisetasVencidas: { motivo: tieneClub, armar(partida) { partida.club.camisetas = { marca: partida.club.camisetas?.marca ?? null, hasta: semanaDeHoy(partida), avisada: true }; return { tipo: 'camisetasVencidas', marca: partida.club.camisetas.marca }; } },
  clubLleno: {
    motivo: tieneClub,
    armar(partida) { const { costo, deja, semanas } = otraMesa(partida); const club = suClub(partida); return { tipo: 'clubLleno', mesas: club.mesas, socios: sociosDelClub(partida.mundo, club.id).length, costo: Math.round(costo), dejaPorSemana: Math.round(Math.max(deja, 0)), semanas: semanas ?? 0 }; },
  },
  clubNoCubre: { motivo: tieneClub, armar: (p) => ({ tipo: 'clubNoCubre', faltan: Math.round(precio(p.economia, 80000)), profesSinPagar: suClub(p).profes.filter((x) => !x.usuario).slice(0, 1).map((x) => x.nombre), semanasQueAguanta: Math.max(0, Math.floor(p.club.caja.saldo / precio(p.economia, 80000))) }) },
  clubEnApuros: { motivo: tieneClub, armar(partida) { endeudarElClub(partida, 1.2); partida.club.caja.enApuros = true; return { tipo: 'clubEnApuros', saldo: Math.round(partida.club.caja.saldo), margen: Math.round(margenDelClub(partida)) }; } },
  clubEnQuiebra: { motivo: tieneClub, armar(partida) { endeudarElClub(partida, CAJA.quiebraEnMargenes + 0.5); return { tipo: 'clubEnQuiebra', saldo: Math.round(partida.club.caja.saldo) }; } },
  clubVendioActivos: {
    motivo: tieneClub,
    armar(partida) {
      endeudarElClub(partida, CAJA.quiebraEnMargenes + 0.5);
      const v = ventaForzosa(partida, { hasta: -margenDelClub(partida) }) ?? { mesas: 0, mejoras: [], centro: false, recupero: 0, seFueron: [] };
      return { tipo: 'clubVendioActivos', mesas: v.mesas, mejoras: v.mejoras, centro: v.centro, recupero: Math.round(v.recupero), sociosQueSeFueron: v.seFueron.length, saldo: Math.round(partida.club.caja.saldo) };
    },
  },
  vendedorReclama: {
    motivo: debeElClub,
    armar({ club: { caja } }) { const deuda = deudaConElVendedor(caja); deuda.atrasadas = Math.max(deuda.atrasadas ?? 0, PAGO_AL_VENDEDOR.seAvisaCon[0]); return { tipo: 'vendedorReclama', atrasadas: deuda.atrasadas, limite: PAGO_AL_VENDEDOR.seLoQuedaCon, faltan: loQueFaltaParaPonerseAlDia(caja) }; },
  },
  vendedorSeQuedaConElClub: {
    motivo: debeElClub,
    armar(partida) {
      const { principal, restante } = deudaConElVendedor(partida.club.caja);
      salirDelClub(partida, 'devolver');
      return { tipo: 'vendedorSeQuedaConElClub', atrasadas: PAGO_AL_VENDEDOR.seLoQuedaCon, pagado: Math.round(principal - restante), debia: Math.round(restante) };
    },
  },
  centroSinPagar: { motivo: tieneCentro, armar(partida) { endeudarElClub(partida, 0.3); centroDe(partida).sinPagar = 1; return { tipo: 'centroSinPagar', semanas: ALTO_RENDIMIENTO.semanasSinPagarParaCerrar - 1 }; } },
  centroCierra: { motivo: tieneCentro, armar: (partida) => ({ tipo: 'centroCierra', recupero: Math.round(cerrarElCentro(partida).recupero) }) },
  centroConLugares: {
    motivo: (p) => tieneCentro(p) ?? (centroDe(p).alumnos.length ? null : M.centroVacio),
    armar(p) { const [a] = centroDe(p).alumnos; a.completo = true; return { tipo: 'centroConLugares', seFueron: [], completaron: [{ id: a.id, nombre: p.mundo.jugadores.find((j) => j.id === a.id).nombre }], dejaronLaClinica: [] }; },
  },
};

/** Los que salen solos: por qué no se provocan. */
const SOLOS = Object.fromEntries(Object.entries(P.salenSolos).map(([tipo, { etapas, motivo }]) => [tipo, { etapas, motivo: () => motivo }]));
const conEtapas = (tabla, etapas) => Object.fromEntries(Object.entries(tabla).map(([tipo, x]) => [tipo, { etapas, ...x }]));
const FRENOS = { ...conEtapas(DE_JUGADOR, JUGADOR), ...conEtapas(DE_LAS_DOS, LAS_DOS), ...conEtapas(DE_ENTRENADOR, ENTRENADOR), ...SOLOS };

// ---------------------------------------------------------------------------------------------------
// Los eventos de vida

const EVENTO = 'evento:';
const eventoDe = (que) => (que.startsWith(EVENTO) ? EVENTOS.lista.find((e) => e.id === que.slice(EVENTO.length)) ?? null : null);

/** La condición que falta, escrita. */
function escribirLaFalta({ que, valor }) {
  const C = P.condiciones;
  if (valor === false) return C.no[que];
  const nombres = que === 'ocupacion' ? P.ocupaciones : P.marcas;
  const escrito = typeof valor === 'object' ? (Array.isArray(valor) ? valor : Object.keys(valor)).map((v) => nombres[v]).join(' o ') : valor;
  return llenar(C[que], { valor: escrito });
}

/** Por qué ese evento no le puede pasar hoy (null si puede). Que ya le haya pasado hace poco no importa. */
function motivoDelEvento(partida, evento) {
  const falta = condicionQueFalta(partida, evento);
  return falta ? escribirLaFalta(falta) : sePuedeElegir(partida, evento) ? null : M.sinOpciones;
}

// ---------------------------------------------------------------------------------------------------

/**
 * Todo lo que puede salir en esta etapa, y lo elegido.
 * @returns {{ elegido: string|null, frenos: Array<{ clave, texto, puede, motivo }>, eventos: Array<{ clave, texto, puede, motivo }> }}
 */
export function loQueSePuedeProvocar(partida) {
  const fila = (clave, texto, motivo) => ({ clave, texto, puede: !motivo, motivo });
  return {
    elegido: partida.provocado ?? null,
    frenos: Object.entries(FRENOS).filter(([, x]) => x.etapas.includes(partida.etapa)).map(([tipo, x]) => fila(tipo, P.nombres[tipo], x.motivo?.(partida) ?? null)),
    eventos: EVENTOS.lista.filter((e) => e.etapas.includes(partida.etapa)).map((e) => fila(`${EVENTO}${e.id}`, e.titulo, motivoDelEvento(partida, e))),
  };
}

/** Por qué no se puede provocar hoy, o null. */
function motivoDeNo(partida, que) {
  const evento = eventoDe(que);
  const freno = Object.hasOwn(FRENOS, que) ? FRENOS[que] : null;
  if (!evento && !freno) return M.noExiste;
  if (!(evento ?? freno).etapas.includes(partida.etapa)) return M.deOtraEtapa;
  return evento ? motivoDelEvento(partida, evento) : freno.motivo?.(partida) ?? null;
}

/** Elige qué sale al terminar esta semana, o se arrepiente (`null`). @returns {{ ok: boolean, motivo?: string }} */
export function provocar(partida, que) {
  if (que === null) { delete partida.provocado; return { ok: true }; }
  const motivo = motivoDeNo(partida, String(que));
  if (motivo) return { ok: false, motivo };
  partida.provocado = que;
  return { ok: true };
}

/**
 * Al terminar la semana: suma lo elegido a los frenos que salieron. Si en esa semana dejó de poderse (cambió de etapa, se fue el último alumno), no sale.
 * @param {Array} frenos los de la semana
 * @returns {{ frenos: Array, provocado: { que: string, salio: boolean, motivo: string|null }|null }} provocado: null si no había nada elegido
 */
export function conLoProvocado(partida, frenos) {
  const que = partida.provocado;
  if (!que) return { frenos, provocado: null };
  delete partida.provocado;
  const motivo = motivoDeNo(partida, que);
  const evento = eventoDe(que);
  const freno = motivo ? null : evento ? dejarPendiente(partida, evento) : FRENOS[que].armar(partida);
  if (!freno) return { frenos, provocado: { que, salio: false, motivo: motivo ?? M.noLlego } };
  // El que ya hubiera salido solo de ese tipo se cambia por este: hay un solo evento de vida, una sola lista de ofertas y una sola lesión.
  return { frenos: [...frenos.filter((f) => f.tipo !== freno.tipo || f.titular !== freno.titular), freno], provocado: { que, salio: true, motivo: null } };
}
