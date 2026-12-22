// El trabajador de la prueba: la misma puerta de la API, más el mensaje `caso` { clave, intervencion?, dificultad? }, que abre un partido y lo
// adelanta hasta el momento del caso. Devuelve además `anteriores`: los puntos ya jugados de ese partido.

import { crearJuego } from '../../../../api/juego.js';
import { CASOS } from './casos.js';

const SEMANAS = 12;
let juego = crearJuego();

function abrirCaso({ clave, intervencion, dificultad }) {
  const caso = CASOS.find((c) => c.clave === clave);
  if (!caso) return { ok: false, motivo: `No existe el caso "${clave}"` };
  juego = crearJuego();
  juego.enviar({ tipo: 'nuevaPartida', semilla: caso.semilla, zona: 'berazategui', estilo: 'atacante', arranque: 'deAdolescente', nombre: 'Nico', familia: 'pudiente', sexo: 'm' });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', intervencion: intervencion ?? caso.intervencion ?? 'clave', dificultad: dificultad ?? 'normal' });
  let anteriores = [];
  let numero = 0;
  let turno = 0;
  for (let semana = 0; semana < SEMANAS; semana++) {
    const tmt = juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.torneos.find((t) => t.tipo === 'tmt');
    if (tmt) juego.enviar({ tipo: 'inscribir', clave: tmt.clave, categorias: [] });
    let r = juego.enviar({ tipo: 'continuar' });
    while (r.estado.estado === 'frenoPendiente') {
      const { freno } = r.estado;
      if (freno.tipo !== 'partidoEnVivo') { r = juego.enviar({ tipo: 'responder', freno: freno.id, clave: 'porDefecto' }); continue; }
      const { partido, decision } = freno.datos;
      if (partido.numero !== numero) { numero = partido.numero; anteriores = []; }
      anteriores.push(...partido.puntosNuevos);
      if (caso.hasta(decision)) return { ...r, anteriores };
      const opciones = freno.opciones.filter((o) => o.clave !== 'simular' && o.condicion !== 'mala');
      turno += 1;
      r = juego.enviar({ tipo: 'responder', freno: freno.id, clave: opciones[(turno * 7) % opciones.length].clave });
    }
    numero = 0; // los partidos se numeran de nuevo cada semana
  }
  return { ok: false, motivo: 'Con esos ajustes no se llega a ese momento. Probá con otro.' };
}

globalThis.onmessage = async ({ data: { id, mensaje } }) => {
  let respuesta;
  try { respuesta = await (mensaje.tipo === 'caso' ? abrirCaso(mensaje) : juego.enviar(mensaje)); } catch (error) { respuesta = { ok: false, motivo: error.message }; }
  globalThis.postMessage({ id, respuesta });
};
