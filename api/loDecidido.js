// Lo que el usuario ya decidió para la semana cuando hace una acción de la carrera (v0.145.0): sigue en pie, y se pierde solo lo que esa acción vuelve imposible.
//
// Cada cosa decidida se vuelve a pedir, en orden, con la misma función que la aceptó (api/jugador.js y api/entrenador.js), sobre una copia: lo que ahora se rechaza es lo que
// se pierde, con el motivo que da esa función. Se mira antes y después de la acción, así no se le echa la culpa de lo que ya no iba. Una decisión nueva que una acción pueda
// volver imposible se suma en `cosasDelJugador` o `cosasDelEntrenador`.

import { INSCRIPCIONES } from '../data/inscripciones.js';
import { alumnosDelEntrenador } from '../engine/entrenador/profeDelUsuario.js';
import { profeDelConsejo } from '../engine/carrera/consejos.js';
import { quitarEstudio } from '../engine/carrera/escuela.js';
import { motivoPorQuienEs, nombrarTorneo, sinTorneosPropios } from '../engine/carrera/inscripciones.js';
import { plantillaDeArranque, esLaMismaActividad } from '../engine/carrera/planDelProfe.js';
import { anotadosAfuera, proximosTorneosDeAfuera } from '../engine/carrera/torneosDeAfuera.js';
import { ajustarPlantilla } from '../engine/carrera/vida.js';
import { turnosDelUsuario } from '../engine/club/turnos.js';
import { estaEnMirandela } from '../engine/internacional/mirandela.js';
import * as entrenador from './entrenador.js';
import * as jugador from './jugador.js';
import { nombreDeLaActividad, nombreDelEjercicio } from './vistas/comun.js';
import { vistaDeInscripciones, franjaEscrita } from './vistas/jugador.js';
import { vistaDePresencia } from './vistas/presencia.js';

const OBLIGACIONES = ['escuela', 'facultad', 'trabajo'];
const sin = (objeto, claves) => Object.fromEntries(Object.entries(objeto).filter(([clave]) => !claves.includes(clave)));
const sinUno = (lista, uno) => lista.filter((x) => x !== uno);

// --- Lo del jugador --------------------------------------------------------------------------------------------------------

/** Una inscripción, pedida otra vez como si la hiciera ahora. */
function anotarseDeNuevo(partida, d, tipo, valor) {
  const torneo = vistaDeInscripciones(partida, d).torneos.find((t) => t.tipo === tipo && (tipo === 'tmt' ? t.torneoId === valor.torneoId : !valor.sede || t.sede?.clave === valor.sede));
  if (!torneo) return { ok: false, motivo: motivoPorQuienEs(partida, tipo) ?? INSCRIPCIONES.motivos.yaNoLoJuega };
  const { categorias, divisiones, superior, dobles } = valor;
  return jugador.inscribirse(partida, d, { clave: torneo.clave, categorias: divisiones ?? categorias, subirDeDivision: superior, dobles });
}

/** Lo que decidió el jugador, sin las franjas: `{ base, cosas }`. `base` es lo que ninguna acción cambia. */
function cosasDelJugador(partida, decisiones) {
  const { prestamo, campamento, inscripciones = {}, faltaAlEquipo, juegaLesionado, pideElDobles, pedido, estudio = [] } = decisiones;
  const queQuedan = sinTorneosPropios(inscripciones);
  const propias = Object.entries(inscripciones).filter(([tipo, valor]) => valor && tipo !== 'internacional' && !queQuedan[tipo]);
  const deAfuera = anotadosAfuera(decisiones);
  const nombres = new Map(deAfuera.length ? proximosTorneosDeAfuera(partida, decisiones).map(({ torneo }) => [torneo.id, torneo.nombre]) : []);
  const profe = profeDelConsejo(partida)?.id;
  const desanotar = (tipo) => (d) => { d.inscripciones = sin(d.inscripciones, [tipo]); };
  return {
    base: { ...sin(decisiones, ['prestamo', 'campamento', 'faltaAlEquipo', 'juegaLesionado', 'pideElDobles', 'pedido', 'estudio']), inscripciones: queQuedan },
    cosas: [
      prestamo && { clave: 'prestamo', texto: 'El préstamo', poner: (d) => jugador.pedirPrestamoDeLaSemana(partida, d, prestamo), sacar: (d) => { delete d.prestamo; } },
      campamento && { clave: 'campamento', texto: 'El campamento', poner: (d) => jugador.elegirCampamento(partida, d, { tipo: campamento }), sacar: (d) => { delete d.campamento; } },
      ...propias.map(([tipo, valor]) => ({
        clave: `inscripcion:${tipo}`, texto: `La inscripción ${`a ${nombrarTorneo(tipo, valor, partida.mundo.semana)}`.replace(/^a el /, 'al ')}`, poner: (d) => anotarseDeNuevo(partida, d, tipo, valor), sacar: desanotar(tipo),
      })),
      ...deAfuera.map((id) => ({
        clave: `afuera:${id}`, texto: `La inscripción a ${nombres.get(id) ?? 'un torneo de afuera'}`, poner: (d) => jugador.anotarseAfuera(partida, d, { id }),
        sacar: (d) => { d.inscripciones = { ...d.inscripciones, internacional: { ...d.inscripciones.internacional, torneos: sinUno(anotadosAfuera(d), id) } }; },
      })),
      faltaAlEquipo && { clave: 'faltaAlEquipo', texto: 'El aviso de que faltabas con tu equipo', poner: (d) => jugador.faltarAlEquipo(partida, d, {}), sacar: (d) => { delete d.faltaAlEquipo; } },
      juegaLesionado && { clave: 'juegaLesionado', texto: 'Jugar con tu equipo aunque tengas una lesión', poner: (d) => jugador.jugarLesionado(partida, d, {}), sacar: (d) => { delete d.juegaLesionado; } },
      pideElDobles && { clave: 'pideElDobles', texto: 'El pedido de jugar el dobles con tu equipo', poner: (d) => jugador.pedirElDobles(partida, d, {}), sacar: (d) => { delete d.pideElDobles; } },
      pedido && {
        clave: 'pedido', texto: `El pedido al profe (${nombreDelEjercicio(pedido)})`, sacar: (d) => { delete d.pedido; },
        poner: (d) => (profeDelConsejo(partida)?.id === profe ? jugador.pedirEjercicio(partida, d, { ejercicio: pedido }) : { ok: false, motivo: 'Se lo habías pedido a tu profe anterior' }),
      },
      ...estudio.map((lugar) => ({
        clave: `estudio:${lugar.dia}:${lugar.franja}`, texto: `Estudiar el ${franjaEscrita(lugar).texto}`, poner: (d) => jugador.ponerEnFranja(partida, d, { ...lugar, actividad: { tipo: 'estudiar' } }),
        sacar: (d) => { quitarEstudio(d, lugar); },
      })),
    ],
  };
}

