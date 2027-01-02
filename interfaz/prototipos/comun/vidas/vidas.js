// Las vidas guardadas: tres lugares, uno por carnet de la mesa. Cada vida se guarda siempre en el suyo y solo cuando lo pide el jugador (o cada tanto, si lo eligió en Ajustes).
// Aparte va la copia de rescate, por si se cierra el juego con algo sin guardar: nunca pisa lo guardado y se borra al guardar o al salir sin guardar.
import { ajustesDePartidos, leerPartidos } from '../partidos/preferencia.js';
import { crearServicio } from '../servicio.js';

export const LUGARES = [1, 2, 3];
export const DE_PRUEBA = 4; // aparte de la mesa: la del panel de pruebas (`comun/situaciones/`). El motor le da su propia ranura y se guarda sola, así que no lleva copia de rescate
const ranura = (lugar) => (lugar === DE_PRUEBA ? 'prueba' : `manual${lugar}`); const deRescate = (lugar) => (lugar === DE_PRUEBA ? ranura(lugar) : `rescate${lugar}`);
const APUNTES = 'una-vida-de-mesa:apuntes:'; // lo que cada vida elige en las pantallas y al motor no le importa
const DIFICULTAD = 'una-vida-de-mesa:dificultad'; const AUTOMATICO = 'una-vida-de-mesa:guardado-automatico';
/** Cada cuánto se guarda solo. `toca`: con cuándo se guardó la última vez y cuándo es ahora, `{ anio, semana }`. */
const SEMANAS_DEL_ANIO = 52; const semanasEntre = (a, b) => (b.anio - a.anio) * SEMANAS_DEL_ANIO + b.semana - a.semana;
const AUTOMATICOS = { nunca: { texto: 'Nunca', toca: () => false }, anio: { texto: 'Cada año', toca: (antes, hoy) => hoy.anio > antes.anio }, mes: { texto: 'Cada mes', toca: (antes, hoy) => semanasEntre(antes, hoy) >= 4 } };

