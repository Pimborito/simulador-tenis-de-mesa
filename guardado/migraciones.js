// Migraciones de la partida guardada. Cada paso lleva los datos del formato N al N+1; la clave es el formato de
// origen. Cuando cambie la forma de la partida: subir VERSION_PARTIDA (engine/carrera/partida.js) y sumar acá
// el paso que arregla las partidas viejas.

import { CLUBES } from '../data/clubes.js';
import { BARBA } from '../data/aspecto.js';
import { crearAspecto } from '../engine/carrera/aspecto.js';
import { ponerIdentidadAlAzar } from '../engine/club/identidad.js';
import { FRANJAS_DE_LA_CARRERA } from '../data/estudioYTrabajo.js';
import { crearVida } from '../engine/carrera/estudioYTrabajo.js';
import { anotarResultados } from '../engine/internacional/resultadosArgentinos.js';
import { ordenarZona, SIN_SORTEO } from '../engine/equipos/tabla.js';
import { serieParaGuardar } from '../engine/equipos/serie.js';
import { arrancarAtributos } from '../engine/entrenador/atributosDelEntrenador.js';
import { hogarDeLasMarcas } from '../engine/carrera/hogar.js';

export const MIGRACIONES = {
  // 29 → 30 (v0.150.0): la Liga y la Copa guardan las etapas cerradas, el play-off y la última edición terminada; de cada serie, quiénes jugaron y no los partidos.
  // v0.162.0: los 9 atributos del entrenador. Se reparten según su vida de jugador y el promedio es el nivel que ya tenía.
  // 32 → 33 (v0.172.0): se sacaron las pasantías; lo aprendido en las que hizo queda.
  32: (datos) => { delete datos.entrenador?.pasantia; delete datos.entrenador?.ultimaPasantia; return datos; },
  33: (datos) => { if (datos.entrenador) datos.entrenador.historialDeAlumnos ??= {}; return datos; }, // v0.173.0: lo anterior no quedó guardado
  35: (datos) => { datos.hogar ??= hogarDeLasMarcas(datos); return datos; },
  // 36 → 37 (v0.178.0): lugar y arreglos de la casa, opcionales: no hay nada que cambiar.
  36: (datos) => datos,
  // 37 → 38 (v0.179.0): el lugar sumado pasa de sí o no a cuántos.
  37: (datos) => { const b = datos.usuario?.bienes; if (b?.ampliada) b.ampliada = 1; return datos; },
  34: (datos) => datos, // v0.176.0: `club.obras` es opcional: las partidas viejas no tienen obras en marcha
  31: (datos) => datos, // v0.166.0: `entrenador.tipo` se elige al cargar (freno `tipoDeEntrenador`)
  30: (datos) => { if (datos.entrenador && datos.usuario) datos.entrenador.atributos ??= arrancarAtributos(datos.usuario, datos.entrenador); return datos; },
  29: (datos) => guardarLasEdiciones(datos),
  // Formato 1 → 2 (v0.29): aparece el club propio del entrenador; las partidas viejas no tienen.
  1: (datos) => { datos.club ??= null; return datos; },
  // Formato 2 → 3 (v0.31): aparecen las vidas terminadas y la etapa 'retirado'; las partidas viejas no tienen vidas anteriores.
  2: (datos) => { datos.vidas ??= []; return datos; },
  // Formato 3 → 4 (v0.32): aparecen los eventos de vida; las partidas viejas empiezan sin ninguno pendiente.
  3: (datos) => { datos.eventos ??= { pendiente: null, ultimaSemana: -99, ultimos: {}, historial: [] }; return datos; },
  // Formato 4 → 5 (v0.32): aparecen las metas y los logros.
  4: (datos) => { datos.metas ??= { cumplidas: [] }; datos.logros ??= []; return datos; },
  // Formato 5 → 6 (v0.34): aparece el cargo de técnico de la Selección; las partidas viejas no dirigen ninguna categoría.
  5: (datos) => {
    datos.ofertasPendientes.seleccion ??= null;
    if (datos.entrenador) Object.assign(datos.entrenador, { tecnico: datos.entrenador.tecnico ?? null, cargosDeTecnico: datos.entrenador.cargosDeTecnico ?? [], medallasDeSeleccion: datos.entrenador.medallasDeSeleccion ?? { oro: 0, plata: 0, bronce: 0 } });
    return datos;
  },
  // Formato 6 → 7 (v0.35): el técnico también manda a los torneos del circuito (listas de viaje) y se cuentan las medallas olímpicas.
  6: (datos) => {
    const e = datos.entrenador;
    if (e?.tecnico) e.tecnico.viajes ??= {};
    if (e?.medallasDeSeleccion) e.medallasDeSeleccion.olimpicas ??= 0;
    return datos;
  },
  // Formato 7 → 8 (v0.38): los eventos de vida tienen marcas (memoria entre eventos); las partidas viejas empiezan sin ninguna.
  7: (datos) => { datos.eventos.marcas ??= {}; return datos; },
  // Formato 8 → 9 (v0.39): aparece la kinesiología; los jugadores empiezan sin protección y el club propio sin kinesiólogo.
  8: (datos) => {
    for (const j of [datos.usuario, ...datos.mundo.jugadores]) if (j?.estado) j.estado.kine ??= 0;
    if (datos.club) datos.club.kinesiologo ??= false;
    return datos;
  },
  // Formato 9 → 10 (v0.40): los planteles de las ligas de Europa usan la lista del resto del mundo; los livianos propios de
  // Europa pasan a esa lista con `liga` = el equipo en que están (los que no estaban en ningún plantel quedan libres).
  9: (datos) => {
    const { europa, resto } = datos.mundo.internacional;
    const equipoDe = new Map();
    for (const division of europa.divisiones) for (const equipo of division.equipos) for (const id of equipo.plantel) equipoDe.set(id, equipo.id);
    for (const j of europa.jugadores ?? []) { j.liga = equipoDe.get(j.id) ?? null; resto.jugadores.push(j); }
    delete europa.jugadores;
    return datos;
  },
  // Formato 10 → 11 (v0.41): aparecen las redes sociales y los sponsors; las partidas viejas empiezan sin contratos, sin community
  // manager y con el alcance de quien nunca publicó (el club propio, sin visibilidad ni auspicios).
  10: (datos) => {
    const sponsors = () => ({ contratos: [], ofertas: [], historial: [], firmados: 0, cobradoReal: 0 });
    datos.redes ??= { ...sponsors(), communityManager: null, ultimoViral: -99, seguidoresMaximos: datos.usuario?.seguidores ?? 0 };
    if (datos.usuario) datos.usuario.alcance ??= 1;
    if (datos.club) datos.club.redes ??= { ...sponsors(), visibilidad: 0, communityManager: false, publicadasDeLaSemana: 0 };
    return datos;
  },
  // 11 → 12 (v0.47): cada alumno del usuario guarda sus atributos al llegar. A los que ya eran alumnos se les pone lo que
  // tienen hoy, así su evolución arranca en cero.
  11: (datos) => {
    for (const j of datos.mundo?.jugadores ?? []) if (j.alumnoDe && !j.alumnoDe.atributosAlLlegar) j.alumnoDe.atributosAlLlegar = { ...j.atributos };
    return datos;
  },
  // 12 → 13 (v0.57): la lista de torneos que jugó el usuario. Las partidas viejas no la tienen y no se puede reconstruir: arranca vacía.
  12: (datos) => {
    if (datos.carrera) datos.carrera.torneos ??= [];
    return datos;
  },
  // 13 → 14 (v0.60.1): el archivo puede traer `sesionGuardada` (decisiones de la semana y partido en vivo a medias). Las partidas viejas
  // no lo tienen y no hace falta nada: es un campo que solo existe en el archivo.
  13: (datos) => datos,
  // 14 → 15 (v0.60.2): `eventos.ultimaSemana` y `redes.ultimoViral` guardaban año × 53 + semana, y el año tiene 52 semanas: el
  // enfriamiento quedaba una semana más corto cada vez que cruzaba un año. Pasan a año × 52 + semana (el -99 de "nunca" queda).
  14: (datos) => {
    const a52 = (n) => (n < 0 ? n : Math.floor(n / 53) * 52 + (n % 53));
    if (datos.eventos) datos.eventos.ultimaSemana = a52(datos.eventos.ultimaSemana);
    if (datos.redes) datos.redes.ultimoViral = a52(datos.redes.ultimoViral);
    return datos;
  },
  // 17 → 18 (v0.65.0): `economia.historial`, las últimas semanas de la cuenta. Las partidas viejas no la tienen y no se puede reconstruir: arranca vacía.
  17: (datos) => {
    if (datos.economia) datos.economia.historial ??= [];
    return datos;
  },
  // 19 → 20 (v0.71.0): las mejoras del local pasan de un número (cuántas mejoras genéricas) a la lista de ids de las mejoras con nombre y
  // aparecen las mesas de torneo. Las genéricas de antes valían lo mismo cada una, así que quedan como las tres primeras del catálogo
  // (vestuario, piso y luces, estacionamiento), que suman lo mismo al atractivo del club. Los ids van escritos acá: este paso no
  // depende del catálogo de hoy.
  // 20 → 21 (v0.73.0): el local del club propio se gasta: aparece `club.condicion` ({ mesas, mejoras: { id } }, de 0 a 1). Todo lo que ya
  // existía queda como nuevo (condición 1), así que los clubes con mejoras siguen rindiendo igual hasta que empiecen a gastarse.
  20: (datos) => {
    for (const club of datos.mundo?.clubes ?? []) {
      if (club.mejoras === undefined) continue; // los clubes del mundo que nunca fueron de nadie no llevan condición
      club.condicion ??= { mesas: 1, mejoras: {} };
    }
    return datos;
  },
  19: (datos) => {
    for (const club of datos.mundo?.clubes ?? []) {
      if (club.mejoras === undefined) continue; // los clubes del mundo que nunca fueron de nadie no traen mejoras
      if (typeof club.mejoras === 'number') club.mejoras = ['vestuario', 'pisoYLuces', 'estacionamiento'].slice(0, club.mejoras);
      club.mesasDeTorneo ??= 0;
    }
    return datos;
  },
  // 28 → 29 (v0.142.0): `aspecto.barba`; el personaje de una partida vieja no tiene.
  28: (datos) => { if (datos.usuario?.aspecto) datos.usuario.aspecto.barba ??= BARBA.alEmpezar; return datos; },
  // 27 → 28 (v0.132.0): la casa y el auto son de la persona y no del entrenador: pasan de `entrenador.vida` a `usuario.bienes`.
  27: (datos) => {
    const { vivienda, auto, ...vida } = datos.entrenador?.vida ?? {};
    if (!vivienda && !auto) return datos;
    datos.entrenador.vida = vida;
    datos.usuario.bienes = { ...(vivienda && { vivienda }), ...(auto && { auto }) };
    return datos;
  },
  // 26 → 27 (v0.117.0): el estudio y el trabajo son dos cosas separadas, con el avance de cada carrera y los títulos.
  26: (datos) => (datos.usuario ? separarElEstudioDelTrabajo(datos) : datos),
  // 25 → 26 (v0.116.0): `usuario.familia`, la clave de la familia que ya estaba en la cuenta.
  25: (datos) => { if (datos.usuario) datos.usuario.familia ??= datos.economia?.familia?.tipo; return datos; },
  // 24 → 25 (v0.113.0): `mundo.internacional.resultadosArgentinos`; sale de los torneos continentales que la partida todavía guarda.
  24: (datos) => {
    const internacional = datos.mundo?.internacional;
    if (!internacional) return datos;
    internacional.resultadosArgentinos = {};
    for (const torneo of internacional.continentales ?? []) anotarResultados(internacional.resultadosArgentinos, torneo);
    return datos;
  },
  // 23 → 24 (v0.111.0): el personaje tiene `aspecto`; al de una partida vieja le toca uno, siempre el mismo.
  23: (datos) => { if (datos.usuario) datos.usuario.aspecto ??= crearAspecto(datos.usuario, { semilla: datos.semilla }); return datos; },
  // 22 → 23 (v0.107.0): cada club que no es del catálogo tiene su `identidad` (escudo y camiseta), y también queda en los años de la carrera y en los clubes propios.
  22: (datos) => ponerLasIdentidades(datos),
  // 21 → 22 (v0.97.0): los clubes del catálogo pasan a tener nombre inventado y se va la dirección.
  21: (datos) => ponerLosNombresDelCatalogo(datos),
  // 18 → 19 (v0.66.0): los partidos de las filas de `carrera.torneos` pueden ser de dobles o mixto (campos nuevos en cada partido, opcionales). No hay nada que cambiar.
  18: (datos) => datos,
  // 16 → 17 (v0.64.2): `carrera.torneos[].partidos` (los singles del usuario en cada torneo) es opcional: las partidas viejas no lo tienen y no se puede
  // reconstruir, así que su historial de partidos empieza desde ahora y no hace falta tocar nada.
  16: (datos) => datos,
  // 15 → 16 (v0.64.0): `usuario.cruces[rival].recuerdo` es un campo opcional (sin él, el rival no recuerda nada): no hace falta tocar nada.
  15: (datos) => datos,
};

