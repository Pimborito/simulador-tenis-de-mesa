// Vida de los clubes del mundo (v0.30): al cerrar el año los clubes crecen o se achican según sus socios (los institucionales, desde la
// v0.110.0, sin bajar nunca de las mesas con que empezaron), algunos privados
// cierran (sus socios se reparten entre los más cercanos), nace alguna academia nueva y se borran los cerrados de hace
// años. Los institucionales nunca cierran, ni los del usuario, ni donde trabaja o juega. Los números están en
// data/vidaDeClubes.js. Todo usa el azar de la partida y deja la huella en los clubes (ids, `cerradoEn`, `nacioEn`): no hay
// variables fuera de lo que se guarda.

import { CLUBES, CLUBES_INSTITUCIONALES, NOMBRES_DE_CLUBES_NUEVOS } from '../data/clubes.js';
import { VIDA_DE_CLUBES } from '../data/vidaDeClubes.js';
import { FOGUEO } from '../data/copa.js';
import { ZONAS_GEO, distanciaKm } from '../data/geografia.js';
import { cambiarDeClub } from './carrera/pases.js';
import { cupoDeSocios, sociosDelClub } from './club/lugar.js';
import { repartirSocios } from './club/socios.js';
import { ponerIdentidadAlAzar } from './club/identidad.js';
import { crearProfe } from './mundo.js';
import { limitar } from './util.js';

const activos = (mundo) => mundo.clubes.filter((c) => !c.cerrado);
const privados = (mundo) => activos(mundo).filter((c) => !CLUBES_INSTITUCIONALES.includes(c.id));

/** Zona de la Copa del club más cercano a una zona (la de las academias que nacen y de los clubes que funda el usuario). */
export function zonaCopaMasCercana(mundo, zona) {
  return [...mundo.clubes].filter((c) => c.zonaCopa).sort((a, b) => distanciaKm(zona, a.zona) - distanciaKm(zona, b.zona))[0].zonaCopa;
}

/** Cierra un club: sus socios se van a los clubes más cercanos con lugar y queda en el mundo (con `cerrado`) unos años. */
export function cerrarClubDelMundo(mundo, club) {
  repartirSocios(mundo, club, sociosDelClub(mundo, club.id));
  Object.assign(club, { cerrado: true, cerradoEn: mundo.anio, mesas: 0, copa: 'ninguna', liga: false, propio: false, profes: [] });
}

/** Qué clubes no se tocan este año: el del usuario como jugador, donde trabaja y el que es suyo. */
function protegidos(mundo, jugadorUsuario) {
  return new Set(mundo.clubes.filter((c) => c.propio || c.profes.some((p) => p.usuario) || c.id === jugadorUsuario?.clubId).map((c) => c.id));
}

function probabilidadDeCerrar(mundo, club) {
  const c = VIDA_DE_CLUBES.cierre;
  let p = c.base;
  if (club.mesas <= c.chico.mesasHasta) p += c.chico.suma;
  if (club.nivel < c.nivelBajo.debajoDe) p += c.nivelBajo.suma;
  if (sociosDelClub(mundo, club.id).length < cupoDeSocios(club) * c.vacio.socioPorMesaDebajoDe) p += c.vacio.suma;
  return Math.min(c.maximo, p);
}

/** Una mesa más si está lleno, una menos si le sobran. Un institucional no baja de las que tenía al empezar el mundo. */
function ajustarMesas(mundo, club) {
  const { sube, baja } = VIDA_DE_CLUBES.mesas;
  const institucional = CLUBES_INSTITUCIONALES.includes(club.id);
  const minimo = institucional ? CLUBES.find((c) => c.id === club.id).mesas : baja.minimo;
  const socios = sociosDelClub(mundo, club.id).length;
  if (socios >= cupoDeSocios(club) && club.mesas < (institucional ? sube.maximoInstitucional : sube.maximo)) club.mesas += 1;
  else if (socios < club.mesas * baja.sociosPorMesaAbajo && club.mesas > minimo) club.mesas -= 1;
}

function nombreNuevo(mundo, azar) {
  const usados = new Set(mundo.clubes.map((c) => c.nombre));
  const { tipos, nombres } = NOMBRES_DE_CLUBES_NUEVOS;
  for (let i = 0; i < 50; i++) {
    const nombre = `${azar.elegir(tipos)} ${azar.elegir(nombres)}`;
    if (!usados.has(nombre)) return nombre;
  }
  return `${azar.elegir(tipos)} ${azar.elegir(nombres)} ${mundo.anio}`;
}

