// Revisión de en qué gasta la plata el jugador (v0.132.0): el equipo personal en tres niveles, la casa y el auto, una marca global a la vez y el paso a entrenador.
// Mira engine/carrera/equipoPersonal.js, engine/economia/bienes.js, engine/techoGanado.js, api/vistas/equipoPersonal.js y api/vistas/bienes.js. Con qué empieza de grande, en empezar.js.
// Uso: node pruebas/revisiones/plata-del-jugador.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { conSuEquipo, elegirEquipoPersonal, sinSuEquipo, sueldoDelEquipo } from '../../engine/carrera/equipoPersonal.js';
import { comprarBien, enSuAuto, loQueAhorra, precioDelBien, viviendaDe } from '../../engine/economia/bienes.js';
import { loQueLeQueda } from '../../engine/economia/semanaDelJugador.js';
import { correrElTecho } from '../../engine/techoGanado.js';
import { calcularFormaPartido } from '../../engine/partido/habilidad.js';
import { cerrarSemanaDeSponsors, crearSponsors, aceptarOferta } from '../../engine/redes/sponsors.js';
import { patrimonioDelUsuario } from '../../engine/carrera/retiro.js';
import { crearCuenta } from '../../engine/economia/cuenta.js';
import { crearAzar } from '../../engine/azar.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { MIGRACIONES } from '../../guardado/migraciones.js';
import { crearJuego } from '../../api/juego.js';
import { EQUIPO_PERSONAL as E } from '../../data/equipoPersonal.js';
import { AUTO, VIVIENDAS } from '../../data/bienes.js';
import { SPONSORS } from '../../data/redes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const cerca = (a, b, margen = 0.02) => Math.abs(a / b - 1) < margen;
const semilla = argumento(0, 7);
const jugador = (saldo = 3e8, edad = 25) => {
  const p = crearPartida({ semilla, arranque: edad < 20 ? 'deAdolescente' : 'deGrande', edad, familia: 'media' });
  p.economia.saldo = saldo;
  return p;
};
const NIVELES = Object.keys(E.niveles);

console.log('1. El equipo personal');
{
  const p = jugador(1000);
  verificar(/semanas de su sueldo/.test(elegirEquipoPersonal(p, 'elite').motivo) && !elegirEquipoPersonal(p, 'magico').ok && !elegirEquipoPersonal(p, null).ok, 'sin plata guardada no se contrata, y solo los que hay');
  verificar(/desde los/.test(elegirEquipoPersonal(jugador(3e8, 15), 'elite').motivo), 'ni de chico');
  p.economia.saldo = 3e8;
  const solo = sinSuEquipo(p);
  const con = NIVELES.map((nivel) => { elegirEquipoPersonal(p, nivel); return conSuEquipo(p.usuario, solo); });
  verificar(con.every((x, i) => x.profe.nivel === Math.max(solo.profe.nivel, E.niveles[NIVELES[i]].entrenador) && x.nivelSparring === Math.max(solo.nivelSparring, E.niveles[NIVELES[i]].sparring)), `entrena con los suyos si son mejores: en el club, ${Math.round(solo.profe.nivel)} y ${Math.round(solo.nivelSparring)}; con el de élite, ${con[2].profe.nivel} y ${con[2].nivelSparring}`);
  const estrella = { profe: { nivel: 99 }, nivelSparring: 101 };
  verificar(conSuEquipo(p.usuario, estrella).nivelSparring === 101 && conSuEquipo(p.usuario, estrella).profe.nivel === 99, 'y si donde entrena hay algo mejor, eso');
  const { equipoPersonal, ...sinEquipo } = p.usuario;
  verificar(cerca(calcularFormaPartido(p.usuario, crearAzar(1)).ajuste - calcularFormaPartido(sinEquipo, crearAzar(1)).ajuste, E.niveles.elite.enPartido), 'en los partidos suma un nivel');
  p.usuario.semanaDelProfe = true;
  const techos = { ...p.usuario.techos };
  const r = jugarSemana(p, {});
  verificar(p.economia.semana.gastos.equipoPersonal === sueldoDelEquipo({ ...p.economia, indice: 1 }, 'elite') && r.entrenamiento.sesionesDeClub > 0, `cobra ${p.economia.semana.gastos.equipoPersonal} por semana`);
  const subieron = Object.keys(techos).filter((k) => p.usuario.techos[k] > techos[k]);
  verificar(subieron.length > 0 && p.usuario.techoGanado > 0, 'y le empieza a correr el techo');
  const j = { techos: { derecha: 60 } };
  for (let i = 0; i < 300; i++) correrElTecho(j, { tope: 0.03, semanas: 104 });
  const conElite = j.techos.derecha;
  correrElTecho(j, { tope: 0.01, semanas: 104 });
  verificar(cerca(conElite, 60 * 1.03, 1e-6) && j.techos.derecha === conElite, 'hasta su tope y nada más: con uno peor no sube ni baja');
  verificar(elegirEquipoPersonal(p, null).ok && !p.usuario.equipoPersonal && p.usuario.techoGanado > 0, 'lo deja cuando quiere y lo ganado queda');
  elegirEquipoPersonal(p, 'elite');
  p.economia.saldo = -5e5;
  const enRojo = jugarSemana(p, {});
  verificar(enRojo.frenos.some((f) => f.tipo === 'equipoPersonalSeVa') && !p.usuario.equipoPersonal && !p.economia.semana.gastos.equipoPersonal, 'con la cuenta en rojo se van y esa semana no cobran');
}

