// Juega la semana y junta lo que se cuenta de ella: día por día, los atributos, cómo queda el jugador y la plata. No sabe cómo se ve.

import { enviar, ver } from '../servicio.js';
import { ESTADOS, escalon } from '../../comun/estados.js';
import { hayPartido } from '../../partido-02/en-vivo.js';
import { conSuClasificacion } from './resultados.js';
import { fotosDeLaSemana, prepararFotos } from './fotos.js';

const NO_SE_NOTA = 0.002; // un cambio más chico que esto no se cuenta
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
/** Lo que quedó sin hacer por falta de plata: lo que dice el aviso del motor, con el nombre de la actividad cuando era de una franja. */
function loSinPagar({ franjas }, freno) {
  const deFranjas = franjas.filter((f) => f.motivos.some((m) => m.clave === 'sinPlata')).map(({ previsto }) => ({ concepto: previsto.hobby ?? previsto.tipo, nombre: previsto.texto }));
  const yaEsta = new Set(deFranjas.map((x) => x.concepto)); const otras = freno?.tipo === 'sinPlata' ? freno.datos.bloqueos.filter((b) => !yaEsta.has(b.concepto)).map(({ concepto }) => ({ concepto, nombre: '' })) : [];
  return [...deFranjas, ...otras];
}
const DEL_BALANCE = ['energia', 'animo', 'cansancio', 'estres'];
const MENOS_ES_MEJOR = new Set(['cansancio', 'estres']);
const enTotal = ({ valor, progreso }) => valor + progreso;

/** Cómo está el jugador en este momento. */
export async function comoEsta() {
  const [ficha, inicio] = await Promise.all([ver('fichaJugador'), ver('inicioJugador')]);
  return { atributos: ficha.grupos.flatMap((g) => g.atributos), estado: ficha.estado, saldo: inicio.saldo, fecha: inicio.fecha, europa: inicio.europa, concentracion: inicio.concentracion };
}

/** Los días como están en el plan: lo que se ve mientras el motor juega la semana. */
export const diasDelPlan = (dias) => dias.map(({ dia, nombre, franjas }) => ({ dia, nombre, franjas: franjas.map(({ franja, nombre: cuando, actividad, texto }) => ({ franja, cuando, actividad, texto })), sesiones: [], torneos: [], cambios: [], foto: null }));

/** El día en que se jugó un torneo: el de su fecha o, si no la trae, el sábado. */
function diaDelTorneo({ fecha }) {
  const [d, m, a] = fecha?.split('/').map(Number) ?? [];
  return a ? DIAS[(new Date(a, m - 1, d).getDay() + 6) % 7] : 'sabado';
}

function armarDias(plan, cronologia, sesiones, torneos) {
  const yaDicho = new Set();
  const dias = plan.map((d) => {
    const hechas = d.franjas.map((f) => { const c = cronologia.find((x) => x.dia === d.dia && x.franja === f.franja); return c ? { ...f, actividad: c.realizado, texto: c.realizado.texto, motivos: c.reemplazada ? c.motivos : [] } : { ...f, motivos: [] }; });
    const cambios = [...new Set(hechas.flatMap((f) => f.motivos.map((m) => m.texto ?? m)))].filter((c) => !yaDicho.has(c)); for (const c of cambios) yaDicho.add(c);
    return { ...d, franjas: hechas, cambios, sesiones: sesiones.filter((s) => s.dia === d.dia), torneos: torneos.filter((t) => diaDelTorneo(t) === d.dia) };
  });
  return fotosDeLaSemana(dias).map((foto, i) => ({ ...dias[i], foto }));
}

/**
 * Juega una semana. Los avisos (`freno`) llegan siempre con la semana ya jugada. Si en ella hay partidos que se juegan en pantalla, antes se juegan.
 * `partidos`: `{ antes, jugar(estado), despues }`. `frenada`: el estado de una semana que quedó a mitad de un partido, para retomarla.
 * Si en ella se le terminó la carrera (una lesión, la plata) no hay semana de jugador que contar: vuelve solo `{ final }`, con el primer aviso.
 */
