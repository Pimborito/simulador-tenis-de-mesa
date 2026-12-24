// Las vidas guardadas: tres lugares, uno por carnet de la mesa. Cada vida se guarda siempre en el suyo.
import { crearServicio } from '../servicio.js';

export const LUGARES = [1, 2, 3];
const ranura = (lugar) => `manual${lugar}`;
const APUNTES = 'una-vida-de-mesa:apuntes:'; // lo que cada vida elige en las pantallas y al motor no le importa
const DIFICULTAD = 'una-vida-de-mesa:dificultad';

/** @param {URL} trabajador el del juego */
export function crearVidas(trabajador) {
  const servicio = crearServicio(trabajador); const { enviar } = servicio;
  let abierta = null; // el lugar de la vida que el motor tiene abierta: volver a entrar no la lee de nuevo

  /** La dificultad vale para todas las vidas y el motor no la guarda: queda en el navegador y se la decimos cada vez que se abre. */
  async function ajustar(dificultad = leerDificultad()) {
    const { ajustes } = await enviar('ajustes', { partidosEnVivo: 'ninguno', ...(dificultad && { dificultad }) });
    try { localStorage.setItem(DIFICULTAD, ajustes.dificultad); } catch { /* sin lugar donde guardarla, vale hasta cerrar */ }
    return ajustes;
  }

  return {
    servicio, ajustar,
    async iniciar() { await servicio.iniciar(); await ajustar().catch(() => ajustar('normal')); },
    /** Lo que hay en cada lugar: la vida (con `lugar` y, la que se guardó última, `ultima`) o `null`. */
    async listar() {
      const { ranuras } = await enviar('guardados');
      const vidas = LUGARES.map((lugar) => { const v = ranuras.find((r) => r.ranura === ranura(lugar)); return v ? { ...v, lugar } : null; });
      const ultima = vidas.filter(Boolean).sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0]; if (ultima) ultima.ultima = true;
      return vidas;
    },
    async lugarLibre() { return LUGARES[(await this.listar()).indexOf(null)] ?? null; },
    /** Empieza una vida y la guarda en su lugar. */
    async empezar(lugar, datos) { abierta = null; borrarApuntes(lugar); await enviar('nuevaPartida', datos); await this.guardar(lugar); },
    async abrir(lugar) {
      if (abierta === lugar) return enviar('estado');
      if (!(await this.listar())[lugar - 1]) throw new Error('No hay ninguna vida guardada en ese lugar de la mesa.');
      abierta = null; const respuesta = await enviar('cargar', { ranura: ranura(lugar) }); abierta = lugar; return respuesta;
    },
    async guardar(lugar) { const respuesta = await enviar('guardar', { ranura: ranura(lugar) }); abierta = lugar; return respuesta; },
    async borrar(lugar) { if (abierta === lugar) abierta = null; borrarApuntes(lugar); await enviar('borrarGuardado', { ranura: ranura(lugar) }); },
    /** Lo que la vida de un lugar dejó elegido en las pantallas. Queda en este navegador y no viaja en la copia. */
    apuntes(lugar) { try { return JSON.parse(localStorage.getItem(APUNTES + lugar)) ?? {}; } catch { return {}; } },
    apuntar(lugar, cambios) { try { localStorage.setItem(APUNTES + lugar, JSON.stringify({ ...this.apuntes(lugar), ...cambios })); } catch { /* sin lugar donde guardarlo, vale hasta cerrar */ } },
    /** La copia de seguridad de una vida, como archivo. */
    async copiar(lugar) {
      await this.abrir(lugar); const { base64, resumen } = await enviar('exportar');
      return { archivo: new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: 'application/octet-stream' }), nombre: nombreDeArchivo(resumen) };
    },
    /** Trae una copia al primer lugar libre. */
    async traer(archivo) {
      const lugar = await this.lugarLibre(); if (!lugar) throw new Error('Los tres lugares están ocupados: borrá una vida para traer otra.');
      const bytes = new Uint8Array(await archivo.arrayBuffer()); let texto = ''; for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      abierta = null; try { await enviar('importar', { base64: btoa(texto) }); } catch { throw new Error('Ese archivo no es una copia de una vida, está dañado o es de una versión más nueva del juego.'); }
      await this.guardar(lugar); return lugar;
    },
  };
}

function borrarApuntes(lugar) { try { localStorage.removeItem(APUNTES + lugar); } catch { /* no había nada guardado */ } }
function leerDificultad() { try { return localStorage.getItem(DIFICULTAD); } catch { return null; } }
const nombreDeArchivo = ({ nombre, anio, semana }) => `${nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${anio}-semana-${semana}.vida`;

/** Cómo se nombra la etapa de una vida. */
export const etapaDe = ({ etapa, sexo }) => ({ jugador: ['Jugador', 'Jugadora'], entrenador: ['Entrenador', 'Entrenadora'], retirado: ['Retirado', 'Retirada'] })[etapa][sexo === 'f' ? 1 : 0];
