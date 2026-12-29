// Revisión de la semana en el centro de Mirandela (v0.82): engine/carrera/semanaDelCentro.js, los consejos del cuerpo técnico y lo que cambia en la
// API para el jugador que vive en Europa o está concentrado con la Selección.
// Uso: node pruebas/revisiones/semana-del-centro.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Mira que el plan sea puro y se adapte al estado, que las
// franjas propias se respeten y se jueguen, que se guarden aparte de la semana de Argentina, los pedidos, la relación con el centro y los torneos cercanos.
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { planDelProfe, plantillaDeArranque, esLaMismaSemana } from '../../engine/carrera/planDelProfe.js';
import { consejosDeLaSemana, torneoImportanteCerca } from '../../engine/carrera/consejos.js';
import { cambiarRelacion, relacionActual } from '../../engine/carrera/profe.js';
import { motivoPorQuienEs } from '../../engine/carrera/inscripciones.js';
import { puedeIrDeCampamento } from '../../engine/carrera/campamento.js';
import { concentracionDeLaSemana } from '../../engine/internacional/mirandela.js';
import { claveSeleccion } from '../../engine/internacional/seleccion.js';
import { sumarAlPlantel, playoffDeSuEquipo } from '../../engine/internacional/ligasEuropa.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { TEMPORADA_EUROPA } from '../../data/internacional/europa.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const franjas = (plantilla) => DIAS.flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja, clave: `${dia}:${franja}`, ...plantilla[dia][franja] })));
const cuantas = (plantilla, tipo) => franjas(plantilla).filter((f) => f.tipo === tipo).length;
const enEuropa = (edad = 22) => {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: Math.max(edad, 18), familia: 'pudiente' });
  const u = p.usuario;
  u.edad = edad;
  for (const k of Object.keys(u.atributos)) { u.atributos[k] = 82; u.techos[k] = 90; }
  Object.assign(u.estado, { cansancio: 10, estres: 10, ritmo: 70 });
  u.carga = { habitual: 60, semana: 0 };
  u.tmt.perfil = null;
  p.economia.saldo = 5e7;
  p.mundo.semana = 38;
  const division = p.mundo.internacional.europa.divisiones.find((d) => d.pais === 'portugal' && d.sexo === u.sexo);
  const equipo = division.equipos[0];
  sumarAlPlantel(p.mundo, equipo.id, u.id);
  u.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: equipo.id, desde: { anio: p.mundo.anio, semana: 28 }, hasta: { anio: 2099, semana: 28 }, sueldo: 1500, semanasAfuera: 20 };
  return p;
};
const foto = (p) => JSON.stringify([p.usuario, p.azar.obtenerEstado()]);

