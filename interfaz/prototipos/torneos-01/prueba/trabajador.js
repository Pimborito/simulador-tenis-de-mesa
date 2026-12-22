// El trabajador de la prueba: la misma puerta de la API, más tres cosas que son solo de la prueba.
//  - `caso` { clave } abre una de las partidas de casos.js.
//  - `jugarSemana` cierra la semana y contesta los frenos con su valor por defecto: en el juego eso lo hace la habitación.
//  - a `inscripciones` le agrega lo que se le pidió a la API y todavía no trae (ver "Pedidos al motor" del registro): el costo de cada torneo y el
//    nombre de la categoría "tc". El costo sale de la misma función con que se cobra.

import { crearJuego } from '../../../../api/juego.js';
import { crearPartida } from '../../../../engine/carrera/partida.js';
import { costoDeInscripcionDelUsuario } from '../../../../engine/economia/costos.js';
import { desempaquetar } from '../../../../guardado/formato.js';
import { descomprimir } from '../../../../guardado/compresion.js';
import { enPesos } from '../datos.js';
import { CASOS, NICO } from './casos.js';

let partida = null;
let juego = crearJuego();

async function leerPartida(archivo) {
  const respuesta = await fetch(new URL(`./partidas/${archivo}.gz`, import.meta.url));
  if (!respuesta.ok) throw new Error('No se pudo bajar la partida de prueba');
  return desempaquetar(await descomprimir(new Uint8Array(await respuesta.arrayBuffer())));
}

async function abrirCaso({ clave }) {
  const caso = CASOS.find((c) => c.clave === clave);
  if (!caso) return { ok: false, motivo: `No existe el caso "${clave}"` };
  partida = caso.archivo ? await leerPartida(caso.archivo) : crearPartida(NICO);
  if (caso.saldo !== undefined) partida.economia.saldo = caso.saldo;
  juego = crearJuego({ partida });
  return juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
}

function conLoPedido(respuesta) {
  if (!respuesta.ok || respuesta.pantalla !== 'inscripciones') return respuesta;
  for (const t of respuesta.datos.torneos) {
    const valor = costoDeInscripcionDelUsuario(partida, t.tipo, t.eleccion);
    t.costo = { valor, texto: valor ? enPesos(valor) : 'Gratis' };
    for (const c of t.categorias) if (c.texto === 'tc') c.texto = 'Todo Competidor';
  }
  return respuesta;
}

async function jugarSemana() {
  const { anio, semana } = partida.mundo;
  let r = await juego.enviar({ tipo: 'continuar' });
  if (!r.ok) return r;
  const avisos = [];
  while (r.estado.estado === 'frenoPendiente') {
    const { tipo, titulo, texto } = r.estado.freno;
    if (!avisos.some((a) => a.texto === texto)) avisos.push({ tipo, titulo, texto });
    r = await juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' });
    if (!r.ok) return r;
  }
  return { ...r, jugada: { anio, semana }, avisos };
}

globalThis.onmessage = async ({ data: { id, mensaje } }) => {
  let respuesta;
  try {
    const propios = { caso: () => abrirCaso(mensaje), jugarSemana };
    respuesta = await (propios[mensaje.tipo]?.() ?? juego.enviar(mensaje));
    respuesta = conLoPedido(respuesta);
  } catch (error) { respuesta = { ok: false, motivo: error.message }; }
  globalThis.postMessage({ id, respuesta });
};