console.log('2. La casa y el auto');
{
  const p = jugador();
  Object.assign(p.usuario, { semanaDelProfe: true, zona: 'laPlata' }); // entrena todas las semanas y tiene que viajar
  jugarSemana(p, {});
  const alquilando = p.economia.semana.gastos.vida;
  const queda = loQueLeQueda(p, p.usuario.plantilla);
  const [deAlquiler, deViajes] = ['departamento', 'auto'].map((que) => loQueAhorra(p, que));
  const enViajes = p.economia.semana.gastos.viajes ?? 0;
  verificar(comprarBien(p, 'departamento').ok && comprarBien(p, 'auto').ok, 'los compra de jugador');
  verificar(loQueAhorra(p, 'auto') === 0, 'recién comprado, el auto todavía no le ahorró nada');
  const vuelta = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(viviendaDe(vuelta.usuario) === 'departamento' && vuelta.usuario.bienes.auto, 'el guardado los conserva');
  jugarSemana(p, {});
  const { vida, gastosDeLaCasa, gastosDelAuto } = p.economia.semana.gastos;
  verificar(cerca(vida, alquilando * (1 - VIVIENDAS.parteDelAlquiler)) && gastosDeLaCasa > 0 && gastosDelAuto > 0, 'deja de alquilar y paga los gastos de las dos cosas');
  verificar(cerca(deAlquiler, alquilando - vida) && cerca(loQueAhorra(p, 'departamento'), deAlquiler), `lo que se ahorra de alquiler se sabe antes de comprar y es lo que después deja de pagar (${Math.round(deAlquiler)} por semana)`);
  verificar(cerca(deViajes, enViajes / 2) && loQueAhorra(p, 'auto') === (p.economia.semana.gastos.viajes ?? 0), `y lo del auto es la mitad de los viajes (${Math.round(deViajes)} de ${enViajes}); con auto, lo que ahorró esa semana (${Math.round(loQueAhorra(p, 'auto'))})`);
  p.usuario.residencia = { pais: 'PRT' };
  verificar(loQueAhorra(p, 'casa') === 0, 'viviendo en Europa la casa no le ahorra alquiler');
  delete p.usuario.residencia;
  verificar(cerca(loQueLeQueda(p, p.usuario.plantilla) - queda, alquilando - vida - gastosDeLaCasa - gastosDelAuto + enViajes - (p.economia.semana.gastos.viajes ?? 0), 0.35), 'la cuenta de lo que le queda por semana lo sabe');
  const viaje = enSuAuto(p.usuario, { cansancio: 4, costo: 6 });
  verificar(viaje.cansancio === 4 * AUTO.cansancioDelViaje && viaje.costo === 6 * AUTO.viajes, 'ir a entrenar le sale la mitad y lo cansa menos');
  verificar(patrimonioDelUsuario(p).patrimonio > p.economia.saldo + precioDelBien(p.economia, 'departamento') * 0.8, 'cuentan en lo que tiene');
  p.economia.saldo = -8e6;
  const r = jugarSemana(p, {});
  verificar(r.frenos.find((f) => f.tipo === 'bienesVendidos')?.vendidos[0].que === 'auto' && p.etapa === 'jugador', 'con una deuda grande vende el auto antes de quebrar');
  verificar(/desde los/.test(comprarBien(jugador(3e8, 15), 'auto').motivo), 'de chico no');
}

console.log('3. De entrenador');
{
  const p = jugador();
  comprarBien(p, 'casa');
  elegirEquipoPersonal(p, 'elite');
  retirarse(p);
  verificar(viviendaDe(p.usuario) === 'casa' && !p.usuario.equipoPersonal, 'la casa sigue siendo suya y el equipo personal se queda');
  const vieja = MIGRACIONES[27]({ usuario: {}, entrenador: { vida: { vivienda: 'casa', auto: true, vacaciones: 2040 } } });
  verificar(vieja.usuario.bienes.vivienda === 'casa' && vieja.usuario.bienes.auto && JSON.stringify(vieja.entrenador.vida) === '{"vacaciones":2040}', 'una partida vieja no pierde la casa ni el auto');
}

