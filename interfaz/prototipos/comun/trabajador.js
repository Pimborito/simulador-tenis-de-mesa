// El trabajador de prueba de un prototipo: la misma puerta de la API, más lo que es solo de la prueba.
//  - `caso` { clave } abre una de las partidas de los casos del prototipo.
//  - `jugarSemana` cierra la semana y contesta los frenos con su valor por defecto: en el juego eso lo hace la habitación.

import { crearJuego } from '../../../api/juego.js';
import { crearPartida } from '../../../engine/carrera/partida.js';
import { desempaquetar } from '../../../guardado/formato.js';
import { descomprimir } from '../../../guardado/compresion.js';

/**
 * @param {object} op
 * @param {Array<{ clave: string, archivo?: string, crear?: () => object, saldo?: number, preparar?: (partida: object) => void, mensajes?: Array<object> }>} op.casos sin `archivo` ni `crear`, es una carrera nueva; `preparar` acomoda la partida antes de abrirla; `mensajes` se mandan al abrirlo
 * @param {object} op.nuevo con qué se crea la carrera nueva
 * @param {URL} op.partidas la carpeta de las partidas ya jugadas
 * @param {Record<string, (partida: object, mensaje: object) => object>} [op.propios] mensajes que solo entiende este prototipo
 * @param {(mensaje: object, respuesta: object, partida: object) => object} [op.alContestar] para probar con lo que se le pidió al motor y todavía no manda
 */
export function atender({ casos, nuevo, partidas, propios = {}, alContestar = (_, respuesta) => respuesta }) {
  let partida = null;
  let juego = crearJuego();

  async function leerPartida(archivo) {
    const respuesta = await fetch(new URL(`${archivo}.gz`, partidas));
    if (!respuesta.ok) throw new Error('No se pudo bajar la partida de prueba');
    return desempaquetar(await descomprimir(new Uint8Array(await respuesta.arrayBuffer())));
  }

  async function abrirCaso({ clave }) {
    const caso = casos.find((c) => c.clave === clave);
    if (!caso) return { ok: false, motivo: `No existe el caso "${clave}"` };
    partida = caso.archivo ? await leerPartida(caso.archivo) : caso.crear?.() ?? crearPartida(nuevo);
    if (caso.saldo !== undefined) partida.economia.saldo = caso.saldo;
    caso.preparar?.(partida);
    juego = crearJuego({ partida });
    let respuesta = await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
    for (const mensaje of caso.mensajes ?? []) respuesta = await (mensaje.tipo === 'jugarSemana' ? jugarSemana() : juego.enviar(mensaje));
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

  const deLaPrueba = { caso: abrirCaso, jugarSemana, ...Object.fromEntries(Object.entries(propios).map(([tipo, f]) => [tipo, (mensaje) => f(partida, mensaje, juego)])) };
  globalThis.onmessage = async ({ data: { id, mensaje } }) => {
    let respuesta;
    try { respuesta = await (deLaPrueba[mensaje.tipo]?.(mensaje) ?? juego.enviar(mensaje)); respuesta = alContestar(mensaje, respuesta, partida); } catch (error) { respuesta = { ok: false, motivo: error.message }; }
    globalThis.postMessage({ id, respuesta });
  };
}
