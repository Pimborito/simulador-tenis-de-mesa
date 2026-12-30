// El sitio de la Liga de Equipos y la Copa de Clubes: qué se está mirando y lo que dice la API. No sabe cómo se ve.

import { ver, verCon } from '../servicio.js';

const GRUPOS_DE_ENTRADA = 3; // las fechas que se ven en Resultados y en Próximos antes de "Ver más"
const TORNEOS = ['liga', 'copa'];

export const e = {};
/** El sitio recién abierto. `hoy`: la edición de hoy de cada torneo, para lo de su equipo; `vista`: lo que se está mirando; `cual`: cuál de sus equipos;
 * `alumnos`: los de un entrenador, para resaltarlos (`null` si mira el jugador). */
export function empezarEquipos() { Object.assign(e, { seccion: 'inicio', torneo: null, edicion: 'actual', categoria: null, etapa: null, zona: null, abierta: null, arbol: false, gruposALaVista: GRUPOS_DE_ENTRADA, hoy: null, vista: null, cual: null, alumnos: null }); }

const suyo = ({ tusEquipos }) => tusEquipos[0] ?? null;
/** Cuánto falta para la próxima fecha de su equipo en un torneo. */
const loQueFalta = (vista) => suyo(vista)?.proxima?.enSemanas ?? Infinity;

/** Se lee cada vez que se entra: la semana puede haber cambiado. */
export async function leerEquipos() {
  const [liga, copa] = await Promise.all(TORNEOS.map((torneo) => verCon('torneosPorEquipos', { torneo }))); e.hoy = { liga, copa };
  e.torneo ??= loQueFalta(copa) < loQueFalta(liga) ? 'copa' : 'liga'; await leerVista();
}
async function leerVista() {
  const { torneo, edicion, categoria } = e; e.vista = edicion === 'actual' && !categoria ? e.hoy[torneo] : await verCon('torneosPorEquipos', { torneo, edicion, categoria });
  e.categoria = e.vista.categoria; if (!e.vista.etapas.some((x) => x.clave === e.etapa)) e.etapa = laQueSeJuega(e.vista.etapas)?.clave ?? null; acomodarLaZona();
}
/** La etapa en juego o, si no hay, la última que se jugó. */
const laQueSeJuega = (etapas) => etapas.find((x) => x.estado === 'enJuego') ?? etapas.findLast((x) => x.estado === 'jugada') ?? etapas[0];
/** Las zonas y las llaves de una etapa se eligen igual: arranca en la de su equipo. */
export const partesDe = (etapa) => (etapa ? [...etapa.zonas, ...etapa.llaves] : []);
function acomodarLaZona() { const partes = partesDe(etapaElegida()); e.zona = (partes.find((p) => p.esLaTuya) ?? partes[0])?.clave ?? null; e.abierta = null; }
export const etapaElegida = () => e.vista.etapas.find((x) => x.clave === e.etapa) ?? null;

/** Lo que identifica a una serie: en la Copa, las de la primera etapa que cuentan en la segunda llegan dos veces. */
export const claveDe = ({ local, visitante, cuando, ronda }) => [local?.id, visitante?.id, cuando?.semana, ronda].join('|');

/** Primero la de su equipo. */
export const primeroLaSuya = (series) => [...series].sort((a, b) => b.esDelTuyo - a.esDelTuyo);
/** Las series de un torneo juntas por fecha: `[{ texto, cuando, series: [{ ...serie, donde }] }]`, primero la de su equipo. `jugada`: las que ya se jugaron, de la última a la primera, o las que vienen. */
export function porFecha({ etapas }, jugada) {
  const fechas = new Map(); const vistas = new Set();
  const sumar = (serie, texto, donde) => {
    const clave = claveDe(serie); if (serie.jugada !== jugada || vistas.has(clave)) return; vistas.add(clave);
    const semana = serie.cuando?.semana ?? 0; if (!fechas.has(semana)) fechas.set(semana, { texto, cuando: serie.cuando, series: [] }); fechas.get(semana).series.push({ ...serie, donde });
  };
  for (const { texto, zonas, llaves } of etapas) {
    for (const z of zonas) for (const f of z.fechas) for (const s of f.series) sumar(s, f.texto, z.texto);
    for (const l of llaves) for (const c of l.cruces) sumar(c, texto, [c.ronda, l.texto].filter(Boolean).join(', '));
  }
  return [...fechas].sort(([a], [b]) => (jugada ? b - a : a - b)).map(([, f]) => ({ ...f, series: primeroLaSuya(f.series) }));
}

/** Lo que hace cada botón del sitio. Devuelve si hay que volver arriba. */
export async function actuarEnEquipos(que) {
  const [accion, dato, otro] = que.split(':'); const antes = e.seccion;
  const acciones = {
    async seccion() { e.seccion = dato; e.gruposALaVista = GRUPOS_DE_ENTRADA; e.abierta = null; e.arbol = false; if (dato !== 'competencias' && e.edicion !== 'actual') { e.edicion = 'actual'; e.categoria = null; await leerVista(); } return true; },
    async torneo() { Object.assign(e, { torneo: dato, edicion: 'actual', categoria: null, etapa: null, gruposALaVista: GRUPOS_DE_ENTRADA }); await leerVista(); return false; },
    async competencia() { Object.assign(e, { torneo: dato, edicion: otro, categoria: null, etapa: null }); await leerVista(); return false; },
    async categoria() { Object.assign(e, { categoria: dato, etapa: null, gruposALaVista: GRUPOS_DE_ENTRADA }); await leerVista(); return false; },
    etapa() { e.etapa = dato; e.arbol = false; acomodarLaZona(); return true; },
    elEquipo() { e.cual = dato; e.abierta = null; return false; },
    zona() { e.zona = dato; e.abierta = null; return false; },
    serie() { const clave = que.slice('serie:'.length); e.abierta = e.abierta === clave ? null : clave; return false; },
    arbol() { e.arbol = !e.arbol; return false; },
    mas() { e.gruposALaVista = Infinity; return false; },
    /** Directo a la zona de su equipo. */
    async suZona() { Object.assign(e, { seccion: 'competencias', torneo: dato, edicion: 'actual', categoria: otro || null, etapa: null, arbol: false }); await leerVista(); return true; },
  };
  return (await acciones[accion]()) || e.seccion !== antes;
}