console.log('1. La semana del centro');
{
  const p = enEuropa();
  const antes = foto(p);
  const plan = planDelProfe(p);
  verificar(/Mirandela/.test(plan.profe.nombre) && cuantas(plan.plantilla, 'club') === 10 && plan.delCentro.length === 11, 'doble turno de lunes a viernes y físico el sábado, como siempre');
  verificar(foto(p) === antes && esLaMismaSemana(plan.plantilla, planDelProfe(p).plantilla) && esLaMismaSemana(plan.plantilla, planDelProfe(p, plan.plantilla).plantilla), 'mirarla no cambia nada ni gasta azar, y da siempre lo mismo');
  verificar(cuantas(planDelProfe(enEuropa(16)).plantilla, 'escuela') === 2, 'un chico de 16 sigue la escuela dos mañanas');
  const con = (estado) => { const q = enEuropa(); Object.assign(q.usuario.estado, estado); return planDelProfe(q); };
  const turnos = (x) => cuantas(x.plantilla, 'club');
  const [cansado, fundido, volviendo, lesionado] = [con({ cansancio: 72 }), con({ cansancio: 100 }), con({ volviendo: { zona: 'hombro', semanasRestantes: 3 } }), con({ lesion: { zona: 'hombro', gravedad: 'media', semanasRestantes: 4 } })];
  verificar(cansado.modo === 'cansado' && fundido.modo === 'fundido' && turnos(plan) > turnos(cansado) && turnos(cansado) > turnos(fundido), `cansado y fundido, menos turnos (${turnos(plan)}, ${turnos(cansado)} y ${turnos(fundido)})`);
  verificar(turnos(volviendo) < turnos(plan) && franjas(volviendo.plantilla).filter((f) => f.tipo === 'club').every((f) => f.intensidad === 'suave'), 'volviendo de una lesión, menos turnos y todo suave');
  verificar(turnos(lesionado) === 0, 'lesionado no tiene turnos');
  const salidas = (x) => x.sugerencias.map((s) => `${s.clave} ${s.dia}`).join();
  const [solo, sinPlata] = [enEuropa(), enEuropa()];
  sinPlata.economia.saldo = 0;
  const elegida = planDelProfe(solo, { sabado: { noche: { tipo: 'hobby', hobby: 'amigos' } } });
  verificar(!franjas(planDelProfe(solo, {}).plantilla).some((f) => f.hobby === 'amigos') && salidas(planDelProfe(solo, {})) === 'amigos sabado' && salidas(planDelProfe(sinPlata, {})) === '', 'v0.91.0: las noches que completa el centro son gratis y la salida con amigos se sugiere, si alcanza');
  verificar(elegida.plantilla.sabado.noche.hobby === 'amigos' && salidas(elegida) === '', 'v0.91.0: la salida que puso el jugador se queda, y no se la sugieren de nuevo');
  verificar([plan, cansado, fundido, volviendo, lesionado].every((x) => x.motivos.length && x.motivos.every((m) => m.texto && !/[{}]|undefined/.test(m.texto))), 'siempre explica por qué');
}

console.log('\n2. Las franjas propias');
{
  const p = enEuropa();
  const casa = Object.fromEntries(DIAS.map((dia) => [dia, { manana: { tipo: 'libre' }, tarde: { tipo: 'club' }, noche: { tipo: 'hobby', hobby: 'series' } }]));
  p.usuario.plantilla = structuredClone(casa);
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const poner = (dia, franja, actividad) => juego.enviar({ tipo: 'poner', dia, franja, actividad });
  const vista = () => juego.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos;
  const v = vista();
  const vistas = v.dias.flatMap((d) => d.franjas.map((f) => ({ dia: d.dia, ...f })));
  verificar(v.enElCentro && vistas.filter((f) => f.fija).length === 11 && !v.catalogo.some((c) => ['club', 'clase', 'darClases'].includes(c.tipo)), 'la pantalla marca las 11 del centro como fijas y no ofrece lo que allá no se puede');
  verificar(!poner('lunes', 'tarde', { tipo: 'descanso' }).ok && !poner('lunes', 'noche', { tipo: 'club' }).ok, 'no deja cambiar un turno del centro ni sumar uno');
  verificar(poner('martes', 'noche', { tipo: 'psicologo' }).ok && poner('sabado', 'tarde', { tipo: 'kinesiologia' }).ok && poner('domingo', 'tarde', { tipo: 'descanso' }).ok, 'y sí las noches, el sábado a la tarde y el domingo');
  juego.enviar({ tipo: 'continuar' });
  const filas = p.ultimaSemana.cronologia.franjas;
  const hizo = (dia, franja) => filas.find((f) => f.dia === dia && f.franja === franja);
  verificar(hizo('martes', 'noche').realizado.tipo === 'psicologo' && hizo('martes', 'noche').gasto > 0 && hizo('sabado', 'tarde').realizado.tipo === 'kinesiologia', 'lo que puso se hace y se cobra (antes el centro lo pisaba)');
  verificar(p.ultimaSemana.entrenamiento.sesiones.filter((s) => s.tipo === 'club').every((s) => s.ejercicios.length === 3), 'cada turno del centro trae sus ejercicios');
  verificar(esLaMismaSemana(p.usuario.plantilla, casa) && p.usuario.plantillaEnElCentro.martes.noche.tipo === 'psicologo' && !p.usuario.plantillaEnElCentro.lunes.tarde, 'se guarda aparte: la semana de Argentina queda intacta');
  verificar(plantillaDeArranque(p).martes.noche.tipo === 'psicologo', 'y la semana siguiente arranca con sus franjas');
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(esLaMismaSemana(plantillaDeArranque(cargada), plantillaDeArranque(p)), 'guardada y cargada, es la misma');
  p.usuario.residencia = null;
  p.mundo.internacional.europa.concentracion = null;
  verificar(esLaMismaSemana(plantillaDeArranque(p), casa), 'al volver a Argentina recupera su semana de antes');
}

