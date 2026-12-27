// Revisión de las tablas enteras del Ranking Nacional y del TMT (v0.149.0): todas las categorías y divisiones con sus puestos, y el lugar del jugador.
// Mira api/vistas/rankingNacional.js, api/vistas/rankingTmt.js y api/vistas/tablaDePuestos.js.
// Uso: node pruebas/revisiones/rankings-enteros.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { CORTES_TMT, DIVISIONES_TMT } from '../../data/tmt.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const partida = crearPartida({ semilla: argumento(0, 3), arranque: 'deAdolescente' });
const juego = crearJuego({ partida, autoguardar: false });
const ver = (pantalla, parametros = {}) => juego.enviar({ tipo: 'ver', pantalla, ...parametros }).datos;
const enOrden = (filas, valor) => filas.every((f, i) => f.puesto === i + 1 && f.nombre && !f.nombre.includes('—') && (!i || f[valor] <= filas[i - 1][valor]));

console.log('1. El Ranking Nacional al empezar');
{
  const { tablas, tabla } = ver('rankingNacional');
  verificar(new Set(tablas.map((t) => t.texto)).size === tablas.length && tablas.every((t) => t.grupo.texto && t.rama.texto && !/parejas|undefined/.test(t.texto)), `están las ${tablas.length} tablas, cada una con su nombre, su grupo y su rama`);
  verificar(tabla.clave === `tc-${partida.usuario.sexo}` && !tabla.filas.length && tabla.vos === null && !tabla.alrededor.length, 'la que muestra está vacía');
}

for (let i = 0; i < 70; i++) responderFrenos(partida, jugarSemana(partida, decisionesDeLaSemana(partida)).frenos);

console.log('\n2. El Ranking Nacional, con más de un año jugado');
{
  const azar = JSON.stringify(partida.azar.obtenerEstado());
  const { tablas, tabla } = ver('rankingNacional');
  const suyas = ver('ranking').nacional;
  const enteras = tablas.map((t) => ({ t, tabla: ver('rankingNacional', { tabla: t.clave }).tabla }));
  verificar(JSON.stringify(partida.azar.obtenerEstado()) === azar, 'mirarlas no gasta azar');
  verificar(enteras.every(({ t, tabla: x }) => x.clave === t.clave && x.deCuantos === t.participantes && x.filas.length === Math.min(100, t.participantes) && enOrden(x.filas, 'puntos')), `todas en orden y con nombre (${enteras.filter((e) => e.t.participantes).length} con gente)`);
  const filas = enteras.flatMap((e) => e.tabla.filas);
  verificar(filas.every((f) => f.afiliada) && filas.every((f) => f.afiliada !== 'FeTeMBA' || f.clubId || f.id.includes('+') || f.esVos), 'cada uno con su federación, y los de FeTeMBA con su club');
  verificar(suyas.length > 0 && suyas.every((s) => { const x = tablas.find((t) => t.clave === s.categoria); return x.tuPuesto === s.puesto && enteras.find((e) => e.t === x).tabla.vos.puesto === s.puesto; }), `el lugar del jugador es el mismo que en \`ranking\` (${suyas.map((s) => `${s.texto}: ${s.puesto}`).join(', ')})`);
  verificar(tabla.clave === suyas[0]?.categoria && tabla.alrededor.some((f) => f.esVos), 'sin pedir ninguna, muestra la mejor suya, con los de alrededor');
  const pasados = enteras.flatMap((e) => e.tabla.filas.filter((f) => f.yaNoLaJuega).map(() => e.t.grupo.clave));
  verificar(pasados.every((g) => g === 'menores'), `los que ya no tienen la edad están marcados, solo en Menores (${pasados.length})`);
  const larga = enteras.map((e) => e.t).find((t) => t.participantes > 130);
  const orden = partida.mundo.rankingNacional.tablas[larga.clave];
  orden.splice(120, 0, { participante: partida.usuario.id, total: orden[119].total });
  const abajo = ver('rankingNacional', { tabla: larga.clave }).tabla;
  const suPuesto = abajo.vos.puesto;
  verificar(suPuesto <= 100 || (suPuesto === 121 && !abajo.filas.some((f) => f.esVos) && abajo.alrededor.map((f) => f.puesto).join() === '118,119,120,121,122,123,124'), `si queda debajo del 100, figura aparte con los de alrededor (${suPuesto})`);
  verificar(ver('rankingNacional', { tabla: 'inventada' }).tabla.clave === tabla.clave, 'una tabla que no existe muestra la de siempre');
}

console.log('\n3. El TMT');
{
  const { divisiones, tabla, jugadores } = ver('rankingTmt');
  const enteras = divisiones.map((d) => ver('rankingTmt', { division: d.clave }).tabla);
  verificar(divisiones.map((d) => d.clave).join() === DIVISIONES_TMT.join() && divisiones.reduce((s, d) => s + d.jugadores, 0) === jugadores, `las ocho divisiones, con ${jugadores} jugadores (${divisiones.map((d) => `${d.texto} ${d.jugadores}`).join(', ')})`);
  verificar(enteras.every((t, i) => t.deCuantos === divisiones[i].jugadores && enOrden(t.filas, 'rating') && t.filas.every((f) => f.club && f.rating >= CORTES_TMT[t.clave] && (t.rating.hasta === null || f.rating <= t.rating.hasta + 1))), `en orden, con su club y dentro de los cortes ("${divisiones.map((d) => d.rating.texto).join('", "')}")`);
  const suyo = ver('ranking').tmt;
  verificar(suyo ? tabla.clave === suyo.division && tabla.vos.rating === suyo.rating && divisiones.find((d) => d.esLaTuya).clave === suyo.division : tabla.clave === 'octava' && tabla.vos === null, `muestra la suya (${tabla.texto}, ${tabla.vos ? `${tabla.vos.puesto} de ${tabla.deCuantos}` : 'sin rating'})`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
