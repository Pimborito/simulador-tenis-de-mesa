// La semana que arma el profe (v0.81; datos y textos en data/planDelProfe.js). El jugador puede pedirle que le arme la plantilla: el
// profe respeta la escuela o el trabajo, los turnos del club y lo ya comprometido, y reparte entrenamiento, descanso y hobbies según
// cómo lo ve (con el ruido y el carácter de los consejos, ver engine/carrera/consejos.js).
//
// Es una función pura del estado: no gasta azar y la misma semana da siempre el mismo plan, así que se puede mirar antes de usarlo. Lo que
// se paga aparte (kinesiólogo, psicólogo, preparador, clase, salidas con amigos) nunca entra en el plan: sale como sugerencia. Con `usuario.semanaDelProfe` el
// profe arma todas las semanas y la plantilla propia queda guardada para cuando se apague. Si el plan se usó una sola vez, `usuario.modoDelPlan`
// recuerda para qué tipo de semana era y el profe avisa cuando ya no va (v0.81.1, `avisoDelPlan`).

import { PLAN_DEL_PROFE, TEXTOS_DEL_PLAN, AVISOS_DEL_PLAN, SUGERENCIAS_DEL_PLAN } from '../../data/planDelProfe.js';
import { CONSEJOS } from '../../data/consejos.js';
import { DIAS, FRANJAS, ACTIVIDADES } from '../../data/actividades.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { EJERCICIOS, INTENSIDADES } from '../../data/ejercicios.js';
import { SESION_DEL_PROFE } from '../../data/carrera.js';
import { CARGA } from '../../data/carga.js';
import { cargaHabitualPorNivel } from '../carga.js';
import { nivelGeneral } from '../jugador.js';
import { nochesGratis, ponerLaFamilia, sugerirSalidas } from './nochesDelPlan.js';
import { turnosDelUsuario } from '../club/turnos.js';
import { publicacionesNecesarias } from '../redes/redes.js';
import { REDES } from '../../data/redes.js';
import { nombreDeZona } from '../lesiones.js';
import { loQueVeElProfe, cuando } from './consejos.js';
import { modoDeLaSemana } from './modoDeLaSemana.js';
import { planDelCentro } from './semanaDelCentro.js';
import { estaEnMirandela } from '../internacional/mirandela.js';
import { llenar, minuscula, concordancia } from '../textos.js';
import { loQueHace } from './estudioYTrabajo.js';
import { estaDeVacaciones, ocupacionDeLaSemana, suSemana } from './escuela.js';
import { TRABAJO_DEL_PROFE } from '../../data/sesionesDelProfe.js';
import { conSuEquipo } from './equipoPersonal.js';
import { focoDeLaSemana, oficioDelProfe } from './ejerciciosDeLaSemana.js';

const ENTRENAMIENTOS = new Set(['club', 'clase', 'fisico', 'preparador', 'porCuenta']);
const FIN_DE_SEMANA = new Set(['sabado', 'domingo']);
const FACTOR_DE_CARGA = 1.3; // lo que carga una sesión por punto de carga de sus ejercicios (ver aplicarSesion de engine/progresion.js)

const cargaMedia = (ejercicios) => ejercicios.reduce((s, id) => s + EJERCICIOS[id].carga, 0) / ejercicios.length * FACTOR_DE_CARGA;
const CARGA_DEL_CLUB = cargaMedia(SESION_DEL_PROFE.base);