/** Por qué no puede seguir lo que había puesto en una franja, según lo que queda en su lugar. */
function motivoDeLaFranja(antes, ahora) {
  if (OBLIGACIONES.includes(ahora.tipo)) return `Ahora ahí va: ${nombreDeLaActividad(ahora).toLowerCase()}`;
  if (antes.tipo === 'club') return 'Tu club no entrena en ese turno: queda entrenar por tu cuenta';
  return antes.tipo === 'clase' ? 'Ya no tenés clases con ese profe' : 'Ya no se puede poner ahí';
}

/** Las franjas de la semana que armó que no pueden seguir como están: `Map` de `dia:franja` a lo que queda en su lugar. En Mirandela las arma el centro. */
function franjasQueNoVan(partida, { plantilla }) {
  if (!plantilla || estaEnMirandela(partida.mundo, partida.usuario)) return new Map();
  const { plantilla: ajustada, ajustes } = ajustarPlantilla(partida, plantilla, new Set(partida.profesDeClases), turnosDelUsuario(partida.mundo, partida.usuario));
  return new Map(ajustes.map(({ dia, franja }) => [`${dia}:${franja}`, ajustada[dia][franja]]));
}

/** Cambia las franjas que la acción volvió imposibles. Devuelve las que él había cambiado: las otras son las de todas sus semanas y se acomodan solas. */
function acomodarLasFranjas(partida, decisiones, { yaNoIban, deSiempre }) {
  const perdidas = [];
  for (const [lugar, ahora] of franjasQueNoVan(partida, decisiones)) {
    if (yaNoIban.has(lugar)) continue;
    const [dia, franja] = lugar.split(':'); const antes = decisiones.plantilla[dia]?.[franja] ?? { tipo: 'libre' };
    decisiones.plantilla[dia][franja] = ahora;
    const laPusoEl = !esLaMismaActividad(antes, deSiempre?.[dia]?.[franja]);
    if (laPusoEl && antes.tipo !== 'libre' && !OBLIGACIONES.includes(antes.tipo)) perdidas.push({ clave: `franja:${lugar}`, texto: `${nombreDeLaActividad(antes)}, el ${franjaEscrita({ dia, franja }).texto}`, motivo: motivoDeLaFranja(antes, ahora) });
  }
  return perdidas;
}

// --- Lo del entrenador ----------------------------------------------------------------------------------------------------

const DE_CADA_ALUMNO = { charlas: 'La charla con', psicologo: 'El psicólogo de', kinesiologia: 'La kinesiología de', videos: 'El video de', aceptarPedidos: 'Aceptar el pedido de' };

