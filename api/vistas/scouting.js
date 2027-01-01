// La vista del scouting y de reclutar (v0.50.3), del entrenador: los chicos que se pueden ir a mirar esta semana, lo que dicen los informes que ya
// tiene (rango de potencial que se afina con cada mirada) y a quiénes se puede reclutar, con la chance de que acepten. Solo lee.
// Ir a mirar cuesta acciones de la semana y un viaje; reclutar solo lo hace el principal, con un lugar para reclutar y, si el chico
// compite en la federación, con el libro de pases abierto. La decisión es una lista de ids: se manda entera y reemplaza a la anterior.

import { delClub } from './clubes.js';
import { comoSeVeUnJugador } from './jugadorVisto.js';
import { SCOUTING, ACCIONES } from '../../data/entrenador.js';
import { costoDeUnViaje } from '../../engine/entrenador/nivelDeVida.js';
import { candidatosDeLaSemana, informeDe, chanceDeReclutar, lugaresParaReclutar, motivoDeNoReclutar } from '../../engine/entrenador/scouting.js';
import { alumnosDelEntrenador, cupoDeAlumnos } from '../../engine/entrenador/profeDelUsuario.js';
import { libroDePasesAbierto } from '../../engine/carrera/pases.js';
import { juegaFederacion } from '../../engine/tmt.js';
import { competenciasDeLaSemana } from './competencias.js';
import { accionesDeLaSemana, pesosEnPantalla, partirNombre, redondear } from './comun.js';
import { crearPresupuesto } from '../../engine/economia/cuenta.js';

export function vistaDeScouting(partida, decisiones = {}) {
  const { mundo, entrenador, economia } = partida;
  const principal = entrenador.rol === 'principal';
  const alumnos = alumnosDelEntrenador(mundo, entrenador).length;
  const lugares = lugaresParaReclutar(mundo, entrenador);
  const libro = libroDePasesAbierto(mundo.semana);
  const yaVa = new Set(decisiones.scouting ?? []);
  const yaRecluta = new Set(decisiones.reclutar ?? []);
  const viaje = costoDeUnViaje(partida);

  const costo = ACCIONES.scouting.costo;
  const acciones = accionesDeLaSemana(partida, decisiones);
  // Lo que queda para viajar, con la misma regla de la semana: primero los viajes que ya tiene decididos.
  const caja = crearPresupuesto(economia);
  const viajesDecididos = [
    ...(alumnos ? competenciasDeLaSemana(partida, decisiones).filter((c) => c.vas).map((c) => c.costoViaje) : []),
    ...[...(decisiones.tecnico?.mirar ?? []), ...yaVa].map(() => viaje),
  ];
  for (const monto of viajesDecididos) caja.pedir(monto);
  const alcanza = viaje <= 0 || caja.disponible >= viaje;
  /** Por qué no puede anotar ir a verlo (null si puede o si ya lo anotó). */
  const motivoDeNoIr = (j, enLaLista) => {
    if (yaVa.has(j.id)) return null;
    if (!enLaLista) return 'No está entre los chicos de esta semana';
    if (acciones.quedan < costo) return 'Sin acciones esta semana';
    return alcanza ? null : 'No te alcanza para el viaje';
  };

  const fila = (j, enLaLista) => {
    const informe = informeDe(entrenador, j);
    const federado = juegaFederacion(j);
    const motivoDeNo = motivoDeNoReclutar(mundo, entrenador, j);
    return {
      id: j.id, ...partirNombre(j.nombre), edad: j.edad, sexo: j.sexo, ...comoSeVeUnJugador(partida, j), ...delClub(partida, j.clubId), federado, enLaLista,
      informe: informe && { observaciones: informe.observaciones, potencial: { desde: informe.potencial[0], hasta: informe.potencial[1] }, nivel: informe.nivel },
      chanceDeAceptar: Math.round(chanceDeReclutar(mundo, entrenador, j) * 100) / 100,
      puedeReclutar: motivoDeNo === null, motivoDeNo,
      vasAMirarlo: yaVa.has(j.id), vasAReclutarlo: yaRecluta.has(j.id),
      puedeIrAVer: enLaLista && motivoDeNoIr(j, enLaLista) === null, motivoDeNoIr: motivoDeNoIr(j, enLaLista),
    };
  };

  const candidatos = candidatosDeLaSemana(mundo, entrenador);
  const enLista = new Set(candidatos.map((j) => j.id));
  const observados = Object.keys(entrenador.informes ?? {}).map((id) => mundo.jugadores.find((j) => j.id === id))
    .filter((j) => j && !enLista.has(j.id) && !j.retirado && j.esNpc && j.edad <= SCOUTING.edadMaxima && j.clubId !== entrenador.clubId);
  return {
    semana: mundo.semana, esPrincipal: principal, libroDePasesAbierto: libro,
    grupo: { alumnos, cupo: cupoDeAlumnos(entrenador), lugares: lugares.quedan }, lugaresParaReclutar: lugares,
    acciones: { ...acciones, costoDeMirar: costo },
    viajeDeScouting: { valor: Math.round(viaje), texto: pesosEnPantalla(viaje) },
    edadMaxima: SCOUTING.edadMaxima, observacionesUtiles: SCOUTING.observacionesMaximasUtiles,
    candidatos: candidatos.map((j) => fila(j, true)),
    observadosAntes: observados.map((j) => fila(j, false)),
    decisionesPuestas: { scouting: [...yaVa], reclutar: [...yaRecluta] },
    decisiones: [
      { clave: 'scouting', texto: 'Ir a ver a un chico', via: 'decidir', pide: '[idDelChico, ...]', restricciones: `Solo los \`candidatos\` de esta semana (los mismos toda la semana); ${costo} acciones y un viaje cada uno; cada mirada achica el rango de potencial (útil hasta ${SCOUTING.observacionesMaximasUtiles} miradas); la lista que mandás reemplaza a la anterior` },
      { clave: 'reclutar', texto: 'Reclutar a un chico', via: 'decidir', pide: '[idDelChico, ...]', restricciones: 'Solo el principal; con un lugar para reclutar (`lugaresParaReclutar`); si el chico compite en la federación, con el libro de pases abierto; acepta con la `chanceDeAceptar` (el motor tira el azar al pasar la semana y avisa si no quiso); sirve también con los `observadosAntes`' },
    ],
  };
}
