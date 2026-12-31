// La puerta única del juego (v0.49). La interfaz (de GPT, de una prueba, de lo que sea) solo manda mensajes y recibe JSON:
//
//   const juego = crearJuego();
//   juego.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deChico' });
//   juego.enviar({ tipo: 'decidir', automatico: true });
//   juego.enviar({ tipo: 'continuar' });                       // pasa la semana
//   juego.enviar({ tipo: 'responder', freno: 'f1', clave: 'entendido' });
//
// Toda respuesta es `{ ok, motivo?, ...datos, estado }`, con `estado` el "dónde estamos" de api/estado.js. Los mensajes y sus
// datos están explicados con ejemplos en api/LEEME.md. Nada que salga de acá es un objeto vivo del motor: todo es JSON,
// así que la misma puerta sirve en un Web Worker (api/trabajador.js).

import { crearPartida } from '../engine/carrera/partida.js';
import { pasarSemana, responderEnVivo, bloqueDeSesion, retomarPartidoEnVivo } from './enVivo.js';
import { ajustesDeArranque, cambiarAjustes, vistaDeAjustes } from './ajustes.js';
import { decisionesDeLaSemana } from '../engine/carrera/decisorAutomatico.js';
import { quitarEstudio } from '../engine/carrera/escuela.js';
import { describirFreno, aplicarRespuesta, FRENOS_QUE_SE_RECALCULAN } from './frenos.js';
import { acciones, hacerAccion } from './acciones.js';
import { estadoDelJuego } from './estado.js';
import { catalogoDeArte } from './arte.js';
import { verPantalla } from './pantallas.js';
import * as entrenador from './entrenador.js';
import { cuidarLoDecidido } from './loDecidido.js';
import * as jugador from './jugador.js';
import { romperElSobre, pegarFiguritas } from '../engine/carrera/album.js';
import { contratarCommunityManager, despedirCommunityManager, rescindirSponsor } from '../engine/redes/redes.js';
import { nombreDelTitulo } from './vistas/legado.js';
import { elegirPlanTactico } from '../engine/carrera/planTactico.js';
import { invitarPareja, cortarPareja } from '../engine/carrera/parejaDeDobles.js';
import { arreglarCasa, comprarBien, hacerLugar, venderBien } from '../engine/economia/bienes.js';
import { elegirEquipoPersonal } from '../engine/carrera/equipoPersonal.js';
import { abrirElCentro, anotarEnLaClinica, cambiarEntrenador, cerrarElCentro, sacarDelCentro, sumarAlCentro } from '../engine/club/altoRendimiento.js';
import { abrirEscuelita, cambiarEscuelita, cerrarEscuelita, sumarTalento } from '../engine/entrenador/escuelita.js';
import { contratarEnSuEquipo, despedirDeSuEquipo } from '../engine/entrenador/equipoPropio.js';
import { mensajesDeGuardado, autoguardar } from './guardar.js';
import { mensajesDePrueba } from './vidaDePrueba.js';
import { conLoProvocado } from '../engine/vidaDePrueba/provocar.js';
import { vistaDeLaProximaVida } from './vistas/empezar.js';
import { familiaDeLaProximaVida } from '../engine/carrera/renacer.js';
import { sortearFamilia } from '../engine/economia/familia.js';
import { crearAzar } from '../engine/azar.js';
import { ARRANQUES } from '../data/carrera.js';
import { CLUBES } from '../data/clubes.js';
import { FAMILIAS } from '../data/economia.js';

const NOTA_DE_LA_FAMILIA = 'proximaFamilia';

export const CADA_CUANTO_AUTOGUARDA = 13;

// Las decisiones de la semana que acepta cada etapa (el resto de las claves se rechaza).
const DECISIONES = {
  jugador: ['plantilla', 'pedido', 'curso', 'prestamo', 'inscripciones', 'campamento', 'pideElDobles', 'faltaAlEquipo', 'juegaLesionado'],
  entrenador: ['charlas', 'psicologo', 'videos', 'kinesiologia', 'aceptarPedidos', 'presencia', 'planes', 'plan', 'planGeneral', 'scouting', 'reclutar', 'giras', 'beca', 'vacaciones', 'familia',
    'capacitacion', 'reventa', 'organizarTmt', 'publicar', 'tecnico', 'curso', 'prestamo', 'club'],
};

