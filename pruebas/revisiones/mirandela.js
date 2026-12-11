// Revisión de Mirandela y las ligas de Europa (v0.23) con el jugador del usuario: acepta la primera oferta que le llega,
// vive un año en Europa (entrena con la semana que propone el centro) y se mira qué juega (series de su liga partido por partido, nada de FeTeMBA mientras vive allá,
// vuelve al Campeonato Argentino si lo convocan), las concentraciones, cómo progresan los residentes del mundo contra
// los que se quedan con el mismo nivel y edad, y el tiempo por semana. Con la semilla 1, 23 años y nivel 88, le llega
// una oferta de la 1ª Divisão de Portugal en la ventana de julio de 2028, juega su liga y no juega nada de FeTeMBA
// mientras vive allá; los que pasaron un año o más en Europa progresan algo más que los que no salieron.
// Uso: node pruebas/revisiones/mirandela.js [semilla] [edad] [nivel]

import { avanzarSemanaMundo, clubDe, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { jugadoresArgentinos } from '../../engine/internacional/seleccion.js';
import { tablaDeDivision, buscarEquipo } from '../../engine/internacional/ligasEuropa.js';
import { contextoDeEntrenamientoDelUsuario } from '../../engine/internacional/mirandela.js';
import { simularSemana, plantillaTipica } from '../../engine/semana.js';
import { argumento, mundoConUsuario } from './comun.js';

const { azar, mundo, usuario } = mundoConUsuario({ semilla: argumento(0, 1), edad: argumento(1, 23), nivel: argumento(2, 88) });
const partidos = { europa: 0, otros: 0, otrosViviendoAfuera: 0 };
const jugarPartidoDe = (a, b, { nombre = '' } = {}) => {
  if (a !== usuario && b !== usuario) return null;
  if (/\((Portugal|Francia)\)/.test(nombre)) partidos.europa += 1;
  else {
    partidos.otros += 1;
    if (usuario.residencia) partidos.otrosViviendoAfuera += 1;
  }
  return null;
};

// Para comparar la progresión: los argentinos del mundo de 21 a 28 años con nivel de 75 o más, al empezar.
const nivelInicial = new Map(jugadoresArgentinos(mundo).filter((j) => j.edad >= 21 && j.edad <= 28 && nivelGeneral(j) >= 75).map((j) => [j.id, nivelGeneral(j)]));
const semanasAfuera = new Map();

let acepta = null;
let msTotal = 0;
for (let s = 0; s < SEMANAS_POR_ANIO * 2; s++) {
  // La semana del usuario (la arma la interfaz): en Mirandela, la que propone el centro; si no, una típica en su club.
  const enMirandela = contextoDeEntrenamientoDelUsuario(mundo, usuario, azar);
  if (enMirandela) simularSemana(usuario, enMirandela.plantillaSugerida, { azar, profe: enMirandela.profe, nivelSparring: enMirandela.nivelSparring });
  else {
    const club = clubDe(mundo, usuario);
    simularSemana(usuario, plantillaTipica({ edad: usuario.edad, dedicacion: 5, estilo: usuario.estilo, azar }), { azar, club, profe: club.profes[0], nivelSparring: 70 });
  }
  const t0 = Date.now();
  const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, inscripcionesUsuario: { europa: { mercado: acepta ? { acepta } : null } }, jugarPartidoDe });
  msTotal += Date.now() - t0;
  acepta = null;
  const e = r.europa;
  for (const o of e.mercado.ofertasUsuario) {
    if (!usuario.residencia) {
      console.log(mundo.anio, mundo.semana, 'oferta:', o.tipo, o.equipo, `(${o.division})`, `${o.sueldo} €/mes`);
      acepta = o.id;
    }
  }
  for (const f of e.mercado.firmaron) if (f.id === usuario.id) console.log(mundo.anio, mundo.semana, 'firmó con', f.equipo);
  for (const v of e.mercado.volvieron) if (v.id === usuario.id) console.log(mundo.anio, mundo.semana, 'volvió de', v.equipo);
  if (e.concentracion?.ids.includes(usuario.id) && mundo.semana - 1 === e.concentracion.desde) console.log(mundo.anio, 'convocado a la', e.concentracion.nombre);
  if (e.volvieronAEuropa.includes(usuario.id)) console.log(mundo.anio, mundo.semana - 1, 'vino a jugar a Argentina y volvió a Europa');
  for (const j of jugadoresArgentinos(mundo)) if (j.residencia?.tipo === 'temporada') semanasAfuera.set(j.id, (semanasAfuera.get(j.id) ?? 0) + 1);
}

console.log(`Partidos del usuario: ${partidos.europa} en Europa, ${partidos.otros} en otros lados (${partidos.otrosViviendoAfuera} mientras vivía afuera: Campeonato Argentino, selectivos o la Selección)`);
console.log('Contratos:', JSON.stringify(usuario.historial.contratos), '| series en Europa:', usuario.historial.seriesEnEuropa ?? 0, '| títulos:', usuario.historial.titulosEuropa ?? 0);
console.log('Viajes de vuelta:', usuario.historial.viajes.filter((v) => v.destino === 'Argentina').length);
if (usuario.residencia) {
  const { division } = buscarEquipo(mundo.internacional.europa, usuario.residencia.equipoId);
  console.log(`Tabla de ${division.nombre} (temporada ${division.temporada?.nombre ?? 'cerrada'}):`);
  console.table(tablaDeDivision(division, azar));
}

// Progresión en dos años: los que pasaron al menos un año afuera contra los que no salieron.
const grupos = { afuera: [], acá: [] };
for (const j of jugadoresArgentinos(mundo)) {
  if (!nivelInicial.has(j.id)) continue;
  const cambio = nivelGeneral(j) - nivelInicial.get(j.id);
  const semanas = semanasAfuera.get(j.id) ?? 0;
  if (semanas >= SEMANAS_POR_ANIO) grupos.afuera.push(cambio);
  else if (semanas === 0) grupos.acá.push(cambio);
}
const promedio = (l) => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2) : '-');
console.log(`Progresión en 2 años (21 a 28 años, nivel 75 o más): un año o más en Europa ${promedio(grupos.afuera)} (${grupos.afuera.length}), sin salir ${promedio(grupos.acá)} (${grupos.acá.length})`);
console.log(`Tiempo: ${(msTotal / (SEMANAS_POR_ANIO * 2)).toFixed(0)} ms por semana`);
