// La vista del scouting y de reclutar (v0.50.3), del entrenador: los chicos que se pueden ir a mirar esta semana, lo que dicen los informes que ya
// tiene (rango de potencial que se afina con cada mirada) y a quiénes se puede reclutar, con la chance de que acepten. Solo lee.
// Ir a mirar cuesta acciones de la semana y un viaje; reclutar solo lo hace el principal, con lugar en el grupo y, si el chico
// compite en la federación, con el libro de pases abierto. La decisión es una lista de ids: se manda entera y reemplaza a la anterior.

import { SCOUTING, ACCIONES, ROLES } from '../../data/entrenador.js';
import { ENTRENADOR } from '../../data/economia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { candidatosDeLaSemana, informeDe, chanceDeReclutar } from '../../engine/entrenador/scouting.js';
import { alumnosDelEntrenador, cupoDeAlumnos } from '../../engine/entrenador/profeDelUsuario.js';
import { libroDePasesAbierto } from '../../engine/carrera/pases.js';
import { juegaFederacion } from '../../engine/tmt.js';
import { pesosEnPantalla, partirNombre, redondear } from './comun.js';

export function vistaDeScouting(partida, decisiones = {}) {
  const { mundo, entrenador, economia } = partida;
  const principal = entrenador.rol === 'principal';
  const rol = entrenador.rol ? ROLES[entrenador.rol] : null;
  const alumnos = alumnosDelEntrenador(mundo, entrenador).length;
  const cupo = cupoDeAlumnos(entrenador);
  const libro = libroDePasesAbierto(mundo.semana);
  const yaVa = new Set(decisiones.scouting ?? []);
  const yaRecluta = new Set(decisiones.reclutar ?? []);
  const viaje = precio(economia, ENTRENADOR.viajeDeScouting);
  const clubDe = (id) => mundo.clubes.find((c) => c.id === id);

  const fila = (j, enLaLista) => {
    const informe = informeDe(entrenador, j);
    const federado = juegaFederacion(j);
    let motivoDeNo = null;
    if (!principal) motivoDeNo = 'Solo el entrenador principal recluta';
    else if (alumnos >= cupo) motivoDeNo = 'No hay lugar en el grupo';
    else if (federado && !libro) motivoDeNo = 'El libro de pases está cerrado';
    return {
      id: j.id, ...partirNombre(j.nombre), edad: j.edad, sexo: j.sexo, estilo: j.estilo, club: clubDe(j.clubId)?.nombre ?? null, federado, enLaLista,
      informe: informe && { observaciones: informe.observaciones, potencial: { desde: informe.potencial[0], hasta: informe.potencial[1] }, nivel: informe.nivel },
      chanceDeAceptar: Math.round(chanceDeReclutar(mundo, entrenador, j) * 100) / 100,
      puedeReclutar: motivoDeNo === null, motivoDeNo,
      vasAMirarlo: yaVa.has(j.id), vasAReclutarlo: yaRecluta.has(j.id),
    };
  };

  const candidatos = candidatosDeLaSemana(mundo, entrenador);
  const enLista = new Set(candidatos.map((j) => j.id));
  const observados = Object.keys(entrenador.informes ?? {}).map((id) => mundo.jugadores.find((j) => j.id === id))
    .filter((j) => j && !enLista.has(j.id) && !j.retirado && j.esNpc && j.edad <= SCOUTING.edadMaxima && j.clubId !== entrenador.clubId);
  const costo = ACCIONES.scouting.costo;
  const usadas = ['charlas', 'psicologo', 'kinesiologia', 'videos'].reduce((s, k) => s + (decisiones[k]?.length ?? 0), 0) + yaVa.size * costo;
  return {
    semana: mundo.semana, esPrincipal: principal, libroDePasesAbierto: libro,
    grupo: { alumnos, cupo, lugares: Math.max(0, cupo - alumnos) },
    acciones: { total: rol?.accionesPorSemana ?? 0, usadasSinContarPresencia: usadas, costoDeMirar: costo },
    viajeDeScouting: { valor: Math.round(viaje), texto: pesosEnPantalla(viaje) },
    edadMaxima: SCOUTING.edadMaxima, observacionesUtiles: SCOUTING.observacionesMaximasUtiles,
    candidatos: candidatos.map((j) => fila(j, true)),
    observadosAntes: observados.map((j) => fila(j, false)),
    decisionesPuestas: { scouting: [...yaVa], reclutar: [...yaRecluta] },
    decisiones: [
      { clave: 'scouting', texto: 'Ir a ver a un chico', via: 'decidir', pide: '[idDelChico, ...]', restricciones: `Solo los \`candidatos\` de esta semana (los mismos toda la semana); ${costo} acciones y un viaje cada uno; cada mirada achica el rango de potencial (útil hasta ${SCOUTING.observacionesMaximasUtiles} miradas); la lista que mandás reemplaza a la anterior` },
      { clave: 'reclutar', texto: 'Reclutar a un chico', via: 'decidir', pide: '[idDelChico, ...]', restricciones: 'Solo el principal; con lugar en el grupo; si el chico compite en la federación, con el libro de pases abierto; acepta con la `chanceDeAceptar` (el motor tira el azar al pasar la semana y avisa si no quiso); sirve también con los `observadosAntes`' },
    ],
  };
}