/** Cuántas sesiones de cada tipo, por la edad, la ocupación, las vacaciones de la escuela y el modo de la semana. */
function sesionesDeLaSemana(partida, modo) {
  const { usuario } = partida;
  const P = PLAN_DEL_PROFE;
  if (!modo.parte) return { club: 0, fisico: 0, porCuenta: 0 };
  const base = { ...P.sesiones.filter((s) => usuario.edad >= s.desde).at(-1) };
  const extra = P.extraConDedicacion;
  if (loQueHace(usuario).includes('dedicacion') && usuario.edad <= extra.hasta) for (const tipo of ['club', 'fisico', 'porCuenta']) base[tipo] += extra[tipo];
  if (estaDeVacaciones(partida) && usuario.edad >= P.extraEnVacaciones.desde) for (const tipo of ['fisico', 'porCuenta']) base[tipo] += P.extraEnVacaciones[tipo];
  return {
    club: Math.max(P.minimoDeClub, Math.round(base.club * modo.parte)),
    fisico: Math.floor(base.fisico * modo.parte), porCuenta: Math.floor(base.porCuenta * modo.parte),
  };
}

/** El ejercicio de una franja de trabajo propio (`fisico` o `porCuenta`): el que más trabaja lo que le falta o, si no hay, el de siempre. */
function ejercicioPropio(tipo, usuario, debilidad, semana) {
  const esFisico = (id) => id.startsWith('fisico');
  const candidatos = Object.keys(EJERCICIOS).filter((id) => (tipo === 'fisico' ? esFisico(id) : !esFisico(id) && !EJERCICIOS[id].conCompanero) && usuario.edad >= EJERCICIOS[id].edadMinima);
  const peso = (id) => (debilidad ? EJERCICIOS[id].atributos[debilidad] ?? 0 : 0);
  const mejor = [...candidatos].sort((a, b) => peso(b) - peso(a))[0];
  if (peso(mejor) > 0) return mejor;
  return tipo === 'fisico' ? candidatos[semana % candidatos.length] : PLAN_DEL_PROFE.porCuentaPorEstilo[usuario.estilo];
}

/**
 * El plan de la semana del profe.
 * @param {object} partida
 * @param {object} [propia] la semana del jugador, para respetar lo que ya tiene comprometido (por defecto, su plantilla)
 * @returns {{ profe, modo: string, plantilla: object, texto: string, motivos: Array<{ clave, texto }>,
 *   sugerencias: Array<{ clave, dia, franja, actividad, texto }>, delCentro?: Array<string> }|null} null si no hay profe que la arme. En Mirandela
 *   es la semana del centro, que no se elige: `delCentro` dice qué franjas pone él (v0.82, ver semanaDelCentro.js)
 */