export async function jugarSemana(antes, partidos, frenada = null) {
  const { dias } = await ver('plantilla'); if (!frenada) await partidos.antes();
  const respuesta = frenada ? { estado: frenada } : await enviar('continuar'); const { provocado } = respuesta;
  const estado = hayPartido(respuesta.estado) ? await partidos.jugar(respuesta.estado) : respuesta.estado; await partidos.despues();
  if (estado.etapa !== 'jugador') return { final: estado.freno };
  const [cronologia, entrenamiento, jugados, plata, despues] = await Promise.all([ver('cronologiaDeLaSemana'), ver('entrenamientoDeLaSemana'), ver('torneosJugados'), ver('historialEconomia'), comoEsta()]);
  const { anio, semana } = cronologia.semana; let torneos = jugados.torneos.filter((t) => t.anio === anio && t.semana === semana);
  if (torneos.some((t) => t.tipo === 'selectivo')) { const { selecciones } = await ver('seleccion'); torneos = torneos.map((t) => conSuClasificacion(t, selecciones)); }
  const cuenta = plata.semanas.at(-1);
  return {
    fecha: antes.fecha, dias: await prepararFotos(armarDias(diasDelPlan(dias), cronologia.franjas, entrenamiento.sesiones, torneos)), torneos, antes, despues,
    noSalio: provocado && !provocado.salio ? provocado.motivo : null, // lo elegido en el panel de pruebas
    limites: entrenamiento.sesiones.flatMap((s) => s.limites ?? []).filter((l) => l.sinGananciaPorLimite), plata: { entro: cuenta.ingresos.valor, salio: cuenta.gastos.valor }, freno: estado.freno ?? null, sinPagar: loSinPagar(cronologia, estado.freno), pedido: cronologia.franjas.some((f) => f.realizado.tipo === 'club') ? entrenamiento.pedido : null, // sin turnos del club no hay nada que contestar
  };
}

/** Lo que dejaron una o varias semanas seguidas. */
export function balanceDe(semanas, { motivos = [] } = {}) {
  const [antes, despues] = [semanas[0].antes, semanas.at(-1).despues];
  const movidos = antes.atributos.map((a, i) => ({ clave: a.clave, nombre: a.nombre, antes: a, despues: despues.atributos[i], cambio: enTotal(despues.atributos[i]) - enTotal(a) }));
  const mejoraron = new Set(movidos.filter((m) => m.cambio > NO_SE_NOTA).map((m) => m.nombre));
  const limites = new Map(semanas.flatMap((s) => s.limites).filter((l) => !mejoraron.has(l.nombre)).map((l) => [l.nombre, l.estado === 'limiteDefinitivo']));
  return {
    cuantas: semanas.length, motivos, pedido: semanas.findLast((s) => s.pedido)?.pedido ?? null, torneos: semanas.flatMap((s) => s.torneos), saldo: despues.saldo,
    // primero los que pasaron de número y después los que más sumaron
    mejoras: movidos.filter((m) => m.cambio > NO_SE_NOTA).sort((a, b) => (b.despues.valor > b.antes.valor) - (a.despues.valor > a.antes.valor) || b.cambio - a.cambio),
    bajas: movidos.filter((m) => m.cambio < -NO_SE_NOTA), limites: [...limites].map(([nombre, conLoDeHoy]) => ({ nombre, conLoDeHoy })), // `conLoDeHoy`: ya maduró; sube más solo si entrena mejor
    estado: DEL_BALANCE.map((clave) => {
      const { nombre, escalones } = ESTADOS.find((e) => e.clave === clave); const [tenia, valor] = [antes, despues].map((x) => Math.round(x.estado[clave])); const [, , tono] = escalon(escalones, valor); const cambio = valor - tenia;
      return { nombre, valor, tenia, tono, cambio, bueno: MENOS_ES_MEJOR.has(clave) ? cambio < 0 : cambio > 0 };
    }),
    plata: semanas.reduce((t, { plata }) => ({ entro: t.entro + plata.entro, salio: t.salio + plata.salio }), { entro: 0, salio: 0 }),
  };
}

/** La concentración que empezó con esta semana, si va. */
export const empiezaConcentracion = ({ antes, despues }) => (despues.concentracion?.va && despues.concentracion.nombre !== antes.concentracion?.nombre ? despues.concentracion : null);
export const noIrAConcentrarse = () => enviar('noIrALaConcentracion', { noVa: true });
export const torneosDeLaSemana = async () => (await ver('inscripciones')).torneos;
/** Contesta un aviso y devuelve el siguiente, si hay. */
export async function contestar(freno, clave) { return (await enviar('responder', { freno: freno.id, clave })).estado.freno ?? null; }
/** El año que se cerró, para la hoja de fin de año. */
export async function anioCerrado(anio) { return (await ver('historia')).anios.find((a) => a.anio === anio) ?? null; }
