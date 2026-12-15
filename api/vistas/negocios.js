// La vista de los negocios del entrenador (v0.50.7): reventa de material y TMT propio. Dice cuánto rinde cada uno hoy, qué cuesta, qué lo frena y si ya
// está anotado esta semana. Solo lee. Los dos complementan el sueldo; con club propio la reventa va a los socios y la plata entra a la caja del club.

import { ENTRENADOR } from '../../data/economia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { ventasDeMaterial, estadoDelTmt, inscriptosEsperados } from '../../engine/entrenador/negocios.js';
import { sociosDelClub } from '../../engine/club/socios.js';
import { pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });
const VIA = { decidir: 'decidir' };

export function vistaDeNegocios(partida, decisiones = {}) {
  const { mundo, entrenador, economia, club } = partida;
  const principal = entrenador.rol === 'principal';
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const quienesCompran = club ? sociosDelClub(mundo, club.clubId) : alumnos;
  const r = ENTRENADOR.reventa;
  const t = ENTRENADOR.tmtPropio;

  const reventaPorSemana = ventasDeMaterial(economia, entrenador, quienesCompran, { propio: !!club });
  const alAlClub = principal && !club ? precio(economia, r.ventaAlClub) : 0;

  const { semanasParaElProximo, recientes } = estadoDelTmt(partida);
  let motivoDeNoTmt = null;
  if (!principal) motivoDeNoTmt = 'Solo el entrenador principal organiza un TMT';
  else if (semanasParaElProximo > 0) motivoDeNoTmt = `Organizaste uno hace poco: faltan ${semanasParaElProximo} semana${semanasParaElProximo === 1 ? '' : 's'}`;
  const inscriptos = principal ? Math.round(inscriptosEsperados(partida, alumnos) * 10) / 10 : null;

  return {
    rol: entrenador.rol, conClub: !!club,
    acciones: { reventa: r.acciones, tmt: t.acciones },
    reventa: {
      acciones: r.acciones, quienesCompran: quienesCompran.filter((a) => a.edad >= 8).length,
      gananciaPorSemana: dinero(reventaPorSemana), aLosAlumnos: dinero(reventaPorSemana - alAlClub), alClub: dinero(alAlClub),
      margenSobreElMaterial: r.margenSobreElMaterial,
      anotada: Boolean(decisiones.reventa),
    },
    tmt: {
      acciones: t.acciones, puede: motivoDeNoTmt === null, motivoDeNo: motivoDeNoTmt,
      costoFijo: dinero(precio(economia, t.costoFijo)), costoPorInscripto: dinero(precio(economia, t.costoPorInscripto)), cuotaDeInscripcion: dinero(precio(economia, t.cuotaDeInscripcion)),
      inscriptosEsperados: inscriptos, minimo: t.inscriptos.minimo, maximo: t.inscriptos.maximo,
      resultadoEsperado: inscriptos === null ? null : {
        ingreso: dinero(precio(economia, inscriptos * t.cuotaDeInscripcion)),
        gasto: dinero(precio(economia, t.costoFijo + inscriptos * t.costoPorInscripto)),
        neto: dinero(precio(economia, inscriptos * (t.cuotaDeInscripcion - t.costoPorInscripto) - t.costoFijo)),
      },
      prestigioPorTorneo: t.prestigio, enfriamientoSemanas: t.enfriamientoSemanas, organizadosRecientemente: recientes.length, ventanaSemanas: t.inscriptos.ventanaSemanas,
      anotado: Boolean(decisiones.organizarTmt),
    },
    decisiones: [
      { clave: 'reventa', texto: 'Vender material a tus alumnos y al club esta semana', via: VIA.decidir, pide: 'true', restricciones: `Gasta ${r.acciones} acción; la ganancia es el margen sobre el material de cada alumno de 8 años o más y, si sos principal y el club no es tuyo, lo que le vendés al club` },
      { clave: 'organizarTmt', texto: 'Organizar un TMT propio este fin de semana', via: VIA.decidir, pide: 'true', restricciones: `Solo el principal; gasta ${t.acciones} acciones y el costo fijo por adelantado; hay que dejar pasar ${t.enfriamientoSemanas} semanas entre uno y otro y, si organizás seguido, se anotan menos; no se puede la semana que hacés un curso; sin plata o sin acciones se saltea` },
    ],
  };
}