export function planDelProfe(partida, propia = plantillaPropia(partida)) {
  if (partida.etapa === 'jugador' && estaEnMirandela(partida.mundo, partida.usuario)) return planDelCentro(partida, propia);
  const vista = partida.etapa === 'jugador' ? loQueVeElProfe(partida) : null;
  if (!vista) return null;
  const { usuario, mundo } = partida;
  const { profe, torneo } = vista;
  const P = PLAN_DEL_PROFE;
  const clave = modoDeLaSemana(vista);
  const modo = P.modos[clave];
  const { intensidad } = modo;
  const debilidad = vista.debilidad && !vista.lesion ? vista.debilidad.clave : null;
  const motivos = [];
  const decir = (que, texto, vars = {}) => { if (!motivos.some((m) => m.clave === que)) motivos.push({ clave: que, texto: llenar(texto, { ...concordancia(usuario), ...vars }) }); };
  decir('modo', TEXTOS_DEL_PLAN.modo[clave], { torneo: torneo?.nombre, cuando: torneo ? cuando(torneo.semanas) : '', zona: vista.lesion ? nombreDeZona(vista.lesion.zona).toLowerCase() : '' });

  // 1. Lo que no se toca: la ocupación y los compromisos.
  const plantilla = {};
  for (const dia of DIAS) {
    plantilla[dia] = {};
    for (const franja of FRANJAS) {
      const suya = propia?.[dia]?.[franja];
      const ocupacion = ocupacionDeLaSemana(partida, dia, franja);
      if (ocupacion) plantilla[dia][franja] = { tipo: ocupacion };
      else if (P.compromisos.includes(suya?.tipo) && usuario.edad >= (ACTIVIDADES[suya.tipo].edadMinima ?? 0)) { plantilla[dia][franja] = { ...suya }; decir('compromisos', TEXTOS_DEL_PLAN.compromisos); }
      else plantilla[dia][franja] = null;
    }
  }
  const libre = (dia, franja) => plantilla[dia][franja] === null;
  const entrenaEseDia = (dia) => FRANJAS.filter((f) => ENTRENAMIENTOS.has(plantilla[dia][f]?.tipo)).length;

  // 2. El entrenamiento: primero cuánto (la carga no salta de golpe) y después dónde.
  const cuantas = sesionesDeLaSemana(partida, modo);
  const turnos = (turnosDelUsuario(mundo, usuario) ?? []).filter((t) => libre(t.dia, t.franja) && (modo.finDeSemana || !FIN_DE_SEMANA.has(t.dia)));
  const faltanTurnos = Math.max(0, cuantas.club - turnos.length);
  cuantas.club -= faltanTurnos;
  cuantas.porCuenta += faltanTurnos;
  const ejercicios = { fisico: ejercicioPropio('fisico', usuario, debilidad, mundo.semana), porCuenta: ejercicioPropio('porCuenta', usuario, debilidad, mundo.semana) };
  const carga = () => INTENSIDADES[intensidad].carga * (cuantas.club * CARGA_DEL_CLUB + cuantas.fisico * cargaMedia([ejercicios.fisico]) + cuantas.porCuenta * cargaMedia([ejercicios.porCuenta]));
  const tope = modo.pico * Math.max(CARGA.habitualMinima, usuario.carga?.habitual ?? cargaHabitualPorNivel(nivelGeneral(usuario)));
  while (carga() > tope) {
    const cual = cuantas.porCuenta > 0 && cuantas.club + cuantas.porCuenta > P.minimoDeClub ? 'porCuenta' : cuantas.fisico > 0 ? 'fisico' : cuantas.club > P.minimoDeClub ? 'club' : null;
    if (!cual) break;
    cuantas[cual] -= 1;
    if (clave === 'normal' || clave === 'ritmo') decir('cargaDeAPoco', TEXTOS_DEL_PLAN.cargaDeAPoco);
  }
  for (const { dia, franja } of turnos.slice(0, cuantas.club)) plantilla[dia][franja] = { tipo: 'club', intensidad };
  // Lo propio va de día, en los días con menos entrenamiento; el domingo queda para descansar.
  const ponerPropio = (tipo) => {
    const lugares = DIAS.filter((dia) => dia !== 'domingo' && (modo.finDeSemana || dia !== 'sabado'))
      .flatMap((dia) => ['manana', 'tarde'].filter((franja) => libre(dia, franja)).map((franja) => ({ dia, franja, peso: entrenaEseDia(dia) })))
      .sort((a, b) => a.peso - b.peso);
    if (!lugares.length) return;
    plantilla[lugares[0].dia][lugares[0].franja] = { tipo, ejercicios: [ejercicios[tipo]], intensidad };
    if (EJERCICIOS[ejercicios[tipo]].atributos[debilidad]) decir('debilidad', TEXTOS_DEL_PLAN.debilidad, { atributo: ATRIBUTOS[debilidad].nombre.toLowerCase(), ejercicio: minuscula(EJERCICIOS[ejercicios[tipo]].nombre) });
    else if (tipo === 'porCuenta' && faltanTurnos) decir('fueraDeTurno', TEXTOS_DEL_PLAN.fueraDeTurno);
  };
  for (let i = 0; i < cuantas.fisico; i++) ponerPropio('fisico');
  for (let i = 0; i < cuantas.porCuenta; i++) ponerPropio('porCuenta');
  if (estaDeVacaciones(partida) && DIAS.some((dia) => !FIN_DE_SEMANA.has(dia) && ENTRENAMIENTOS.has(plantilla[dia].manana?.tipo))) decir('vacaciones', TEXTOS_DEL_PLAN.vacaciones);

  // 3. La cabeza: el video, y con estrés la charla.
  const enLaPrimeraLibre = (lugares, actividad) => {
    const lugar = lugares.find(([dia, franja]) => libre(dia, franja));
    if (lugar) plantilla[lugar[0]][lugar[1]] = actividad;
    return Boolean(lugar);
  };
  const deTarde = (dias) => dias.map((dia) => [dia, 'tarde']);
  const ENTRE_SEMANA = DIAS.filter((dia) => !FIN_DE_SEMANA.has(dia));
  if (usuario.edad >= ACTIVIDADES.analisisVideo.edadMinima && clave !== 'fundido') {
    if (enLaPrimeraLibre(deTarde(modo.finDeSemana ? ['domingo', 'jueves', 'martes'] : ['jueves', 'martes', 'miercoles', 'lunes', 'viernes']), { tipo: 'analisisVideo' })) decir('video', TEXTOS_DEL_PLAN.video);
  }
  const estresado = vista.estres >= CONSEJOS.umbrales.estres;
  if (estresado && enLaPrimeraLibre([...deTarde(ENTRE_SEMANA), ...ENTRE_SEMANA.map((dia) => [dia, 'noche'])], { tipo: 'charlaProfe' })) decir('estres', TEXTOS_DEL_PLAN.estres);

  // 4. Las noches son para despejarse (con lo que no cuesta: las salidas se sugieren), y las publicaciones que pide un contrato salen de ahí.
  const noches = nochesGratis(usuario);
  for (const dia of DIAS) if (libre(dia, 'noche')) plantilla[dia].noche = { tipo: 'hobby', hobby: noches[dia] };
  const publicadas = DIAS.reduce((n, dia) => n + FRANJAS.filter((f) => plantilla[dia][f]?.tipo === 'publicar').length, 0);
  let faltanPublicar = usuario.edad >= REDES.edadMinima ? publicacionesNecesarias(partida) - publicadas : 0;
  for (const dia of ['martes', 'jueves', 'domingo', 'lunes', 'miercoles', 'viernes']) {
    if (faltanPublicar <= 0) break;
    if (plantilla[dia].noche.tipo !== 'hobby') continue;
    plantilla[dia].noche = { tipo: 'publicar' };
    faltanPublicar -= 1;
    decir('publicar', TEXTOS_DEL_PLAN.publicar);
  }

  // 5. El descanso.
  let descansos = modo.descansos;
  for (const [dia, franja] of [['domingo', 'manana'], ['sabado', 'manana'], ...deTarde(['domingo', 'sabado', ...ENTRE_SEMANA]), ...ENTRE_SEMANA.map((d) => [d, 'manana'])]) {
    if (descansos > 0 && libre(dia, franja)) { plantilla[dia][franja] = { tipo: 'descanso' }; descansos -= 1; }
  }

  // 6. El buen profe usa parte de lo que queda libre (v0.158.0), sin pasarse de la carga del modo; lo demás, libre.
  const suProfe = conSuEquipo(usuario, { profe }).profe;
  const foco = focoDeLaSemana(partida, suProfe);
  if (foco) decir('foco', TRABAJO_DEL_PROFE.textoDelFoco, { foco: foco.nombre });
  let extras = modo === P.modos.normal || modo === P.modos.ritmo
    ? TRABAJO_DEL_PROFE.extras.desde.filter(([desde]) => oficioDelProfe(suProfe) >= desde).at(-1)?.[1] ?? 0 : 0;
  for (const tipo of TRABAJO_DEL_PROFE.extras.orden) {
    if (!extras) break;
    const manianas = estaDeVacaciones(partida) ? ENTRE_SEMANA.map((dia) => [dia, 'manana']) : [];
    const tardes = [...deTarde(ENTRE_SEMANA), ...ENTRE_SEMANA.map((dia) => [dia, 'manana']), ['sabado', 'tarde']].sort((a, b) => entrenaEseDia(a[0]) - entrenaEseDia(b[0]));
    if (tipo === 'porCuenta') {
      if (carga() + INTENSIDADES.suave.carga * cargaMedia([ejercicios.porCuenta]) > tope) continue;
      if (!enLaPrimeraLibre([...manianas, ...tardes], { tipo, ejercicios: [ejercicios.porCuenta], intensidad: 'suave' })) continue;
      decir('extraPorCuenta', TRABAJO_DEL_PROFE.textos.porCuenta, { ejercicio: minuscula(EJERCICIOS[ejercicios.porCuenta].nombre) });
    } else {
      if (estresado || !enLaPrimeraLibre(tardes, { tipo })) continue;
      decir('extraCharla', TRABAJO_DEL_PROFE.textos.charlaProfe);
    }
    extras -= 1;
  }
  for (const dia of DIAS) for (const franja of FRANJAS) plantilla[dia][franja] ??= { tipo: 'libre' };
  if (ponerLaFamilia(partida, plantilla)) decir('familia', TEXTOS_DEL_PLAN.familia);

  return {
    profe, modo: clave, plantilla, texto: TEXTOS_DEL_PLAN.presentacion[profe.caracter] ?? TEXTOS_DEL_PLAN.presentacion.equilibrado, motivos,
    sugerencias: [...sugerenciasDelProfe(partida, plantilla, vista, debilidad), ...sugerirSalidas(partida, plantilla, vista.estres)],
  };
}