console.log('\n3. El cuerpo técnico');
{
  const p = enEuropa();
  p.usuario.relacionProfe = 70;
  const antes = relacionActual(p.usuario);
  cambiarRelacion(p.usuario, 5);
  verificar(antes === 50 && relacionActual(p.usuario) === 55 && p.usuario.relacionProfe === 70, 'la relación con el centro es otra: la del profe de su club queda como estaba');
  p.usuario.estado.cansancio = 95;
  const cansado = consejosDeLaSemana(p);
  verificar(/Mirandela/.test(cansado.profe.nombre) && cansado.consejos.some((c) => c.tema === 'descansarMucho' && /tus franjas/.test(c.accion.texto)), 'cansado, le aconseja descansar en sus franjas');
  p.usuario.consejos = { dados: 0, seguidos: 0, ignorados: 0, rachas: {}, semanasSinClub: 9 };
  verificar(!consejosDeLaSemana(p).consejos.some((c) => ['faltasAlClub', 'ritmo'].includes(c.tema)), 'no le pide que sume turnos ni le reclama por su club');
  let aceptados = 0; let hechos = 0;
  const q = enEuropa(28);
  for (let i = 0; i < 12; i++) {
    const r = jugarSemana(q, { pedido: 'canastoSaques' });
    if (!r.pedido?.aceptado || !r.entrenamiento.sesiones.length) continue;
    aceptados += 1;
    if (r.entrenamiento.sesiones.filter((s) => s.tipo === 'club').every((s) => s.ejercicios.includes('canastoSaques'))) hechos += 1;
  }
  verificar(aceptados > 0 && aceptados === hechos, `le puede pedir un ejercicio y, si acepta, está en todos los turnos (${aceptados} de 12 semanas)`);
}

