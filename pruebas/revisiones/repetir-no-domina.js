// Revisión de que repetir siempre lo mismo no sea la mejor forma de ganar (el peloteo, v0.93.0; el saque, la recepción y la tercera bola y vivir de dos golpes, v0.128.0):
// engine/partido/anticipacion.js, ANTICIPACION de data/adaptacionIA.js y las
// afinidades de los golpes seguros en data/golpes.js.
// Uso: node pruebas/revisiones/repetir-no-domina.js [partidos por caso]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira la cuenta (qué se espera y cuánto, según quién lee), que ningún golpe repetido siempre que se puede
// gane bastante más que jugar variado, con cada estilo, que tampoco sirva alternar dos golpes, que una receta fija de saque y recepción no le gane a decidir mirando la pelota, que quien vive del bloqueo lo siga aprovechando y el aviso de la API.
// La forma de jugar repetida es una prueba extrema: nadie juega así, pero nada de eso tiene que ser el camino para ganar.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { anticipacion } from '../../engine/partido/anticipacion.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from '../../engine/partido/efectividad.js';
import { descubiertoPorZona } from '../../engine/partido/posicion.js';
import { crearObservaciones } from '../../engine/partido/libreta.js';
import { golpesPosibles, sePuede } from '../../engine/partido/posibles.js';
import { PELOTEO_DETALLADO, SAQUES_DETALLADOS, ZONAS } from '../../data/golpes.js';
import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 800);
const jugador = (azar, estilo = 'allround', cambios = {}) => {
  const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = 60 + (cambios[c] ?? 0);
  Object.assign(j.estado, { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null });
  return j;
};

console.log('1. Cuánto se lo espera');
{
  const azar = crearAzar(1);
  const EN_LA_LIBRETA = { saque: 'saques', recepcion: 'recepciones', tercera: 'terceras', peloteo: 'peloteos' };
  const de = ({ antes = [], veces = {}, leo = 0, lectura = 1, enJuego = 2, golpe = 'bloqueo', fase = 'peloteo' }) => {
    const observaciones = crearObservaciones();
    for (const [g, n] of Object.entries(veces)) { observaciones.golpes[EN_LA_LIBRETA[fase]][g] = n; observaciones.cuenta[EN_LA_LIBRETA[fase]] += n; }
    return anticipacion(golpe, { fase, golpes: antes.map((g) => ({ fase: 'peloteo', golpe: g })), turno: antes.length, enJuego, pega: { ctx: { observaciones } }, recibe: { jugador: jugador(azar, 'allround', { lecturaTactica: leo, cabeza: leo }), lectura } });
  };
  verificar(de({ antes: ['bloqueo', 'top', 'top', 'top'] }) === 0 && de({ veces: { bloqueo: 10, top: 20, ataque: 20 } }) === 0, 'quien varía no es previsible');
  verificar(de({ antes: ['bloqueo', 'top'] }) > 0 && de({ antes: ['bloqueo', 'top', 'bloqueo', 'top'] }) > de({ antes: ['bloqueo', 'top'] }), 'cada vez seguida en el punto se lo espera más');
  verificar(de({ antes: Array(40).fill('bloqueo') }) === de({ antes: Array(60).fill('bloqueo') }), 'con un tope');
  verificar(de({ antes: ['bloqueo', 'top', 'top', 'top'], enJuego: 4 }) > 0 && de({ antes: ['top', 'top', 'bloqueo', 'top'], enJuego: 4 }) === 0, 'en dobles cuentan los golpes de ese jugador, no los de su pareja');
  verificar(de({ veces: { bloqueo: 50 } }) > de({ veces: { bloqueo: 35, top: 15 } }) && de({ veces: { bloqueo: 35, top: 15 } }) > 0, 'y cuanto más lo repite en el partido, más');
  verificar([['saque', 'lateral', 'tomahawk', 'largoRapido'], ['recepcion', 'flip', 'banana', 'top'], ['tercera', 'colocar', 'topSeguro', 'flip']].every(([fase, golpe, ...otros]) => de({ fase, golpe, veces: { [golpe]: 30 } }) > 0 && de({ fase, golpe, veces: { [golpe]: 10, [otros[0]]: 10, [otros[1]]: 10 } }) === 0 && de({ fase, golpe, veces: { [golpe]: 3 } }) === 0), 'vale para el saque, la recepción y la tercera bola');
  verificar(de({ veces: { bloqueo: 25, globo: 25 } }) > de({ veces: { bloqueo: 20, globo: 20, top: 10 } }) && de({ veces: { bloqueo: 20, globo: 20, top: 10 } }) > 0 && de({ golpe: 'top', veces: { bloqueo: 20, globo: 20, top: 10 } }) === 0, 'quien vive de dos golpes también es previsible, en esos dos');
  verificar(de({ golpe: 'top', veces: { bloqueo: 45, top: 5 } }) === 0, 'si casi todo es uno, el otro no');
  verificar(de({ fase: 'saque', golpe: 'lateral', veces: { lateral: 20, tomahawk: 20 } }) > 0 && de({ fase: 'saque', golpe: 'lateral', veces: { lateral: 20, tomahawk: 20, largoCortado: 20 } }) === 0, 'con dos saques se los espera; con tres ya no');
  verificar(de({ veces: { bloqueo: 3 } }) === 0, 'con pocos golpes vistos, no');
  verificar(de({ veces: { bloqueo: 50 }, leo: 35 }) > de({ veces: { bloqueo: 50 }, leo: -50 }) && de({ veces: { bloqueo: 50 }, lectura: 0.5 }) < de({ veces: { bloqueo: 50 } }), 'quien lee mejor el juego lo aprovecha más, y en dificultad fácil el rival, menos');
}

