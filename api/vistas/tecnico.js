// La vista del técnico de la Selección (v0.50.5), del entrenador: sin cargo, qué categorías puede dirigir y qué le falta (curso, prestigio), con la
// oferta de la federación si hay una; con cargo, la aprobación y sus umbrales, el sueldo, las dos ramas de su categoría (quiénes la forman hoy, a quiénes
// podría convocar al selectivo con lo que ve de cada uno, lo que tiene puesto), lo que viene (selectivo, continentales y circuito de la semana), los
// torneos que ya jugó y las medallas. Solo lee. Cada lista que arma gasta una acción y cada jugador que va a mirar, dos y un viaje.
// La decisión `tecnico` se manda entera y reemplaza a la anterior de la semana.

import { costoDeUnViaje } from '../../engine/entrenador/nivelDeVida.js';
import { TECNICO } from '../../data/seleccionTecnica.js';
import { ACCIONES, CURSOS } from '../../data/entrenador.js';
import { ENTRENADOR } from '../../data/economia.js';
import { CATEGORIAS_SELECCION } from '../../data/internacional/seleccion.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { precio } from '../../engine/economia/cuenta.js';
import { puedeSerTecnicoDe } from '../../engine/entrenador/cursos.js';
import {
  categoriasQuePuedeDirigir, clavesDelTecnico, loQueEspera, candidatosDeLaSeleccion, integrantesDeSuSeleccion, proximosDeLaSeleccion,
} from '../../engine/entrenador/seleccionTecnica.js';
import { cantidad, puntosEnPantalla } from '../formato.js';
import { pesosEnPantalla, partirNombre } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });
const VIA = { decidir: 'decidir', freno: 'freno' };
const CANDIDATOS_POR_RAMA = 40;
const nivelDelCurso = (alcance) => Number(Object.entries(CURSOS.alcances).find(([, a]) => a.includes(alcance))?.[0] ?? 0);

/** Lo que la federación espera en cada torneo continental de la categoría: los puntos de medalla de la próxima edición. */
function loQueEsperanDeLaCategoria(mundo, categoria) {
  return Object.keys(TECNICO.aprobacion.esperado[categoria]).map((clave) => {
    const torneo = TORNEOS_CONTINENTALES[clave];
    const competencias = torneo.pruebas.reduce((s, prueba) => s + (prueba === 'mixto' ? 1 : 2), 0);
    const puntos = puntosEnPantalla(loQueEspera(mundo, clave, categoria) * competencias);
    return { torneo: clave, nombre: torneo.nombre, competencias, puntos, texto: `${cantidad(puntos, 'punto', 'puntos')} de medallas en ${competencias} competencias` };
  });
}

function categoriasDeLaFederacion(partida) {
  const { entrenador, economia } = partida;
  const puede = new Set(categoriasQuePuedeDirigir(entrenador));
  return Object.entries(TECNICO.categorias).map(([clave, c]) => ({
    clave, nombre: CATEGORIAS_SELECCION[clave].nombre,
    pide: { nivelDeCurso: nivelDelCurso(c.alcance), prestigio: c.prestigioMinimo },
    cumple: { rol: entrenador.rol === 'principal', curso: puedeSerTecnicoDe(entrenador.formacion, c.alcance), prestigio: entrenador.prestigio >= c.prestigioMinimo },
    puedeDirigirla: puede.has(clave),
    sueldoSemanal: dinero(precio(economia, ENTRENADOR.sueldoSemanalBase * TECNICO.sueldo[clave])),
    espera: loQueEsperanDeLaCategoria(partida.mundo, clave),
  }));
}

const fila = (f, { enConvocatoria, enAlineacion, vasAMirarlo }) => ({
  id: f.id, ...partirNombre(f.nombre), edad: f.edad, sexo: f.sexo, nivel: f.nivel, potencial: f.potencial && { desde: f.potencial[0], hasta: f.potencial[1] },
  observaciones: f.observaciones, ratingFatm: f.ratingFatm, enConvocatoria, enAlineacion, vasAMirarlo,
});

function ramaDelCargo(partida, clave, puestas) {
  const convocados = new Set(puestas.convocatoria?.[clave] ?? []);
  const alineados = new Set(puestas.alineacion?.[clave] ?? []);
  const miralos = new Set(puestas.mirar ?? []);
  const candidatos = candidatosDeLaSeleccion(partida, clave, { siguienteAnio: true });
  return {
    clave, sexo: clave.split('-')[1],
    integrantes: integrantesDeSuSeleccion(partida, clave).map((j) => ({ id: j.id, ...partirNombre(j.nombre), edad: j.edad })),
    candidatos: candidatos.slice(0, CANDIDATOS_POR_RAMA).map((f) => fila(f, { enConvocatoria: convocados.has(f.id), enAlineacion: alineados.has(f.id), vasAMirarlo: miralos.has(f.id) })),
    candidatosEnTotal: candidatos.length,
    convocatoriaPuesta: [...convocados], alineacionPuesta: [...alineados],
  };
}

