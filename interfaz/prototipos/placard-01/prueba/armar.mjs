// Arma las partidas de prueba (prueba/partidas/): una carrera de verdad, jugada con el decisor automático de la API. Uso, desde esta carpeta: node armar.mjs
// Las migraciones del guardado las ponen al día si cambia el formato.
import { writeFileSync } from 'node:fs';
import { crearJuego } from '../../../../api/juego.js';
import { crearPartida } from '../../../../engine/carrera/partida.js';
import { empaquetar } from '../../../../guardado/formato.js';
import { comprimir } from '../../../../guardado/compresion.js';
import { NICO } from './casos.js';

const TERCER_ANIO = 118; const ADULTO = 21;
const partida = crearPartida(NICO);
const juego = crearJuego({ partida });
const listas = new Set();

async function guardar(nombre) {
  if (listas.has(nombre)) return;
  listas.add(nombre);
  writeFileSync(new URL(`./partidas/${nombre}.gz`, import.meta.url), Buffer.from(await new Response(await comprimir(empaquetar(partida))).arrayBuffer()));
  const { mundo, usuario } = partida;
  console.log(nombre, `${mundo.anio} semana ${mundo.semana}, ${usuario.edad} años, club ${usuario.clubId}`);
}

await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
let { estado } = await juego.enviar({ tipo: 'estado' });
for (let semana = 1; listas.size < 5 && estado.etapa === 'jugador'; semana++) {
  for (const id of ['pasarAFetemba', 'pedirClases']) {
    if (estado.acciones.find((a) => a.id === id)?.disponible) await juego.enviar({ tipo: 'accion', id, parametros: { sigueEnTmt: 'no' } });
  }
  await juego.enviar({ tipo: 'decidir', automatico: true });
  ({ estado } = await juego.enviar({ tipo: 'continuar' }));
  while (estado.estado === 'frenoPendiente') ({ estado } = await juego.enviar({ tipo: 'responderTodos' }));
  const { lesion, volviendo } = partida.usuario.estado;
  if (semana > 30 && lesion?.semanasRestantes > 1) await guardar('lesionado');
  if (semana > 30 && volviendo) await guardar('volviendo');
  if (semana > 60 && estado.acciones.find((a) => a.id === 'pedirPase')?.disponible) await guardar('pases');
  if (semana === TERCER_ANIO) await guardar('carrera');
  if (partida.usuario.edad >= ADULTO) await guardar('adulto');
}
