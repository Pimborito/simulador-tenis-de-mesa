// Arma las partidas de prueba ya jugadas (prueba/partidas/): así los casos abren enseguida. Uso, desde esta carpeta: node armar.mjs
// Las migraciones del guardado las ponen al día si cambia el formato.
import { writeFileSync } from 'node:fs';
import { crearJuego } from '../../../../api/juego.js';
import { crearPartida } from '../../../../engine/carrera/partida.js';
import { empaquetar } from '../../../../guardado/formato.js';
import { comprimir } from '../../../../guardado/compresion.js';
import { NICO } from './casos.js';

async function jugarHasta(semana, { nivel, sigueEnTmt = 'no', pasaEn = 4, plan = ['agresivo', 'equilibrado', 'atacarReves'], saldo, juega = () => true, antes = async () => {} }) {
  const partida = crearPartida(NICO);
  const { usuario, economia } = partida;
  for (const a of Object.keys(usuario.atributos)) usuario.atributos[a] = Math.max(usuario.atributos[a], nivel);
  economia.saldo = 5e6;
  const juego = crearJuego({ partida });
  const ver = async (pantalla) => (await juego.enviar({ tipo: 'ver', pantalla })).datos;
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  for (let s = 1; s < semana; s++) {
    await juego.enviar({ tipo: 'elegirPlanTactico', plan: plan[s % plan.length] });
    if (s === pasaEn) await juego.enviar({ tipo: 'accion', id: 'pasarAFetemba', parametros: { sigueEnTmt } });
    const { torneos } = await ver('inscripciones');
    const elegidos = torneos.filter((t) => juega(t, s));
    for (const t of [...elegidos.filter((x) => x.tipo !== 'tmt'), ...elegidos.filter((x) => x.tipo === 'tmt').slice(0, 1)]) {
      await juego.enviar({ tipo: 'inscribir', clave: t.clave, inscripto: true, ...(t.categorias.length && t.tipo !== 'tmt' ? { categorias: t.categorias.slice(0, 2).map((c) => c.clave) } : {}) });
    }
    let r = await juego.enviar({ tipo: 'continuar' });
    while (r.estado.estado === 'frenoPendiente') r = await juego.enviar({ tipo: 'responderTodos' });
  }
  await antes({ juego, ver, partida });
  economia.saldo = saldo;
  return partida;
}

const guardar = async (nombre, partida) => {
  writeFileSync(new URL(`./partidas/${nombre}.gz`, import.meta.url), Buffer.from(await new Response(await comprimir(empaquetar(partida))).arrayBuffer()));
  console.log(nombre, `semana ${partida.mundo.semana}`);
};

const invitar = async ({ juego, ver }) => {
  const { candidatos } = await ver('parejaDeDobles');
  console.log('candidatos', candidatos.length);
  for (const c of candidatos) {
    const r = await juego.enviar({ tipo: 'invitarPareja', id: c.id });
    if (r.ok && r.respuesta.acepto) { console.log('acepta la pareja'); return; }
  }
};

await guardar('temporada', await jugarHasta(18, { nivel: 62, sigueEnTmt: 'si', saldo: 640000 }));
{ const lesionado = await jugarHasta(18, { nivel: 62, sigueEnTmt: 'si', saldo: 640000 }); lesionado.usuario.estado.lesion = { zona: 'codo', gravedad: 'media', semanasRestantes: 4, recaida: false }; await guardar('equipo-sin-vos', lesionado); }
await guardar('afuera', await jugarHasta(9, { nivel: 62, saldo: 820000 }));
await guardar('libre', await jugarHasta(8, { nivel: 60, saldo: 150000 }));
await guardar('dobles', await jugarHasta(19, { nivel: 82, saldo: 900000, juega: (t) => t.tipo === 'superSerieTC' || t.tipo === 'tmt', antes: invitar }));
