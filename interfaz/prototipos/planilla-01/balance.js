// De lo que contesta la API después de pasar una o varias semanas a lo que dice el balance. Funciones puras: no tocan la pantalla.

import { ESTADOS, escalon } from '../comun/estados.js';
import { pesos } from '../comun/objetos/plata.js';
import { enLista } from './datos.js';

const NOMBRADAS = 3;
const MEDALLAS = { 1: 'oro', 2: 'plata', 3: 'bronce' }; // campeón, finalista y semifinalista
const sumar = (lista, valor) => lista.reduce((total, x) => total + valor(x), 0);

/** Suma por clave lo que viene repartido en varias semanas. */
function juntar(lista, clave, valor) {
  const total = new Map();
  for (const x of lista) total.set(x[clave], (total.get(x[clave]) ?? 0) + valor(x));
  return [...total];
}

/** Lo de un alumno en esas semanas: los números que subieron, en qué más mejoró y lo que no pudo hacer. */
function delAlumno(semanas, antes, despues) {
  const viejos = Object.fromEntries((antes?.atributos ?? []).map((a) => [a.clave, a.valor]));
  const subieron = (despues?.atributos ?? []).filter((a) => a.valor > viejos[a.clave]).map((a) => ({ nombre: a.nombre, antes: viejos[a.clave], despues: a.valor }));
  const mejoras = juntar(semanas.flatMap((e) => e.ganancias), 'nombre', (g) => g.valor).filter(([nombre, total]) => total > 0 && !subieron.some((s) => s.nombre === nombre))
    .sort(([, a], [, b]) => b - a).slice(0, NOMBRADAS).map(([nombre]) => nombre.toLowerCase());
  const { lesion } = semanas.at(-1);
  return {
    sesiones: sumar(semanas, (e) => e.sesiones), subieron, mejoras: mejoras.length ? enLista(mejoras) : '',
    faltas: juntar(semanas.flatMap((e) => e.omitidas), 'motivoTexto', (o) => o.veces).map(([motivo, veces]) => `${motivo}${veces > 1 ? ` (${veces} veces)` : ''}`),
    lesion: lesion ? (lesion.texto ?? `${lesion.zona} ${lesion.gravedad}`) : '',
  };
}

const torneoJugado = (t) => ({
  que: [t.titulo ?? t.nombre, t.categoria, t.modalidad === 'individual' ? null : t.modalidadTexto].filter(Boolean).join(' · '),
  resultado: t.resultado, ganados: t.ganados, perdidos: t.perdidos, medalla: MEDALLAS[t.nivel] ?? null,
});

/** Cómo le fue a cada alumno en lo que jugó en esas semanas; primero quien llegó más lejos. */
function competencias(semanas, cara) {
  const porAlumno = new Map();
  for (const a of semanas.flatMap((s) => s.torneosDeAlumnos.alumnos)) if (cara[a.id]) porAlumno.set(a.id, [...(porAlumno.get(a.id) ?? []), ...a.torneos]);
  const lejos = (filas) => Math.min(...filas.map((f) => f.nivel ?? Infinity));
  return [...porAlumno].sort(([, a], [, b]) => lejos(a) - lejos(b)).map(([id, filas]) => ({ nombre: cara[id].nombre, cara: cara[id].cara, peloAlto: cara[id].peloAlto, torneos: filas.map(torneoJugado) }));
}

/** Cómo quedó el estrés, con la misma forma que el balance del jugador. Las causas que manda la API son las de una sola semana. */
function estres(tenia, { valor, texto, ultimaSemana }, varias) {
  const { escalones } = ESTADOS.find((e) => e.clave === 'estres'); const ahora = Math.round(valor); const antes = Math.round(tenia);
  return { valor: ahora, tenia: antes, texto, tono: escalon(escalones, ahora)[2], cambio: ahora - antes, causas: varias ? [] : (ultimaSemana?.causas ?? []).map((c) => c.texto) };
}

/**
 * @param {object} antes los datos de la planilla antes de pasar la semana @param {object} despues los de después
 * @param {Array<{ entrenamientoDeAlumnos: object, torneosDeAlumnos: object, historialEconomia: object, nivelDeVida: object, titulos: Array<object> }>} semanas lo que dejó cada una
 * @param {{ accionesDeLaSemana: object, motivos?: string[] }} op lo que se hizo con las acciones (solo en la primera semana) y por qué frenó
 */
export function balanceALaVista(antes, despues, semanas, { accionesDeLaSemana, motivos = [] }) {
  const cara = Object.fromEntries(antes.alumnos.map((a) => [a.id, a]));
  const titulos = semanas.flatMap((s) => s.titulos);
  const entrenaron = new Map();
  for (const e of semanas.flatMap((s) => s.entrenamientoDeAlumnos.alumnos)) if (cara[e.id]) entrenaron.set(e.id, [...(entrenaron.get(e.id) ?? []), e]);
  const alumnos = [...entrenaron].map(([id, suyas]) => {
    const a = cara[id];
    return { id, nombre: a.nombre, cara: a.cara, peloAlto: a.peloAlto, titulos: juntar(titulos.filter((t) => t.alumnoId === id).map((t) => ({ texto: t.texto ?? 'un título' })), 'texto', () => 1).map(([texto, veces]) => (veces > 1 ? `${texto} (${veces} veces)` : texto)), ...delAlumno(suyas, antes.fichas[id], despues.fichas[id]) };
  });
  // Primero los que tienen algo para contar: un título, una lesión o un número que subió.
  const peso = (a) => a.titulos.length * 4 + (a.lesion ? 2 : 0) + (a.subieron.length ? 1 : 0);
  const cuentas = semanas.map((s) => s.historialEconomia.semanas.at(-1));
  return {
    cuantas: semanas.length, fecha: antes.fecha, motivos, competencias: competencias(semanas, cara), alumnos: alumnos.sort((a, b) => peso(b) - peso(a)),
    hecho: accionesDeLaSemana.acciones.map((a) => ({ que: a.tipoTexto, quien: a.alumno, hecha: a.hecha, motivo: a.motivo })),
    sinUsar: accionesDeLaSemana.tiempo.quedan,
    estres: estres(antes.estres, semanas.at(-1).nivelDeVida.estres, semanas.length > 1),
    plata: { entro: pesos(sumar(cuentas, (c) => c.ingresos.valor)), salio: pesos(sumar(cuentas, (c) => c.gastos.valor)), queda: despues.saldo.texto ?? despues.saldo },
  };
}
