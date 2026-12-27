// El partido de prueba, jugado con el motor de verdad. El motor no espera a nadie: cuando falta una respuesta se corta el partido y, al contestar, se rehace entero desde el
// principio con las mismas semillas y las respuestas ya dadas (tarda unos 4 ms). Es la misma idea que api/enVivo.js, para un solo partido suelto.

import { crearAzar } from '../../../engine/azar.js';
import { crearJugador } from '../../../engine/jugador.js';
import { jugarPartidoPorPasos } from '../../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../../engine/partido/ia.js';
import { esPuntoImportante } from '../../../engine/partido/presion.js';
import { CLAVES_ATRIBUTOS } from '../../../data/atributos.js';
import { SAQUES_DETALLADOS } from '../../../data/golpes.js';
import { armarDecision, minutoVisto, puntoDesde } from '../../../api/decisionesEnVivo.js';

/** El nivel de los dos jugadores en casi todo. */
export const NIVEL = 62;
/** El profe de Medina. */
const PROFE_DEL_RIVAL = { nivel: 60, especialidad: 'tecnica', caracter: 'equilibrado', relacion: 60 };

const DECIDE = { saque: 'elegirSaque', recepcion: 'elegirRecepcion', tercera: 'elegirTercera', peloteo: 'elegirPeloteo' };

class FaltaDecidir extends Error { constructor(decision) { super('falta decidir'); this.decision = decision; } }

/** `nervioso`: si el usuario llega con los nervios de la final o tranquilo; se nota en cómo sale del minuto. */
function losJugadores(azar, nervioso) {
  const crear = (estilo, cambios) => {
    const j = crearJugador({ azar, edad: 21, nivelBase: NIVEL, techoMedio: 90, estilo, sexo: 'm' });
    for (const a of CLAVES_ATRIBUTOS) j.atributos[a] = NIVEL + (cambios[a] ?? 0);
    j.mano = 'diestra';
    return j;
  };
  const usuario = Object.assign(crear('allround', {}), { nombre: 'Nico', esNpc: false, cruces: {} }); usuario.estado.estres = nervioso ? 50 : 12;
  const rival = Object.assign(crear('atacante', { derecha: 6, reves: -5 }), { nombre: 'Medina' }); // con un lado flojo para descubrir
  return { usuario, rival };
}

/** Un partido llega nervioso y el otro tranquilo. */
const vaNervioso = (numero) => numero % 2 === 0;

/** Los dos profes en el banco. Arrancando en el quinto llegan con el minuto sin gastar: hasta ahí no hay nadie (la lista se llena cuando empieza). */
function losBancos(profe, desde) {
  const lista = [null, null]; const sentar = () => { lista[0] = profe; lista[1] = PROFE_DEL_RIVAL; }; if (desde === 'principio') sentar();
  return { lista, alCerrarUnPunto: ([a, b], [mios, suyos]) => { if (a + b === 0 && mios === 2 && suyos === 2) sentar(); } };
}

/**
 * Busca un partido que llegue 8 a 8 en el quinto set jugando la IA por los dos: `{ semilla, arranca, decide }`. Se decide desde el 8 a 8 o, si su profe para antes, desde ese minuto.
 */
function buscarFinal(numero, profe) {
  for (let semilla = 1 + numero * 1000; ; semilla++) {
    const azar = crearAzar(semilla); const { usuario, rival } = losJugadores(azar, vaNervioso(numero)); usuario.perfilTactico = crearPerfilTactico(usuario, azar); const bancos = losBancos(profe, 'quinto');
    let van = 0; let arranca = null; let paro = null; const juego = jugarPartidoPorPasos({ jugadorA: usuario, jugadorB: rival, azar, mejorDe: 5, bancos: bancos.lista });
    for (let paso = juego.next(); !paso.done; paso = juego.next()) {
      const { tipo, marcador, setsGanados: s, lado } = paso.value; if (tipo === 'minuto' && lado === 0) paro = van; if (tipo !== 'punto') continue;
      van += 1; if (s[0] + s[1] < 4) continue;
      if (arranca === null) { arranca = van - 1; bancos.alCerrarUnPunto([0, 0], s); }
      if (marcador[0] === 8 && marcador[1] === 8) return { semilla, arranca, decide: paro ?? van };
    }
  }
}