export function vistaDelTecnico(partida, decisiones = {}) {
  const { entrenador, economia, ofertasPendientes } = partida;
  const t = entrenador.tecnico;
  const puestas = decisiones.tecnico ?? {};
  const medallas = entrenador.medallasDeSeleccion ?? { oro: 0, plata: 0, bronce: 0, olimpicas: 0 };
  const comunes = {
    categorias: categoriasDeLaFederacion(partida),
    medallas: { oro: medallas.oro, plata: medallas.plata, bronce: medallas.bronce, olimpicas: medallas.olimpicas ?? 0 },
    cargosAnteriores: (entrenador.cargosDeTecnico ?? []).filter((c) => c.hasta).map((c) => ({ categoria: CATEGORIAS_SELECCION[c.categoria].nombre, desde: c.desde.anio, hasta: c.hasta.anio, motivo: c.motivo })),
    costos: { lista: ACCIONES.convocar.costo, mirar: ACCIONES.mirarSeleccionable.costo, viaje: dinero(costoDeUnViaje(partida)) },
  };
  if (!t) {
    const oferta = ofertasPendientes.seleccion;
    const posibles = categoriasQuePuedeDirigir(entrenador);
    const o = TECNICO.oferta;
    return {
      ...comunes, tiene: false,
      oferta: oferta ? { categoria: CATEGORIAS_SELECCION[oferta.categoria].nombre, clave: oferta.categoria } : null,
      chanceDeOferta: posibles.length ? Math.round(Math.min(o.maximo, o.base + entrenador.prestigio * o.porPrestigio) * 100) / 100 : 0,
      motivoDeNo: entrenador.rol !== 'principal' ? 'Solo el entrenador principal puede dirigir una categoría de la Selección' : (posibles.length ? null : 'Todavía no cumple el curso o el prestigio de ninguna categoría'),
      decisiones: [
        { clave: 'ofertaSeleccion', texto: 'Aceptar o dejar pasar el cargo que ofrece la federación', via: VIA.freno, pide: 'freno `ofertaSeleccion` (`aceptar` o `rechazar`)', restricciones: 'La oferta llega sola cuando abre el libro de pases, al principal que cumple lo que pide alguna categoría y no dirige ninguna; con la chance de `chanceDeOferta`' },
      ],
    };
  }
  const cfg = TECNICO.aprobacion;
  const claves = clavesDelTecnico(t);
  const usadas = (puestas.convocatoria ? Object.keys(puestas.convocatoria).length : 0) + (puestas.alineacion ? Object.keys(puestas.alineacion).length : 0)
    + (puestas.anotar ? Object.keys(puestas.anotar).length : 0);
  const mirar = (puestas.mirar ?? []).length;
  return {
    ...comunes, tiene: true,
    cargo: { categoria: CATEGORIAS_SELECCION[t.categoria].nombre, clave: t.categoria, desde: t.desde, sueldoSemanal: dinero(precio(economia, ENTRENADOR.sueldoSemanalBase * TECNICO.sueldo[t.categoria])) },
    aprobacion: { valor: Math.round(t.aprobacion), inicial: cfg.inicial, avisaDebajoDe: cfg.avisaDebajoDe, despideDebajoDe: cfg.despideDebajoDe, avisado: t.avisado },
    ramas: claves.map((clave) => ramaDelCargo(partida, clave, puestas)),
    proximos: proximosDeLaSeleccion(partida),
    viajesDeEsteAnio: Object.entries(t.viajes).filter(([, v]) => v.anio === partida.mundo.anio).map(([id, v]) => ({ torneo: id, ids: [...v.ids] })),
    torneos: [...t.torneos].reverse().map((x) => ({ anio: x.anio, nombre: x.nombre, medallas: x.medallas, competencias: x.competencias, puntos: x.puntos ?? null, esperados: x.esperados == null ? null : puntosEnPantalla(x.esperados), aprobacion: x.aprobacion })),
    accionesUsadasEnLaSeleccion: usadas * ACCIONES.convocar.costo + mirar * ACCIONES.mirarSeleccionable.costo,
    decisionesPuestas: { listas: usadas, mirar },
    decisiones: [
      { clave: 'tecnico.convocatoria', texto: 'Convocar al selectivo de una rama', via: VIA.decidir, pide: '`{ tecnico: { convocatoria: { "<clave de rama>": [ids] } } }`', restricciones: 'Una acción por lista; solo claves de tu categoría; se elige primero a tus nombres y la federación completa lo que falte; la lista se cierra 5 semanas antes del selectivo (`proximos.convocatoria`); queda guardada hasta que la cambies' },
      { clave: 'tecnico.alineacion', texto: 'Alinear la delegación de los torneos continentales', via: VIA.decidir, pide: '`{ tecnico: { alineacion: { "<clave de rama>": [ids] } } }`', restricciones: 'Una acción por lista; el orden define quién es A, las parejas de dobles y los mixtos; queda guardada hasta que la cambies' },
      { clave: 'tecnico.anotar', texto: 'Armar la lista de viaje de un torneo del circuito de esta semana', via: VIA.decidir, pide: '`{ tecnico: { anotar: { "<id del torneo>": [ids] } } }`', restricciones: 'Una acción por lista; solo torneos que se juegan esta semana (`proximos.circuito`) que no son por selección; vale solo este año' },
      { clave: 'tecnico.mirar', texto: 'Ir a ver a un jugador', via: VIA.decidir, pide: '`{ tecnico: { mirar: [ids] } }`', restricciones: 'Dos acciones y un viaje por jugador; solo de tu categoría; sin plata o sin acciones se saltea; afina el nivel y el potencial que ves' },
      { clave: 'tecnico.dejar', texto: 'Renunciar al cargo', via: VIA.decidir, pide: '`{ tecnico: { dejar: true } }`', restricciones: 'Se aplica al pasar la semana y no se puede deshacer; lo hecho queda en el historial' },
    ],
  };
}
