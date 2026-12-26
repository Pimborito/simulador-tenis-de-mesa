// El partido de prueba, jugado con el motor de verdad. El motor no espera a nadie: cuando falta una respuesta se corta el partido y, al contestar, se rehace entero desde el
// principio con las mismas semillas y las respuestas ya dadas (tarda unos 4 ms). Es la misma idea que api/enVivo.js, para un solo partido suelto.

import { crearAzar } from '../../../engine/azar.js';
import { crearJugador } from '../../../engine/jugador.js';
import { jugarPartidoPorPasos } from '../../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../../engine/partido/ia.js';
import { esPuntoImportante } from '../../../engine/partido/presion.js';
import { CLAVES_ATRIBUTOS } from '../../../data/atributos.js';
import { SAQUES_DETALLADOS } from '../../../data/golpes.js';
import { armarDecision, puntoDesde } from '../../../api/decisionesEnVivo.js';

const NIVEL = 62;
/** Finales que llegan 8 a 8 en el quinto set jugando la IA por los dos: [semilla, puntos ya jugados]. */
const FINALES = [[3, 91], [27, 89], [54, 98], [99, 84], [103, 97], [110, 95], [121, 89], [133, 94]];

const LECTURAS = { floja: 35, normal: 62, buena: 90 };
const DECIDE = { saque: 'elegirSaque', recepcion: 'elegirRecepcion', tercera: 'elegirTercera', peloteo: 'elegirPeloteo' };

class FaltaDecidir extends Error { constructor(decision) { super('falta decidir'); this.decision = decision; } }

function losJugadores(azar, lectura) {
  const crear = (estilo, cambios) => {
    const j = crearJugador({ azar, edad: 21, nivelBase: NIVEL, techoMedio: 90, estilo, sexo: 'm' });
    for (const a of CLAVES_ATRIBUTOS) j.atributos[a] = NIVEL + (cambios[a] ?? 0);
    j.mano = 'diestra';
    return j;
  };
  const usuario = Object.assign(crear('allround', {}), { nombre: 'Nico', esNpc: false, cruces: {} });
  const rival = Object.assign(crear('atacante', { derecha: 6, reves: -5 }), { nombre: 'Medina' }); // con un lado flojo para descubrir
  return { usuario, rival, lectura: LECTURAS[lectura] };
}

/**
 * @param {{ desde: 'final'|'principio', cuanto: 'importantes'|'todo', lectura: 'floja'|'normal'|'buena', numero?: number }} op `numero`: cuál de los partidos
 */
export function crearPartido({ desde, cuanto, lectura, numero = 0 }) {
  const [semilla, jugados] = FINALES[numero % FINALES.length];
  const arranca = desde === 'final' ? jugados : 0;
  const respuestas = [];
  const pedidos = new Set(); // los puntos que pidió jugar, por número

  /** Juega hasta la próxima decisión: `{ puntos, decision, enCurso, resultado }`. Los puntos de antes del arranque vienen aparte, en `previos`. */
  function avanzar() {
    const azar = crearAzar(semilla);
    const { usuario, rival, lectura: loQueLee } = losJugadores(azar, lectura);
    const mira = { lado: 0, usuario, companero: null };
    usuario.perfilTactico = crearPerfilTactico(usuario, azar);
    const ia = crearDecisorIA(usuario, usuario.perfilTactico, 'equilibrado', azar);
    const puntos = [];
    const suyos = new Set();
    let dadas = 0;
    const pedir = (decision) => { if (dadas === respuestas.length) throw new FaltaDecidir(decision); return respuestas[dadas++]; };
    const juegaEl = (sit) => puntos.length >= arranca && (cuanto === 'todo' || pedidos.has(puntos.length) || esPuntoImportante(sit));

    const decisor = { tipo: 'usuario', cambiarPlan: ia.cambiarPlan, planActual: ia.planActual };
    for (const [tipo, elegir] of Object.entries(DECIDE)) {
      decisor[elegir] = (sit) => {
        if (!juegaEl(sit)) return ia[elegir](sit);
        suyos.add(puntos.length);
        const como = (situacion) => armarDecision(tipo, situacion, mira, { detalle: 'tactico' });
        return pedir({ ...como(sit), numero: puntos.length, creyendo: (efecto) => como({ ...sit, pelotaQueLlega: { ...sit.pelotaQueLlega, efecto } }) });
      };
    }
    const entreSets = ({ sets, setsGanados }) => {
      if (desde === 'final') return;
      const { plan } = pedir({ ...armarDecision('plan', null, mira, {}), titulo: `Set ${sets.length + 1}`, sets, setsGanados });
      ia.cambiarPlan(plan);
    };

    const estado = { usuario: usuario.nombre, rival: rival.nombre, lectura: loQueLee, decision: null, resultado: null };
    try {
      const juego = jugarPartidoPorPasos({ jugadorA: usuario, jugadorB: rival, decisorA: decisor, azar, mejorDe: 5, entreSets });
      let paso = juego.next();
      for (; !paso.done; paso = juego.next()) {
        if (paso.value.tipo !== 'punto') continue;
        const n = puntos.length;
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
    /** @param {{ tipo: string, zona: string }|{ plan: string }} respuesta lo que eligió para la decisión pendiente */
    contestar: (respuesta) => { respuestas.push(respuesta); },
    /** Quiere jugar él ese punto (por número, desde 0). */
    pedirPunto: (n) => { pedidos.add(n); },
  };
}

/** El efecto con que sale un saque. */
export const efectoDelSaque = (golpe) => SAQUES_DETALLADOS[golpe].pelota.efecto;
