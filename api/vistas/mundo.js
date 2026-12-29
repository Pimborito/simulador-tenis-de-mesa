// La vista del mundo (v0.50): lo que pasa afuera del usuario, solo para mirar. Los clubes con su nivel, mesas y socios; el ranking de
// la federación por división; el ranking mundial por categoría; las ligas de Europa y el mercado de pases (libro de pases y ofertas de
// Europa al usuario); los campeones de la Liga y la Copa. No cambia nada de la partida.
// Parámetros de `ver`: `sexo` ('m'|'f', por defecto el del usuario), `division` (del ranking de la federación, por defecto la del
// usuario o la primera), `categoria` ('mayores'|'sub15'|'sub17'|'sub19' del ranking mundial) y `cuantos` (filas, 10 por defecto).

import { DIVISIONES, NOMBRES_DIVISION } from '../../data/ranking.js';
import { CLUBES_INSTITUCIONALES } from '../../data/clubes.js';
import { VIDA_DE_CLUBES } from '../../data/vidaDeClubes.js';
import { LIBRO_DE_PASES } from '../../data/carrera.js';
import { nombreDelPais } from '../../data/internacional/paises.js';
import { ZONAS_GEO } from '../../data/geografia.js';
import { libroDePasesAbierto } from '../../engine/carrera/pases.js';
import { sociosDelClub } from '../../engine/club/lugar.js';
import { delClub } from './clubes.js';
import { seVende } from '../../engine/club/valor.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { redondear } from './comun.js';

const CATEGORIAS_MUNDIALES = ['mayores', 'sub15', 'sub17', 'sub19'];
const SEXOS = [{ clave: 'm', texto: 'Caballeros' }, { clave: 'f', texto: 'Damas' }];

const limpiar = (x) => JSON.parse(JSON.stringify(x ?? null));

function clubes(partida) {
  const { mundo } = partida;
  const cuenta = new Map();
  for (const j of mundo.jugadores) if (!j.retirado) cuenta.set(j.clubId, (cuenta.get(j.clubId) ?? 0) + 1);
  const lista = mundo.clubes.map((c) => ({
    id: c.id, nombre: c.nombre, identidad: c.identidad ?? null, zona: ZONAS_GEO[c.zona]?.nombre ?? c.zona, nivel: redondear(c.nivel), mesas: c.mesas, socios: cuenta.get(c.id) ?? 0, profes: c.profes.length,
    institucional: CLUBES_INSTITUCIONALES.includes(c.id), enVenta: seVende(c), esDelUsuario: c.id === partida.club?.clubId || c.id === partida.usuario?.clubId,
    cerrado: Boolean(c.cerrado), cerroEn: c.cerradoEn ?? null, liga: c.liga ?? null, copa: c.copa ?? null,
  }));
  return { activos: lista.filter((c) => !c.cerrado).sort((a, b) => b.nivel - a.nivel), cerrados: lista.filter((c) => c.cerrado), tope: VIDA_DE_CLUBES.tope };
}

// Uno solo, mixto, como el que calcula el motor (engine/federacion.js).
function rankingDeLaFederacion(partida, { division, cuantos }) {
  const { mundo, usuario } = partida;
  const lista = mundo.jugadores.filter((j) => !j.retirado && j.federacion.division === division && !j.federacion.inactivo);
  if (usuario && usuario.federacion.division === division) lista.push(usuario);
  lista.sort((a, b) => b.federacion.puntosPublicados - a.federacion.puntosPublicados);
  return {
    sexo: null, division, nombreDeLaDivision: NOMBRES_DIVISION[division], cantidad: lista.length,
    filas: lista.slice(0, cuantos).map((j, i) => ({ posicion: i + 1, id: j.id, nombre: j.nombre, edad: j.edad, ...delClub(partida, j.clubId), puntos: redondear(j.federacion.puntosPublicados), esVos: j.id === usuario?.id })),
  };
}

function rankingMundial(partida, { sexo, categoria, cuantos }) {
  const { mundo, usuario } = partida;
  const tabla = mundo.internacional.ranking.tablas[categoria]?.[sexo] ?? [];
  const deSelecciones = Object.entries(mundo.internacional.selecciones).flatMap(([pais, s]) => s.jugadores.map((j) => ({ ...j, pais })));
  const nombres = new Map([...mundo.jugadores, ...mundo.internacional.resto.jugadores, ...deSelecciones].map((j) => [j.id, j]));
  const posicionDelUsuario = tabla.findIndex((f) => f.id === usuario?.id);
  const fila = (f, i) => {
    const j = nombres.get(f.id);
    const pais = j?.pais ?? 'argentina';
    return { posicion: i + 1, id: f.id, nombre: j?.nombre ?? (f.id === usuario?.id ? usuario.nombre : f.id), pais, paisTexto: nombreDelPais(pais), puntos: redondear(f.puntos), esVos: f.id === usuario?.id, esArgentino: pais === 'argentina' };
  };
  return {
    sexo, categoria, rankeados: tabla.length, posicionDelUsuario: posicionDelUsuario >= 0 ? posicionDelUsuario + 1 : null,
    filas: tabla.slice(0, cuantos).map(fila), argentinosEnElTop: tabla.slice(0, 100).map(fila).filter((f) => f.esArgentino).slice(0, 5),
  };
}

function europa(partida) {
  const { mundo, usuario } = partida;
  const e = mundo.internacional.europa;
  return {
    viveEnEuropa: Boolean(usuario?.residencia && usuario.residencia !== 'argentina'),
    ofertasAlUsuario: limpiar(e.ofertasUsuario), concentracion: limpiar(e.concentracion), historial: limpiar(e.historial).slice(-10),
    divisiones: e.divisiones.map((d) => ({ id: d.id, pais: d.pais, paisTexto: nombreDelPais(d.pais), sexo: d.sexo, nombre: d.nombre, equipos: d.equipos.map((q) => ({ id: q.id, nombre: q.nombre, jugadores: q.plantel.length })) })),
  };
}

export function vistaDelMundo(partida, parametros = {}) {
  const { mundo, usuario } = partida;
  const sexo = parametros.sexo ?? usuario?.sexo ?? 'm';
  const division = DIVISIONES.includes(parametros.division) ? parametros.division : (usuario?.federacion?.division ?? 'primera');
  const categoria = CATEGORIAS_MUNDIALES.includes(parametros.categoria) ? parametros.categoria : 'mayores';
  const cuantos = Math.max(1, Math.min(100, Number(parametros.cuantos) || 10));
  return {
    fecha: { anio: mundo.anio, semana: mundo.semana },
    opciones: { sexos: SEXOS, divisiones: DIVISIONES.map((d) => ({ clave: d, texto: NOMBRES_DIVISION[d] })), categoriasMundiales: CATEGORIAS_MUNDIALES, cuantosMaximo: 100 },
    jugadoresActivos: mundo.jugadores.filter((j) => !j.retirado).length,
    clubes: clubes(partida),
    rankingDeLaFederacion: rankingDeLaFederacion(partida, { division, cuantos }),
    rankingMundial: rankingMundial(partida, { sexo, categoria, cuantos }),
    mercadoDePases: { libroAbierto: libroDePasesAbierto(mundo.semana), ventanaSemanas: LIBRO_DE_PASES.ventanaSemanas, europa: europa(partida) },
    campeones: { liga: limpiar(mundo.liga.campeones).slice(-5), copa: limpiar(mundo.copa.campeones).slice(-5) },
  };
}