/** Lo que se paga aparte y al profe le parece que serviría, cada cosa con la franja donde iría: el jugador decide si la suma. */
function sugerenciasDelProfe(partida, plantilla, vista, debilidad) {
  const { usuario } = partida;
  const sugerencias = [];
  const usadas = new Set();
  const lugares = [...DIAS.map((dia) => [dia, 'tarde']), ...DIAS.map((dia) => [dia, 'noche']), ...DIAS.map((dia) => [dia, 'manana'])]
    .filter(([dia]) => !FIN_DE_SEMANA.has(dia));
  const sugerir = (clave, actividad = { tipo: clave }, vars = {}, donde = null) => {
    if (usuario.edad < (ACTIVIDADES[clave].edadMinima ?? 0)) return;
    const lugar = donde ?? lugares.find(([dia, franja]) => !usadas.has(`${dia}:${franja}`) && ['libre', 'descanso', 'hobby'].includes(plantilla[dia][franja].tipo));
    if (!lugar) return;
    usadas.add(lugar.join(':'));
    sugerencias.push({ clave, dia: lugar[0], franja: lugar[1], actividad, texto: llenar(SUGERENCIAS_DEL_PLAN[clave], vars) });
  };
  if (vista.lesion || vista.volviendo) sugerir('kinesiologia');
  if (vista.estres >= CONSEJOS.umbrales.estres && usuario.edad >= CONSEJOS.umbrales.edadPsicologo) sugerir('psicologo');
  if (!debilidad) return sugerencias;
  const { categoria, nombre } = ATRIBUTOS[debilidad];
  const fisico = DIAS.flatMap((dia) => FRANJAS.map((franja) => [dia, franja])).find(([dia, franja]) => plantilla[dia][franja].tipo === 'fisico');
  if (categoria === 'fisico' && fisico) sugerir('preparador', { ...plantilla[fisico[0]][fisico[1]], tipo: 'preparador' }, {}, fisico);
  if (categoria === 'tecnico' && partida.profesDeClases.includes('propio')) {
    const ejercicio = Object.keys(EJERCICIOS).filter((id) => usuario.edad >= EJERCICIOS[id].edadMinima).sort((a, b) => (EJERCICIOS[b].atributos[debilidad] ?? 0) - (EJERCICIOS[a].atributos[debilidad] ?? 0))[0];
    sugerir('clase', { tipo: 'clase', profeId: null, ejercicios: [ejercicio] }, { atributo: nombre.toLowerCase() });
  }
  return sugerencias;
}

