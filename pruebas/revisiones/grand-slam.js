// Revisión de los campeones del Grand Slam (v0.95.0).
// Uso: node pruebas/revisiones/grand-slam.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que cada Grand Slam tenga un campeón en cada una de sus seis llaves, que a cada uno le cuente el título de su
// llave (y no uno de Súper Serie), que lo que vale cada llave vaya de mayor a menor y que el historial diga de qué llave fue campeón, también en las partidas viejas.
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarGrandSlam, llaveDelJugador } from '../../engine/grandSlam.js';
import { resultadosDeLaSemana, torneosDeLaSemana } from '../../engine/carrera/legado.js';
import { fotoDeLaVida, cumple } from '../../engine/metas.js';
import { vistaDeTorneosJugados } from '../../api/vistas/torneosJugados.js';
import { LLAVES_GRAN_SLAM } from '../../data/grandSlam.js';
import { METAS } from '../../data/metas.js';
import { PREMIOS } from '../../data/economia.js';
import { LEGADO } from '../../data/retiro.js';
import { PRESTIGIO } from '../../data/entrenador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const p = crearPartida({ semilla: argumento(0, 3), arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'media' });
const LLAVES = Object.entries(LLAVES_GRAN_SLAM);

console.log('1. Seis campeones');
const { torneos } = jugarGrandSlam({ jugadores: p.mundo.jugadores, azar: p.azar, nombreFecha: 'Grand Slam 20/6/2027' });
const campeones = {};
for (const t of torneos) for (const x of t.posiciones) { const l = llaveDelJugador(t, x.id); if (l.nivel === 1) (campeones[l.llave] ??= []).push(x.id); }
verificar(LLAVES.every(([clave]) => campeones[clave]?.length === 1), `un campeón en cada llave (${LLAVES.map(([, l]) => l.nombre).join(', ')})`);

console.log('\n2. El título de cada uno y su historial');
const textos = [];
for (const [clave, { titulo, nombre }] of LLAVES) {
  const id = campeones[clave][0];
  const { titulos, podio } = resultadosDeLaSemana({ torneos }, id);
  const filas = torneosDeLaSemana({ torneos }, id, { anio: 2027, semana: 25 });
  const vista = vistaDeTorneosJugados({ ...p, carrera: { ...p.carrera, torneos: filas } }).torneos;
  const suya = vista.find((f) => f.nivel === 1);
  textos.push(suya?.resultado);
  verificar(titulos.length === 1 && titulos[0] === titulo && podio && suya?.categoria === nombre && suya.tipo === 'grandSlam' && filas.every((f) => f.partidos.length), `${nombre}: ${titulos} · "${suya?.resultado}"${filas.length > 1 ? ` (y ${filas.length - 1} instancias que pasó)` : ''}`);
}
verificar(new Set(textos).size === 6, 'cada historial dice de qué llave');
const finalistaB = torneos.at(-1).posiciones.find((x) => { const l = llaveDelJugador(torneos.at(-1), x.id); return l.llave === 'eliteB' && l.nivel === 2; });
const filaB = vistaDeTorneosJugados({ ...p, carrera: { ...p.carrera, torneos: torneosDeLaSemana({ torneos }, finalistaB.id, { anio: 2027, semana: 25 }) } }).torneos[0];
verificar(filaB.resultado === 'Finalista' && filaB.categoria === 'Elite B', 'el finalista de la Elite B figura como finalista');

console.log('\n3. Lo que vale cada llave');
for (const [cosa, valores] of [['premio', PREMIOS], ['legado', LEGADO.porTitulo], ['prestigio del profe', PRESTIGIO.porTitulo]]) {
  const v = LLAVES.map(([, l]) => valores[l.titulo]);
  verificar(v.every((x, i) => x > 0 && (i === 0 || x < v[i - 1])), `${cosa}: ${v.join(' > ')}`);
}
const meta = (id) => cumple(fotoDeLaVida(p), METAS.find((m) => m.id === id).cuando);
p.carrera.titulos.grandSlamQually = 1;
verificar(meta('llaveDeGrandSlam') && !meta('grandSlam'), 'ganar la Qually cumple la meta fácil y no la de ganar un Grand Slam');
p.carrera.titulos.grandSlam = 1;
verificar(meta('grandSlam'), 'ganar la Elite A, sí');

console.log('\n4. Las partidas de antes');
const fila = (nombre, nivel, tipo) => ({ anio: 2027, semana: 25, tipo, nombre: `Grand Slam 20/6/2027 - ${nombre}`, categoria: null, nivel, wo: false, ganados: 1, perdidos: 0, partidos: [] });
const viejas = vistaDeTorneosJugados({ ...p, carrera: { ...p.carrera, torneos: [fila('Elite', 6, 'grandSlam'), fila('Elite', 1, 'grandSlam'), fila('Pre-Qually', 1, 'superSerie')] } }).torneos.map((f) => `${f.categoria}: ${f.resultado}`);
verificar(viejas.join() === 'Pre-Qually: Campeón de la Pre-Qually,Elite A: Campeón de la Elite A,Elite B: Campeón de la Elite B', viejas.join(' · '));

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
