// Revisión de la presión que se junta en el punto (v0.143.0) y de lo que se le puede hacer al apretado (v0.155.0): engine/partido/aprieto.js y data/aprieto.js.
// Uso: node pruebas/revisiones/aprieto.js [partidos]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira las cuentas solas, que exigir varias veces seguidas gane el punto, que una cómoda rearme al rival, y que con eso el mejor no
// gane de más, atacar siempre no domine y el defensor se sostenga. También, que al apretado le cueste el contrapié y devuelva más flojo, sin que sea un truco que gane solo.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido, jugarPartidoPorPasos } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { ajusteDelAprieto, aprietoAlDevolver, loQueAfloja, loQueCastiga, loQueCuesta } from '../../engine/partido/aprieto.js';
import { alRecibir, posicionInicial, recuperar } from '../../engine/partido/posicion.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { APRIETO } from '../../data/aprieto.js';
import { INTENCIONES } from '../../data/intenciones.js';
import { argumento } from './comun.js';
import { decideBien } from './decisores.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 600);
const FASES = { saque: 'elegirSaque', recepcion: 'elegirRecepcion', tercera: 'elegirTercera', peloteo: 'elegirPeloteo' };

console.log('1. Las cuentas');
{
  const jugador = { estilo: 'allround', atributos: {}, estado: {} }; const quieto = { ...posicionInicial(jugador), recorrido: 0.8 };
  const pelota = { zona: 'reves', profundidad: 'media', velocidad: 0.5 }; const [comoda, fuerte] = [0.35, 0.8]; const [seguro, arriesgado] = [{ riesgo: 0.2 }, { riesgo: 0.7 }];
  const con = (aprieto, calidad, golpe, estilo = 'allround') => ajusteDelAprieto({ jugador: { estilo }, pos: { ...quieto, aprieto }, pelota, calidad, golpe, habilidad: 60 });
  verificar(con(1, fuerte, arriesgado) < con(0, fuerte, arriesgado) && con(2, fuerte, arriesgado) < con(1, fuerte, arriesgado), 'con más aprieto encima, falla más');
  verificar(con(0, fuerte, arriesgado) - con(1, fuerte, arriesgado) > 2 * (con(0, fuerte, seguro) - con(1, fuerte, seguro)), 'y mucho más si arriesga');
  verificar(con(0, comoda, arriesgado) - con(1, comoda, arriesgado) < 0.3 * (con(0, fuerte, arriesgado) - con(1, fuerte, arriesgado)), 'pero con una cómoda casi no se nota');
  verificar(con(0, fuerte, arriesgado, 'defensor') - con(1, fuerte, arriesgado, 'defensor') < con(0, fuerte, arriesgado) - con(1, fuerte, arriesgado), 'el defensor lo aguanta mejor');
  const una = aprietoAlDevolver(quieto, pelota, fuerte, arriesgado); const dos = aprietoAlDevolver({ ...quieto, aprieto: una }, pelota, fuerte, arriesgado);
  verificar(una > 0.9 && dos > una * 1.5 && dos <= APRIETO.tope, `se junta: ${una.toFixed(2)} con una exigida y ${dos.toFixed(2)} con dos`);
  verificar(aprietoAlDevolver({ ...quieto, aprieto: dos }, pelota, comoda, arriesgado) < dos * 0.3, 'una cómoda se lo saca');
  verificar(aprietoAlDevolver({ ...quieto, aprieto: una }, pelota, fuerte, seguro) < dos * 0.6, 'y devolver seguro también lo baja');
  verificar(loQueCuesta(0.5, pelota, { ...quieto, recorrido: 1.3 }) > loQueCuesta(0.5, pelota, quieto), 'correr de una punta a la otra también exige');
  verificar(loQueCastiga(0.25, 60) > 0 && loQueCastiga(0.7, 60) < 0, 'la floja se castiga');
  const alMismoLado = (aprieto, piernas = 60) => { const quien = { ...jugador, atributos: { piernas } }; return alRecibir({ ...recuperar(alRecibir(posicionInicial(quien), quien, pelota, 0.5), quien), aprieto }, quien, pelota, 0.5); };
  verificar(alMismoLado(0).contramano === 0 && alMismoLado(1).contramano > 0.4 && alMismoLado(1, 95).contramano < alMismoLado(1, 30).contramano, 'el contrapié agarra a contramano al que viene apretado, menos si tiene buenas piernas, y nunca al tranquilo');
  verificar(alRecibir({ ...recuperar(alMismoLado(1), jugador), aprieto: 1 }, jugador, { ...pelota, zona: 'derecha' }, 0.5).contramano === 0, 'abrirlo a la otra punta no es contrapié');
  const floja = (aprieto, golpe = arriesgado, quien = jugador) => loQueAfloja(quien, golpe, aprieto);
  verificar(floja(1.5) < floja(0.5) && floja(1.5) < floja(1.5, seguro) && floja(1.5) < floja(1.5, arriesgado, { estilo: 'defensor' }), 'cuanto más apretado, más floja la devuelve; menos si va seguro o si es defensor');
}

