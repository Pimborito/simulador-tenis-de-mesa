// Guardar y cargar por la API (v0.49): los mensajes de guardado usan guardado/guardado.js y devuelven JSON. Como comprimir es
// asíncrono, estos mensajes devuelven una promesa: la interfaz hace `await juego.enviar(...)` (con los demás mensajes también se puede).
// Las copias de seguridad salen como texto base64 para que viajen en JSON.

import { resumenDe } from '../guardado/formato.js';
import { RANURA_DE_PRUEBA } from '../guardado/guardado.js';

const aBase64 = (bytes) => {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let texto = '';
  for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(texto);
};
const deBase64 = (texto) => (typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(texto, 'base64')) : Uint8Array.from(atob(texto), (c) => c.charCodeAt(0)));

/** Lo que se ve de cada ranura sin abrirla. */
const ranuraEscrita = (ranura, cabecera) => ({ ranura, sexo: null, mano: null, aspecto: null, club: null, hastaDonde: null, ...(cabecera.resumen ?? {}), fecha: cabecera.fecha ?? null });

/**
 * Los mensajes de guardado de un juego.
 * @param {object} guardado lo que devuelve crearGuardado() de guardado/guardado.js
 * @param {object} sesion la sesión del juego (partida y colas)
 * @param {object} gancho `{ alCargar(partida), puedeGuardar(), conSesion(partida) }`: qué hace el juego al cargar una partida, si hoy se puede guardar y la partida con el bloque de sesión que se guarda con ella (`sesionGuardada`)
 */
export function mensajesDeGuardado(guardado, sesion, gancho) {
  const sin = () => { throw new Error('Este juego no tiene dónde guardar (se creó sin guardado)'); };
  const exigirPartida = () => { if (!sesion.partida) throw new Error('No hay una partida para guardar'); };
  return {
    // La vida de prueba va aparte (v0.151.0): quien muestra las vidas guardadas no la ve entre las otras.
    guardados: async () => {
      const todas = Object.entries(await (guardado ?? sin()).listar()).map(([r, c]) => ranuraEscrita(r, c));
      return { ok: true, ranuras: todas.filter((r) => r.ranura !== RANURA_DE_PRUEBA), prueba: todas.find((r) => r.ranura === RANURA_DE_PRUEBA) ?? null };
    },
    guardar: async (m) => {
      exigirPartida();
      const motivo = gancho.puedeGuardar();
      if (motivo) return { ok: false, motivo };
      const ranura = m.ranura ?? (sesion.partida.dePrueba ? RANURA_DE_PRUEBA : 'manual1');
      const { bytes } = await (guardado ?? sin()).guardarEn(ranura, gancho.conSesion(sesion.partida));
      return { ok: true, ranura, bytes };
    },
    cargar: async (m) => {
      const partida = await (guardado ?? sin()).cargar(m.ranura);
      gancho.alCargar(partida);
      return { ok: true, ranura: m.ranura };
    },
    cargarUltima: async () => {
      const r = await (guardado ?? sin()).cargarUltima();
      if (!r) return { ok: false, motivo: 'No hay partidas guardadas' };
      gancho.alCargar(r.partida);
      return { ok: true, ranura: r.ranura };
    },
    borrarGuardado: async (m) => { await (guardado ?? sin()).borrar(m.ranura); return { ok: true }; },
    exportar: async () => {
      exigirPartida();
      const motivo = gancho.puedeGuardar();
      if (motivo) return { ok: false, motivo };
      return { ok: true, base64: aBase64(await (guardado ?? sin()).exportar(gancho.conSesion(sesion.partida))), resumen: resumenDe(sesion.partida) };
    },
    importar: async (m) => {
      const partida = await (guardado ?? sin()).importar(deBase64(m.base64));
      if (m.dePrueba) partida.dePrueba = true;
      gancho.alCargar(partida);
      return { ok: true };
    },
  };
}

/** Guarda en la ranura de autoguardado que toca (no hace nada sin guardado). */
export const autoguardar = (guardado, partida) => guardado?.autoguardar(partida);