/** La semana que armó el jugador: en Mirandela, la de allá (la primera vez, la que traía). */
export function plantillaPropia(partida) {
  const { mundo, usuario } = partida;
  return (estaEnMirandela(mundo, usuario) ? usuario.plantillaEnElCentro : null) ?? suSemana(partida);
}

/** La plantilla con la que arranca la semana si el jugador no toca nada: la del centro, la del profe si le pidió que la arme siempre o la suya. */
export function plantillaDeArranque(partida) {
  const { mundo, usuario } = partida;
  const laArmaOtro = usuario.semanaDelProfe || estaEnMirandela(mundo, usuario);
  return (laArmaOtro ? planDelProfe(partida)?.plantilla : null) ?? suSemana(partida);
}

const SEMANAS_DE_ENTRENAR = new Set(['normal', 'ritmo']); // entre estas dos el aviso no vale la pena

/**
 * El aviso del profe cuando la semana que armó una vez quedó vieja: hoy armaría otro tipo de semana (que se acerque un torneo no
 * alcanza: eso lo dicen los consejos). Función pura.
 * @param {string|null} [modoPuesto] el tipo de semana del plan que está puesto (null si la semana no salió del profe)
 * @returns {{ antes: string, ahora: string, texto: string }|null} null si no hay nada que avisar (o si la arma él todas las semanas)
 */
