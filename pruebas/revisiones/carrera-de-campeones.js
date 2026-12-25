// Revisión de los rankings completos (v0.126.0): todas las tablas de la Carrera de Campeones con sus puestos, cuántos clasifican al Campeonato Argentino y el
// lugar del jugador, y el nombre escrito de los países en el ranking mundial.
// Mira api/vistas/carreraDeCampeones.js, engine/nacional/delegaciones.js, engine/nacional/campeonato.js y api/vistas/mundo.js.
// Uso: node pruebas/revisiones/carrera-de-campeones.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { armarDelegacion, categoriasDelNacional, lugaresPorLaCarrera } from '../../engine/nacional/delegaciones.js';
import { crearAzar } from '../../engine/azar.js';
import { PAISES_RESTO, SELECCIONES_AMERICA, nombreDelPais } from '../../data/internacional/paises.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const jugar = (partida, semanas) => { for (let i = 0; i < semanas; i++) responderFrenos(partida, jugarSemana(partida, decisionesDeLaSemana(partida)).frenos); };

const partida = crearPartida({ semilla: argumento(0, 3), arranque: 'deAdolescente' });
const juego = crearJuego({ partida });
const ver = (pantalla, parametros = {}) => juego.enviar({ tipo: 'ver', pantalla, ...parametros }).datos;

console.log('1) Al empezar, sin torneos jugados');
{
  const c = ver('carreraDeCampeones');
  verificar(c.tablas.length === categoriasDelNacional().length && c.tablas.every((t) => t.texto && t.rama.texto && t.jugadores === 0), `están las ${c.tablas.length} tablas, con su nombre y su rama`);
  verificar(new Set(c.tablas.map((t) => t.texto)).size === c.tablas.length, 'ningún nombre se repite');
  verificar(c.tabla.filas.length === 0 && c.tabla.vos === null && c.tabla.clasifican.lugares > 0, 'la tabla que muestra está vacía y ya dice cuántos clasifican');
}

console.log('2) Con la temporada avanzada');
{
  jugar(partida, 72);
  const c = ver('carreraDeCampeones');
  const suyas = ver('ranking').carreraDeCampeones.tablas;
  verificar(c.tablas.every((t) => t.tuPuesto === (suyas.find((s) => s.clave === t.clave)?.puesto ?? null)), 'su puesto en cada tabla es el mismo que en `ranking`');
  let mal = 0; let cortas = 0;
  for (const { clave, jugadores, tuPuesto } of c.tablas) {
    const { tabla } = ver('carreraDeCampeones', { tabla: clave });
    const seguidas = tabla.filas.every((f, i) => f.puesto === i + 1 && f.nombre !== '—' && f.clubId && f.club && (i === 0 || f.puntos <= tabla.filas[i - 1].puntos));
    const clasifican = tabla.filas.filter((f) => f.clasifica).length;
    if (tabla.clave !== clave || tabla.deCuantos !== jugadores || tabla.filas.length !== Math.min(100, jugadores) || !seguidas || (tabla.vos?.puesto ?? null) !== tuPuesto) mal += 1;
    if (clasifican > tabla.clasifican.lugares) mal += 1;
    if (jugadores < tabla.clasifican.lugares) cortas += 1;
  }
  verificar(mal === 0, `cada tabla trae sus puestos en orden, con nombre y club (${cortas} con menos gente que lugares)`);
  const mejor = c.tablas.filter((t) => t.tuPuesto).sort((a, b) => a.tuPuesto - b.tuPuesto)[0];
  verificar(!mejor || (c.tabla.clave === mejor.clave && c.tabla.vos.esVos), 'sin pedir ninguna, muestra la mejor del jugador');
  verificar(ver('carreraDeCampeones', { tabla: 'inventada' }).tabla.clave === c.tabla.clave, 'una tabla que no existe muestra la de siempre');
}

console.log('3) El puesto del jugador, aunque quede abajo de los 100');
{
  const { usuario, mundo } = partida;
  const clave = 'honor';
  mundo.carreraCampeones.tablas[clave] = { torneos: 3, jugadores: Object.fromEntries([...mundo.jugadores.slice(0, 130), usuario].map((j, i) => [j.id, { puntos: 500 - i * 2, posiciones: {} }])) };
  const { tabla } = ver('carreraDeCampeones', { tabla: clave });
  verificar(tabla.filas.length === 100 && !tabla.filas.some((f) => f.esVos) && tabla.vos.puesto === 131 && tabla.vos.puntos === 240, `la planilla corta en 100 y él figura aparte, ${tabla.vos?.puesto}°`);
}

console.log('4) Los que clasifican son los que viajan');
{
  const disponibles = partida.mundo.jugadores.filter((j) => j.sexo === 'm' && j.edad >= 20 && j.edad < 30 && !j.retirado).slice(0, 30);
  const orden = { honor: disponibles.map((j) => j.id) };
  for (const [esSede, extra] of [[false, 0], [true, 0], [false, 2]]) {
    const d = armarDelegacion({ afiliada: 'fetemba', disponibles, esSede, cupoExtra: () => extra, ordenCarrera: orden, azar: crearAzar(5) });
    const tc = d.individual.honor;
    const lugares = lugaresPorLaCarrera({ esSede, extra });
    verificar(disponibles.slice(0, lugares).every((j) => tc.includes(j)), `${esSede ? 'siendo sede' : 'sin ser sede'} y con ${extra} lugares extra van los ${lugares} primeros`);
  }
}

console.log('5) Los países, escritos');
{
  verificar([...Object.keys(PAISES_RESTO), ...Object.keys(SELECCIONES_AMERICA), 'argentina'].every((p) => nombreDelPais(p)), 'todos los países tienen nombre');
  const filas = ['m', 'f'].flatMap((sexo) => ver('mundo', { sexo, cuantos: 100 }).rankingMundial.filas);
  verificar(filas.length > 0 && filas.every((f) => f.pais && f.paisTexto === nombreDelPais(f.pais)), `las ${filas.length} filas del ranking mundial traen el suyo (${[...new Set(filas.map((f) => f.paisTexto))].slice(0, 6).join(', ')})`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