console.log(`\n2. En los partidos (${PARTIDOS} por caso, contra un allround del mismo nivel)`);
{
  // `golpes`: los que repite por turnos cada vez que se puede; el resto del punto lo juega su IA. Sin golpes juega variado.
  const gana = ([estilo, cambios], golpes) => {
    let ganados = 0;
    for (let i = 0; i < PARTIDOS; i++) {
      const azar = crearAzar(5000 + i);
      const [a, b] = [jugador(azar, estilo, cambios), jugador(azar)];
      a.perfilTactico = crearPerfilTactico(a, azar); b.perfilTactico = crearPerfilTactico(b, azar);
      const ia = crearDecisorIA(a, a.perfilTactico, 'equilibrado', azar);
      let turno = 0;
      const elegirPeloteo = (sit) => {
        const e = ia.elegirPeloteo(sit);
        const pueden = golpes.filter((g) => sePuede('peloteo', g, sit.pelotaQueLlega, sit.posicion));
        return pueden.length ? { ...e, tipo: pueden[turno++ % pueden.length] } : e;
      };
      if (jugarPartido({ jugadorA: a, jugadorB: b, azar, decisorA: { ...ia, elegirPeloteo }, motorDePunto: 'detallado' }).ganador === 0) ganados += 1;
    }
    return (100 * ganados) / PARTIDOS;
  };
  const casos = {
    allround: ['allround', {}], atacante: ['atacante', { derecha: 10, reves: 10, bloqueo: -10, defensa: -10 }],
    defensor: ['defensor', { derecha: -10, reves: -10, defensa: 15 }],
  };
  const LARGOS = Object.keys(PELOTEO_DETALLADO).filter((g) => !['flip', 'banana', 'empujarLargo', 'toqueCorto'].includes(g)); // con pelota corta hay pocas vueltas para repetir
  const MEZCLAS = [['bloqueo', 'globo'], ['bloqueo', 'corteAgresivo'], ['corte', 'corteAgresivo'], ['bloqueo', 'globo', 'corteAgresivo']];
  const margen = 100 / Math.sqrt(PARTIDOS); // dos desvíos de un porcentaje cerca de 50
  for (const [nombre, caso] of Object.entries(casos)) {
    const variado = gana(caso, []);
    const solos = LARGOS.map((g) => [g, gana(caso, [g])]).sort((x, y) => y[1] - x[1]);
    const mezclas = MEZCLAS.map((m) => [m.join(' y '), gana(caso, m)]).sort((x, y) => y[1] - x[1]);
    console.log(`       ${nombre}: variado ${variado.toFixed(1)} · ${[...solos, ...mezclas].map(([g, v]) => `${g} ${v.toFixed(1)}`).join(' · ')}`);
    verificar(solos[0][1] <= variado + 5 + margen, `${nombre}: repetir un golpe no gana más que jugar variado (el mejor, ${solos[0][0]}: ${solos[0][1].toFixed(1)} contra ${variado.toFixed(1)})`);
    verificar(mezclas[0][1] <= variado + 12 + margen, `${nombre}: alternar golpes seguros tampoco es el camino (el mejor, ${mezclas[0][0]}: ${mezclas[0][1].toFixed(1)})`);
  }
  const bloqueador = ['allround', { derecha: -6, reves: -6, bloqueo: 14 }];
  const [variado, bloqueando] = [gana(bloqueador, []), gana(bloqueador, ['bloqueo'])];
  verificar(bloqueando > variado && bloqueando < variado + 15 + margen, `quien vive del bloqueo lo sigue aprovechando, sin arrasar (${bloqueando.toFixed(1)} contra ${variado.toFixed(1)} jugando variado)`);
}