/** Zona donde abre: más chance donde hay más jugadores por club. */
function zonaDeLaAcademia(mundo, azar) {
  const pesos = {};
  for (const zona of Object.keys(ZONAS_GEO)) {
    const jugadores = mundo.jugadores.filter((j) => !j.retirado && j.zona === zona).length;
    pesos[zona] = (jugadores + 1) / (1 + activos(mundo).filter((c) => c.zona === zona).length);
  }
  return azar.elegirPonderado(pesos);
}

/** Abre una academia: pocas mesas, poco nivel y un profe que se trae a los alumnos del club más cercano. */
export function abrirAcademiaDelMundo(mundo, azar) {
  const n = VIDA_DE_CLUBES.nuevo;
  const zona = zonaDeLaAcademia(mundo, azar);
  const club = {
    id: azar.nuevoId('club'), nombre: nombreNuevo(mundo, azar), zona, mesas: azar.entero(...n.mesas),
    nivel: Math.round(azar.entre(...n.nivel)), zonaCopa: zonaCopaMasCercana(mundo, zona), copa: n.copa, liga: true, mejoras: [], mesasDeTorneo: 0,
    reputacion: 0, perfilFormador: Math.round(azar.entre(...FOGUEO.perfilFormador) * 100) / 100, profes: [], nacioEn: mundo.anio,
  };
  club.reputacion = club.nivel;
  club.profes.push(crearProfe(club, azar));
  mundo.clubes.push(club);
  ponerIdentidadAlAzar(mundo, club);
  const cercanos = activos(mundo).filter((c) => c.id !== club.id).sort((a, b) => distanciaKm(zona, a.zona) - distanciaKm(zona, b.zona)).slice(0, 2).map((c) => c.id);
  const candidatos = mundo.jugadores.filter((j) => !j.retirado && j.esNpc && !j.residencia && j.edad >= n.edadMinimaDeLosQueSeLleva && cercanos.includes(j.clubId));
  for (const j of azar.mezclar(candidatos).slice(0, azar.entero(...n.alumnosQueSeLleva))) cambiarDeClub(mundo, j, club.id);
  return club;
}

/** Si el mundo ya está en el tope, cierra el club privado más débil para que haya lugar (cuando el usuario funda uno). */
export function hacerLugarParaUnClub(mundo) {
  if (activos(mundo).length < VIDA_DE_CLUBES.tope) return null;
  const protegido = protegidos(mundo, null);
  const candidato = privados(mundo).filter((c) => !protegido.has(c.id)).sort((a, b) => a.nivel - b.nivel)[0];
  if (!candidato) return null;
  cerrarClubDelMundo(mundo, candidato);
  return candidato;
}

/**
 * Cierre de año de los clubes. Devuelve { cerraron, abrieron, purgados } con los ids.
 */
export function cerrarAnioDeLosClubes(mundo, azar, { jugadorUsuario = null } = {}) {
  const v = VIDA_DE_CLUBES;
  const resultado = { cerraron: [], abrieron: [], purgados: [] };
  const protegido = protegidos(mundo, jugadorUsuario);
  for (const club of activos(mundo)) if (!club.propio) ajustarMesas(mundo, club);
  for (const club of privados(mundo)) {
    if (protegido.has(club.id)) continue;
    if (mundo.anio - (club.nacioEn ?? -Infinity) < v.cierre.aniosMinimos) continue;
    if (azar.chance(probabilidadDeCerrar(mundo, club))) {
      cerrarClubDelMundo(mundo, club);
      resultado.cerraron.push(club.id);
    }
  }
  if (activos(mundo).length < v.tope) {
    const faltan = Math.max(0, v.privadosObjetivo - privados(mundo).length);
    if (azar.chance(limitar(v.nacimiento.base + faltan * v.nacimiento.porClubDeMenos, 0, v.nacimiento.maximo))) {
      resultado.abrieron.push(abrirAcademiaDelMundo(mundo, azar).id);
    }
  }
  const vencido = (c) => c.cerrado && mundo.anio - (c.cerradoEn ?? mundo.anio) >= v.purgaEnAnios;
  resultado.purgados = mundo.clubes.filter(vencido).map((c) => c.id);
  mundo.clubes = mundo.clubes.filter((c) => !vencido(c));
  return resultado;
}

/** Saca de las ofertas pendientes las de clubes que cerraron (las del libro de pases y las de entrenador). */
export function quitarOfertasDeClubesCerrados(ofertasPendientes, idsCerrados) {
  if (!idsCerrados?.length) return;
  ofertasPendientes.clubes = ofertasPendientes.clubes.filter((o) => !idsCerrados.includes(o.clubId));
  ofertasPendientes.entrenador = ofertasPendientes.entrenador.filter((o) => !idsCerrados.includes(o.clubId));
}
