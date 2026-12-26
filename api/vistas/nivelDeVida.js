// El nivel de vida del entrenador (v0.100.0): cuánto estrés tiene y por qué, dónde vive, el auto, las vacaciones y lo que puede comprar o vender. Solo lee; las
// reglas están en engine/entrenador/nivelDeVida.js.

import { ESTRES_DEL_ENTRENADOR as E, TEXTOS_DEL_NIVEL_DE_VIDA as T } from '../../data/nivelDeVida.js';
import { estaPasadoDeEstres, costoDeLasVacaciones, motivoDeNoVacaciones } from '../../engine/entrenador/nivelDeVida.js';
import { pesosEnPantalla } from './comun.js';
import { vistaDeLosBienes } from './bienes.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });
const unDecimal = (n) => Math.round(n * 10) / 10;

/** El estrés de hoy, escrito. */
export function estresDelEntrenador({ usuario }) {
  const valor = usuario.estado.estres;
  const [, clave, texto] = E.estados.find(([hasta]) => valor < hasta);
  return { valor: Math.round(valor), estado: clave, texto, alto: estaPasadoDeEstres(usuario), accionesDeMenos: estaPasadoDeEstres(usuario) ? E.accionesDeMenos : 0 };
}

/** Por qué no se puede ir de vacaciones esta semana con lo que ya decidió (null si puede). */
export function porQueNoVacaciones(partida, decisiones = {}) {
  return motivoDeNoVacaciones(partida) ?? (decisiones.curso || decisiones.capacitacion ? 'Esta semana tenés un curso' : partida.economia.saldo < costoDeLasVacaciones(partida) ? 'No te alcanza la plata' : null);
}

export function vistaDelNivelDeVida(partida, decisiones = {}) {
  const semana = partida.entrenador.vida?.semana;
  const porQueNo = porQueNoVacaciones(partida, decisiones);
  return {
    estres: {
      ...estresDelEntrenador(partida), alto: estaPasadoDeEstres(partida.usuario), desdeCuanto: E.alto,
      ultimaSemana: semana ? { cambio: unDecimal(semana.despues - semana.antes), causas: Object.entries(semana.causas).filter(([, puntos]) => Math.abs(puntos) >= 0.05).map(([clave, puntos]) => ({ clave, texto: T.causas[clave], puntos: unDecimal(puntos) })) } : null,
    },
    ...vistaDeLosBienes(partida),
    vacaciones: { costo: monto(costoDeLasVacaciones(partida)), efecto: T.vacaciones, elegidas: Boolean(decisiones.vacaciones), puede: !decisiones.vacaciones && !porQueNo, motivo: decisiones.vacaciones ? null : porQueNo },
  };
}
