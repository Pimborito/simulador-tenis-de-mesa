// Revisión de la dificultad (v0.64.1): fácil / normal / difícil como ajuste de la sesión (`ajustes { dificultad }`).
// Multiplica cuánto lee el juego la IA que enfrenta al usuario: techo de adaptación, qué tan rápido lee saques y recepciones, el lado débil y
// cuánto recuerda de partidos anteriores. No toca atributos ni al mundo; normal es todo como siempre.
// Mira: (1) los datos, (2) los números de la IA con cada factor y que normal no cambia nada, (3) en el motor: solo cuenta contra el usuario y
// con 1 el partido sale idéntico, (4) lo que mueve en los partidos (fácil se gana más que normal y normal más que difícil, sin aplastar),
// (5) el ajuste por la API: valores, error, partidos a medias y guardado, (6) que se juega y es determinista en una carrera corta.
// Uso: node pruebas/revisiones/dificultad.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { techoDeAdaptacion, puntosParaLeer } from '../../engine/partido/ia.js';
import { pesoDelRecuerdo } from '../../engine/partido/recuerdo.js';
import { crearJuego } from '../../api/juego.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';
import { ADAPTACION } from '../../data/adaptacionIA.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const D = PARTIDO_EN_VIVO.dificultades;
const lectura = (clave) => D[clave].lectura;

function jugador(azar, { nivel = 60, lectura = null, cabeza = null, usuario = false } = {}) {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo: 'allround', sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  if (lectura !== null) j.atributos.lecturaTactica = lectura;
  if (cabeza !== null) j.atributos.cabeza = cabeza;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  if (usuario) { j.esNpc = false; j.cruces = {}; }
  return j;
}

console.log('1. Los datos');
verificar(Object.keys(D).join() === 'facil,normal,dificil', 'hay tres dificultades: fácil, normal y difícil');
verificar(Object.values(D).every((d) => d.nombre && d.texto && d.lectura > 0), 'cada una tiene nombre, texto y un factor');
verificar(lectura('facil') < lectura('normal') && lectura('normal') < lectura('dificil'), 'el factor sube de fácil a difícil');
verificar(lectura('normal') === 1 && PARTIDO_EN_VIVO.dificultadPorDefecto === 'normal', 'normal vale 1 y es la de por defecto');

console.log('\n2. Los números de la IA');
const rival = jugador(crearAzar(1), { lectura: 70, cabeza: 70 });
const techos = Object.keys(D).map((c) => techoDeAdaptacion(rival, lectura(c)));
verificar(techos[0] < techos[1] && techos[1] < techos[2], `el techo de adaptación sube con la dificultad (${techos.map((t) => t.toFixed(2)).join(' < ')})`);
verificar(techoDeAdaptacion(rival) === techoDeAdaptacion(rival, 1), 'con 1 el techo es el de siempre');
const crack = jugador(crearAzar(1), { lectura: 100, cabeza: 100 });
verificar(techoDeAdaptacion(crack, lectura('dificil')) <= ADAPTACION.techoConDificultad + 1e-9 && techoDeAdaptacion(crack, 10) <= ADAPTACION.techoConDificultad + 1e-9, 'el techo nunca pasa de `techoConDificultad`');
verificar(techoDeAdaptacion(crack) <= ADAPTACION.techoMaximo + 1e-9, 'en normal sigue sin pasar de `techoMaximo`');
const lector = jugador(crearAzar(1), { lectura: 60 });
const leer = Object.keys(D).map((c) => puntosParaLeer(lector, lectura(c)));
verificar(leer[0] > leer[1] && leer[1] > leer[2] && puntosParaLeer(lector) === leer[1], `lee más rápido con más dificultad: golpes que necesita para ver una tendencia ${leer.join(' > ')}`);
const recuerdo = { edad: 22 };
const pesos = Object.keys(D).map((c) => pesoDelRecuerdo(recuerdo, rival, 22, lectura(c)));
verificar(pesos[0] < pesos[1] && pesos[1] < pesos[2] && pesos[1] === pesoDelRecuerdo(recuerdo, rival, 22), 'recuerda más de los partidos anteriores con más dificultad');

