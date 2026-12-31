// Las acciones de la carrera que no esperan un freno (v0.49): cambiar de club, pedir clases, pasar a FeTeMBA, recategorizarse,
// retirarse de jugador, cambiar el enfoque del entrenador, fundar o comprar un club propio (v0.50.1) y renacer. `acciones(partida)` dice cuáles hay hoy y con qué
// parámetros; `hacerAccion` la ejecuta. Nada de esto toca reglas: son las funciones de engine/carrera y engine/entrenador.

import { TIPOS_DE_ENTRENADOR, TOPES_POR_TIPO, TIPO_NATURAL_POR_PASADO } from '../data/atributosDeEntrenador.js';
import { ZONAS_GEO } from '../data/geografia.js';
import { ANTEOJOS, ASPECTO, BARBA } from '../data/aspecto.js';
import { CLUBES, ESPECIALIDADES_PROFE } from '../data/clubes.js';
import { ESTILOS } from '../data/atributos.js';
import { ARRANQUES, DE_AYUDANTE, PASE_A_ENTRENADOR, RECATEGORIZACION } from '../data/carrera.js';
import { FAMILIAS } from '../data/economia.js';
import { NOMBRES_DIVISION } from '../data/ranking.js';
import { juegaFederacion } from '../engine/tmt.js';
import { aniosInactivo, dondeQuedaria, puedeRecategorizarse, referenciaDeDivisiones } from '../engine/carrera/recategorizacion.js';
import {
  puedeCambiarDeClub, pedirPase, pedirClases, dejarClases, pasarAFetemba, pedirRecategorizacion, motivoDeNoRetirarse, retirarse, profeDelUsuario,
} from '../engine/carrera/partida.js';
import { cambiarBarba, motivoDeNoBarba } from '../engine/carrera/aspecto.js';
import { clubMasCercano } from '../engine/carrera/dondeEmpieza.js';
import { CARRERAS, RITMOS, TEXTOS_DE_ESTUDIO } from '../data/estudioYTrabajo.js';
import { estudiarYTrabajar, ocupacionEscrita, titulosDe, vaALaEscuela } from '../engine/carrera/estudioYTrabajo.js';
import { cambiarEnfoque } from '../engine/entrenador/etapa.js';
import { renacer, familiaDeLaProximaVida } from '../engine/carrera/renacer.js';
import { FUNDAR } from '../data/club.js';
import { puedeTenerClub, fundarClub, comprarClub } from '../engine/club/fundar.js';
import { cambiarIdentidad, esDelCatalogo } from '../engine/club/identidad.js';
import { clubVisto } from './vistas/clubes.js';
import { clubDeDestino } from './vistas/grupoDeCompetencia.js';
import { familiaVista, zonasConSusClubes } from './vistas/empezar.js';
import { clubesEnVenta, condicionesDelVendedor, valorDelClub } from '../engine/club/valor.js';
import { maximoDePrestamoDelClub } from '../engine/club/caja.js';
import { cantidad, pesos } from './formato.js';
import { MATERIAL } from '../data/economia.js';
import { calidadDeMaterial, costoSemanalDeMaterial, puedeUsarMaterial, cambiarDeMaterial } from '../engine/economia/material.js';

const lista = (objeto) => Object.entries(objeto).map(([clave, v]) => ({ clave, texto: v.nombre ?? clave }));
/** Las zonas, cada una con el club donde arranca el que vive ahí. */
const zonasConSuClub = (mundo) => lista(ZONAS_GEO).map((z) => { const { id, nombre, identidad = null } = clubMasCercano(mundo, z.clave); return { ...z, club: { id, nombre, identidad } }; });
/** Cómo puede ser el personaje: las opciones de cada parte (lo que no se elige sale al azar). */
const OPCIONES_DEL_ASPECTO = {
  ...Object.fromEntries(Object.entries(ASPECTO).map(([parte, { opciones }]) => [parte, lista(opciones)])),
  anteojos: [{ clave: false, texto: ANTEOJOS.no }, { clave: true, texto: ANTEOJOS.si }],
};
/** Empezar de ayudante va aparte de `arranques`: pide además el pasado. */
const DE_AYUDANTE_ESCRITO = {
  arranque: DE_AYUDANTE.arranque, texto: ARRANQUES[DE_AYUDANTE.arranque].nombre,
  edad: { min: ARRANQUES[DE_AYUDANTE.arranque].edad, max: ARRANQUES[DE_AYUDANTE.arranque].edadMaxima },
  pasados: Object.entries(DE_AYUDANTE.pasados).map(([clave, { nombre, beneficio, contra }]) => ({ clave, texto: nombre, beneficio, contra, tipoNatural: TIPO_NATURAL_POR_PASADO[clave] })),
  tipos: Object.entries(TIPOS_DE_ENTRENADOR).map(([clave, t]) => ({ clave, texto: t.nombre, detalle: t.texto, topes: { natural: TOPES_POR_TIPO.natural, elegido: TOPES_POR_TIPO.elegido, resto: TOPES_POR_TIPO.resto } })),
};
const ARRANQUES_DE_JUGADOR = Object.fromEntries(Object.entries(ARRANQUES).filter(([clave]) => clave !== DE_AYUDANTE.arranque));

