// La semana que arma el profe (v0.81), para mirarla antes de usarla: la calcula engine/carrera/planDelProfe.js y acá se escribe para la pantalla.

import { CARACTERES_PROFE } from '../../data/clubes.js';
import { ACTIVIDADES, DIAS, FRANJAS } from '../../data/actividades.js';
import { planDelProfe, avisoDelPlan, esLaMismaSemana, plantillaDeArranque } from '../../engine/carrera/planDelProfe.js';
import { precioDeLaActividad } from '../../engine/economia/semanaDelJugador.js';
import { pesosEnPantalla } from './comun.js';
import { vistaDeLosDias } from './jugador.js';

/**
 * El aviso del profe cuando la semana que armó una vez ya no va con cómo está el jugador (v0.81.1), con el mensaje que la arma de nuevo; `null` si no
 * hay nada que avisar. Mira lo decidido esta semana: apenas se usa el plan nuevo, se va.
 */
export function vistaDelAvisoDelPlan(partida, decisiones = {}) {
  const aviso = avisoDelPlan(partida, decisiones.modoDelPlan === undefined ? partida.usuario.modoDelPlan : decisiones.modoDelPlan);
  return aviso && { texto: aviso.texto, antes: aviso.antes, ahora: aviso.ahora, accion: { mensaje: 'usarPlanDelProfe', texto: 'Que la arme de nuevo' } };
}

/**
 * Pantalla `planDelProfe` (jugador): la semana que propone el profe, por qué, lo que sugiere pagar aparte y si ya está puesta. Pedirla no cambia nada:
 * para usarla está el mensaje `usarPlanDelProfe` y, para que la arme siempre, `repetirPlanDelProfe`. Cada sugerencia trae el `poner` que la suma.
 */
export function vistaDelPlanDelProfe(partida, decisiones = {}) {
  const { usuario, economia } = partida;
  const actual = decisiones.plantilla ?? usuario.plantilla;
  const plan = planDelProfe(partida, actual);
  const repite = Boolean(usuario.semanaDelProfe);
  if (!plan) return { disponible: false, motivo: 'No hay profe que te arme la semana (vivís afuera o tu club no tiene).', repite, profe: null, texto: null, tipoDeSemana: null, motivos: [], dias: [], resumen: [], sugerencias: [], enUso: false };
  const cuantas = {};
  for (const dia of DIAS) for (const franja of FRANJAS) { const { tipo } = plan.plantilla[dia][franja]; cuantas[tipo] = (cuantas[tipo] ?? 0) + 1; }
  return {
    disponible: true, motivo: null, repite,
    profe: { nombre: plan.profe.nombre, caracter: { clave: plan.profe.caracter, nombre: CARACTERES_PROFE[plan.profe.caracter]?.nombre ?? plan.profe.caracter } },
    texto: plan.texto, tipoDeSemana: plan.modo, motivos: plan.motivos,
    dias: vistaDeLosDias(partida, plan.plantilla),
    resumen: Object.entries(cuantas).map(([tipo, franjas]) => ({ tipo, nombre: tipo === 'hobby' ? 'Hobbies' : ACTIVIDADES[tipo]?.nombre ?? tipo, franjas })),
    sugerencias: plan.sugerencias.map((s) => {
      const pesos = precioDeLaActividad(economia, s.clave);
      return { clave: s.clave, nombre: ACTIVIDADES[s.clave].nombre, texto: s.texto, costo: pesos === null ? null : { valor: Math.round(pesos), texto: pesosEnPantalla(pesos) }, poner: { dia: s.dia, franja: s.franja, actividad: s.actividad } };
    }),
    enUso: esLaMismaSemana(decisiones.plantilla ?? plantillaDeArranque(partida), plan.plantilla),
  };
}