/**
 * @param {{ desde: 'quinto'|'principio', cuanto: 'importantes'|'todo', profe: object, numero?: number }} op `quinto`: se ve desde que empieza el quinto set. `profe`: el del usuario, como en
 *   `bancos` de engine/partido/minuto.js. `numero`: cuál de los partidos
 */
export function crearPartido({ desde, cuanto, profe, numero = 0 }) {
  const { semilla, arranca, decide } = desde === 'quinto' ? buscarFinal(numero, profe) : { semilla: 1 + numero, arranca: 0, decide: 0 }; // desde qué punto se muestra y desde cuál se decide
  const respuestas = [];
  const pedidos = new Set(); // los puntos que pidió jugar, por número

  /** Juega hasta la próxima decisión: `{ puntos, decision, enCurso, resultado }`. Los puntos de antes del arranque vienen aparte, en `previos`. */
  function avanzar() {
    const azar = crearAzar(semilla);
    const { usuario, rival } = losJugadores(azar, vaNervioso(numero));
    const mira = { lado: 0, usuario, companero: null };
    usuario.perfilTactico = crearPerfilTactico(usuario, azar);
    const ia = crearDecisorIA(usuario, usuario.perfilTactico, 'equilibrado', azar);
    const puntos = []; const bancos = losBancos(profe, desde); let ultima = null; // la situación del último punto
    const suyos = new Set();
    let dadas = 0;
    const pedir = (decision) => { if (dadas === respuestas.length) throw new FaltaDecidir(decision); return respuestas[dadas++]; };
    const juegaEl = (sit) => pedidos.has(puntos.length) || (puntos.length >= decide && (cuanto === 'todo' || esPuntoImportante(sit)));

    const decisor = { tipo: 'usuario', cambiarPlan: ia.cambiarPlan, planActual: ia.planActual };
    for (const [tipo, elegir] of Object.entries(DECIDE)) {
      decisor[elegir] = (sit) => {
        if (!juegaEl(sit)) return ia[elegir](sit);
        suyos.add(puntos.length);
        return pedir(armarDecision(tipo, sit, mira, { detalle: 'tactico' }));
      };
    }
    /** El plan de cada set, también el primero. Arrancando en el quinto no se pide: ya venía jugando. */
    const pedirElPlan = () => { if (desde === 'principio') ia.cambiarPlan(pedir(armarDecision('plan', null, mira, {})).plan); };

    /** Su profe pidió minuto: le hace caso o sigue igual. */
    const decidirElMinuto = ({ lado }) => (lado === 0 ? pedir(armarDecision('minuto', { situacion: ultima, minuto: puntos.at(-1).minuto }, mira, {})) : undefined);

    const estado = { usuario, rival, decision: null, resultado: null };
    try {
      pedirElPlan();
      const juego = jugarPartidoPorPasos({ jugadorA: usuario, jugadorB: rival, decisorA: decisor, azar, mejorDe: 5, entreSets: pedirElPlan, bancos: bancos.lista, decidirElMinuto });
      let paso = juego.next();
      for (; !paso.done; paso = juego.next()) {
        if (paso.value.tipo === 'minuto') puntos.at(-1).minuto = minutoVisto(paso.value, 0);
        if (paso.value.tipo !== 'punto') continue;
        const n = puntos.length; const v = paso.value; ultima = { setNumero: v.set, marcador: v.marcador, setsGanados: v.setsGanados, puntoClave: v.puntoClave, sacadorIndice: v.sacador, enJuego: v.enJuego };
        if (n === arranca) bancos.alCerrarUnPunto([0, 0], v.setsGanados);
        puntos.push({ ...puntoDesde(mira, paso.value, n), sets: paso.value.setsGanados, suyo: suyos.has(n) });
      }
      estado.resultado = { gano: paso.value.ganador === 0, sets: paso.value.sets };
    } catch (e) {
      if (!(e instanceof FaltaDecidir)) throw e;
      estado.decision = e.decision;
    }
    return { ...estado, previos: puntos.slice(0, arranca), puntos: puntos.slice(arranca) };
  }

  return {
    avanzar,
    arranca,
    /** @param {{ tipo: string, zona: string }|{ plan: string|null }} respuesta lo que eligió para la decisión pendiente */
    contestar: (respuesta) => { respuestas.push(respuesta); },
    /** Quiere jugar él ese punto (por número, desde 0). */
    pedirPunto: (n) => { pedidos.add(n); },
  };
}

/** El efecto con que sale un saque. */
export const efectoDelSaque = (golpe) => SAQUES_DETALLADOS[golpe].pelota.efecto;
