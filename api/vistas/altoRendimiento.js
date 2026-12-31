// El centro de alto rendimiento del club propio (v0.129.0): qué pide, quién lo paga y qué entrenadores hay; ya abierto, los fijos, la clínica abierta con quién viene esta semana
// (v0.130.0), cuánto aprovechó cada uno, quiénes pueden entrar y los que pasaron. Solo lee; las reglas están en engine/club/altoRendimiento.js.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { distanciaKm } from '../../data/geografia.js';
import { cuentaDelClub } from '../../engine/club/caja.js';
import { centroEnObra } from '../../engine/club/obras.js';
import { OBRAS } from '../../data/club.js';
import {
  TIPOS_DE_ENTRENADOR, centroDe, costoDeAbrirElCentro, costoSemanalDelCentro, indemnizacionDelEntrenador, interesadosEnLaClinica, motivoDeNoAbrirElCentro, motivoDeNoAnotarlo,
  motivoDeNoEntrar, quienPagaElCentro, recuperoDelCentro, requisitosDelCentro, sueldoDelEntrenador,
} from '../../engine/club/altoRendimiento.js';
import { turnoDeLaClinica, yaAprovechoTodo } from '../../engine/club/entrenarEnAltoRendimiento.js';
import { sociosDelClub } from '../../engine/club/lugar.js';
import { informeDe } from '../../engine/entrenador/scouting.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { delClub } from './clubes.js';
import { fechaDeLaSemana, partirNombre, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });
const enPorcentaje = (parte) => Math.round(parte * 10000) / 100;

/** Lo que gana un chico, para contarlo antes de abrirlo. */
const QUE_DA = [
  'Los fijos entrenan todas las tardes, con mejores sparrings y el entrenador del centro',
  `En dos años pueden llegar hasta un ${enPorcentaje(A.techo.extra)} % más lejos, según el entrenador, y eso les queda aunque se vayan`,
  'Se cansan más y se lesionan un poco más: ayudan el kinesiólogo y el preparador físico',
  `La clínica abierta es para chicos de otros clubes: vienen ${A.clinica.porSemana} por semana, rotando, y ganan una parte. Los conocés mejor y después es más fácil reclutarlos`,
];

/** Un chico: su club siempre; el nivel y el potencial, si ya lo vio entrenar o es de su club. */
const quien = (partida, j) => {
  const informe = informeDe(partida.entrenador, j);
  return {
    id: j.id, ...partirNombre(j.nombre), edad: j.edad, sexo: j.sexo, estilo: j.estilo, ...delClub(partida, j.clubId), esAlumno: j.profeId === partida.entrenador.profeId,
    nivel: informe || j.clubId === partida.club.clubId ? Math.round(nivelGeneral(j)) : null, potencial: informe && { desde: informe.potencial[0], hasta: informe.potencial[1] },
    ganado: enPorcentaje(j.techoGanado ?? 0), // cuánto se le corrió el techo, en %
  };
};
const comoEsta = (j) => ({ cansancio: Math.round(j.estado.cansancio), lesionado: Boolean(j.estado.lesion) });
const porNivel = (a, b) => (b.nivel ?? 0) - (a.nivel ?? 0);

/** Los tres entrenadores que puede tener, con lo que da y lo que cuesta cada uno. */
const vistaDeEntrenadores = (economia, centro) => TIPOS_DE_ENTRENADOR.map((tipo) => {
  const { nombre, nivel, aprovecha } = A.entrenadores[tipo];
  return {
    tipo, nombre, nivel, hastaCuanto: enPorcentaje(A.techo.extra * aprovecha), sueldoPorSemana: monto(sueldoDelEntrenador(economia, tipo)), sueldoPorAnio: monto(sueldoDelEntrenador(economia, tipo) * SEMANAS_POR_ANIO),
    costoTotalPorSemana: monto(costoSemanalDelCentro(economia, tipo)), costoTotalPorAnio: monto(costoSemanalDelCentro(economia, tipo) * SEMANAS_POR_ANIO), esElDeHoy: centro?.entrenador.tipo === tipo,
  };
});

