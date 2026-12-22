// Revisión de que repetir un golpe en el peloteo no sea la mejor forma de ganar (v0.93.0): engine/partido/anticipacion.js, ANTICIPACION de data/adaptacionIA.js y las
// afinidades de los golpes seguros en data/golpes.js.
// Uso: node pruebas/revisiones/repetir-no-domina.js [partidos por caso]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira la cuenta (qué se espera y cuánto, según quién lee), que ningún golpe repetido siempre que se puede
// gane bastante más que jugar variado, con cada estilo, que tampoco sirva alternar dos golpes seguros, que quien vive del bloqueo lo siga aprovechando y el aviso de la API.
// La forma de jugar repetida es una prueba extrema: nadie juega así, pero nada de eso tiene que ser el camino para ganar.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { sePuede } from '../../engine/partido/posibles.js';
import { anticipacion } from '../../engine/partido/anticipacion.js';
import { crearObservaciones } from '../../engine/partido/libreta.js';
import { PELOTEO_DETALLADO } from '../../data/golpes.js';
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
  const de = ({ antes = [], veces = {}, leo = 0, lectura = 1, enJuego = 2, golpe = 'bloqueo' }) => {
    const observaciones = crearObservaciones();
    for (const [g, n] of Object.entries(veces)) { observaciones.golpes.peloteos[g] = n; observaciones.cuenta.peloteos += n; }
    return anticipacion(golpe, { golpes: antes.map((g) => ({ fase: 'peloteo', golpe: g })), turno: antes.length, enJuego, pega: { ctx: { observaciones } }, recibe: { jugador: jugador(azar, 'allround', { lecturaTactica: leo, cabeza: leo }), lectura } });
  };
  verificar(de({ antes: ['bloqueo', 'top', 'top', 'top'] }) === 0 && de({ veces: { bloqueo: 10, top: 20, ataque: 20 } }) === 0, 'quien varía no es previsible');
  verificar(de({ antes: ['bloqueo', 'top'] }) > 0 && de({ antes: ['bloqueo', 'top', 'bloqueo', 'top'] }) > de({ antes: ['bloqueo', 'top'] }), 'cada vez seguida en el punto se lo espera más');
  verificar(de({ antes: Array(40).fill('bloqueo') }) === de({ antes: Array(60).fill('bloqueo') }), 'con un tope');
  verificar(de({ antes: ['bloqueo', 'top', 'top', 'top'], enJuego: 4 }) > 0 && de({ antes: ['top', 'top', 'bloqueo', 'top'], enJuego: 4 }) === 0, 'en dobles cuentan los golpes de ese jugador, no los de su pareja');
  verificar(de({ veces: { bloqueo: 50 } }) > de({ veces: { bloqueo: 35, top: 15 } }) && de({ veces: { bloqueo: 35, top: 15 } }) > 0, 'y cuanto más lo repite en el partido, más');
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

console.log('\n3. El aviso en el detalle táctico');
{
  const semana = async (detalle) => {
    const juego = await comun.empezar(comun.enElAbierto({ semilla: 3 }), { verificar, ajustes: { intervencion: 'todo', detalle, doblesEnVivo: false }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'] } });
    let estado = (await juego.enviar({ tipo: 'continuar' })).estado;
    const vistos = [];
    while (estado.freno && vistos.length < 150) {
      const f = estado.freno;
      const { tipo } = f.datos?.decision ?? {};
      if (tipo === 'peloteo') vistos.push(f);
      const claves = f.opciones.map((o) => o.clave).filter((c) => c !== 'simular');
      estado = (await juego.enviar({ tipo: 'responder', freno: f.id, clave: f.tipo !== 'partidoEnVivo' ? 'porDefecto' : claves.find((c) => tipo === 'peloteo' && c.startsWith('bloqueo:')) ?? claves[0] })).estado;
    }
    return vistos.map((f) => f.datos.decision.elecciones.golpes);
  };
  const [tactico, intermedio] = [await semana('tactico'), await semana('intermedio')];
  const previsibles = tactico.flat().filter((g) => g.previsible).map((g) => g.clave);
  verificar(tactico.flat().every((g) => typeof g.previsible === 'boolean') && previsibles.length > 20 && previsibles.filter((g) => g === 'bloqueo').length > previsibles.length * 0.9, `repitiendo el bloqueo, dice que el rival ya se lo espera (${previsibles.length} veces)`);
  verificar(intermedio.flat().every((g) => g.previsible === undefined), 'y en el intermedio no viene: es una ayuda');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