export const OPCIONES_DE_PARTIDA = {
  arranques: lista(ARRANQUES_DE_JUGADOR), deAyudante: DE_AYUDANTE_ESCRITO, zonas: zonasConSuClub({ clubes: CLUBES }), zonasParaEmpezar: zonasConSusClubes({ clubes: CLUBES }), aspecto: OPCIONES_DEL_ASPECTO, estilos: lista(ESTILOS), familias: Object.keys(FAMILIAS).map((clave) => ({ texto: FAMILIAS[clave].nombre, ...familiaVista(clave) })),
  sexos: [{ clave: 'm', texto: 'Varón' }, { clave: 'f', texto: 'Mujer' }],
};

/** Los clubes a los que se puede pedir el pase: los abiertos, menos el suyo. */
const clubesParaElPase = (partida) => partida.mundo.clubes.filter((c) => !c.cerrado && c.id !== partida.usuario.clubId)
  .map((c) => ({ clave: c.id, texto: c.nombre, identidad: c.identidad ?? null, ...clubDeDestino(partida, c) }));
/** Un parámetro libre (no es una lista de opciones): `{ tipo: 'texto' | 'numero', minimo?, maximo?, texto }`. */
const numero = (texto, minimo, maximo) => ({ tipo: 'numero', texto, minimo, maximo });
const dispo = (id, texto, parametros = null) => ({ id, texto, disponible: true, parametros });
const noDispo = (id, texto, motivo) => ({ id, texto, disponible: false, motivo });

/** Pedir la recategorización, para el que está inactivo: cuántos años lleva sin jugar y cuántos hacen falta; si ya puede, también dónde quedaría según su nivel de hoy. */
function accionDeRecategorizarse({ mundo, usuario }) {
  const [id, texto] = ['pedirRecategorizacion', 'Pedir la recategorización'];
  const anios = Math.floor(aniosInactivo(usuario));
  const hacenFalta = RECATEGORIZACION.aniosInactivo;
  if (!puedeRecategorizarse(usuario)) {
    return { ...noDispo(id, texto, `Hacen falta ${hacenFalta} años sin jugar la federación y llevás ${anios ? cantidad(anios, 'año') : 'menos de uno'}`), anios, hacenFalta };
  }
  const quedaria = dondeQuedaria(usuario, referenciaDeDivisiones(mundo.jugadores))
    .map(({ division, puntos, chance }) => ({ division, divisionTexto: NOMBRES_DIVISION[division], puntos, chance: Math.round(chance * 100) }));
  return { ...dispo(id, texto), anios, hacenFalta, quedaria };
}

/** Dejar de jugar por decisión propia, con la edad desde la que se puede. */
function accionDeRetirarse(partida) {
  const [id, texto, motivo] = ['retirarse', 'Retirarme de jugador', motivoDeNoRetirarse(partida)];
  return { ...(motivo ? noDispo(id, texto, motivo) : dispo(id, texto)), desdeEdad: PASE_A_ENTRENADOR.retiroDesdeEdad };
}

/** El escudo y la camiseta de un club propio que no es del catálogo (las piezas, en `arte.identidadDeClubes`). Si falta al fundar, le toca uno al azar. */
const ESCUDO_Y_CAMISETA = { tipo: 'identidad', texto: 'Escudo y camiseta', opcional: true };