function vistaDelCentro(partida, centro) {
  const { mundo, economia, club: { clubId } } = partida;
  const club = mundo.clubes.find((c) => c.id === clubId);
  const jugador = (id) => mundo.jugadores.find((j) => j.id === id);
  const deTurno = new Set(turnoDeLaClinica(mundo, centro).map((a) => a.id));
  const km = (j) => Math.round(distanciaKm(j.zona, club.zona));
  return {
    desde: fechaDeLaSemana(centro.desde), semanas: centro.semanas, recuperoAlCerrar: monto(recuperoDelCentro(economia, club)),
    sinPagar: centro.sinPagar > 0, cierraEnSemanas: centro.sinPagar > 0 ? A.semanasSinPagarParaCerrar - centro.sinPagar : null,
    entrenador: { tipo: centro.entrenador.tipo, tipoTexto: A.entrenadores[centro.entrenador.tipo].nombre, nombre: centro.entrenador.nombre, desde: fechaDeLaSemana(centro.entrenador.desde), indemnizacion: monto(indemnizacionDelEntrenador(partida)) },
    fijos: {
      lugares: A.lugares, libres: A.lugares - centro.alumnos.length,
      lista: centro.alumnos.map((a) => { const j = jugador(a.id); return { ...quien(partida, j), ...comoEsta(j), desde: fechaDeLaSemana(a.desde), completo: yaAprovechoTodo(centro, j) }; }),
      candidatos: sociosDelClub(mundo, clubId).filter((j) => j.esNpc && j.edad >= A.edades[0] && j.edad <= A.edades[1] && !centro.alumnos.some((a) => a.id === j.id))
        .map((j) => { const motivo = motivoDeNoEntrar(partida, j); return { ...quien(partida, j), ...comoEsta(j), puedeEntrar: !motivo, motivo }; }).sort((a, b) => b.puedeEntrar - a.puedeEntrar || porNivel(a, b)),
    },
    clinica: {
      lugares: A.clinica.anotados, libres: A.clinica.anotados - centro.clinica.length, porSemana: A.clinica.porSemana, cadaCuantasSemanas: A.clinica.cadaCuantasSemanas, kmMaximos: A.clinica.kmMaximos,
      lista: centro.clinica.map((a) => { const j = jugador(a.id); return { ...quien(partida, j), ...comoEsta(j), km: km(j), desde: fechaDeLaSemana(a.desde), veces: a.veces, vieneEstaSemana: deTurno.has(a.id) }; }),
      interesados: interesadosEnLaClinica(partida).map((j) => { const motivo = motivoDeNoAnotarlo(partida, j.id); return { ...quien(partida, j), km: km(j), puedeAnotarse: !motivo, motivo }; }),
      cambiaLaListaEnSemanas: A.clinica.semanasDeLaLista - mundo.semana % A.clinica.semanasDeLaLista,
    },
    pasaron: [...centro.pasaron].reverse().map((a) => {
      const j = jugador(a.id) ?? null;
      return { id: a.id, nombre: a.nombre, desde: fechaDeLaSemana(a.desde), hasta: fechaDeLaSemana(a.hasta), porLaClinica: a.clinica, sigueJugando: Boolean(j && !j.retirado), nivel: j && !j.retirado ? Math.round(nivelGeneral(j)) : null };
    }),
  };
}

export function vistaDeAltoRendimiento(partida) {
  const { club: propio, economia } = partida;
  const centro = centroDe(partida);
  const cuenta = propio && cuentaDelClub(partida);
  const costo = costoDeAbrirElCentro(economia);
  const pago = propio && !centro ? quienPagaElCentro(partida) : { caja: 0, dueño: costo };
  const motivo = motivoDeNoAbrirElCentro(partida);
  const obra = propio ? centroEnObra(partida.mundo.clubes.find((c) => c.id === propio.clubId)) : null;
  return {
    abierto: Boolean(centro), queDa: QUE_DA, edades: { desde: A.edades[0], hasta: A.edades[1] },
    entrenadores: vistaDeEntrenadores(economia, centro),
    // Lo que le sobra al club por semana antes del sueldo del dueño: ya descuenta el centro si está abierto.
    sobraDelClubPorSemana: cuenta ? monto(cuenta.sobra) : null,
    // Ya pagado y en obra (v0.176.0): con quién abre y cuánto falta. Se puede cerrar y recupera lo mismo que abierto.
    enObra: obra && { semanas: obra.semanas, quedan: obra.quedan, entrenador: { nombre: obra.entrenador.nombre, tipo: obra.entrenador.tipo, tipoTexto: A.entrenadores[obra.entrenador.tipo].nombre } },
    semanasDeObra: OBRAS.semanasDelCentro,
    abrir: centro || obra ? null : {
      puede: !motivo, motivo, costo: monto(costo), poneLaCaja: monto(pago.caja), ponesVos: monto(pago.dueño),
      requisitos: requisitosDelCentro(partida).map(({ clave, motivo: texto, pide, tiene, cumple }) => ({ clave, texto, pide, tiene, cumple })),
    },
    centro: centro && vistaDelCentro(partida, centro),
  };
}