/** Las decisiones que se le pasan al motor: en el entrenador, con la forma completa. */
const completas = (sesion) => (sesion.partida.etapa === 'entrenador' ? entrenador.completarDecisiones(sesion.decisiones) : sesion.decisiones);

const sinFunciones = (objeto) => Object.fromEntries(Object.entries(objeto).filter(([, v]) => typeof v !== 'function'));

/** Un título de la semana con su nombre escrito: los del usuario son la clave sola; los de sus alumnos, { alumnoId, titulo }. */
const conNombreDeTitulo = (t) => (typeof t === 'string' ? t : { ...t, texto: nombreDelTitulo(t.titulo) });

/**
 * @param {object} [op]
 * @param {object} [op.partida] una partida ya armada (para probar)
 * @param {object} [op.guardado] lo que devuelve crearGuardado() (guardado/guardado.js); sin esto, los mensajes de guardado dan error
 * @param {boolean} [op.autoguardar] si se autoguarda al terminar de contestar lo de cada semana (solo con `guardado`; true por defecto)
 */
export function crearJuego({ partida = null, guardado = null, autoguardar: conAutoguardado = true } = {}) {
  const sesion = { partida, frenos: [], decisiones: {}, ticker: null, autoguardar: conAutoguardado, ...ajustesDeArranque(), enVivo: null };

  const estado = () => estadoDelJuego(sesion.partida, sesion);
  const listo = (datos = {}) => ({ ok: true, ...datos, estado: estado() });
  const error = (motivo) => ({ ok: false, motivo, estado: estado() });
  const exigirPartida = () => { if (!sesion.partida) throw new Error('No hay una partida: mandá primero "nuevaPartida"'); };

  /** La familia que le toca a la próxima partida: se sortea una vez y queda anotada en el dispositivo, así volver a entrar no la cambia. */
  async function laProximaFamilia() {
    sesion.proximaFamilia ??= await guardado?.leerNota(NOTA_DE_LA_FAMILIA) ?? null;
    if (!FAMILIAS[sesion.proximaFamilia]) {
      sesion.proximaFamilia = sortearFamilia(crearAzar(Math.floor(Math.random() * 2 ** 32)));
      await guardado?.anotar(NOTA_DE_LA_FAMILIA, sesion.proximaFamilia);
    }
    return sesion.proximaFamilia;
  }

  /** Jugada la primera semana de una partida nueva, esa familia ya se usó: a la próxima le toca otra. */
  function gastarLaFamilia() {
    if (!sesion.estrenaFamilia) return;
    Object.assign(sesion, { estrenaFamilia: false, proximaFamilia: null });
    guardado?.anotar(NOTA_DE_LA_FAMILIA, null).catch(() => null);
  }

  /** Quita de la cola los frenos que ya no tienen sentido porque la etapa cambió (los avisos se quedan). */
  function purgarFrenos() {
    sesion.frenos = sesion.frenos.filter((f) => f.etapa === sesion.partida.etapa || !f.pideDecidir);
  }

  /** Las decisiones con que arranca cada semana: las del entrenador llevan su forma (presencia explícita); las del jugador, nada. */
  const decisionesDeArranque = () => (sesion.partida?.etapa === 'entrenador' ? entrenador.decisionesVacias() : {});
  /** Pasa una decisión interactiva (de api/entrenador.js o api/jugador.js) con las reglas de "solo antes de jugar la semana". Sin etapa vale en todas. */
  function interactiva(etapa, hacer) {
    exigirPartida();
    if (sesion.frenos.length) return error('Hay algo para contestar antes de decidir la semana');
    if (etapa && sesion.partida.etapa !== etapa) return error(`Esto es para la etapa ${etapa} y ahora estás en la etapa ${sesion.partida.etapa}`);
    const r = hacer(sesion.partida, sesion.decisiones);
    return r.ok ? listo() : error(r.motivo);
  }

  /** Algo que se maneja igual de jugador que de entrenador (sus redes, su casa y su auto). */
  const enLasDosEtapas = (hacer) => (sesion.partida?.etapa === 'retirado' ? error('La vida terminó: ya no se puede') : interactiva(null, hacer));

  /** Algo del álbum, en cualquier etapa: contesta además qué figuritas se movieron. */
  function conFiguritas(hacer) {
    let figuritas;
    const r = interactiva(null, (p) => { const hecho = hacer(p); figuritas = hecho.figuritas; return hecho; });
    return r.ok ? { ...r, figuritas } : r;
  }

  /** Lo que un entrenador tiene que elegir antes de seguir y el motor no avisa hasta la semana: su tipo y, sin club, una propuesta. */
  function frenosDelEntrenador() {
    const { partida } = sesion;
    if (partida?.etapa !== 'entrenador') return;
    const { entrenador, ofertasPendientes } = partida;
    const pedir = (tipo, falta) => {
      if (!falta || sesion.frenos.some((f) => f.publico.tipo === tipo)) return;
      const { publico, motor } = describirFreno(partida, { tipo });
      sesion.frenos.push({ publico, motor, etapa: 'entrenador', pideDecidir: true });
    };
    pedir('tipoDeEntrenador', !entrenador.tipo);
    pedir('sinClub', !entrenador.rol && ofertasPendientes.entrenador.length > 0);
  }

  /** Autoguarda cuando no queda nada por contestar, cada `CADA_CUANTO_AUTOGUARDA` semanas de juego (guardar pesa: ~9 MB sin comprimir al final de una vida). */
  function guardarSiCorresponde() {
    if (!guardado || !sesion.autoguardar || sesion.frenos.length || !sesion.partida) return null;
    if (sesion.partida.mundo.semana % CADA_CUANTO_AUTOGUARDA !== 1) return null;
    const promesa = autoguardar(guardado, conSesion(sesion.partida)).catch(() => null);
    sesion.ultimoGuardado = promesa;
    return 'en curso';
  }

  /** La partida con el bloque de sesión que se guarda con ella: las decisiones de la semana y el partido en vivo a medias (formato 14). */
  const conSesion = (partida) => ({ ...partida, sesionGuardada: bloqueDeSesion(sesion) });

  /** Con un partido en vivo a medias se autoguarda al llegar a la primera decisión de cada set (3 a 5 veces por partido). */
  function autoguardarAlEmpezarSet(freno) {
    if (!guardado || !sesion.autoguardar || !sesion.enVivo) return null;
    const { decision, partido } = freno.publico.datos ?? {};
    const set = decision?.situacion?.set;
    if (set === undefined || partido === undefined) return null;
    const marca = `${sesion.partida.mundo.semana}:${partido.numero}:${set}`;
    if (sesion.setAutoguardado === marca) return null;
    sesion.setAutoguardado = marca;
    sesion.ultimoGuardado = autoguardar(guardado, conSesion(sesion.partida)).catch(() => null);
    return 'en curso';
  }

  /**
   * Termina de pasar la semana (o deja en pausa el partido en vivo que la frenó): deja los frenos, el ticker y las decisiones de
   * la semana siguiente.
   * @param {{ resultado?: object, freno?: object, partidosJugados?: Array, etapa?: string }} r lo que devuelve `pasarSemana`
   */
  function cerrarSemana(r, { retomando = false } = {}) {
    if (r.freno) {
      sesion.frenos = [r.freno];
      const autoguardado = retomando ? null : autoguardarAlEmpezarSet(r.freno);
      return listo({ ...(r.partidoTerminado ? { partidoTerminado: r.partidoTerminado } : {}), ...(autoguardado ? { autoguardado } : {}) });
    }
    gastarLaFamilia();
    sesion.ticker = r.resultado.mundo?.eventos?.map((e) => e.detalle) ?? null;
    sesion.decisiones = decisionesDeArranque();
    const { frenos, provocado } = conLoProvocado(sesion.partida, r.resultado.frenos);
    sesion.frenos = frenos.map((f) => {
      const { publico, motor } = describirFreno(sesion.partida, f);
      return { publico, motor, etapa: r.etapa, pideDecidir: publico.opciones.length > 1 || publico.opciones[0].clave !== 'entendido' };
    });
    purgarFrenos();
    frenosDelEntrenador();
    const pendiente = guardarSiCorresponde();
    return listo({ ...(provocado ? { provocado } : {}), titulos: (r.resultado.titulos ?? []).map(conNombreDeTitulo), partidosEnVivo: r.partidosJugados ?? [], ...(r.partidoTerminado ? { partidoTerminado: r.partidoTerminado } : {}), ...(r.resultado.acciones?.presencia?.enVivo?.length ? { partidosDelBanco: r.resultado.acciones.presencia.enVivo } : {}), ...(pendiente ? { autoguardado: pendiente } : {}) });
  }

  /** Pone una partida en la sesión, sin nada de la que había. */
  function empezar(partida, { ticker = null } = {}) {
    Object.assign(sesion, { partida, frenos: [], enVivo: null, ticker, setAutoguardado: null });
    sesion.decisiones = decisionesDeArranque();
    frenosDelEntrenador();
  }

  /** Por qué hoy no se puede guardar, o null. Con un partido en vivo a medias sí (queda en el archivo); con cualquier otra cosa pendiente, no. */
  const motivoDeNoGuardar = () => (sesion.frenos.some((f) => !f.motor?.enVivo) || sesion.frenos.length > 1 ? 'Hay algo para contestar: guardá cuando termines de contestar' : null);

  /** Antes de abrir una vida de prueba, deja guardada la vida normal que se estaba jugando. Devuelve el motivo si no se puede. */
  async function guardarLaVidaNormal() {
    if (!guardado || !sesion.partida || sesion.partida.dePrueba) return null;
    const motivo = motivoDeNoGuardar();
    if (!motivo) await autoguardar(guardado, conSesion(sesion.partida));
    return motivo;
  }

  /** Hace un cambio en la partida cuidando lo decidido para la semana. Devuelve lo que se perdió (vacío si `hacer` devuelve false: no cambió nada). */
  function conLoDecidido(hacer) {
    const sacarLoImposible = sesion.partida.etapa === 'retirado' ? () => [] : cuidarLoDecidido(sesion.partida, sesion.decisiones);
    return hacer() ? sacarLoImposible() : [];
  }

  const mensajes = {
    estado: () => listo(),

    ver: (m) => {
      exigirPartida();
      const { tipo, ...pedido } = m;
      if (sesion.partida.etapa === 'entrenador') entrenador.completarDecisiones(sesion.decisiones);
      const r = verPantalla(sesion.partida, sesion.decisiones, sesion.ticker, pedido);
      return r.ok ? listo({ pantalla: r.pantalla, datos: r.datos, marco: r.marco }) : error(r.motivo);
    },

    alternar: (m) => interactiva('entrenador', (p, d) => entrenador.alternar(p, d, m)),
    aceptarTodos: () => interactiva('entrenador', (p, d) => entrenador.aceptarTodos(p, d)),
    plan: (m) => interactiva('entrenador', (p, d) => entrenador.elegirPlan(p, d, m)),
    presencia: (m) => interactiva('entrenador', (p, d) => entrenador.alternarPresencia(p, d, m)),
    sesionDelAlumno: (m) => interactiva('entrenador', (p, d) => entrenador.elegirSesion(p, d, m)),
    comprarBien: (m) => enLasDosEtapas((p) => comprarBien(p, m.que)),
    venderBien: (m) => enLasDosEtapas((p) => venderBien(p, m.que)),
    hacerLugar: () => enLasDosEtapas(hacerLugar),
    arreglarCasa: () => enLasDosEtapas(arreglarCasa),
    vacaciones: (m) => interactiva('entrenador', (p, d) => entrenador.irDeVacaciones(p, d, m)),
    familia: (m) => interactiva('entrenador', (p, d) => entrenador.estarEnFamilia(p, d, m)),
    equipoPersonal: (m) => interactiva('jugador', (p) => elegirEquipoPersonal(p, m.nivel ?? null)),
    equipoPropio: (m) => interactiva('entrenador', (p) => (m.contratar === false ? despedirDeSuEquipo(p, m.puesto) : contratarEnSuEquipo(p, m.puesto))),
    abrirEscuelita: ({ zona, nombre, dias }) => interactiva('entrenador', (p) => abrirEscuelita(p, { zona, nombre, dias })),
    cambiarEscuelita: ({ dias, nombre }) => interactiva('entrenador', (p) => cambiarEscuelita(p, { dias, nombre })),
    cerrarEscuelita: () => interactiva('entrenador', (p) => cerrarEscuelita(p)),
    sumarTalento: () => interactiva('entrenador', (p) => sumarTalento(p)),
    abrirAltoRendimiento: ({ entrenador: tipo }) => interactiva('entrenador', (p) => abrirElCentro(p, tipo)),
    entrenadorDeAltoRendimiento: ({ entrenador: tipo }) => interactiva('entrenador', (p) => cambiarEntrenador(p, tipo)),
    cerrarAltoRendimiento: () => interactiva('entrenador', (p) => cerrarElCentro(p)),
    alumnoDeAltoRendimiento: ({ id, entra = true }) => interactiva('entrenador', (p) => (entra ? sumarAlCentro(p, id) : sacarDelCentro(p, id))),
    clinicaDeAltoRendimiento: ({ id, entra = true }) => interactiva('entrenador', (p) => (entra ? anotarEnLaClinica(p, id) : sacarDelCentro(p, id))),
    pagarGira: (m) => interactiva('entrenador', (p, d) => entrenador.pagarGira(p, d, m)),
    pagarBeca: (m) => interactiva('entrenador', (p, d) => entrenador.pagarBeca(p, d, m)),

    usarPropuesta: () => interactiva('entrenador', (p, d) => entrenador.usarPropuesta(p, d)),
    descartarPropuesta: () => interactiva('entrenador', (p, d) => entrenador.descartarPropuesta(p, d)),

    poner: (m) => interactiva('jugador', (p, d) => jugador.ponerEnFranja(p, d, m)),
    quitarEstudio: (m) => interactiva('jugador', (p, d) => quitarEstudio(d, m)),
    descartarPlantilla: () => interactiva('jugador', (p, d) => jugador.dejarLaPlantillaComoEstaba(p, d)),
    usarPlanDelProfe: () => interactiva('jugador', (p, d) => jugador.usarPlanDelProfe(p, d)),
    repetirPlanDelProfe: (m) => interactiva('jugador', (p, d) => jugador.repetirElPlan(p, d, m)),
    pedirEjercicio: (m) => interactiva('jugador', (p, d) => jugador.pedirEjercicio(p, d, m)),
    inscribir: (m) => interactiva('jugador', (p, d) => jugador.inscribirse(p, d, m)),
    elegirPlanTactico: (m) => interactiva('jugador', (p) => elegirPlanTactico(p, m.plan)),
    invitarPareja: (m) => {
      let respuesta;
      const r = interactiva('jugador', (p) => { respuesta = invitarPareja(p, m.id); return respuesta; });
      return r.ok ? { ...r, respuesta: { acepto: respuesta.acepto, texto: respuesta.texto } } : r;
    },
    cortarPareja: () => interactiva('jugador', (p) => cortarPareja(p)),
    anotarseAfuera: (m) => interactiva('jugador', (p, d) => jugador.anotarseAfuera(p, d, m)),
    pedirDobles: (m) => interactiva('jugador', (p, d) => jugador.pedirElDobles(p, d, m)),
    noIrConLaSeleccion: (m) => interactiva('jugador', (p, d) => jugador.noIrConLaSeleccion(p, d, m)),
    noIrALaConcentracion: (m) => {
      let sePerdio = [];
      const r = interactiva('jugador', (p, d) => {
        let hecho;
        const caido = conLoDecidido(() => { hecho = jugador.noIrALaConcentracion(p, d, m); return hecho.ok; });
        sePerdio = [...(hecho.sePerdio ?? []), ...caido];
        return hecho;
      });
      return r.ok ? { ...r, sePerdio } : r;
    },
    volverDeEuropa: (m) => interactiva('jugador', (p, d) => jugador.pedirVolverDeEuropa(p, d, m)),
    renovarEnEuropa: (m) => interactiva('jugador', (p, d) => jugador.pedirRenovarEnEuropa(p, d, m)),
    faltarAlEquipo: (m) => interactiva('jugador', (p, d) => jugador.faltarAlEquipo(p, d, m)),
    jugarLesionado: (m) => interactiva('jugador', (p, d) => jugador.jugarLesionado(p, d, m)),
    prestamo: (m) => interactiva('jugador', (p, d) => jugador.pedirPrestamoDeLaSemana(p, d, m)),
    campamento: (m) => interactiva('jugador', (p, d) => jugador.elegirCampamento(p, d, { tipo: m.tipoDeCampamento })),

    communityManager: (m) => enLasDosEtapas((p) => (m.contratar === false ? despedirCommunityManager(p) : contratarCommunityManager(p))),
    romperContrato: (m) => enLasDosEtapas((p) => rescindirSponsor(p, m.id)),

    romperSobre: () => conFiguritas(romperElSobre),
    pegarFiguritas: (m) => conFiguritas((p) => pegarFiguritas(p, m.ids ?? null)),

    proximaVida: async ({ modo = 'nuevo', arranque = 'deChico', edad, pasado }) => {
      if (!ARRANQUES[arranque]) return error(`Arranque desconocido: ${arranque}`);
      const { partida } = sesion;
      if (partida?.etapa === 'retirado') return listo(vistaDeLaProximaVida(partida.mundo, { familia: familiaDeLaProximaVida(partida, modo), arranque, edad, pasado, indice: partida.economia.indice }));
      return listo(vistaDeLaProximaVida({ clubes: CLUBES }, { familia: await laProximaFamilia(), arranque, edad, pasado }));
    },

    nuevaPartida: (m) => {
      const { tipo, ...datos } = m;
      const partida = crearPartida({ semilla: datos.semilla ?? Math.floor(Math.random() * 1e9), arranque: datos.arranque, zona: datos.zona, clubId: datos.clubId, edad: datos.edad, sexo: datos.sexo, nombre: datos.nombre, estilo: datos.estilo, familia: datos.familia ?? (datos.dePrueba ? undefined : sesion.proximaFamilia ?? undefined), aspecto: datos.aspecto, pasado: datos.pasado, tipoDeEntrenador: datos.tipoDeEntrenador, mundo: datos.mundo });
      if (datos.dePrueba) partida.dePrueba = true;
      sesion.estrenaFamilia = !datos.familia && !datos.dePrueba && Boolean(sesion.proximaFamilia);
      empezar(partida);
      return listo();
    },

    decidir: (m) => {
      exigirPartida();
      if (sesion.frenos.length) return error('Hay algo para contestar antes de decidir la semana');
      if (sesion.partida.etapa === 'retirado') return error('La vida terminó: no hay semana para decidir');
      const permitidas = DECISIONES[sesion.partida.etapa];
      if (m.automatico) Object.assign(sesion.decisiones, sinFunciones(decisionesDeLaSemana(sesion.partida)));
      if (sesion.partida.etapa === 'entrenador' && m.decision) entrenador.completarDecisiones(sesion.decisiones);
      for (const [clave, valor] of Object.entries(m.decision ?? {})) {
        if (!permitidas.includes(clave)) return error(`La decisión "${clave}" no existe en la etapa ${sesion.partida.etapa}. Las que hay: ${permitidas.join(', ')}`);
        if (typeof valor === 'function') return error(`La decisión "${clave}" tiene que ser un dato, no una función`);
        const pedido = clave === 'pedido' ? jugador.pedirEjercicio(sesion.partida, sesion.decisiones, { ejercicio: valor }) : null; // el mismo control que el mensaje
        if (pedido && !pedido.ok) return error(pedido.motivo);
        if (!pedido) sesion.decisiones[clave] = valor;
      }
      if (sesion.partida.etapa === 'jugador' && (m.automatico || m.decision?.plantilla)) sesion.decisiones.modoDelPlan = null; // esa semana ya no es la del plan del profe
      return listo();
    },

    accion: (m) => {
      exigirPartida();
      if (sesion.frenos.length) return error('Hay algo para contestar antes de hacer una acción');
      const { etapa } = sesion.partida;
      const sacarLoImposible = etapa === 'retirado' ? null : cuidarLoDecidido(sesion.partida, sesion.decisiones);
      const r = hacerAccion(sesion.partida, { id: m.id, parametros: m.parametros });
      if (!r.ok) return error(r.motivo);
      const cambioDeEtapa = sesion.partida.etapa !== etapa; // con otra vida u otra etapa la semana se decide de cero
      if (cambioDeEtapa) sesion.decisiones = decisionesDeArranque();
      const sePerdio = cambioDeEtapa ? [] : sacarLoImposible();
      frenosDelEntrenador();
      return listo({ resultado: r.resultado ?? null, sePerdio });
    },

    arte: () => listo({ arte: catalogoDeArte() }),

    ajustes: (m) => {
      const r = cambiarAjustes(sesion, m);
      return r.ok ? listo({ ajustes: vistaDeAjustes(sesion) }) : error(r.motivo);
    },

    ...mensajesDeGuardado(guardado, sesion, {
      puedeGuardar: motivoDeNoGuardar,
      conSesion,
      alCargar: (cargada) => {
        const bloque = cargada.sesionGuardada;
        delete cargada.sesionGuardada;
        Object.assign(sesion, { partida: cargada, estrenaFamilia: false, frenos: [], enVivo: null, ticker: null, setAutoguardado: null, decisiones: decisionesDeArranque() });
        // Las decisiones de la semana que todavía no se jugó vuelven como estaban.
        if (bloque?.etapa === cargada.etapa && bloque.decisiones) sesion.decisiones = bloque.decisiones;
        if (!bloque?.enVivo) { frenosDelEntrenador(); return; } // una partida de antes de los tipos pregunta el suyo al cargar
        try {
          const freno = retomarPartidoEnVivo(sesion, bloque);
          cerrarSemana(freno, { retomando: true });
          if (sesion.frenos[0]) sesion.setAutoguardado = `${cargada.mundo.semana}:${sesion.frenos[0].publico.datos?.partido?.numero}:${sesion.frenos[0].publico.datos?.decision?.situacion?.set}`;
        } catch (e) {
          Object.assign(sesion, { enVivo: null, frenos: [], decisiones: decisionesDeArranque() });
          throw new Error(`No se pudo retomar el partido guardado (${e.message}). La partida quedó al empezar esa semana, sin el partido.`);
        }
      },
    }),

    ...mensajesDePrueba(sesion, { empezar, guardarLaVidaNormal, conLoDecidido }),

    continuar: () => {
      exigirPartida();
      if (sesion.frenos.length) return error('Hay algo para contestar antes de seguir');
      if (sesion.partida.etapa === 'retirado') return error('La vida terminó: hay que empezar otra (acción "renacer")');
      return cerrarSemana(pasarSemana(sesion, completas(sesion)));
    },

    responder: (m) => {
      exigirPartida();
      const indice = sesion.frenos.findIndex((f) => f.publico.id === m.freno);
      if (indice < 0) return error(`No hay un freno "${m.freno}" esperando`);
      const f = sesion.frenos[indice];
      const clave = m.clave === 'porDefecto' ? f.publico.porDefecto : m.clave;
      if (f.motor?.enVivo) {
        const r = responderEnVivo(sesion, clave);
        return r.ok ? cerrarSemana(r) : error(r.motivo);
      }
      if (!f.publico.opciones.some((o) => o.clave === clave)) return error(`La opción "${clave}" no existe en este freno. Las que hay: ${f.publico.opciones.map((o) => o.clave).join(', ')}`);
      const r = aplicarRespuesta(sesion.partida, f.motor, clave, sesion);
      if (!r.ok) return error(r.motivo ?? 'No se pudo');
      if (r.sigue && FRENOS_QUE_SE_RECALCULAN.has(f.publico.tipo)) {
        const nuevo = describirFreno(sesion.partida, f.motor);
        sesion.frenos[indice] = { ...f, publico: { ...nuevo.publico } };
      } else sesion.frenos.splice(indice, 1);
      purgarFrenos();
      if (!sesion.frenos.length) frenosDelEntrenador();
      if (!sesion.frenos.length) guardarSiCorresponde();
      return listo();
    },

    responderTodos: () => {
      exigirPartida();
      let guarda = 0;
      while (sesion.frenos.length && guarda++ < 200) {
        const r = mensajes.responder({ freno: sesion.frenos[0].publico.id, clave: 'porDefecto' });
        if (!r.ok) return r;
      }
      return listo();
    },
  };

  return {
    /** Recibe un mensaje y devuelve JSON. Nunca tira: un error sale como `{ ok: false, motivo }`. */
    enviar(mensaje) {
      const manejador = mensajes[mensaje?.tipo];
      if (!manejador) return error(`Mensaje desconocido: "${mensaje?.tipo}". Los que hay: ${Object.keys(mensajes).join(', ')}`);
      try {
        const respuesta = manejador(mensaje);
        const conEstado = (r) => (r.estado ? r : { ...r, estado: estado() });
        // Los mensajes de guardado devuelven una promesa: un error adentro también sale como `{ ok: false, motivo }`.
        return typeof respuesta?.then === 'function' ? respuesta.then(conEstado, (e) => error(e.message)) : conEstado(respuesta);
      } catch (e) {
        return error(e.message);
      }
    },
    /** Espera a que termine el último autoguardado (para las pruebas y para cerrar la pestaña). */
    esperarGuardado: () => sesion.ultimoGuardado ?? Promise.resolve(),
    /** Solo para las pruebas del motor: la partida viva. La interfaz no la usa. */
    _partida: () => sesion.partida,
  };
}
