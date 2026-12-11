// IA de partido y tendencias de cada jugador.
// La IA elige golpes según su perfil táctico (tendencias ocultas), el plan del partido y la situación.
// El modo 1 usa la IA para los dos jugadores; el modo 2 reemplaza los primeros golpes por decisiones del jugador.

import { SAQUES, RECEPCIONES, ZONAS, PLANES_TACTICOS, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { proporcionDeAtributo } from '../../data/atributos.js';

/**
 * Perfil táctico: tendencias propias de cada jugador (se generan una vez y se guardan con él).
 * Ejemplo: "saca corto al revés el 60% de las veces".
 */
export function crearPerfilTactico(jugador, azar) {
  const pesos = (claves, base) => Object.fromEntries(claves.map((k) => [k, Math.max(0.05, base + azar.normal(0, 0.5) + (azar.chance(0.3) ? 1.2 : 0))]));
  const perfil = {
    saques: pesos(Object.keys(SAQUES), 1),
    zonasSaque: pesos(ZONAS, 1),
    recepciones: pesos(Object.keys(RECEPCIONES), 1),
    zonasJuego: pesos(ZONAS, 1),
  };
  // Los defensores tocan y empujan más; los atacantes buscan más top y flip.
  if (jugador.estilo === 'defensor') { perfil.recepciones.empujarLargo += 0.8; perfil.recepciones.tocarCorto += 0.5; }
  if (jugador.estilo === 'atacante') { perfil.recepciones.top += 0.6; perfil.recepciones.flip += 0.4; }
  return perfil;
}

/** Lado más débil del rival (lo que una buena lectura táctica detecta). */
function ladoDebil(rival) {
  return rival.atributos.derecha < rival.atributos.reves ? 'derecha' : 'reves';
}

function elegirZona(azar, propio, rival, plan, perfilZonas) {
  if (plan.zonaObjetivo && azar.chance(0.6)) return plan.zonaObjetivo;
  // Con buena lectura táctica se busca más el lado débil del rival.
  if (azar.chance(propio.atributos.lecturaTactica / 180)) return ladoDebil(rival);
  return azar.elegirPonderado(perfilZonas);
}

/**
 * Decisor de IA.
 * @param {object} jugador
 * @param {object} perfil perfil táctico
 * @param {string} planId clave de PLANES_TACTICOS
 * @param {object} azar
 */
export function crearDecisorIA(jugador, perfil, planId, azar) {
  let plan = PLANES_TACTICOS[planId] ?? PLANES_TACTICOS.equilibrado;

  return {
    tipo: 'ia',
    cambiarPlan(nuevoPlanId) { plan = PLANES_TACTICOS[nuevoPlanId] ?? plan; },
    planActual: () => plan,

    elegirSaque(sit) {
      return { tipo: azar.elegirPonderado(perfil.saques), zona: elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasSaque) };
    },

    elegirRecepcion(sit) {
      const efect = EFECTIVIDAD_RECEPCION[sit.saque.tipo];
      const lectura = proporcionDeAtributo(sit.propio.atributos.lecturaTactica);
      const pesos = {};
      for (const [tipo, peso] of Object.entries(perfil.recepciones)) {
        // Quien lee bien se adapta al saque; la agresividad empuja hacia flip y top.
        let p = peso * (1 + efect[tipo] * 4 * lectura);
        if (tipo === 'flip' || tipo === 'top') p *= 0.6 + plan.agresividad;
        pesos[tipo] = Math.max(0.02, p);
      }
      return { tipo: azar.elegirPonderado(pesos), zona: elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasJuego) };
    },

    elegirTercera(sit) {
      const a = plan.agresividad;
      const d = sit.dificultad;
      const pesos = {
        atacarFuerte: Math.max(0.02, (0.55 - d) * 3 * a + (a > 0.7 ? 0.3 : 0)),
        topSeguro: 1,
        colocar: Math.max(0.05, (d - 0.35) * 3 + (1 - a) * 0.4),
      };
      return { tipo: azar.elegirPonderado(pesos), zona: elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasJuego) };
    },

    elegirPeloteo(sit) {
      const a = plan.agresividad;
      const d = sit.dificultad;
      const defensor = sit.propio.estilo === 'defensor';
      const pesos = {
        ataque: Math.max(0.02, (0.6 - d) * 2.5 * a + (sit.pelotaCortada ? -0.2 : 0)),
        top: Math.max(0.1, 1 - Math.abs(d - 0.5)),
        bloqueo: Math.max(0.05, (d - 0.4) * 2 * (defensor ? 0.4 : 1)),
        corte: defensor ? Math.max(0.2, d * 2.5) : 0.02,
      };
      return { tipo: azar.elegirPonderado(pesos), zona: elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasJuego) };
    },
  };
}

/**
 * Tendencias que un jugador ya descubrió del rival durante el partido.
 * Cuanta más lectura táctica, menos puntos hacen falta para verlas.
 * @returns {Array<{ tipo, golpe, zona, porcentaje }>}
 */
export function tendenciasDescubiertas(lector, observacionesRival) {
  const minimo = Math.round(14 - proporcionDeAtributo(lector.atributos.lecturaTactica) * 10);
  const resultado = [];
  for (const tipo of ['saques', 'recepciones']) {
    const obs = observacionesRival[tipo];
    const total = Object.values(obs).reduce((s, n) => s + n, 0);
    if (total < minimo) continue;
    for (const [clave, n] of Object.entries(obs)) {
      const porcentaje = Math.round((n / total) * 100);
      if (porcentaje >= 25) {
        const [golpe, zona] = clave.split(':');
        resultado.push({ tipo, golpe, zona, porcentaje });
      }
    }
  }
  return resultado.sort((x, y) => y.porcentaje - x.porcentaje);
}
