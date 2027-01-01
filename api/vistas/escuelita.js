// La escuelita de barrio (v0.102.0): si la puede abrir, dónde y cuánto cuesta; ya abierta, cómo viene, el chico que espera una respuesta y los que pasaron. Solo
// lee; las reglas están en engine/entrenador/escuelita.js.

import { delClub } from './clubes.js';
import { comoSeVeUnJugador } from './jugadorVisto.js';
import { ESCUELITA as E, NOMBRE_DE_ESCUELITA } from '../../data/escuelita.js';
import { ZONAS_GEO, distanciaKm } from '../../data/geografia.js';
import {
  DIAS_DE_ESCUELITA, costoDeAbrir, costoSemanalDeLaEscuelita, escuelitasDeSuVida, motivoDeNoAbrir, motivoDeNoSumarlo, nombrePorDefecto, semanasQueEspera, talentoQueEspera,
} from '../../engine/entrenador/escuelita.js';
import { informeDe } from '../../engine/entrenador/scouting.js';
import { fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });
const NOMBRE_EN_EL_BARRIO = [[15, 'Recién la conocen'], [40, 'Ya la conocen en el barrio'], [70, 'Es querida en el barrio'], [101, 'Es un orgullo del barrio']];
export const nombreDeLaZona = (zona) => ZONAS_GEO[zona].nombre;

/** Una escuelita para el legado. */
export const escuelitaEscrita = (e) => ({ nombre: e.nombre, zona: nombreDeLaZona(e.zona), desde: fechaDeLaSemana(e.desde), hasta: e.hasta ? fechaDeLaSemana(e.hasta) : null, sigueAbierta: !e.hasta, chicos: e.chicos, talentos: e.talentos, sumados: e.sumados });

/** El chico que apareció, con lo que ya se sabe de él. */
export function talentoPublico(partida) {
  const chico = talentoQueEspera(partida);
  if (!chico) return null;
  const { potencial, nivel } = informeDe(partida.entrenador, chico);
  const motivo = motivoDeNoSumarlo(partida);
  return {
    id: chico.id, nombre: chico.nombre, edad: chico.edad, sexo: chico.sexo, ...comoSeVeUnJugador(partida, chico), potencial: { desde: potencial[0], hasta: potencial[1] }, nivel,
    ...delClub(partida, chico.clubId), semanasParaDecidir: semanasQueEspera(partida), puedeSumarlo: !motivo, motivo,
  };
}

export function vistaDeLaEscuelita(partida) {
  const { mundo, entrenador, economia } = partida;
  const e = entrenador.escuelita ?? null;
  const club = mundo.clubes.find((c) => c.id === entrenador.clubId);
  const kmAlClub = (zona) => (club ? Math.round(distanciaKm(zona, club.zona)) : null);
  const zonas = Object.keys(ZONAS_GEO).map((zona) => ({ clave: zona, nombre: nombreDeLaZona(zona), km: kmAlClub(zona), leQuedaCerca: club ? distanciaKm(zona, club.zona) <= E.talento.kmMaximos : null, esLaDeTuClub: zona === club?.zona }))
    .sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
  return {
    abierta: Boolean(e),
    dias: DIAS_DE_ESCUELITA.map((dias) => {
      const motivo = e ? null : motivoDeNoAbrir(partida, dias);
      return { dias, lugares: E.dias[dias].lugares, costoSemanal: monto(costoSemanalDeLaEscuelita(economia, dias)), elegido: e?.dias === dias, puedeAbrirla: !e && !motivo, motivo };
    }),
    abrir: e ? null : { costo: monto(costoDeAbrir(economia)), prestigioMinimo: E.prestigioMinimo, puede: !motivoDeNoAbrir(partida), motivo: motivoDeNoAbrir(partida), nombreSugerido: nombrePorDefecto(entrenador), largoDelNombre: { desde: NOMBRE_DE_ESCUELITA.minimo, hasta: NOMBRE_DE_ESCUELITA.maximo }, zonas },
    escuelita: e && {
      nombre: e.nombre, zona: { clave: e.zona, nombre: nombreDeLaZona(e.zona), km: kmAlClub(e.zona) }, desde: fechaDeLaSemana(e.desde), chicos: Math.round(e.chicos), lugares: E.dias[e.dias].lugares,
      renombre: { valor: Math.round(e.renombre), texto: NOMBRE_EN_EL_BARRIO.find(([hasta]) => e.renombre < hasta)[1] }, sinClases: e.sinClases, pasaron: Math.round(e.pasaron),
      semanasQueAlcanza: Math.max(0, Math.floor(economia.saldo / costoSemanalDeLaEscuelita(economia, e.dias))),
    },
    talento: talentoPublico(partida),
    talentos: (e?.talentos ?? []).map((t) => {
      const j = mundo.jugadores.find((x) => x.id === t.id) ?? null;
      return { id: t.id, nombre: t.nombre, cuando: fechaDeLaSemana(t), sumado: t.sumado, sigueJugando: Boolean(j && !j.retirado), edad: j?.edad ?? null,
        sexo: j?.sexo ?? null, ...(j ? comoSeVeUnJugador(partida, j) : { aspecto: null, mano: null, estilo: null }), ...delClub(partida, j && !j.retirado ? j.clubId : null), esTuAlumno: Boolean(j && entrenador.profeId && j.profeId === entrenador.profeId) };
    }),
    anteriores: escuelitasDeSuVida(entrenador).filter((x) => x.hasta).map(escuelitaEscrita),
  };
}