/** Lleva la Liga y la Copa en juego a la forma nueva. Los cruces ya jugados del play-off, la semana de cada serie y las ediciones de antes no se guardaban: empiezan vacíos. */
function guardarLasEdiciones(datos) {
  const { liga, copa } = datos.mundo;
  const alDia = (zona) => { zona.series = zona.series.map((s) => (s.detalle ? serieParaGuardar(s, null) : s)); return zona; };
  for (const estado of Object.values(liga.categorias)) {
    estado.zonas.forEach(alDia);
    Object.assign(estado, { cerradas: [], playoff: [] });
    if (!estado.clasificados) continue;
    // Ya en el play-off: las zonas que quedaban son las de la última etapa (con un solo grupo de inscriptos no hubo zonas campeonato).
    const zonas = estado.zonas.map(({ equipoIds, series }, i) => ({ equipoIds: [...new Set([...estado.clasificados[i], ...ordenarZona(equipoIds, series, SIN_SORTEO)])], series }));
    estado.cerradas.push({ etapa: estado.equipos.length === zonas.flatMap((z) => z.equipoIds).length ? 'clasificacion' : 'campeonato', zonas });
    estado.zonas = [];
  }
  liga.anterior = null;
  for (const zona of [...Object.values(copa.zonas1), ...Object.values(copa.zonas2)]) alDia(zona);
  copa.resultados.reclasificacion &&= copa.resultados.reclasificacion.map((c) => ({
    arriba: c.arriba, abajo: c.abajo, ids: c.ids, ganador: c.ids.indexOf(c.ganador), wo: null, partidos: null, sets: null, tantos: null, jugadores: null, semana: null,
  }));
  Object.assign(copa, { playoff: {}, anterior: null });
  return datos;
}