/** Fundar o comprar un club propio: las dos piden aporte (plata propia) y préstamo (del banco para el club); entre los dos cubren el costo. Al comprar, una parte puede ir en cuotas al dueño. */
function accionesParaTenerClub(partida) {
  const puede = puedeTenerClub(partida);
  if (!puede.ok) return [noDispo('fundarClub', 'Fundar un club', puede.motivo), noDispo('comprarClub', 'Comprar una academia', puede.motivo)];
  const plata = { aporte: numero('Plata propia', 0, Math.max(0, Math.floor(partida.economia.saldo))), prestamo: numero('Préstamo del banco para el club', 0, maximoDePrestamoDelClub(partida, 0)) };
  const enVenta = clubesEnVenta(partida.mundo).map((c) => { const { maximo, alContado } = condicionesDelVendedor(partida, c); return { clave: c.id, texto: `${c.nombre} (${pesos(valorDelClub(partida, c))}, al contado ${pesos(alContado)})`, identidad: c.identidad ?? null, maximoAlVendedor: maximo }; });
  return [
    dispo('fundarClub', 'Fundar un club', { nombre: { tipo: 'texto', texto: 'Nombre del club' }, zona: OPCIONES_DE_PARTIDA.zonas, mesas: numero('Mesas', FUNDAR.mesasMinimas, FUNDAR.mesasMaximas), identidad: ESCUDO_Y_CAMISETA, ...plata }),
    enVenta.length ? dispo('comprarClub', 'Comprar una academia', { clubId: enVenta, ...plata, alVendedor: numero('En cuotas al dueño anterior', 0, Math.max(...enVenta.map((c) => c.maximoAlVendedor))) }) : noDispo('comprarClub', 'Comprar una academia', 'No hay academias en venta'),
  ];
}

/** Cambiarle el diseño de la camiseta a su club: siempre, salvo en uno del catálogo. El escudo y los colores no se cambian. */
const accionDeIdentidad = ({ club }) => (esDelCatalogo(club.clubId) ? noDispo('cambiarIdentidad', 'Cambiar el diseño de la camiseta', 'Este club ya tiene su escudo y su camiseta de siempre')
  : dispo('cambiarIdentidad', 'Cambiar el diseño de la camiseta', { identidad: { ...ESCUDO_Y_CAMISETA, texto: 'Diseño de la camiseta', opcional: false } }));

/** Elegir la calidad del material (v0.53): cada opción dice cuánto cuesta por semana y qué da; las que no puede usar traen el motivo. */
function accionDeMaterial(partida) {
  const actual = calidadDeMaterial(partida.usuario);
  if (partida.usuario.edad < MATERIAL.edadMinima) return noDispo('material', 'Elegir el material', `El material se elige desde los ${MATERIAL.edadMinima} años`);
  const calidad = Object.entries(MATERIAL.calidades).map(([clave, c]) => ({
    clave, texto: `${c.nombre} (${pesos(costoSemanalDeMaterial(partida, clave))} por semana)${clave === actual ? ' · el que usás' : ''}`,
    costoPorSemana: costoSemanalDeMaterial(partida, clave), actual: clave === actual, puede: clave === actual ? false : puedeUsarMaterial(partida, clave).ok,
    motivo: clave === actual ? null : puedeUsarMaterial(partida, clave).motivo ?? null,
  }));
  return dispo('material', 'Elegir el material', { calidad });
}

/** Cambiarse la barba (v0.142.0), en las dos etapas y cuando quiera: una lista de una acción, vacía para quien no la usa. */
function accionesDeBarba({ usuario }) {
  if (usuario.sexo !== BARBA.sexo) return [];
  const [id, texto, motivo] = ['cambiarBarba', 'Cambiar la barba', motivoDeNoBarba(usuario)];
  return [motivo ? noDispo(id, texto, motivo) : dispo(id, texto, { barba: lista(BARBA.opciones).map((o) => ({ ...o, actual: o.clave === usuario.aspecto.barba })) })];
}