console.log(`\n3. Una receta fija contra decidir mirando la pelota (${PARTIDOS} por caso)`);
{
  const FASES = { saque: 'elegirSaque', recepcion: 'elegirRecepcion', tercera: 'elegirTercera', peloteo: 'elegirPeloteo' };
  const posibles = (fase, sit) => (fase === 'saque' ? Object.keys(SAQUES_DETALLADOS) : Object.keys(golpesPosibles(fase, sit.pelotaQueLlega, sit.posicion)));
  /** Cada `elegir` recibe la fase, la situación, el azar y lo que haría su IA. */
  const gana = (crear, [estilo, cambios]) => {
    let ganados = 0;
    for (let n = 0; n < PARTIDOS; n++) {
      const azar = crearAzar(9000 + n);
      const [u, r] = [jugador(azar, estilo, cambios), jugador(azar)];
      u.perfilTactico = crearPerfilTactico(u, azar); r.perfilTactico = crearPerfilTactico(r, azar);
      const ia = crearDecisorIA(u, u.perfilTactico, 'equilibrado', azar);
      const elegir = crear();
      const decisor = { ...ia, ...Object.fromEntries(Object.entries(FASES).map(([fase, f]) => [f, (sit) => elegir(fase, sit, azar, ia[f](sit))])) };
      const soyA = n % 2 === 0;
      const { ganador } = jugarPartido({ ...(soyA ? { jugadorA: u, jugadorB: r, decisorA: decisor } : { jugadorA: r, jugadorB: u, decisorB: decisor }), azar, motorDePunto: 'detallado' });
      if ((ganador === 0) === soyA) ganados += 1;
    }
    return (100 * ganados) / PARTIDOS;
  };
  // En cada fase, los golpes de la receta por turnos (el primero que se pueda); lo que no nombra lo juega su IA.
  const receta = (golpes) => () => {
    const turno = {};
    return (fase, sit, _, suya) => {
      const pueden = (golpes[fase] ?? []).filter((g) => posibles(fase, sit).includes(g));
      turno[fase] = (turno[fase] ?? 0) + 1;
      return pueden.length ? { ...suya, tipo: pueden[turno[fase] % pueden.length] } : suya;
    };
  };
  const conAyudas = () => (fase, sit, azar) => {
    const { buena, mala } = PARTIDO_EN_VIVO.condicionDeUso;
    const todos = posibles(fase, sit);
    const de = (desde) => todos.filter((g) => (fase === 'recepcion' ? efectividadDeRecepcion : efectividadDeGolpe)(g, sit.pelotaQueLlega) >= desde);
    const d = descubiertoPorZona(sit.posicionRival);
    return { tipo: azar.elegir(fase === 'saque' ? todos : [de(buena), de(mala), todos].find((g) => g.length)), zona: azar.chance(0.75) ? ZONAS.reduce((m, z) => (d[z] > d[m] ? z : m)) : azar.elegir(ZONAS) };
  };
  const RECETAS = {
    'siempre Lateral': { saque: ['lateral'] }, 'siempre Péndulo inverso': { saque: ['penduloInverso'] }, 'esos dos saques': { saque: ['lateral', 'penduloInverso'] },
    'siempre Bloqueo de recepción': { recepcion: ['bloqueoRecepcion'] }, 'Lateral y Bloqueo de recepción': { saque: ['lateral'], recepcion: ['bloqueoRecepcion'] },
    'lo mismo y Colocar': { saque: ['lateral'], recepcion: ['bloqueoRecepcion'], tercera: ['colocar'] },
  };
  const casos = { allround: ['allround', {}], atacante: ['atacante', { derecha: 12, reves: 12, bloqueo: -12, defensa: -12 }], defensor: ['defensor', { derecha: -10, reves: -10, bloqueo: 12, defensa: 12 }] };
  const margen = 100 / Math.sqrt(PARTIDOS);
  for (const [nombre, caso] of Object.entries(casos)) {
    const [variado, ayudas] = [gana(() => (f, s, a, suya) => suya, caso), gana(conAyudas, caso)];
    const recetas = Object.entries(RECETAS).map(([r, golpes]) => [r, gana(receta(golpes), caso)]).sort((x, y) => y[1] - x[1]);
    console.log(`       ${nombre}: variado ${variado.toFixed(1)} · con las ayudas ${ayudas.toFixed(1)} · ${recetas.map(([r, v]) => `${r} ${v.toFixed(1)}`).join(' · ')}`);
    verificar(recetas[0][1] <= variado + 12 + margen && recetas[0][1] < ayudas, `${nombre}: ninguna receta gana lo que gana mirar la pelota (la mejor, ${recetas[0][0]}: ${recetas[0][1].toFixed(1)} contra ${ayudas.toFixed(1)})`);
    const soloElSaque = recetas.filter(([r]) => r.startsWith('siempre') && r !== 'siempre Bloqueo de recepción');
    verificar(Math.max(...soloElSaque.map(([, v]) => v)) <= variado + 3 + margen, `${nombre}: sacar siempre igual no suma`);
  }
}