/** Lo que decidió el entrenador que depende de sus alumnos, de su tiempo o de su plata: `{ base, cosas }`. */
function cosasDelEntrenador(partida, decisiones) {
  const lista = (clave) => (Array.isArray(decisiones[clave]) ? decisiones[clave] : []);
  const nombres = new Map(alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => [a.id, a.nombre])); const nombre = (id) => nombres.get(id) ?? 'un alumno';
  const eventos = new Map(lista('presencia').length ? vistaDePresencia(partida, decisiones).competencias.map((c) => [c.clave, c.nombre]) : []);
  /** Algo de un alumno, que se pierde también si dejó de ser suyo. */
  const de = (id, cosa) => ({ ...cosa, poner: (d) => (alumnosDelEntrenador(partida.mundo, partida.entrenador).some((a) => a.id === id) ? cosa.poner(d) : { ok: false, motivo: 'Ya no es alumno tuyo' }) });
  const conTiempo = (r) => (r.ok ? r : { ok: false, motivo: 'No te queda tiempo esta semana' }); // con el mismo alumno, es lo único que puede faltar
  const { planes = {}, plan, giras = [], beca, vacaciones, pasantia } = decisiones;
  return {
    base: { ...sin(decisiones, ['vacaciones', 'pasantia']), ...entrenador.decisionesVacias(), planGeneral: decisiones.planGeneral ?? null },
    cosas: [
      pasantia && { clave: 'pasantia', texto: 'La pasantía', poner: (d) => entrenador.irDePasantia(partida, d, { temas: pasantia }), sacar: (d) => { delete d.pasantia; } },
      vacaciones && { clave: 'vacaciones', texto: 'Las vacaciones', poner: (d) => entrenador.irDeVacaciones(partida, d, {}), sacar: (d) => { delete d.vacaciones; } },
      ...lista('presencia').map((clave) => ({ clave: `presencia:${clave}`, texto: `Ir a ${eventos.get(clave) ?? 'una competencia'}`, poner: (d) => entrenador.alternarPresencia(partida, d, { clave }), sacar: (d) => { d.presencia = sinUno(d.presencia, clave); } })),
      ...Object.entries(DE_CADA_ALUMNO).flatMap(([clave, texto]) => lista(clave).map((id) => de(id, {
        clave: `${clave}:${id}`, texto: `${texto} ${nombre(id)}`, poner: (d) => conTiempo(entrenador.alternar(partida, d, { clave, id })), sacar: (d) => { d[clave] = sinUno(d[clave], id); },
      }))),
      ...Object.keys(planes).map((id) => de(id, { clave: `planes:${id}`, texto: `El plan de partido de ${nombre(id)}`, poner: () => ({ ok: true }), sacar: (d) => { d.planes = sin(d.planes, [id]); } })),
      ...Object.keys(plan?.porAlumno ?? {}).map((id) => de(id, { clave: `plan:${id}`, texto: `Las sesiones de ${nombre(id)}`, poner: () => ({ ok: true }), sacar: (d) => { d.plan = { ...d.plan, porAlumno: sin(d.plan.porAlumno, [id]) }; } })),
      ...giras.map((g) => de(g.alumnoId, {
        clave: `gira:${g.alumnoId}:${g.torneoId}`, texto: `El viaje que le pagabas a ${nombre(g.alumnoId)}`, poner: (d) => entrenador.pagarGira(partida, d, g), sacar: (d) => { d.giras = d.giras.filter((x) => x.alumnoId !== g.alumnoId || x.torneoId !== g.torneoId); },
      })),
      beca && de(beca, { clave: 'beca', texto: `La beca de ${nombre(beca)}`, poner: (d) => entrenador.pagarBeca(partida, d, { alumnoId: beca }), sacar: (d) => { d.beca = null; } }),
    ],
  };
}

// --- Las dos etapas -------------------------------------------------------------------------------------------------------

/** Las cosas que hoy no se podrían decidir, pidiéndolas una por una en orden: `Map` de la cosa a su motivo. */
function lasQueNoVan({ base, cosas }) {
  const d = structuredClone(base); const noVan = new Map();
  for (const cosa of cosas) { const r = cosa.poner(d); if (!r.ok) noVan.set(cosa, r.motivo); }
  return noVan;
}

/**
 * Se llama antes de una acción de la carrera; lo que devuelve, después.
 * @returns {() => Array<{ clave: string, texto: string, motivo: string }>} saca de `decisiones` lo que la acción volvió imposible y dice qué fue
 */
export function cuidarLoDecidido(partida, decisiones) {
  const deJugador = partida.etapa === 'jugador';
  const { base, cosas } = (deJugador ? cosasDelJugador : cosasDelEntrenador)(partida, decisiones); const decidido = { base, cosas: cosas.filter(Boolean) };
  const yaNoIban = lasQueNoVan(decidido);
  const semana = deJugador && decisiones.plantilla ? { yaNoIban: franjasQueNoVan(partida, decisiones), deSiempre: structuredClone(plantillaDeArranque(partida)) } : null;
  return () => {
    const seCaen = [...lasQueNoVan(decidido)].filter(([cosa]) => !yaNoIban.has(cosa));
    for (const [cosa] of seCaen) cosa.sacar(decisiones);
    return [...seCaen.map(([{ clave, texto }, motivo]) => ({ clave, texto, motivo })), ...(semana ? acomodarLasFranjas(partida, decisiones, semana) : [])];
  };
}