console.log('\n3. En el motor de partido');
const partido = (opciones, { usuarioEnA = true } = {}) => {
  const a = crearAzar(21);
  const x = jugador(a, { usuario: usuarioEnA }), y = jugador(a, { lectura: 80, cabeza: 80, usuario: !usuarioEnA });
  return JSON.stringify(jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado', ...opciones }));
};
verificar(partido({}) === partido({ lecturaDeLaIA: 1 }), 'con factor 1 el partido sale idéntico al de siempre');
verificar(partido({ lecturaDeLaIA: 0.5 }) !== partido({}) && partido({ lecturaDeLaIA: 1.4 }) !== partido({}), 'con otro factor el partido cambia (contra el usuario)');
verificar(partido({ lecturaDeLaIA: 0.5 }, { usuarioEnA: false }) !== partido({}, { usuarioEnA: false }), 'y también cuando el usuario juega del otro lado');
const sinUsuario = (opciones) => {
  const a = crearAzar(21);
  const x = jugador(a), y = jugador(a, { lectura: 80, cabeza: 80 });
  return JSON.stringify(jugarPartido({ jugadorA: x, jugadorB: y, azar: a, ...opciones }));
};
verificar(sinUsuario({}) === sinUsuario({ lecturaDeLaIA: 0.5 }) && sinUsuario({}) === sinUsuario({ lecturaDeLaIA: 1.4 }), 'sin el usuario en el partido (el mundo) el factor no hace nada');

console.log('\n4. Qué mueve en los partidos');
/** Porcentaje de partidos que gana el usuario (la IA elige por él) contra un rival que lee el juego a medias (con uno que ya lee al máximo la dificultad casi no suma: el techo lo frena), con cada dificultad; es el promedio de varias parejas, porque cada rival tiene su perfil y una sola pareja mueve mucho el número. */
function porcentaje(factor, n, semillas = [900, 901, 902, 903]) {
  let gana = 0;
  for (const semillaDePareja of semillas) {
    const a = crearAzar(semillaDePareja);
    const u = jugador(a, { usuario: true }), r = jugador(a, { lectura: 55, cabeza: 60 });
    for (let i = 0; i < n; i++) {
      // Cada partido arranca con los jugadores frescos: las lesiones de uno no se arrastran al siguiente.
      u.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
      r.estado = { ...u.estado };
      if (jugarPartido({ jugadorA: u, jugadorB: r, azar: a, motorDePunto: 'detallado', lecturaDeLaIA: factor }).ganador === 0) gana += 1;
    }
  }
  return gana / (n * semillas.length);
}
const [facil, normal, dificil] = Object.keys(D).map((c) => porcentaje(lectura(c), 250));
const pct = (x) => `${Math.round(x * 100)} %`;
console.log(`   (el usuario gana contra un rival que lee a medias: fácil ${pct(facil)} · normal ${pct(normal)} · difícil ${pct(dificil)})`);
verificar(facil > normal + 0.04, 'en fácil el usuario gana más que en normal');
verificar(normal > dificil + 0.01, 'y en normal más que en difícil');
verificar(facil < 0.8 && dificil > 0.25, 'sin regalar los partidos en fácil ni aplastar en difícil');

console.log('\n5. El ajuste por la API');
const j0 = crearJuego({ autoguardar: false });
const ajustes0 = j0.enviar({ tipo: 'ajustes' }).ajustes;
verificar(ajustes0.dificultad === 'normal', 'por defecto la dificultad es "normal"');
verificar(ajustes0.dificultades.map((d) => d.clave).join() === 'facil,normal,dificil' && ajustes0.dificultades.every((d) => d.nombre && d.texto), 'los ajustes listan las tres con nombre y texto');
verificar(j0.enviar({ tipo: 'ajustes', dificultad: 'dificil' }).ajustes?.dificultad === 'dificil', 'se puede pasar a "dificil"');
verificar(!j0.enviar({ tipo: 'ajustes', dificultad: 'imposible' }).ok && j0.enviar({ tipo: 'ajustes' }).ajustes.dificultad === 'dificil', 'una dificultad que no existe da error y no cambia nada');

/** Un juego del jugador con la dificultad pedida, que juega `semanas` de corrido (sin partidos en vivo) y devuelve cómo quedó. */
function carreraCorta(dificultad, semanas = 40) {
  const juego = crearJuego({ autoguardar: false });
  if (dificultad) juego.enviar({ tipo: 'ajustes', dificultad });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  let malas = 0;
  for (let i = 0; i < semanas; i++) {
    juego.enviar({ tipo: 'decidir', automatico: true });
    let x = juego.enviar({ tipo: 'continuar' });
    if (!x.ok) { malas += 1; break; }
    while (x.estado.estado === 'frenoPendiente') x = juego.enviar({ tipo: 'responder', freno: x.estado.freno.id, clave: 'porDefecto' });
  }
  const { fecha, persona } = juego.enviar({ tipo: 'estado' }).estado;
  return { malas, mirada: JSON.stringify({ fecha, persona, ficha: juego.enviar({ tipo: 'ver', pantalla: 'fichaJugador' }).datos }) };
}
const porDefecto = carreraCorta(null), explicitaNormal = carreraCorta('normal'), dificilUno = carreraCorta('dificil'), dificilDos = carreraCorta('dificil');
verificar(porDefecto.malas === 0 && dificilUno.malas === 0 && carreraCorta('facil').malas === 0, 'se juegan 40 semanas sin errores en las tres');
verificar(porDefecto.mirada === explicitaNormal.mirada, 'pedir "normal" es exactamente lo mismo que no pedir nada');
verificar(dificilUno.mirada === dificilDos.mirada, 'con la misma dificultad, la misma semilla da la misma carrera');
verificar(dificilUno.mirada !== porDefecto.mirada, 'y con otra dificultad la carrera es distinta (los partidos del usuario se juegan con otra IA)');

console.log('\n6. Con un partido en vivo a medias, y el guardado');
async function enVivo() {
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const juego = crearJuego({ guardado, autoguardar: false });
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', intervencion: 'todo', dificultad: 'dificil' });
  await juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  let estado = (await juego.enviar({ tipo: 'estado' })).estado;
  for (let i = 0; i < 200 && !(estado.estado === 'frenoPendiente' && estado.freno.tipo === 'partidoEnVivo'); i++) {
    if (estado.estado === 'frenoPendiente') estado = (await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' })).estado;
    else { await juego.enviar({ tipo: 'decidir', automatico: true }); estado = (await juego.enviar({ tipo: 'continuar' })).estado; }
  }
  return { juego, guardado, estado };
}
const a = await enVivo();
verificar(a.estado.freno?.tipo === 'partidoEnVivo', 'se llega a un partido en vivo con la dificultad en "dificil"');
verificar(!(await a.juego.enviar({ tipo: 'ajustes', dificultad: 'facil' })).ok, 'con el partido a medias no se puede cambiar');
const guardo = await a.juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
const b = crearJuego({ guardado: a.guardado, autoguardar: false });
const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual1' });
verificar(guardo.ok && cargo.ok, 'se guarda y se carga el partido a medias');
verificar((await b.enviar({ tipo: 'ajustes' })).ajustes.dificultad === 'dificil', 'al cargar, la dificultad vuelve como estaba (la partida no cambió de formato)');

console.log(`\nerrores ${errores}`);