export function avisoDelPlan(partida, modoPuesto = partida.usuario.modoDelPlan ?? null) {
  if (!modoPuesto || partida.usuario.semanaDelProfe || estaEnMirandela(partida.mundo, partida.usuario)) return null;
  const vista = partida.etapa === 'jugador' ? loQueVeElProfe(partida) : null;
  if (!vista) return null;
  const ahora = modoDeLaSemana(vista);
  if (ahora === modoPuesto || ahora === 'torneo' || (SEMANAS_DE_ENTRENAR.has(ahora) && SEMANAS_DE_ENTRENAR.has(modoPuesto))) return null;
  const texto = SEMANAS_DE_ENTRENAR.has(ahora) ? AVISOS_DEL_PLAN.alVolver[modoPuesto] : AVISOS_DEL_PLAN[ahora];
  return { antes: modoPuesto, ahora, texto: llenar(texto, concordancia(partida.usuario)) };
}

/** Le pide al profe que arme todas las semanas, o vuelve a armarlas él. @returns {{ ok: boolean, motivo?: string }} */
export function repetirPlanDelProfe(partida, activar) {
  if (activar && estaEnMirandela(partida.mundo, partida.usuario)) return { ok: false, motivo: 'En el centro la semana ya la arma el cuerpo técnico' };
  if (activar && !planDelProfe(partida)) return { ok: false, motivo: 'No hay profe que te arme la semana: tu club no tiene' };
  if (activar) partida.usuario.semanaDelProfe = true;
  else delete partida.usuario.semanaDelProfe;
  return { ok: true };
}

/** Si dos plantillas son la misma semana, franja por franja. */
export const esLaMismaSemana = (a, b) => DIAS.every((dia) => FRANJAS.every((franja) => esLaMismaActividad(a?.[dia]?.[franja], b?.[dia]?.[franja])));

/** Si en dos franjas se hace lo mismo (sin nada es libre). */
export function esLaMismaActividad(a, b) {
  const [x, y] = [a, b].map((f) => f ?? { tipo: 'libre' });
  return x.tipo === y.tipo && (x.hobby ?? null) === (y.hobby ?? null) && (x.intensidad ?? 'normal') === (y.intensidad ?? 'normal') && String(x.ejercicios ?? '') === String(y.ejercicios ?? '');
}
