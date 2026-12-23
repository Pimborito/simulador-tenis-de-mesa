// Arma las partidas del álbum, jugadas de verdad con el decisor automático y con atributos de elite desde el arranque:
//  - `cumple.gz`: última semana de un año en el que cumplió una meta (al avanzar, llega el sobre).
//  - `estrella.gz`: el jugador al final de su octavo año.
//  - `profe.gz`: el mismo, retirado y con unos años de entrenador.
// Uso: node armar.mjs (unos 15 minutos).
import { writeFileSync } from 'node:fs';
import { crearJuego } from '../../../../api/juego.js';
import { crearPartida } from '../../../../engine/carrera/partida.js';
import { empaquetar } from '../../../../guardado/formato.js';
import { comprimir } from '../../../../guardado/compresion.js';
import { NICO } from '../../placard-01/prueba/casos.js';

const ANIOS_DE_JUGADOR = 8; const ANIOS_DE_PROFE = 5; const ANIO_DEL_CUMPLE = 2; const ANIO_DEL_PASE = 3; const CLUB_NUEVO = 'astros'; const ELITE = 90; const TECHO = 96; const ULTIMA_SEMANA = 52;
const partida = crearPartida(NICO);
const { usuario, mundo } = partida;
const juego = crearJuego({ partida });
const inicio = mundo.anio;

const entrenarDeElite = () => {
  for (const a of Object.keys(usuario.atributos)) {
    usuario.atributos[a] = Math.max(usuario.atributos[a], ELITE);
    if (usuario.techos) usuario.techos[a] = Math.max(usuario.techos[a], TECHO);
  }
};
const guardar = async (nombre) => {
  const datos = await new Response(await comprimir(empaquetar(partida))).arrayBuffer();
  writeFileSync(new URL(`./partidas/${nombre}.gz`, import.meta.url), Buffer.from(datos));
};
const accion = async (estado, id, parametros) => { if (estado.acciones.find((a) => a.id === id)?.disponible) await juego.enviar({ tipo: 'accion', id, parametros }); };
const contestar = async (estado) => { while (estado.estado === 'frenoPendiente') ({ estado } = await juego.enviar({ tipo: 'responderTodos' })); return estado; };

async function jugar(hasta, antesDeCadaSemana) {
  while (mundo.anio < hasta) {
    const { estado } = await juego.enviar({ tipo: 'estado' });
    await antesDeCadaSemana(estado);
    await juego.enviar({ tipo: 'decidir', automatico: true });
    await contestar((await juego.enviar({ tipo: 'continuar' })).estado);
    if (mundo.semana === 1) console.log(mundo.anio, partida.etapa, usuario.edad, usuario.clubId, partida.metas.cumplidas.length, partida.metas.cumplidas.map((m) => m.id).join(' '));
  }
}

entrenarDeElite();
partida.economia.saldo = 9e6;
await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
await jugar(inicio + ANIOS_DE_JUGADOR, async (estado) => {
  if (mundo.semana === 1) entrenarDeElite();
  await accion(estado, 'pasarAFetemba', { sigueEnTmt: 'no' });
  await accion(estado, 'pedirClases');
  if (mundo.anio === inicio + ANIO_DEL_PASE && usuario.clubId !== CLUB_NUEVO) await accion(estado, 'pedirPase', { clubId: CLUB_NUEVO });
  if (mundo.anio === inicio + ANIO_DEL_CUMPLE && mundo.semana === ULTIMA_SEMANA) await guardar('cumple');
});
await guardar('estrella');
await contestar((await juego.enviar({ tipo: 'accion', id: 'retirarse' })).estado);
await jugar(mundo.anio + ANIOS_DE_PROFE, async () => {});
await guardar('profe');