/** Cambiar el estudio y el trabajo (v0.117.0), en las dos etapas: los parámetros son opcionales y lo que falta queda como está (el detalle, en la pantalla `estudioYTrabajo`). */
function accionDeEstudioYTrabajo({ usuario }) {
  if (vaALaEscuela(usuario)) return noDispo('estudiarYTrabajar', 'Estudiar y trabajar', TEXTOS_DE_ESTUDIO.motivos.edad);
  const ritmos = (que) => Object.keys(RITMOS).map((clave) => ({ clave, texto: RITMOS[clave][que] }));
  const carrera = lista(CARRERAS).filter((c) => !titulosDe(usuario.formacion).includes(c.clave));
  return dispo('estudiarYTrabajar', 'Estudiar y trabajar', { estudio: ritmos('estudio'), trabajo: ritmos('trabajo'), carrera });
}

/** Lo pide con los parámetros que traiga; un ritmo o una carrera que no existe se contesta sin tocar nada. */
function cambiarElEstudioYElTrabajo(partida, opciones, { estudio, trabajo, carrera }) {
  for (const [que, clave] of Object.entries({ estudio, trabajo, carrera })) if (clave !== undefined && !opciones[que].some((o) => o.clave === clave)) return { ok: false, motivo: `No se puede elegir "${clave}" en ${que}` };
  const r = estudiarYTrabajar(partida, { estudio, trabajo, carrera });
  return r.ok ? { ok: true, resultado: { ocupacion: ocupacionEscrita(partida.usuario) } } : { ok: false, motivo: TEXTOS_DE_ESTUDIO.motivos[r.motivo] };
}

/** Las acciones de hoy: { id, texto, disponible, motivo?, parametros? }. */
export function acciones(partida) {
  const { usuario } = partida;
  if (partida.etapa === 'retirado') {
    return [dispo('renacer', 'Empezar otra vida', {
      modo: [{ clave: 'nuevo', texto: 'Una persona nueva' }, { clave: 'heredero', texto: 'Un heredero con tu apellido' }],
      arranque: OPCIONES_DE_PARTIDA.arranques, zona: zonasConSuClub(partida.mundo), estilo: OPCIONES_DE_PARTIDA.estilos, sexo: OPCIONES_DE_PARTIDA.sexos,
      clubId: { tipo: 'clubDeLaZona', texto: 'En qué club empieza', opcional: true, zonas: zonasConSusClubes(partida.mundo) },
      familia: { tipo: 'laQueToca', texto: 'La familia no se elige', nuevo: familiaVista(familiaDeLaProximaVida(partida, 'nuevo')), heredero: familiaVista(familiaDeLaProximaVida(partida, 'heredero')) },
      aspecto: { tipo: 'aspecto', texto: 'Cómo es', opcional: true, opciones: OPCIONES_DEL_ASPECTO },
      deAyudante: { tipo: 'arranqueDeAyudante', texto: 'O empezar de ayudante', opcional: true, ...DE_AYUDANTE_ESCRITO },
    })];
  }
  if (partida.etapa === 'entrenador') {
    return [accionDeEnfoque(partida), accionDeEstudioYTrabajo(partida), ...accionesDeBarba(partida), ...(partida.club ? [accionDeIdentidad(partida)] : accionesParaTenerClub(partida))];
  }
  const resultado = [];
  resultado.push(puedeCambiarDeClub(partida) ? dispo('pedirPase', 'Pedir el pase a otro club', { clubId: clubesParaElPase(partida) }) : noDispo('pedirPase', 'Pedir el pase a otro club', 'El libro de pases está cerrado'));
  const conClases = partida.profesDeClases.includes('propio');
  resultado.push(conClases ? dispo('dejarClases', 'Dejar las clases particulares') : usuario.edad >= 12 && profeDelUsuario(partida)
    ? dispo('pedirClases', 'Pedirle clases particulares a tu profe') : noDispo('pedirClases', 'Pedirle clases particulares a tu profe', 'Se piden desde los 12 años y con un profe en el club'));
  if (!juegaFederacion(usuario)) {
    resultado.push(usuario.tmt?.rating != null ? dispo('pasarAFetemba', 'Pasar a la federación (FeTeMBA)', { sigueEnTmt: [{ clave: 'no', texto: 'Dejar el TMT' }, { clave: 'si', texto: 'Seguir también en el TMT' }] })
      : noDispo('pasarAFetemba', 'Pasar a la federación (FeTeMBA)', 'Primero tenés que jugar un torneo TMT'));
  }
  resultado.push(accionDeMaterial(partida), accionDeEstudioYTrabajo(partida), ...accionesDeBarba(partida));
  if (usuario.federacion?.inactivo) resultado.push(accionDeRecategorizarse(partida));
  resultado.push(accionDeRetirarse(partida));
  return resultado;
}