/** @param {URL} trabajador el del juego */
export function crearVidas(trabajador) {
  const servicio = crearServicio(trabajador); const { enviar } = servicio;
  let abierta = null; // el lugar de la vida que el motor tiene abierta: volver a entrar no la lee de nuevo
  let sinGuardar = false; let sinRescatar = false; let rescatando = Promise.resolve(); // si cambió algo desde que se guardó y desde la última copia de rescate
  let porEstrenar = false; // recién empezada sobre una terminada: todavía no reemplazó lo guardado

  /** La dificultad vale para todas las vidas y el motor no la guarda: queda en el navegador y se la decimos cada vez que se abre. */
  async function ajustar(dificultad = leerDificultad()) {
    let { ajustes } = await enviar('ajustes', { autoguardar: false });
    if (dificultad && dificultad !== ajustes.dificultad) ({ ajustes } = await enviar('ajustes', { dificultad })); // solo si cambia: con un partido a medias no se puede
    try { localStorage.setItem(DIFICULTAD, ajustes.dificultad); } catch { /* sin lugar donde guardarla, vale hasta cerrar */ }
    return ajustes;
  }
  /** Fuera de una semana de jugador no hay partidos en pantalla (el entrenador tendría que contestar desde el banco, y esa pantalla no está). */
  const sinPartidos = () => enviar('ajustes', { partidosEnVivo: 'ninguno' });

  /** Lo guardado en cada lugar que se pide: la vida o `null`. */
  async function guardadas(lugares) {
    const { ranuras, prueba } = await enviar('guardados'); const en = (cual) => [...ranuras, prueba].find((r) => r?.ranura === cual);
    return lugares.map((lugar) => { const v = en(ranura(lugar)); const copia = v && en(deRescate(lugar)); return v ? { ...v, lugar, rescate: copia && copia.fecha > v.fecha ? copia : null } : null; });
  }
  /** Abre una copia y la guarda en un lugar. */
  async function traerA(lugar, base64) { await rescatar(); abierta = null; const { estado } = await enviar('importar', { base64, dePrueba: lugar === DE_PRUEBA }); if (estado.freno?.tipo !== 'partidoEnVivo') await sinPartidos(); await guardar(lugar); }
  async function guardar(lugar = abierta) { const respuesta = await enviar('guardar', { ranura: ranura(lugar) }); abierta = lugar; sinGuardar = sinRescatar = porEstrenar = false; await borrarRescate(lugar); return respuesta; }
  function rescatar() { if (abierta && sinRescatar) { sinRescatar = false; const lugar = abierta; rescatando = rescatando.then(() => enviar('guardar', { ranura: deRescate(lugar) })).catch(() => { sinRescatar = true; }); } return rescatando; }

  async function borrarRescate(lugar) { await rescatando; if (lugar !== DE_PRUEBA) await enviar('borrarGuardado', { ranura: deRescate(lugar) }); }

  return {
    servicio, ajustar,
    async iniciar() { await servicio.iniciar(); await sinPartidos(); await ajustar().catch(() => ajustar('normal')); },
    /** Lo que hay en cada lugar: la vida (con `lugar`, `ultima` la que se guardó última y `rescate` si quedó algo más nuevo sin guardar) o `null`. */
    async listar() {
      const vidas = await guardadas(LUGARES);
      const ultima = vidas.filter(Boolean).sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0]; if (ultima) ultima.ultima = true;
      return vidas;
    },
    async guardada(lugar) { return (await guardadas([lugar]))[0]; },
    async lugarLibre() { return LUGARES[(await this.listar()).indexOf(null)] ?? null; },
    /** Empieza una vida y la guarda en su lugar. Si arranca preguntando el tipo de entrenador no se puede guardar todavía: queda abierta y se guarda al elegirlo. */
    async empezar(lugar, datos) {
      await this.rescatar(); abierta = null; borrarApuntes(lugar); await sinPartidos(); const { estado } = await enviar('nuevaPartida', datos);
      if (estado.freno?.tipo === 'tipoDeEntrenador') abierta = lugar; else await this.guardar(lugar);
    },
    /** Otra vida en el mismo mundo y en el mismo lugar de la mesa, sobre una terminada. Si arranca preguntando el tipo de entrenador, se guarda al elegirlo. */
    async renacer(lugar, datos) {
      await this.abrir(lugar); borrarApuntes(lugar); await sinPartidos(); const { estado } = await enviar('accion', { id: 'renacer', parametros: datos });
      if (estado.freno?.tipo === 'tipoDeEntrenador') porEstrenar = true; else await this.guardar(lugar);
    },
    async abrir(lugar) {
      if (abierta === lugar) return enviar('estado');
      if (!await this.guardada(lugar)) throw new Error('No hay ninguna vida guardada en ese lugar de la mesa.');
      await this.rescatar(); abierta = null; sinGuardar = sinRescatar = false; const respuesta = await enviar('cargar', { ranura: ranura(lugar) }); abierta = lugar; if (respuesta.estado.freno?.tipo !== 'partidoEnVivo') await sinPartidos(); return respuesta;
    },
    guardar,
    /** Algo cambió en la vida abierta y todavía no se guardó. */
    cambio() { sinGuardar = sinRescatar = true; },
    get sinGuardar() { return sinGuardar && abierta !== DE_PRUEBA; },
    /** Terminó una semana: se guarda si toca el automático y, si no, queda la copia de rescate. Una vida recién empezada que todavía no está en su lugar se guarda ahora. */
    async pasoLaSemana() {
      this.cambio(); const [guardada, { estado }] = await Promise.all([this.guardada(abierta), enviar('estado')]);
      if (abierta !== DE_PRUEBA && (!guardada || porEstrenar || AUTOMATICOS[this.automatico].toca(guardada, estado.fecha))) await this.guardar(); else await this.rescatar();
    },
    /** Antes de pasar una semana de jugador: se le dice al motor qué partidos se juegan en pantalla y cómo (lo elegido en Ajustes). */
    async prepararPartidos() {
      const { ajustes } = await enviar('ajustes', { autoguardar: false });
      await enviar('ajustes', ajustesDePartidos(leerPartidos(), ajustes.tiposDePartido.map((t) => t.clave)));
    },
    terminarPartidos: sinPartidos,
    /** Deja la copia de rescate si hay algo sin guardar. En medio de una semana no se puede: queda la anterior. */
    rescatar,
    /** Abre la vida desde su copia de rescate: sigue sin guardar hasta que el jugador guarde. */
    async retomar(lugar) { abierta = null; await enviar('cargar', { ranura: deRescate(lugar) }); abierta = Number(lugar); sinGuardar = true; },
    /** Descarta lo que no se guardó. */
    async soltar(lugar = abierta) { if (abierta === lugar) { abierta = null; sinGuardar = sinRescatar = false; } await borrarRescate(lugar); },
    automaticos: Object.entries(AUTOMATICOS).map(([clave, { texto }]) => ({ clave, texto })),
    get automatico() { try { const cual = localStorage.getItem(AUTOMATICO); return cual in AUTOMATICOS ? cual : 'nunca'; } catch { return 'nunca'; } },
    set automatico(cual) { try { localStorage.setItem(AUTOMATICO, cual); } catch { /* sin lugar donde guardarlo, queda en nunca */ } },
    async borrar(lugar) { await this.soltar(lugar); borrarApuntes(lugar); await enviar('borrarGuardado', { ranura: ranura(lugar) }); },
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
      try { await traerA(lugar, enBase64(await archivo.arrayBuffer())); } catch { throw new Error('Ese archivo no es una copia de una vida, está dañado o es de una versión más nueva del juego.'); }
      return lugar;
    },
    /** Empieza la vida de prueba en una de las situaciones que arma el motor. */
    async probarSituacion(cual) { await rescatar(); abierta = null; borrarApuntes(DE_PRUEBA); await sinPartidos(); await enviar('situacion', { cual }); await guardar(DE_PRUEBA); },
    /** Deja una partida ya jugada como la vida de prueba. */
    async probar(bytes) { borrarApuntes(DE_PRUEBA); await traerA(DE_PRUEBA, enBase64(bytes)); },
    /** Deja una copia de una vida de la mesa, como está ahora, como la de prueba. */
    async probarCopia(lugar) { await this.abrir(lugar); const { base64 } = await enviar('exportar'); await traerA(DE_PRUEBA, base64); borrarApuntes(DE_PRUEBA); this.apuntar(DE_PRUEBA, this.apuntes(lugar)); },
  };
}

