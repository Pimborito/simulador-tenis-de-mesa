// Las redes sociales y las marcas (v0.41), de jugador y de entrenador: desde qué edad se tienen, los seguidores y cómo vienen, el community manager, los contratos con lo que le falta
// publicar en cada uno (v0.123.0) y las ofertas. Solo lee. Las reglas están en engine/redes/.

import { pesosEnPantalla } from './comun.js';
import { cantidad } from '../formato.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { REDES, SPONSORS } from '../../data/redes.js';
import { plantillaDeArranque } from '../../engine/carrera/planDelProfe.js';
import { precio } from '../../engine/economia/cuenta.js';
import { llenar } from '../../engine/textos.js';
import { comoVanLosContratos } from '../../engine/redes/sponsors.js';
import { comoEntraLaMarca, comoVienenLosSeguidores, motivoDeNoContratarCommunityManager, motivoDeNoRescindir, multaPorRescindir, resumenDeRedes, sueldoDelCommunityManager } from '../../engine/redes/redes.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });
const conSigno = (n) => ({ valor: n, texto: `${n > 0 ? '+' : n < 0 ? '-' : ''}${Math.abs(n).toLocaleString('es-AR')}` });

/** El aviso de un contrato que cierra el ciclo esta semana sin lo que pidió, o null. */
function avisoDe({ marca, faltas }, { semanas, sinCubrir }, multa) {
  if (semanas !== 1 || !sinCubrir) return null;
  const rompe = faltas + 1 >= SPONSORS.faltasParaRescindir;
  return `Es la última semana para cumplirle a ${marca}: te falta ${cantidad(sinCubrir, 'publicación', 'publicaciones')}. Si no, te cobra ${multa.texto} de multa${rompe ? ' y rompe el contrato' : ''}.`;
}

/**
 * Lo que lleva publicado para cada marca en este ciclo, por id de contrato: `{ hechas, faltan, sinCubrir, semanas, faltas, faltasMaximas, multa, aviso }`. `faltan` son todas las que
 * faltan; `sinCubrir`, las que quedan cuando se descuentan las del community manager y las que ya puso para esta semana. `semanas` cuenta esta; null si el
 * contrato termina antes de que la marca vuelva a contar.
 * @param {object} titular `partida.redes` o las redes del club
 * @param {{ puestas: number, delCm: number }} publicaciones las puestas para esta semana y las que hace el community manager en cada una
 */
export function cumplimientoDeLosContratos(partida, titular, { puestas, delCm }) {
  const comoVan = comoVanLosContratos(titular, { puestas, porSemana: delCm });
  return Object.fromEntries(titular.contratos.map((c) => {
    const va = comoVan.get(c.id);
    const multa = dinero(precio(partida.economia, c.pagoSemanal * SPONSORS.multaPorFalta));
    return [c.id, { hechas: c.hechas, faltan: Math.max(0, c.publicaciones - c.hechas), ...va, faltas: c.faltas, faltasMaximas: SPONSORS.faltasParaRescindir, multa, aviso: avisoDe(c, va, multa) }];
  }));
}

/** Las publicaciones que ya tiene puestas para esta semana: las franjas del jugador (en un campamento, ninguna) o las acciones del entrenador. */
function puestasParaLaSemana(partida, decisiones) {
  if (partida.etapa === 'entrenador') return Math.min(decisiones.publicar ?? 0, REDES.publicar.maximoPorSemana);
  if (decisiones.campamento) return 0;
  const plantilla = decisiones.plantilla ?? plantillaDeArranque(partida);
  const franjas = DIAS.reduce((n, dia) => n + FRANJAS.filter((f) => plantilla?.[dia]?.[f]?.tipo === 'publicar').length, 0);
  return Math.min(franjas, REDES.publicar.maximoPorSemana);
}

/** Cómo vienen los seguidores: cada semana guardada (de la más vieja a la más nueva) y cuánto cambiaron en la última y en el último año (o desde que se guardan). */
function vistaDeLosSeguidores(partida) {
  const { semanas, enLaSemana, enElAnio } = comoVienenLosSeguidores(partida);
  return { semanas, enLaSemana: enLaSemana === null ? null : conSigno(enLaSemana), enElAnio: enElAnio && { ...conSigno(enElAnio.cambio), semanas: enElAnio.semanas } };
}

export function vistaDeRedes(partida, decisiones = {}) {
  const { redes, economia } = partida;
  const deNoContratar = motivoDeNoContratarCommunityManager(partida);
  const cumplimiento = cumplimientoDeLosContratos(partida, redes, {
    puestas: puestasParaLaSemana(partida, decisiones), delCm: redes.communityManager && economia.saldo >= 0 ? REDES.communityManager.publicacionesPorSemana : 0,
  });
  const puede = partida.usuario.edad >= REDES.edadMinima;
  return {
    porLaEdad: { puede, desde: REDES.edadMinima, motivo: puede ? null : llenar(REDES.motivoPorLaEdad, { edad: REDES.edadMinima }) },
    ...resumenDeRedes(partida), evolucion: vistaDeLosSeguidores(partida),
    contratacion: {
      tiene: Boolean(redes.communityManager), desde: redes.communityManager?.desde ?? null, sueldoSemanal: dinero(sueldoDelCommunityManager(partida)),
      publicacionesPorSemana: REDES.communityManager.publicacionesPorSemana, puedeContratar: !deNoContratar, motivo: deNoContratar,
    },
    contratosVigentes: redes.contratos.map((c) => {
      const motivo = motivoDeNoRescindir(partida, c.id);
      return {
        id: c.id, marca: c.marca, escalon: c.escalon, pagoSemanal: pesosEnPantalla(precio(economia, c.pagoSemanal)), publicacionesPedidas: c.publicaciones, semanasRestantes: c.semanasRestantes,
        cumplimiento: cumplimiento[c.id], multaPorRomperlo: dinero(multaPorRescindir(partida, c)), puedeRomperlo: !motivo, motivo,
      };
    }),
    ofertas: redes.ofertas.map((o) => {
      const { deja } = comoEntraLaMarca(partida, o);
      return {
        id: o.id, marca: o.marca, pagoSemanal: pesosEnPantalla(precio(economia, o.pagoSemanal)), semanas: o.semanas, publicaciones: o.publicaciones,
        deja: deja && { id: deja.id, marca: deja.marca, pagoSemanal: pesosEnPantalla(precio(economia, deja.pagoSemanal)) },
      };
    }),
  };
}