/** El estilo que forma y la especialidad del entrenador. `actual` es lo que tiene puesto hoy (de ayudante, el estilo es el del club). */
function accionDeEnfoque({ entrenador }) {
  const actual = { estilo: entrenador.estiloQueForma, especialidad: entrenador.especialidad };
  const accion = entrenador.rol === 'principal'
    ? dispo('cambiarEnfoque', 'Cambiar el enfoque', { estilo: OPCIONES_DE_PARTIDA.estilos, especialidad: Object.entries(ESPECIALIDADES_PROFE).map(([clave, { nombre }]) => ({ clave, texto: nombre })) })
    : noDispo('cambiarEnfoque', 'Cambiar el enfoque', 'Solo el entrenador principal elige el enfoque');
  return { ...accion, actual };
}

/**
 * Hace una acción.
 * @returns {{ ok: boolean, motivo?: string, resultado?: any }}
 */
export function hacerAccion(partida, { id, parametros = {} }) {
  const disponible = acciones(partida).find((a) => a.id === id);
  if (!disponible) return { ok: false, motivo: `No existe la acción "${id}" ahora` };
  if (!disponible.disponible) return { ok: false, motivo: disponible.motivo };
  switch (id) {
    case 'pedirPase':
      if (!disponible.parametros.clubId.some((c) => c.clave === parametros.clubId)) return { ok: false, motivo: 'Elegí uno de los clubes a los que podés pedir el pase' };
      pedirPase(partida, parametros.clubId);
      return { ok: true };
    case 'pedirClases': return pedirClases(partida, null) ? { ok: true } : { ok: false, motivo: 'Tu profe no aceptó darte clases' };
    case 'dejarClases': dejarClases(partida, null); return { ok: true };
    case 'pasarAFetemba': return { ok: true, resultado: { puntos: pasarAFetemba(partida, { sigueEnTmt: parametros.sigueEnTmt === 'si' }) } };
    case 'pedirRecategorizacion': return { ok: true, resultado: pedirRecategorizacion(partida) };
    case 'retirarse': retirarse(partida); return { ok: true };
    case 'material': return cambiarDeMaterial(partida, parametros.calidad);
    case 'estudiarYTrabajar': return cambiarElEstudioYElTrabajo(partida, disponible.parametros, parametros);
    case 'cambiarBarba': return cambiarBarba(partida.usuario, parametros.barba);
    case 'cambiarEnfoque': {
      const sobra = Object.entries(disponible.parametros).find(([clave, opciones]) => parametros[clave] && !opciones.some((o) => o.clave === parametros[clave]));
      if (sobra) return { ok: false, motivo: `Elegí ${sobra[0] === 'estilo' ? 'uno de los estilos' : 'una de las especialidades'} que hay` };
      cambiarEnfoque(partida, parametros);
      return { ok: true };
    }
    case 'fundarClub': {
      const r = fundarClub(partida, { nombre: parametros.nombre, zona: parametros.zona, mesas: Number(parametros.mesas), aporte: Number(parametros.aporte ?? 0), prestamo: Number(parametros.prestamo ?? 0), identidad: parametros.identidad ?? null });
      return r.ok ? { ok: true, resultado: { club: clubVisto(partida, r.club.id) } } : r;
    }
    case 'cambiarIdentidad': {
      const r = cambiarIdentidad(partida, parametros.identidad);
      return r.ok ? { ok: true, resultado: { club: clubVisto(partida, partida.club.clubId) } } : r;
    }
    case 'comprarClub': {
      const r = comprarClub(partida, { clubId: parametros.clubId, aporte: Number(parametros.aporte ?? 0), prestamo: Number(parametros.prestamo ?? 0), alVendedor: Number(parametros.alVendedor ?? 0) });
      return r.ok ? { ok: true, resultado: { club: clubVisto(partida, r.club.id), precio: Math.round(r.precio) } } : r;
    }
    case 'renacer': return renacer(partida, parametros);
    default: return { ok: false, motivo: `La acción "${id}" todavía no está` };
  }
}