console.log('\n4. Torneos cerca y concentraciones');
{
  const p = enEuropa();
  const { mundo, usuario } = p;
  const division = mundo.internacional.europa.divisiones.find((d) => d.id === usuario.residencia.divisionId);
  const ids = [usuario.residencia.equipoId, ...division.equipos.map((e) => e.id).filter((id) => id !== usuario.residencia.equipoId).slice(0, 3)];
  const cruce = (a, b) => ({ ids: [a, b], mejorDe: 3, encuentros: [], ganadorId: null });
  division.temporada = { anioInicio: mundo.anio - 1, nombre: 'prueba', jornadas: [], series: [], tabla: ids, playoff: { semifinales: [cruce(ids[0], ids[3]), cruce(ids[1], ids[2])], final: null }, campeonId: null };
  mundo.semana = TEMPORADA_EUROPA.semanasSemifinal[0];
  const semifinal = torneoImportanteCerca(p);
  verificar(semifinal?.semanas === 0 && planDelProfe(p).modo === 'torneo', `la semana del play-off de su liga baja la carga ("${planDelProfe(p).motivos[0].texto}")`);
  division.temporada.playoff.semifinales[0].ganadorId = ids[3];
  verificar(playoffDeSuEquipo(mundo, ids[0]) === null && torneoImportanteCerca(p) === null, 'eliminado, ya no');
  division.temporada.playoff.semifinales[0].ganadorId = ids[0];
  verificar(playoffDeSuEquipo(mundo, ids[0])?.semanas === TEMPORADA_EUROPA.semanasFinal[0] - mundo.semana, 'si pasó, cuenta las semanas hasta la final');

  // Concentrado sin vivir en Europa.
  const q = enEuropa();
  q.usuario.residencia = null;
  let anio = 2028; let semana = 0; let c = null; // 2028: un año sin dos concentraciones pisadas
  while (!c && anio < 2045) { semana += 1; if (semana > 52) { semana = 1; anio += 1; } c = concentracionDeLaSemana(anio, semana); }
  Object.assign(q.mundo, { anio, semana });
  // Titular de esa categoría: con eso alcanza para saber que está concentrado, sin que el mundo haya jugado la semana.
  const categoria = c.def.categorias[0];
  q.usuario.edad = categoria === 'sub15' ? 15 : categoria === 'sub19' ? 18 : 22;
  const selecciones = q.mundo.internacional.seleccion.porAnio;
  (selecciones[anio] ??= {})[claveSeleccion(categoria, q.usuario.sexo)] = { titulares: [q.usuario.id], suplentes: [] };
  q.mundo.internacional.europa.concentracion = null;
  const plan = planDelProfe(q);
  verificar(plan.delCentro && franjas(plan.plantilla).some((f) => f.tipo === 'club' && f.intensidad === 'fuerte'), 'concentrado con la Selección también lo arma el centro, con la tarde fuerte');
  verificar(!puedeIrDeCampamento(q, 'tecnico').ok, 'y no puede irse de campamento');
  const juego = crearJuego({ partida: q, autoguardar: false });
  const ver = (pantalla) => { const r = juego.enviar({ tipo: 'ver', pantalla }); if (!r.ok) console.log('   ', pantalla, r.motivo); return r.datos; };
  verificar(ver('inicioJugador').concentracion?.torneo === c.def.torneo && ver('planDelProfe').delCentro, `la API dice que está allá: "${ver('inicioJugador').concentracion?.texto}"`);
  const motivo = motivoPorQuienEs(q, 'grandSlam');
  verificar(/Mirandela/.test(motivo ?? ''), `en los torneos de acá no se puede anotar: "${motivo}"`);
  const concentracion = () => ver('inicioJugador').concentracion;
  const avisar = (noVa) => juego.enviar({ tipo: 'noIrALaConcentracion', noVa });
  const no = avisar(true);
  verificar(no.ok && concentracion().va === false && concentracion().puedeCambiar && !ver('plantilla').enElCentro && !motivoPorQuienEs(q, 'grandSlam')?.includes('Mirandela'), `avisando que no va, sigue en su club: "${concentracion().texto}"`);
  verificar(!avisar(true).ok && avisar(false).ok && concentracion().va && ver('plantilla').enElCentro, 'antes de jugar la semana puede arrepentirse');
  const copia = desempaquetar(empaquetar(q));
  q.mundo.semana = c.hasta + 1;
  verificar(!planDelProfe(q)?.delCentro && ver('inicioJugador').concentracion === null, 'la semana del torneo ya no está en el centro');
  q.mundo.semana = c.desde;
  jugarSemana(q, {});
  verificar(q.usuario.plantillaEnElCentro && q.mundo.internacional.europa.concentracion?.ids.includes(q.usuario.id), 'la primera semana ya se juega en el centro, y el mundo lo anota igual');
  // Sin ir: la semana se juega en su club, el mundo no lo anota y ya no puede volver.
  const sinIr = crearJuego({ partida: copia, autoguardar: false });
  sinIr.enviar({ tipo: 'noIrALaConcentracion' });
  const antes = JSON.stringify(copia.usuario.plantillaEnElCentro ?? null);
  jugarSemana(copia, {});
  const armada = copia.mundo.internacional.europa.concentracion;
  verificar(!armada.ids.includes(copia.usuario.id) && armada.rechazaron.includes(copia.usuario.id) && JSON.stringify(copia.usuario.plantillaEnElCentro ?? null) === antes, 'sin ir, la juega en su club y el mundo no lo anota');
  const tarde = sinIr.enviar({ tipo: 'noIrALaConcentracion', noVa: false });
  verificar(copia.mundo.semana === c.desde + 1 && !tarde.ok && !planDelProfe(copia)?.delCentro, `la semana siguiente ya no puede volver ("${tarde.motivo}")`);
  q.mundo.semana = c.hasta; q.usuario.estado.cansancio = 60;
  verificar(torneoImportanteCerca(q)?.nombre === c.def.torneo && planDelProfe(q).modo === 'torneo', `en la última semana descarga ("${planDelProfe(q).motivos[0].texto}")`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