console.log('\n4. El aviso en el detalle táctico');
{
  const semana = async (detalle, fase = 'peloteo', golpe = 'bloqueo') => {
    const juego = await comun.empezar(comun.enElAbierto({ semilla: 3 }), { verificar, ajustes: { intervencion: 'todo', detalle, doblesEnVivo: false }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'] } });
    let estado = (await juego.enviar({ tipo: 'continuar' })).estado;
    const vistos = [];
    while (estado.freno && vistos.length < 150) {
      const f = estado.freno;
      const { tipo } = f.datos?.decision ?? {};
      if (tipo === fase) vistos.push(f);
      const claves = f.opciones.map((o) => o.clave).filter((c) => c !== 'simular');
      estado = (await juego.enviar({ tipo: 'responder', freno: f.id, clave: f.tipo !== 'partidoEnVivo' ? 'porDefecto' : claves.find((c) => tipo === fase && c.startsWith(`${golpe}:`)) ?? claves[0] })).estado;
    }
    return vistos.map((f) => f.datos.decision.elecciones.golpes);
  };
  const [tactico, intermedio] = [await semana('tactico'), await semana('intermedio')];
  const bloqueos = tactico.flat().filter((g) => g.clave === 'bloqueo'); const avisados = bloqueos.filter((g) => g.previsible).length; const delResto = tactico.flat().filter((g) => g.previsible).length - avisados;
  // Cuando no se puede bloquear, la prueba juega el primero de la lista, y ese también se repite un poco.
  verificar(tactico.flat().every((g) => typeof g.previsible === 'boolean') && avisados > bloqueos.length * 0.8 && avisados > delResto, `repitiendo el bloqueo, dice que el rival ya se lo espera (${avisados} de ${bloqueos.length} veces que se podía)`);
  const saques = (await semana('tactico', 'saque', 'lateral')).flat();
  verificar(saques.some((g) => g.clave === 'lateral' && g.previsible) && saques.every((g) => typeof g.previsible === 'boolean' && (g.clave === 'lateral' || !g.previsible)), 'y sacando siempre Lateral, avisa de ese saque');
  verificar(intermedio.flat().every((g) => g.previsible === undefined), 'y en el intermedio no viene: es una ayuda');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