console.log('4. Una marca global a la vez');
{
  const azar = crearAzar(semilla);
  const libro = crearCuenta({ familia: 'media', anio: 2027 });
  const sponsors = crearSponsors();
  const reglas = { escalones: SPONSORS.escalones, contratosPorFama: SPONSORS.contratosPorFama, chanceSemanal: 0.5, factorDePago: () => 1 };
  let globales = 0; let juntas = 0;
  for (let s = 0; s < 600; s++) {
    cerrarSemanaDeSponsors({ sponsors, libro, indice: 1, azar, ahora: { anio: 2027, semana: 1 }, fama: 60, publicaciones: 9, reglas });
    for (const o of [...sponsors.ofertas]) if (aceptarOferta(sponsors, o.id, { ahora: { anio: 2027, semana: 1 }, maximo: 3, escalones: SPONSORS.escalones }).ok && o.escalon === 'marcaGlobal') globales += 1;
    juntas = Math.max(juntas, sponsors.contratos.filter((c) => c.escalon === 'marcaGlobal').length);
  }
  verificar(juntas === 1 && globales > 2 && sponsors.contratos.length === 3, `en 600 semanas firmó ${globales}, nunca dos juntas, y las demás marcas completan los tres contratos`);
}

console.log('5. Los mensajes');
{
  const juego = crearJuego({ partida: jugador(), autoguardar: false });
  const ver = (pantalla) => juego.enviar({ tipo: 'ver', pantalla }).datos;
  const v = ver('equipoPersonal');
  verificar(v.actual === null && v.opciones.length === 3 && v.opciones.every((o) => o.puedeContratarlo && o.efecto && o.sueldoPorAnio.texto) && v.sinEquipo.sparring > 0, `los tres equipos, por año: ${v.opciones.map((o) => `${o.nombre}, ${o.sueldoPorAnio.texto}`).join('; ')}`);
  verificar(juego.enviar({ tipo: 'equipoPersonal', nivel: 'conExperiencia' }).ok && ver('equipoPersonal').actual === 'conExperiencia' && ver('equipoPersonal').semanasQueAlcanza > 0 && juego.enviar({ tipo: 'equipoPersonal', nivel: null }).ok && ver('equipoPersonal').actual === null, 'contratar y dejar');
  const { vivienda, auto } = ver('bienes');
  verificar([...vivienda.opciones, auto].every((o) => o.ahorroSemanal.texto && o.ahorroTexto) && vivienda.opciones.every((o) => o.ahorroSemanal.valor > 0), `cuánto se ahorra con cada cosa (${[...vivienda.opciones, auto].map((o) => `${o.nombre}: ${o.ahorroSemanal.texto}, ${o.ahorroTexto.toLowerCase()}`).join('; ')})`);
  verificar(ver('bienes').auto.puedeComprarlo && juego.enviar({ tipo: 'comprarBien', que: 'auto' }).ok && ver('bienes').auto.esTuyo && /entrenar/.test(ver('bienes').auto.efecto), 'comprar el auto');
  const partida = juego._partida();
  elegirEquipoPersonal(partida, 'elite');
  partida.economia.saldo = -5e5;
  juego.enviar({ tipo: 'decidir', decision: {} });
  const avisos = [];
  for (let e = juego.enviar({ tipo: 'continuar' }), i = 0; i < 40; i++) {
    const f = e.estado?.freno ?? e.freno;
    if (!f) break;
    avisos.push(f);
    e = juego.enviar({ tipo: 'responder', id: f.id, opcion: f.porDefecto });
  }
  const seVa = avisos.find((f) => f.tipo === 'equipoPersonalSeVa');
  verificar(/equipo de élite/.test(seVa?.texto), `el aviso: "${seVa?.texto}"`);
}

console.log('6. El decisor');
{
  const probar = (saldo, sobraPorSemana) => {
    const p = jugador(saldo, 25);
    p.economia.historial = Array.from({ length: 26 }, () => ({ ingresos: sobraPorSemana, gastos: 0 }));
    decisionesDeLaSemana(p);
    return { equipo: p.usuario.equipoPersonal?.nivel ?? null, bienes: p.usuario.bienes ?? {}, saldo: p.economia.saldo };
  };
  const [poco, algo, bastante, mucho] = [probar(5e5, 0), probar(2e6, 120000), probar(6e6, 260000), probar(8e6, 700000)];
  verificar(poco.equipo === null && algo.equipo === 'enFormacion' && bastante.equipo === 'conExperiencia' && mucho.equipo === 'elite', 'contrata el mejor que puede sostener con lo que junta');
  verificar(probar(8e7, 100000).bienes.vivienda === 'departamento' && !mucho.bienes.vivienda, 'y compra cuando le sobra');
  const p = jugador(3e5, 25);
  let rojo = 0;
  for (let i = 0; i < 52; i++) { responderFrenos(p, jugarSemana(p, decisionesDeLaSemana(p)).frenos); if (p.economia.saldo < 0) rojo += 1; }
  verificar(rojo <= 4, `el primer año de uno que empieza a los 25: ${rojo} semanas en rojo`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