/** Juega `n` partidos del usuario contra un allround y devuelve cuántos gana de cada 100. `decide`: (fase, sit, azar) => elección o `{ intencion }`; sin eso juega la IA. `zonaDe`: (sit, azar) => a dónde la manda, o null si le da igual. */
function gana({ estilo = 'allround', cambios = {}, mejor = 0, decide = null, zonaDe = null, n = PARTIDOS, alPunto = null }) {
  let ganados = 0;
  for (let s = 0; s < n; s++) {
    const azar = crearAzar(3000 + s);
    const crear = (suEstilo, base, suyos = {}) => {
      const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo: suEstilo, sexo: 'm' }); for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = base + (suyos[c] ?? 0);
      return Object.assign(j, { estado: { ...j.estado, energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null } });
    };
    const u = Object.assign(crear(estilo, 60 + mejor, cambios), { esNpc: false, cruces: {} }); const r = crear('allround', 60);
    u.perfilTactico = crearPerfilTactico(u, azar); const ia = crearDecisorIA(u, u.perfilTactico, 'equilibrado', azar); const decisor = { ...ia, tipo: 'usuario' };
    if (decide) for (const [fase, elegir] of Object.entries(FASES)) decisor[elegir] = (sit) => { const e = decide(fase, sit, azar); return e.intencion ? ia[elegir]({ ...sit, intencion: e.intencion, golpeAconsejado: null }) : e; };
    if (zonaDe) for (const elegir of ['elegirTercera', 'elegirPeloteo']) decisor[elegir] = (sit) => { const e = ia[elegir](sit); return { ...e, zona: zonaDe(sit, azar) ?? e.zona }; };
    const soyA = s % 2 === 0; const partido = soyA ? { jugadorA: u, jugadorB: r, decisorA: decisor, azar } : { jugadorA: r, jugadorB: u, decisorB: decisor, azar };
    let x; if (alPunto) { const juego = jugarPartidoPorPasos(partido); let paso = juego.next(); for (; !paso.done; paso = juego.next()) if (paso.value.tipo === 'punto') alPunto(paso.value); x = paso.value; } else x = jugarPartido(partido);
    if ((x.ganador === 0) === soyA) ganados += 1;
  }
  return (100 * ganados) / n;
}

console.log(`\n2. En los puntos (${PARTIDOS} partidos parejos)`);
{
  const EXIGIDA = 0.66; const falla = {}; const punto = {}; const anotar = (donde, clave, si) => { const c = (donde[clave] ??= [0, 0]); c[0] += 1; c[1] += si ? 1 : 0; };
  const parejo = gana({ alPunto: ({ golpes, ganador, sacador }) => {
    const veces = [0, 0]; // cuántas veces exigió cada lado (0, el que saca)
    golpes.forEach((g, i) => {
      const antes = golpes[i - 1]; if (!antes?.pelota) return; const cuesta = loQueCuesta(antes.calidad, antes.pelota, g.posicion); const exige = cuesta >= EXIGIDA;
      if (i > 1) anotar(falla, `${exige ? 'exigida' : cuesta < 0.45 ? 'cómoda' : 'justa'} tras ${Math.min(2, veces[antes.quien])}`, g.resultado === 'error'); if (exige) veces[antes.quien] += 1;
    });
    for (const lado of [0, 1]) anotar(punto, Math.min(3, veces[lado]), (ganador === sacador) === (lado === 0));
  } });
  const de = (donde, clave) => (100 * donde[clave][1]) / donde[clave][0];
  console.log(`       falla: ${Object.keys(falla).sort().map((k) => `${k} ${de(falla, k).toFixed(0)}`).join(' · ')}`); console.log(`       gana el punto quien exigió: ${Object.keys(punto).map((k) => `${k} veces ${de(punto, k).toFixed(0)}`).join(' · ')}`);
  verificar(de(falla, 'exigida tras 1') > de(falla, 'exigida tras 0') + 8 && de(falla, 'exigida tras 2') > de(falla, 'exigida tras 1') + 2, 'cada exigida seguida se falla más');
  verificar(de(punto, 2) > de(punto, 1) + 5 && de(punto, 2) > 78, 'exigir dos veces gana el punto casi siempre');
  verificar(de(falla, 'cómoda tras 0') < 16 && de(falla, 'cómoda tras 2') < de(falla, 'exigida tras 0') - 20, 'una cómoda se regala poco, también si venía apretado');
  verificar(Math.abs(parejo - 50) < 300 / Math.sqrt(PARTIDOS) * 0.5, `y entre parejos nadie gana de más (${parejo.toFixed(0)})`);
}

