// Revisión del guardado (v0.28): guardar y cargar no pueden cambiar nada de la partida. La prueba que importa es
// jugar el mismo tiempo la partida original y la cargada: tienen que terminar idénticas, siendo jugador o entrenador.
// Los objetos que están en dos lugares a la vez (la formación del usuario, por ejemplo) tienen que seguir compartidos.
// También mira la suma de control (un archivo tocado o cortado se detecta), la cadena de migraciones, las ranuras
// (manuales y autoguardado que alterna), la recuperación cuando la última está dañada y el tamaño con y sin gzip.
// Uso: node pruebas/revisiones/guardado.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
import { empaquetar, desempaquetar, cabeceraDe } from '../../guardado/formato.js';
import { migrar } from '../../guardado/migraciones.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { separarReferencias } from '../../guardado/referencias.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const ms = (desde) => `${Math.round(performance.now() - desde)} ms`;
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`;

/** La partida como datos puros, con el azar reemplazado por su estado, para comparar dos partidas. */
const foto = (p) => JSON.parse(JSON.stringify({ ...p, azar: p.azar.obtenerEstado() }));

/**
 * Los primeros lugares donde dos fotos difieren (para ver qué no se guardó bien). No mira el orden de las claves: un
 * campo que valía undefined (que JSON no guarda) y se completa más tarde queda en otro lugar de la lista.
 */
function diferencias(x, y, ruta = 'partida', salida = []) {
  if (salida.length >= 6 || x === y) return salida;
  if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null) {
    salida.push(`${ruta}: ${JSON.stringify(x)?.slice(0, 60)} contra ${JSON.stringify(y)?.slice(0, 60)}`);
    return salida;
  }
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diferencias(x[k], y[k], `${ruta}.${k}`, salida);
  return salida;
}

const igual = (x, y) => diferencias(foto(x), foto(y)).length === 0;

function jugar(partida, semanas) {
  for (let s = 0; s < semanas; s++) {
    const r = jugarSemana(partida, decisionesDeLaSemana(partida));
    responderFrenos(partida, r.frenos);
  }
}

async function ida(titulo, partida, semanas) {
  console.log(titulo);
  let t = performance.now();
  const texto = empaquetar(partida);
  console.log(`   empaquetar: ${ms(t)}, ${mb(texto.length)}`);
  t = performance.now();
  const copia = desempaquetar(texto);
  console.log(`   desempaquetar: ${ms(t)}`);
  verificar(igual(copia, partida), 'la partida cargada es idéntica a la guardada');
  verificar(copia.azar.siguiente() === partida.azar.siguiente(), 'el azar sigue la misma secuencia');
  const aliasDe = (p) => { const r = separarReferencias({ ...p, azar: null }); r.deshacer(); return JSON.stringify(r.alias); };
  const cantidad = JSON.parse(aliasDe(partida)).length;
  verificar(cantidad > 0 && aliasDe(copia) === aliasDe(partida), `los ${cantidad} objetos compartidos siguen compartidos al cargar`);
  t = performance.now();
  jugar(partida, semanas);
  jugar(copia, semanas);
  console.log(`   ${semanas} semanas de cada una: ${ms(t)}`);
  const diferenciasFinales = diferencias(foto(partida), foto(copia));
  const iguales = diferenciasFinales.length === 0;
  verificar(iguales, `después de ${semanas} semanas, la cargada y la original terminan idénticas`);
  if (!iguales) console.log('      ' + diferenciasFinales.join('\n      '));
}

const jugador = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
jugar(jugador, 40);
await ida('1. Partida de jugador', jugador, 52);

const entrenador = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
jugar(entrenador, 3);
retirarse(entrenador);
iniciarComoAyudante(entrenador, entrenador.ofertasPendientes.entrenador[0].clubId);
jugar(entrenador, 20);
verificar(entrenador.etapa === 'entrenador', 'la partida de la prueba está en la etapa entrenador');
await ida('2. Partida de entrenador', entrenador, 52);

// Dueño de un club (formato 2): la caja, el club del mundo y el personal se guardan y siguen igual.
iniciarComoPrincipal(entrenador, entrenador.entrenador.clubId);
Object.assign(entrenador.entrenador, { semanasEnElRol: 150, prestigio: 8 });
entrenador.entrenador.formacion.nivel = 1;
entrenador.economia.saldo = 300e6;
entrenador.economia.recientes = Array(8).fill(400000);
verificar(abrirUnClub(entrenador, 'comprar') !== null && !!entrenador.club, 'el entrenador compra un club para la prueba');
jugar(entrenador, 10);
await ida('2b. Partida de dueño de un club', entrenador, 40);

const vieja = desempaquetar(empaquetar({ ...entrenador, version: 1, club: undefined }));
verificar(vieja.version === VERSION_PARTIDA && vieja.club === null, 'una partida del formato 1 se migra al 2 y queda sin club');
const vieja2 = desempaquetar(empaquetar({ ...entrenador, version: 2, vidas: undefined }));
verificar(vieja2.version === VERSION_PARTIDA && Array.isArray(vieja2.vidas) && vieja2.vidas.length === 0, 'una partida del formato 2 se migra al 3 y queda sin vidas anteriores');

// Formato 9 → 10 (v0.40): los livianos de las ligas de Europa vivían en europa.jugadores; pasan a la lista del resto del
// mundo con `liga` = el equipo. Se arma una partida con la forma vieja (sacando los livianos de plantel de la lista nueva).
const nueve = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
const { europa: eu, resto: re } = nueve.mundo.internacional;
const deLiga = re.jugadores.filter((j) => j.liga);
const equipoDe = new Map(deLiga.map((j) => [j.id, j.liga]));
re.jugadores = re.jugadores.filter((j) => !j.liga);
for (const j of deLiga) delete j.liga;
eu.jugadores = deLiga;
const migrada = desempaquetar(empaquetar({ ...nueve, version: 9 }));
const { europa: eu2, resto: re2 } = migrada.mundo.internacional;
verificar(migrada.version === VERSION_PARTIDA && eu2.jugadores === undefined, 'una partida del formato 9 se migra al 10 sin la lista propia de Europa');
const once = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
delete once.redes; delete once.usuario.alcance;
const migrada11 = desempaquetar(empaquetar({ ...once, version: 10 }));
verificar(migrada11.version === VERSION_PARTIDA && VERSION_PARTIDA === 28 && migrada11.redes.contratos.length === 0 && migrada11.usuario.alcance === 1, 'una partida del formato 10 se migra al 11 con redes vacías y alcance 1');
const doce = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
const chico = doce.mundo.jugadores[0];
chico.alumnoDe = { semanas: 7 };
const migrada12 = desempaquetar(empaquetar({ ...doce, version: 11 }));
const trece = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
delete trece.carrera.torneos;
const migrada13 = desempaquetar(empaquetar({ ...trece, version: 12 }));
verificar(migrada13.version === VERSION_PARTIDA && Array.isArray(migrada13.carrera.torneos) && migrada13.carrera.torneos.length === 0, 'una partida del formato 12 se migra al 13 con la lista de torneos vacía');
const chico12 = migrada12.mundo.jugadores.find((j) => j.id === chico.id);
verificar(migrada12.version === VERSION_PARTIDA && chico12.alumnoDe.semanas === 7 && chico12.alumnoDe.atributosAlLlegar.derecha === chico.atributos.derecha && chico12.alumnoDe.atributosAlLlegar !== chico12.atributos, 'una partida del formato 11 se migra al 12: los alumnos guardan sus atributos de hoy como los de llegada (copia aparte)');
verificar(deLiga.length > 100 && re2.jugadores.filter((j) => j.liga).length === deLiga.length && re2.jugadores.filter((j) => j.liga).every((j) => j.liga === equipoDe.get(j.id)), `los ${deLiga.length} livianos de las ligas pasan al resto del mundo con su equipo`);
const argentinos = new Set([...migrada.mundo.jugadores, ...Object.values(migrada.mundo.padrones).flatMap((p) => p.jugadores)].map((j) => j.id));
const enLista = new Set(re2.jugadores.map((j) => j.id));
verificar(eu2.divisiones.every((d) => d.equipos.every((e) => e.plantel.every((id) => enLista.has(id) || argentinos.has(id)))), 'cada lugar de cada plantel apunta a un jugador de la lista o a un argentino con contrato');

console.log('3. Objetos compartidos');
const compartido = { v: 1 };
const raiz = { a: compartido, b: { c: compartido, d: [compartido] } };
raiz.b.yo = raiz.b;
const separado = separarReferencias(raiz);
verificar(JSON.stringify(raiz) === '{"a":{"v":1},"b":{"c":null,"d":[null],"yo":null}}', 'al escribir, cada objeto compartido (y un ciclo) queda una sola vez');
separado.deshacer();
verificar(raiz.b.c === compartido && raiz.b.d[0] === compartido && raiz.b.yo === raiz.b, 'deshacer deja la partida como estaba');

console.log('4. Suma de control');
const texto = empaquetar(jugador);
const cabecera = cabeceraDe(texto);
verificar(cabecera.formato === jugador.version && cabecera.resumen.etapa === 'jugador' && cabecera.resumen.anio === jugador.mundo.anio, 'la cabecera dice el formato y el resumen sin leer los datos');
const tocado = texto.slice(0, texto.length - 500) + (texto[texto.length - 500] === '1' ? '2' : '1') + texto.slice(texto.length - 499);
let dijo = '';
try { desempaquetar(tocado); } catch (e) { dijo = e.message; }
verificar(/dañada/.test(dijo), 'un archivo con un dígito cambiado se detecta como dañado');
dijo = '';
try { desempaquetar(texto.slice(0, texto.length - 1000)); } catch (e) { dijo = e.message; }
verificar(/dañada/.test(dijo), 'un archivo cortado se detecta como dañado');

console.log('5. Migraciones');
const base = { version: 1, valor: 1 };
const migraciones = { 1: (d) => ({ ...d, nuevo: 'a' }), 2: (d) => ({ ...d, nuevo: `${d.nuevo}b` }) };
const migrado = migrar({ ...base }, 1, 3, migraciones);
verificar(migrado.version === 3 && migrado.nuevo === 'ab', 'la cadena de migraciones se aplica en orden');
dijo = '';
try { migrar({ ...base }, 4, 3, migraciones); } catch (e) { dijo = e.message; }
verificar(/más nueva/.test(dijo), 'una partida de un formato más nuevo que el del juego se rechaza');
dijo = '';
try { migrar({ ...base }, 1, 4, migraciones); } catch (e) { dijo = e.message; }
verificar(/No hay migración del formato 3/.test(dijo), 'si falta un paso, lo dice');

console.log('6. Ranuras y autoguardado');
const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
await guardado.guardarEn('manual1', jugador);
verificar(igual(await guardado.cargar('manual1'), jugador), 'guardar en una ranura y cargarla da la misma partida');
const resumenes = await guardado.listar();
verificar(Object.keys(resumenes).join() === 'manual1' && resumenes.manual1.resumen.anio === jugador.mundo.anio, 'listar da la cabecera de cada ranura');
const uno = await guardado.autoguardar(jugador);
await new Promise((r) => setTimeout(r, 5));
const dos = await guardado.autoguardar(jugador);
await new Promise((r) => setTimeout(r, 5));
const tres = await guardado.autoguardar(jugador);
verificar(uno.ranura === 'autoA' && dos.ranura === 'autoB' && tres.ranura === 'autoA', `el autoguardado alterna entre dos ranuras (${uno.ranura}, ${dos.ranura}, ${tres.ranura})`);
verificar((await guardado.ultima()) === 'autoA', 'la última es la del autoguardado más nuevo');
// Se daña la más nueva: se recupera con la anterior.
const almacen = crearAlmacenEnMemoria();
const g2 = crearGuardado({ almacen, comprimir: false });
await g2.guardarEn('autoA', jugador);
await new Promise((r) => setTimeout(r, 5));
await g2.guardarEn('autoB', entrenador);
const bytes = await almacen.leer('autoB');
await almacen.guardar('autoB', bytes.slice(0, bytes.length - 2000), (await almacen.listar()).autoB);
const recuperada = await g2.cargarUltima();
verificar(recuperada && recuperada.ranura === 'autoA' && igual(recuperada.partida, jugador), 'con la última dañada, se carga la anterior');
await g2.borrar('autoA');
verificar(!(await g2.listar()).autoA, 'borrar saca la ranura');
dijo = '';
try { await g2.cargar('manual3'); } catch (e) { dijo = e.message; }
verificar(/No hay una partida/.test(dijo), 'cargar una ranura vacía lo dice');

console.log('7. Archivo de copia de seguridad y tamaño');
let t = performance.now();
const sinComprimir = await crearGuardado({ almacen: crearAlmacenEnMemoria(), comprimir: false }).exportar(jugador);
const msSin = ms(t);
t = performance.now();
const comprimido = await guardado.exportar(jugador);
console.log(`   sin comprimir: ${mb(sinComprimir.length)} (${msSin}); con gzip: ${mb(comprimido.length)} (${ms(t)})`);
verificar(comprimido.length < sinComprimir.length / 2, 'gzip achica el archivo a menos de la mitad');
t = performance.now();
const importada = await guardado.importar(comprimido);
console.log(`   importar con gzip: ${ms(t)}`);
verificar(igual(importada, jugador), 'importar un archivo exportado da la misma partida');
verificar(igual(await guardado.importar(sinComprimir), jugador), 'importar acepta archivos con y sin gzip');

// 14 → 15: las semanas absolutas pasan de 53 a 52 por año ("nunca" = -99 queda igual)
const catorce = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
catorce.eventos.ultimaSemana = 2030 * 53 + 10;
catorce.redes.ultimoViral = 2030 * 53 + 52;
const migrada15 = desempaquetar(empaquetar({ ...catorce, version: 14 }));
verificar(migrada15.eventos.ultimaSemana === 2030 * 52 + 10 && migrada15.redes.ultimoViral === 2030 * 52 + 52, 'una partida del formato 14 se migra al 15 con las semanas absolutas de 52 por año');
// 15 → 16: el recuerdo del rival es opcional; una partida del 15 se carga igual y sus cruces no tienen recuerdo
const quince = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
quince.usuario.cruces = { x1: { nombre: 'Rival', partidos: 2, ganados: 1, ajustados: 0 } };
const migrada16 = desempaquetar(empaquetar({ ...quince, version: 15 }));
verificar(migrada16.version === VERSION_PARTIDA && migrada16.usuario.cruces.x1.partidos === 2 && migrada16.usuario.cruces.x1.recuerdo === undefined, 'una partida del formato 15 se migra al 16 y sus cruces siguen igual, sin recuerdo');
// 16 → 17: los partidos de cada torneo son opcionales; una partida del 16 se carga igual con sus torneos como estaban (sin detalle)
const dieciseis = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
dieciseis.carrera.torneos.push({ anio: 2027, semana: 5, tipo: 'tmt', nombre: 'TMT', categoria: 'A', nivel: 2, wo: false, ganados: 3, perdidos: 1 });
const migrada17 = desempaquetar(empaquetar({ ...dieciseis, version: 16 }));
verificar(migrada17.version === VERSION_PARTIDA && migrada17.carrera.torneos[0].ganados === 3 && migrada17.carrera.torneos[0].partidos === undefined, 'una partida del formato 16 se migra hasta el formato actual y sus torneos siguen igual, sin detalle de partidos');
// 18 → 19: los partidos de cada torneo pueden ser de dobles o mixto; una partida del 18 con sus torneos de singles se carga igual
const dieciocho = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
dieciocho.carrera.torneos.push({ anio: 2027, semana: 5, tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Dobles', nivel: 3, wo: false, ganados: 1, perdidos: 1, partidos: [{ ronda: 'Cuartos', modalidad: 'dobles', companeroId: 'c1', rivalIds: ['r1', 'r2'], sets: [[11, 8], [11, 9], [7, 11], [11, 5]], gano: true }, { ronda: 'Semifinal', rivalId: 'r3', sets: [[5, 11]], gano: false }] });
const migrada19 = desempaquetar(empaquetar({ ...dieciocho, version: 18 }));
verificar(migrada19.version === VERSION_PARTIDA && JSON.stringify(migrada19.carrera.torneos) === JSON.stringify(dieciocho.carrera.torneos), 'una partida del formato 18 se migra al 19 y conserva sus partidos, los de singles y los de pareja, tal cual');
// 21 → 22: los clubes del catálogo toman el nombre de hoy en toda la partida; una persona y un club del usuario que se llamen igual no cambian
const veintiuno = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
const [clubUno, clubDos] = veintiuno.mundo.clubes;
const [deHoy1, deHoy2] = [clubUno.nombre, clubDos.nombre];
Object.assign(clubUno, { nombre: 'Club Viejo (A.C.)', direccion: 'Calle 1' });
clubDos.nombre = 'Club';
veintiuno.mundo.jugadores[0].nombre = 'Club';
veintiuno.mundo.jugadores[0].nota = 'Club';
veintiuno.carrera.torneos.push({ anio: 2027, semana: 5, tipo: 'tmt', nombre: 'Torneo TMT en Club Viejo (A.C.) - 2da', categoria: 'segunda', nivel: 2 }, { anio: 2027, semana: 6, tipo: 'ligaSerie', nombre: 'Clubes', serie: { equipo: 'Club A', rival: 'Club Viejo (A.C.) B' } });
const migrada22 = desempaquetar(empaquetar({ ...veintiuno, version: 21 }));
const [t1, t2] = migrada22.carrera.torneos;
verificar(migrada22.mundo.clubes[0].nombre === deHoy1 && migrada22.mundo.clubes[1].nombre === deHoy2 && migrada22.mundo.clubes.every((c) => c.direccion === undefined), 'una partida del formato 21 toma los nombres de club de hoy y pierde las direcciones');
verificar(t1.nombre === `Torneo TMT en ${deHoy1} - 2da` && t2.serie.equipo === `${deHoy2} A` && t2.serie.rival === `${deHoy1} B` && t2.nombre === 'Clubes', 'también en los torneos y las series del historial, sin tocar palabras parecidas');
verificar(migrada22.mundo.jugadores[0].nombre === 'Club' && migrada22.mundo.jugadores[0].nota === deHoy2, 'el nombre de una persona no se toca');
const conPropio = structuredClone({ ...veintiuno, azar: null });
conPropio.mundo.clubes.push({ id: 'club-99', nombre: 'Club Viejo (A.C.)', mesas: 3 });
verificar(migrar(conPropio, 21, 22).mundo.clubes.at(-1).nombre === 'Club Viejo (A.C.)', 'un club del usuario que se llama igual que uno viejo conserva su nombre');
const sinViral = crearPartida({ semilla: 3, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
const migradaSin = desempaquetar(empaquetar({ ...sinViral, version: 14 }));
verificar(migradaSin.redes.ultimoViral === -99 && migradaSin.eventos.ultimaSemana === -99, 'la migración 14→15 deja el "nunca" (-99) como estaba');

console.log(`\nerrores ${errores}`);