function enBase64(contenido) { const bytes = new Uint8Array(contenido); let texto = ''; for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(texto); }
function borrarApuntes(lugar) { try { localStorage.removeItem(APUNTES + lugar); } catch { /* no había nada guardado */ } }
function leerDificultad() { try { return localStorage.getItem(DIFICULTAD); } catch { return null; } }
const nombreDeArchivo = ({ nombre, anio, semana }) => `${nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${anio}-semana-${semana}.vida`;

/** Lo que se contesta recién después del resumen de la carrera: qué tipo de entrenador ser (`tipo-01/`) y las cartas de los clubes. */
export const DESPUES_DEL_RESUMEN = ['tipoDeEntrenador', 'sinClub'];

/**
 * La casa de una vida: la pantalla donde se entra y a la que se vuelve. Cambia con la etapa; sin club todavía, es el resumen de la carrera con las propuestas,
 * y un entrenador sin tipo, la pantalla donde lo elige. Terminada la vida, su libro.
 * @param {{ etapa: string, persona: { rol: string, sexo: string }, freno?: { tipo: string } }} estado
 */
export function casaDe({ etapa, persona: { rol }, freno }) {
  if (etapa === 'jugador') return 'habitacion';
  if (etapa === 'entrenador' && freno?.tipo === 'tipoDeEntrenador') return 'tipo';
  if (etapa === 'entrenador') return rol === 'sinClub' ? 'resumen' : 'oficina';
  return 'legado';
}
/** Cómo se nombra la etapa de una vida. */
export const etapaDe = ({ etapa, sexo }) => ({ jugador: ['Jugador', 'Jugadora'], entrenador: ['Entrenador', 'Entrenadora'], retirado: ['Retirado', 'Retirada'] })[etapa][sexo === 'f' ? 1 : 0];
