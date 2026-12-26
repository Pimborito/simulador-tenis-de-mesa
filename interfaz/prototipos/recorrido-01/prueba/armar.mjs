// Arma las partidas de prueba (prueba/partidas/) a partir de la carrera de `comun/prueba/`: guarda la partida justo antes de la primera semana en que pasa cada cosa.
// Uso, desde esta carpeta: node armar.mjs (unos 5 minutos)
import { readFileSync, writeFileSync } from 'node:fs';
import { crearJuego } from '../../../../api/juego.js';
import { desempaquetar, empaquetar } from '../../../../guardado/formato.js';
import { comprimir, descomprimir } from '../../../../guardado/compresion.js';

const BUSCADOS = ['comun', 'torneo', 'eventoDeVida', 'lesion', 'finDeAnio', 'ofertaClub'];
const MAXIMO = 260;
const partida = desempaquetar(await descomprimir(new Uint8Array(readFileSync(new URL('../../comun/prueba/partidas/carrera.gz', import.meta.url)))));
partida.economia.saldo = 3e6;
const juego = crearJuego({ partida });
const faltan = new Set(BUSCADOS);
await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
await juego.enviar({ tipo: 'repetirPlanDelProfe', activar: true });
for (let i = 0; i < MAXIMO && faltan.size; i++) {
  const foto = empaquetar(partida); const { anio, semana } = partida.mundo; const cosas = [];
  let { estado } = await juego.enviar({ tipo: 'continuar' });
  while (estado.estado === 'frenoPendiente') { cosas.push(estado.freno.tipo); ({ estado } = await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' })); }
  const { torneos } = (await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos;
  if (torneos.some((t) => t.anio === anio && t.semana === semana && t.partidos?.length > 1)) cosas.push('torneo');
  if (!cosas.length) cosas.push('comun');
  for (const cosa of cosas) {
    if (!faltan.delete(cosa)) continue;
    writeFileSync(new URL(`./partidas/${cosa}.gz`, import.meta.url), Buffer.from(await new Response(await comprimir(foto)).arrayBuffer()));
    console.log(cosa, `${anio} semana ${semana}`, cosas.join(', '));
  }
  if (estado.etapa !== 'jugador') break;
}
if (faltan.size) console.log('No salieron:', [...faltan].join(', '));
