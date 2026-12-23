// Juega una semana y junta todo lo que cuenta el recorrido: día por día, los atributos antes y después, cómo queda el jugador y la plata.

import { enviar, ver } from './servicio.js';
import { ESTADOS, escalon } from '../comun/estados.js';

const NO_SE_NOTA = 0.004; // un cambio más chico que esto no se cuenta
const MOMENTOS = ['amigos', 'preparador', 'analisisVideo', 'psicologo', 'kinesiologia', 'nutricionista', 'charlaProfe', 'clase', 'series', 'videojuegos', 'publicar', 'redes'];
const MOMENTOS_POR_SEMANA = 2;
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const ESTADOS_DEL_BALANCE = ['energia', 'animo', 'cansancio', 'estres'];

/** El número que se muestra y cuánto falta para el siguiente (de 0 a 1), a partir del valor entero del motor. */
export function enNumeros(valor) { const n = Math.floor(valor + 0.5); return { numero: n, progreso: valor + 0.5 - n }; }

/** Cómo está el jugador en este momento. */
export async function comoEsta() {
  const [ficha, { valores }, inicio] = [await ver('fichaJugador'), await enviar('valoresDeAtributos'), await ver('inicioJugador')];
  return { atributos: ficha.grupos.flatMap((g) => g.atributos.map(({ clave, nombre, estado }) => ({ clave, nombre, estado, valor: valores[clave] }))), estado: ficha.estado, saldo: inicio.saldo, fecha: inicio.fecha };
}

const actividadDe = (a) => a.hobby ?? a.tipo;

/** Los días de la semana que se va a jugar, como están en el plan. */
export async function semanaPlaneada() {
  const { dias } = await ver('plantilla');
  return dias.map(({ dia, nombre, franjas }) => ({ dia, nombre, franjas: franjas.map((f) => ({ franja: f.franja, actividad: f.actividad, texto: f.texto, motivos: [] })), sesiones: [], momentos: [], torneos: [] }));
}

/** El día en que se jugó un torneo: el de su fecha o, si no la trae, el sábado. */
function diaDelTorneo({ fecha }) {
  const [d, m, a] = fecha?.split('/').map(Number) ?? [];
  return a ? DIAS[(new Date(a, m - 1, d).getDay() + 6) % 7] : 'sabado';
}

/** Cada sesión con su parte de lo ganado en la semana. */
function armarSesiones(sesiones, entrenados) {
  return sesiones.map((s) => ({ ...s, ganancias: s.ganancias.map((g) => {
    const suma = sesiones.flatMap((x) => x.ganancias).filter((x) => x.atributo === g.atributo).reduce((n, x) => n + x.valor, 0);
    const total = entrenados.find((a) => a.clave === g.atributo)?.ganado ?? 0;
    return { ...g, valor: suma ? (total * g.valor) / suma : 0 };
  }) }));
}

function armarDias(plan, cronologia, sesiones, torneos) {
  const dias = plan.map((d) => ({
    ...d,
    franjas: cronologia.franjas.filter((f) => f.dia === d.dia).map((f) => ({ franja: f.franja, actividad: f.realizado, texto: f.realizado.texto, antes: f.reemplazada ? f.previsto : null, motivos: f.motivos })),
    sesiones: sesiones.filter((s) => s.dia === d.dia),
    torneos: torneos.filter((t) => diaDelTorneo(t) === d.dia),
  }));
  // las fotos: hasta dos cosas distintas de las que hizo, primero las menos comunes
  const lugares = dias.length;
  const hechas = MOMENTOS.map((m) => dias.findIndex((d) => d.franjas.some((f) => actividadDe(f.actividad) === m))).map((i, k) => ({ i, clave: MOMENTOS[k] })).filter(({ i }) => i >= 0 && i < lugares);
  for (const { i, clave } of hechas.slice(0, MOMENTOS_POR_SEMANA)) dias[i].momentos.push({ clave, texto: dias[i].franjas.find((f) => actividadDe(f.actividad) === clave).texto });
  return dias;
}

/**
 * Los atributos que se entrenaron, con su valor antes y después, y lo que se movió por otra cosa.
 * Las ganancias llegan redondeadas: si no hubo otra cosa, lo ganado es la diferencia exacta, así la barra termina justo donde tiene que terminar.
 */
function armarAtributos(antes, despues, entrenamiento) {
  const ganado = new Map(entrenamiento.acumulado.ganancias.map((g) => [g.atributo, g.valor]));
  for (const [i, a] of antes.atributos.entries()) {
    const real = despues.atributos[i].valor - a.valor;
    if (ganado.has(a.clave) && Math.abs(real - ganado.get(a.clave)) <= NO_SE_NOTA) ganado.set(a.clave, real);
  }
  const limites = new Map(entrenamiento.sesiones.flatMap((s) => s.limites ?? []).filter((l) => l.sinGananciaPorLimite).map((l) => [l.atributo, l.estado]));
  const todos = antes.atributos.map((a, i) => ({ ...a, antes: a.valor, despues: despues.atributos[i].valor, ganado: ganado.get(a.clave) ?? 0, limite: limites.get(a.clave) ?? null }));
  return {
    entrenados: todos.filter((a) => ganado.has(a.clave) || a.limite),
    aparte: todos.map((a) => ({ ...a, cambio: a.despues - a.antes - a.ganado })).filter((a) => Math.abs(a.cambio) > NO_SE_NOTA),
  };
}

const armarEstado = (antes, despues) => ESTADOS_DEL_BALANCE.map((clave) => {
  const { nombre, escalones } = ESTADOS.find((e) => e.clave === clave);
  const [, texto, tono] = escalon(escalones, despues.estado[clave]);
  return { clave, nombre, texto, tono, cambio: Math.sign(despues.estado[clave] - antes.estado[clave]) };
});

/** Juega la semana. Los avisos (`freno`) llegan siempre con la semana ya jugada. */
export async function jugarSemana(antes) {
  const plan = await semanaPlaneada();
  const { estado } = await enviar('continuar');
  const [cronologia, entrenamiento, jugados, plata, despues] = [await ver('cronologiaDeLaSemana'), await ver('entrenamientoDeLaSemana'), await ver('torneosJugados'), await ver('historialEconomia'), await comoEsta()];
  const { anio, semana } = cronologia.semana;
  const torneos = jugados.torneos.filter((t) => t.anio === anio && t.semana === semana);
  const cuenta = plata.semanas.at(-1); const atributos = armarAtributos(antes, despues, entrenamiento);
  return {
    fecha: antes.fecha, dias: armarDias(plan, cronologia, armarSesiones(entrenamiento.sesiones, atributos.entrenados), torneos), torneos,
    ...atributos, estado: armarEstado(antes, despues), plata: { entro: cuenta.ingresos.valor, salio: cuenta.gastos.valor, saldo: despues.saldo },
    freno: estado.freno ?? null, despues,
  };
}

export const pasoAlgo = ({ freno, torneos }) => Boolean(freno || torneos.length);

/** El primer torneo de la semana que viene al que se puede anotar. */
export async function torneoParaAnotarse() {
  const { torneos } = await ver('inscripciones');
  return torneos.find((t) => t.puedeAnotarse && !t.inscripto)?.nombre ?? null;
}

/** Contesta un aviso y devuelve el siguiente, si hay. */
export async function contestar(freno, clave) {
  const { estado } = await enviar('responder', { freno: freno.id, clave });
  return estado.freno ?? null;
}

/** El año que se cerró, para la hoja de fin de año. */
export async function anioCerrado(anio) { return (await ver('historia')).anios.find((a) => a.anio === anio) ?? null; }