console.log(`\n3. El contrapié al apretado (${PARTIDOS} partidos parejos)`);
{
  /** A dónde la manda: siempre a la otra punta o, si lo ve apretado, a la misma de la que viene (`contrapie`: siempre, a veces o nunca). */
  const jugando = (contrapie) => {
    const falla = [0, 0]; const devuelve = { tranquilo: [], apretado: [] };
    const ganados = gana({ zonaDe: ({ posicionRival: { lateral, aprieto } }, azar) => (lateral === 0 ? null : (lateral > 0) === (aprieto >= 0.8 && azar.chance(contrapie)) ? 'derecha' : 'reves'), alPunto: ({ golpes }) => golpes.forEach((g, i) => {
      if (i > 2 && g.posicion.contramano > 0.4) { falla[0] += 1; falla[1] += g.resultado === 'error' ? 1 : 0; }
      if (i > 2 && g.pelota) { if (g.posicion.aprieto >= 1.3) devuelve.apretado.push(g.calidad); else if (g.posicion.aprieto < 0.35) devuelve.tranquilo.push(g.calidad); }
    }) });
    const media = (l) => l.reduce((a, b) => a + b, 0) / l.length; return { ganados, falla: (100 * falla[1]) / falla[0], tranquilo: media(devuelve.tranquilo), apretado: media(devuelve.apretado) };
  };
  const [nunca, aVeces, siempre] = [0, 0.5, 1].map(jugando);
  verificar(aVeces.falla > 55 && aVeces.falla < 75, `el que viene apretado falla ${aVeces.falla.toFixed(0)} de cada 100 contrapiés`);
  verificar(aVeces.apretado < aVeces.tranquilo - 0.1, `y muy apretado devuelve más flojo (${aVeces.apretado.toFixed(2)} contra ${aVeces.tranquilo.toFixed(2)})`);
  verificar(siempre.ganados > nunca.ganados && siempre.ganados < 65, `sirve, pero no gana solo: ${nunca.ganados.toFixed(0)} partidos sin hacerlo, ${aVeces.ganados.toFixed(0)} a veces y ${siempre.ganados.toFixed(0)} siempre`);
}

console.log(`\n4. En los partidos (${PARTIDOS} por caso, de cada 100)`);
{
  const margen = 150 / Math.sqrt(PARTIDOS);
  const [cinco, diez] = [gana({ mejor: 5 }), gana({ mejor: 10 })]; verificar(cinco > 62 - margen && cinco < 73 + margen && diez > 84 - margen && diez < 94 + margen, `con 5 puntos más de nivel se ganan ${cinco.toFixed(0)} y con 10, ${diez.toFixed(0)}`);
  const estilos = { allround: {}, atacante: { estilo: 'atacante', cambios: { derecha: 12, reves: 12, bloqueo: -12, defensa: -12 } }, defensor: { estilo: 'defensor', cambios: { derecha: -10, reves: -10, bloqueo: 12, defensa: 12 } } };
  const defensor = gana(estilos.defensor); verificar(defensor > 42 - margen && defensor < 54 + margen, `el defensor se sostiene (${defensor.toFixed(0)})`);
  const media = (decide) => Object.values(estilos).reduce((s, e) => s + gana({ ...e, decide }), 0) / 3;
  const bien = media(decideBien); const fijas = Object.keys(INTENCIONES).map((intencion) => [intencion, media(() => ({ intencion }))]);
  verificar(bien > 70 - margen && bien < 80 + margen, `decidir bien gana ${bien.toFixed(0)}`);
  verificar(fijas.every(([, v]) => v < bien + 2), `y ninguna intención fija le gana (${fijas.map(([i, v]) => `${i} ${v.toFixed(0)}`).join(', ')})`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
