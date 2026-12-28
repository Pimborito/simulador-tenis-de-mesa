// De lo que contesta la API después de pasar la semana a lo que dice el balance. Funciones puras: no tocan la pantalla.

import { ESTADOS, escalon } from '../comun/estados.js';

const NOMBRADAS = 3;
const enLista = (nombres) => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]);

/** Lo de un alumno: los números que subieron, en qué más mejoró y lo que no pudo hacer. */
function delAlumno(e, antes, despues) {
  const viejos = Object.fromEntries((antes?.atributos ?? []).map((a) => [a.clave, a.valor]));
  const subieron = (despues?.atributos ?? []).filter((a) => a.valor > viejos[a.clave]).map((a) => ({ nombre: a.nombre, antes: viejos[a.clave], despues: a.valor }));
  const mejoras = e.ganancias.filter((g) => g.valor > 0).map((g) => g.nombre).filter((n) => !subieron.some((s) => s.nombre === n)).slice(0, NOMBRADAS).map((n) => n.toLowerCase());
  return {
    sesiones: e.sesiones, subieron, mejoras: mejoras.length ? enLista(mejoras) : '',
    faltas: e.omitidas.map((o) => `${o.motivoTexto}${o.veces > 1 ? ` (${o.veces} veces)` : ''}`),
    lesion: e.lesion ? (e.lesion.texto ?? `${e.lesion.zona} ${e.lesion.gravedad}`) : '',
  };
}

/** Cómo quedó el estrés, con la misma forma que el balance del jugador. */
function estres(tenia, { valor, texto, ultimaSemana }) {
  const { escalones } = ESTADOS.find((e) => e.clave === 'estres'); const ahora = Math.round(valor); const antes = Math.round(tenia);
  return { valor: ahora, tenia: antes, texto, tono: escalon(escalones, ahora)[2], cambio: ahora - antes, causas: (ultimaSemana?.causas ?? []).map((c) => c.texto) };
}

/** @param {object} antes los datos de la planilla antes de pasar la semana @param {object} despues los de después */
export function balanceALaVista(antes, despues, { accionesDeLaSemana, entrenamientoDeAlumnos, historialEconomia, nivelDeVida, titulos }) {
  const cara = Object.fromEntries(antes.alumnos.map((a) => [a.id, a]));
  const alumnos = entrenamientoDeAlumnos.alumnos.filter((e) => cara[e.id]).map((e) => {
    const a = cara[e.id];
    return { id: e.id, nombre: a.nombre, cara: a.cara, peloAlto: a.peloAlto, titulos: titulos.filter((t) => t.alumnoId === e.id).map((t) => t.texto ?? 'un título'), ...delAlumno(e, antes.fichas[e.id], despues.fichas[e.id]) };
  });
  // Primero los que tienen algo para contar: un título, una lesión o un número que subió.
  const peso = (a) => a.titulos.length * 4 + (a.lesion ? 2 : 0) + (a.subieron.length ? 1 : 0);
  const cuenta = historialEconomia.semanas.at(-1);
  return {
    fecha: antes.fecha, alumnos: alumnos.sort((a, b) => peso(b) - peso(a)),
    hecho: accionesDeLaSemana.acciones.map((a) => ({ que: a.tipoTexto, quien: a.alumno, hecha: a.hecha, motivo: a.motivo })),
    sinUsar: accionesDeLaSemana.tiempo.quedan,
    estres: estres(antes.estres, nivelDeVida.estres),
    plata: { entro: cuenta.ingresos.texto, salio: cuenta.gastos.texto, queda: despues.saldo.texto ?? despues.saldo },
  };
}