/**
 * Cambia el nombre de cada club del catálogo por el de hoy en toda la partida: el club, sus equipos, los torneos, el historial y los avisos. El nombre de antes sale
 * del propio club guardado; un club que ya se había borrado del mundo no lo dice, y lo que quedó de él en el historial sigue como estaba.
 */
function ponerLosNombresDelCatalogo(datos) {
  const clubes = datos.mundo?.clubes ?? [];
  const delCatalogo = new Map(CLUBES.map((c) => [c.id, c.nombre]));
  const deOtros = new Set(clubes.filter((c) => !delCatalogo.has(c.id)).map((c) => c.nombre)); // un club del usuario puede llamarse igual que uno viejo
  const nuevos = new Map(clubes.filter((c) => delCatalogo.has(c.id) && c.nombre !== delCatalogo.get(c.id) && !deOtros.has(c.nombre)).map((c) => [c.nombre, delCatalogo.get(c.id)]));
  for (const club of clubes) {
    delete club.direccion;
    if (delCatalogo.has(club.id)) club.nombre = delCatalogo.get(club.id);
  }
  if (!nuevos.size) return datos;
  const escapado = [...nuevos.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const patron = new RegExp(`(?<![\\p{L}\\d])(?:${escapado.join('|')})(?![\\p{L}\\d])`, 'gu');
  const vistos = new Set([clubes]);
  const pendientes = [datos];
  while (pendientes.length) {
    const actual = pendientes.pop();
    if (vistos.has(actual)) continue;
    vistos.add(actual);
    for (const [clave, valor] of Object.entries(actual)) {
      if (typeof valor === 'string') { if (!(clave === 'nombre' && actual.atributos)) actual[clave] = valor.replace(patron, (viejo) => nuevos.get(viejo)); } // el nombre de una persona no se toca
      else if (valor && typeof valor === 'object') pendientes.push(valor);
    }
  }
  return datos;
}

/**
 * Pasa la ocupación de antes (escuela, facultad, trabajo o dedicarse) al estudio y el trabajo separados. Antes no se elegía la carrera: los años de facultad que
 * hizo cuentan para Educación Física, y si la terminó (se iba de los 18 a los 23) tiene el título.
 */
function separarElEstudioDelTrabajo(datos) {
  const { usuario, carrera, entrenador, etapa } = datos;
  const { ocupacion, dejoLosEstudios } = usuario.vida ?? {};
  const deLaVidaDeHoy = (carrera?.anios ?? []).filter((a) => a.ocupacion === 'facultad').length;
  const franjas = Math.round(deLaVidaDeHoy * FRANJAS_DE_LA_CARRERA / 5);
  const seRecibio = franjas >= FRANJAS_DE_LA_CARRERA;
  const sigue = ocupacion === 'facultad' && !seRecibio && etapa === 'jugador';
  usuario.vida = {
    ...crearVida(), estudio: sigue ? 'completo' : 'nada', trabajo: ocupacion === 'trabajo' && etapa === 'jugador' ? 'completo' : 'nada', carrera: sigue || (franjas && !seRecibio) ? 'educacionFisica' : null,
    avances: franjas && !seRecibio ? { educacionFisica: franjas } : {}, ...(dejoLosEstudios && !seRecibio && !sigue ? { dejoLosEstudios } : {}),
  };
  for (const formacion of new Set([usuario.formacion, entrenador?.formacion])) if (formacion) formacion.titulos ??= seRecibio ? ['educacionFisica'] : [];
  return datos;
}

/** Le da una identidad a cada club que no la tiene, en el orden en que nacieron, y la anota donde se guarda el club por si después se borra del mundo. */
function ponerLasIdentidades(datos) {
  const clubes = datos.mundo?.clubes ?? [];
  for (const club of clubes) ponerIdentidadAlAzar(datos.mundo, club);
  const deCada = new Map(clubes.filter((c) => c.identidad).map((c) => [c.id, c.identidad]));
  for (const a of [...(datos.carrera?.anios ?? []), ...(datos.entrenador?.clubesPropios ?? [])]) if (deCada.has(a.clubId)) a.identidad = deCada.get(a.clubId);
  return datos;
}

/**
 * Lleva `datos` del formato `desde` al formato `hasta`, aplicando los pasos en orden.
 * Falla si la partida es de un formato más nuevo que el del juego o si falta un paso.
 */
export function migrar(datos, desde, hasta, migraciones = MIGRACIONES) {
  if (desde > hasta) throw new Error(`La partida es del formato ${desde} y este juego llega hasta el ${hasta}: hace falta una versión más nueva del juego.`);
  let actual = datos;
  for (let formato = desde; formato < hasta; formato++) {
    const paso = migraciones[formato];
    if (!paso) throw new Error(`No hay migración del formato ${formato} al ${formato + 1}.`);
    actual = paso(actual) ?? actual;
    actual.version = formato + 1;
  }
  return actual;
}
