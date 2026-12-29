// Revisión de cómo va su equipo en la Liga y la Copa (v0.150.0) y de qué hizo en los torneos por equipos aunque él no jugara.
// Mira engine/equipos/comoVa.js, engine/liga/comoVa.js, engine/copa/comoVa.js, api/vistas/torneosPorEquipos.js, `equipo` de `torneosJugados` y la migración 29 → 30.
// Uso: node pruebas/revisiones/torneos-por-equipos.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { etapasDeLaCopa } from '../../engine/copa/comoVa.js';
import { proximaFechaDelEquipo } from '../../engine/equipos/comoVa.js';
import { etapasDeLaLiga } from '../../engine/liga/comoVa.js';
import { desempaquetar, empaquetar } from '../../guardado/formato.js';
import { equipoDeUnJugador } from '../../engine/nacional/sistemaFatm.js';
import { migrar } from '../../guardado/migraciones.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

/** Una partida de uno de 22 de los mejores del país: juega la Liga y la Copa, y viaja al Campeonato Argentino y con la Selección. */
function abrir() {
  const partida = crearPartida({ semilla, arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'pudiente' });
  const { usuario: u } = partida;
  for (const k of Object.keys(u.atributos)) { u.atributos[k] = 92; u.techos[k] = 94; }
  u.tmt.rating = 1500;
  pasarAFetemba(partida, { sigueEnTmt: true });
  partida.economia.saldo = 3e7;
  const juego = crearJuego({ partida, autoguardar: false });
  return { partida, ver: (pantalla, parametros = {}) => juego.enviar({ tipo: 'ver', pantalla, ...parametros }).datos };
}
const { partida, ver } = abrir();
const { mundo, usuario } = partida;
const etapasDeTodo = () => [...Object.values(mundo.liga.categorias).map((c) => ({ equipos: c.equipos, etapas: etapasDeLaLiga(c, mundo.semana) })), ...(mundo.copa.anio ? [{ equipos: mundo.copa.equipos, etapas: etapasDeLaCopa(mundo.copa, mundo.semana) }] : [])];
const bienEscrito = (datos) => !/undefined|NaN|\{\w+\}|—/.test(JSON.stringify(datos));

console.log('1. Antes de empezar');
{
  const v = ver('torneosPorEquipos');
  verificar(v.edicion === null && v.motivo && v.torneos.length === 2 && !v.ediciones.length, `lo dice ("${v.motivo}")`);
}

console.log('\n2. Dos años, semana a semana');
const cuenta = { anunciadas: 0, distintas: 0, sinAnunciar: 0, vistas: 0, malEscritas: 0, tablas: 0, malaTabla: 0, azar: 0, marcadas: 0 };
const lugares = new Set();
const viejas = []; // partidas de cada etapa, para la migración
for (let i = 0; i < 104; i++) {
  // Lo que se anuncia para esta semana, de cada equipo, contra lo que pasa. Un equipo puede jugar más en la misma fecha: el play-off sigue y, si la etapa se cerró, se completa.
  const anunciadas = etapasDeTodo().flatMap(({ equipos, etapas }) => equipos.map((e) => ({ id: e.id, ...proximaFechaDelEquipo(etapas, e.id) }))).filter((x) => x.semana === mundo.semana && x.rivales.length);
  const { mundo: r, frenos } = jugarSemana(partida, decisionesDeLaSemana(partida));
  responderFrenos(partida, frenos);
  const jugadas = [...(r.liga?.series ?? []), ...(r.copa?.series ?? [])].map((s) => s.ids);
  for (const { id, rivales } of anunciadas) { cuenta.anunciadas += 1; if (!rivales.every((rival) => jugadas.some((ids) => ids.includes(id) && ids.includes(rival)))) cuenta.distintas += 1; }
  if (jugadas.length) {
    const antes = JSON.stringify(partida.azar.obtenerEstado());
    for (const torneo of ['liga', 'copa']) {
      const v = ver('torneosPorEquipos', { torneo });
      for (const { clave } of v.categorias.length ? v.categorias : [{ clave: undefined }]) {
        const deUna = ver('torneosPorEquipos', { torneo, categoria: clave });
        cuenta.vistas += 1;
        if (!bienEscrito(deUna)) cuenta.malEscritas += 1;
        for (const z of deUna.etapas.flatMap((e) => e.zonas)) {
          cuenta.tablas += 1;
          const jugadasDeLaZona = z.fechas.filter((f) => f.jugada).flatMap((f) => f.series);
          const total = z.fechas.flatMap((f) => f.series).length;
          const bien = z.tabla.reduce((s, f) => s + f.jugados, 0) === jugadasDeLaZona.length * 2 && total === (z.tabla.length * (z.tabla.length - 1)) / 2 && z.tabla.every((f, k) => f.jugados === f.ganados + f.perdidos && (!k || f.puntos <= z.tabla[k - 1].puntos));
          if (!bien) cuenta.malaTabla += 1;
        }
      }
      for (const t of v.tusEquipos) { lugares.add(t.lugar.texto); if (t.esElTuyo && v.categorias.every((c) => c.esLaTuya === (c.clave === t.parte.clave))) cuenta.marcadas += 1; else errores += 1; }
    }
    if (JSON.stringify(partida.azar.obtenerEstado()) !== antes) cuenta.azar += 1;
    const etapa = `${Object.values(mundo.liga.categorias).map((c) => c.etapa).join()}-${mundo.copa.etapa}`;
    if (!viejas.some((x) => x.etapa === etapa)) viejas.push({ etapa, texto: empaquetar(partida) });
  }
}
verificar(cuenta.anunciadas > 500 && !cuenta.distintas, `cada equipo jugó contra quien se anunciaba (${cuenta.anunciadas} fechas de equipos)`);
verificar(!cuenta.malEscritas && !cuenta.azar, `las ${cuenta.vistas} vistas están bien escritas y no gastan azar`);
verificar(!cuenta.malaTabla, `las ${cuenta.tablas} tablas cierran con las series de sus fechas, jugadas y por jugar`);
verificar(cuenta.marcadas > 20, `su equipo está marcado (${[...lugares].join('; ')})`);

console.log('\n3. Las ediciones terminadas');
for (const torneo of ['liga', 'copa']) {
  const v = ver('torneosPorEquipos', { torneo, edicion: 'anterior' });
  const partes = torneo === 'liga' ? v.categorias.map((c) => ver('torneosPorEquipos', { torneo, edicion: 'anterior', categoria: c.clave })) : [v];
  const finales = partes.flatMap((p) => p.podios.map((podio) => {
    const cruces = p.etapas.at(-1).llaves.find((l) => l.texto === podio.llave).cruces;
    const final = cruces.find((c) => c.ronda === 'Final');
    return [final.local, final.visitante][final.ganador].id === podio.campeon.id && cruces.every((c) => c.jugada);
  }));
  verificar(v.edicion.clave === 'anterior' && v.edicion.terminada && finales.length >= 3 && finales.every(Boolean), `${v.edicion.texto}: ${finales.length} campeones, los mismos que ganaron cada final`);
  const [t] = v.tusEquipos;
  verificar(t && t.proxima === null && t.jugadas === t.series.length && t.series.every((s) => s.esDelTuyo && s.marcador) && t.plantel.some((j) => j.sosVos), `${t?.nombre}: ${t?.lugar.texto}, ${t?.ganadas} de ${t?.jugadas} series ganadas, ${t?.conVos} con él`);
}

console.log('\n4. Su equipo en los torneos de una semana');
{
  const filas = ver('torneosJugados', { porPagina: 200 }).torneos;
  const conEquipo = filas.filter((f) => f.equipo);
  const tipos = [...new Set(conEquipo.map((f) => f.tipo))];
  verificar(tipos.includes('nacional') && tipos.includes('continental') && bienEscrito(conEquipo), `el Campeonato Argentino y los de la Selección lo traen (${conEquipo.length} torneos)`);
  verificar(conEquipo.every((f) => f.modalidad === 'equipos' && f.equipo.companeros.length >= 2 && f.equipo.series.length && f.equipo.series.every((s) => s.rival && s.ronda && s.gano === (s.partidos[0] > s.partidos[1]))), `con sus compañeros y cada serie (${conEquipo[0]?.equipo.series.map((s) => `${s.ronda}, ${s.rival}: ${s.marcador}${s.jugasteVos ? '' : ' sin él'}`).join('; ')})`);
  verificar(conEquipo.every((f) => (f.equipo.jugasteVos > 0) === (f.partidos.length > 0)), 'las series que jugó coinciden con sus partidos');
  const equipo = (nombre, ...ids) => ({ nombre, jugadores: ids.map((id) => ({ id })) });
  const [suyo, rival] = [equipo('Los suyos', 'yo', 'a', 'b', 'c'), equipo('Rival', 'x', 'y', 'z')];
  const series = [{ ronda: 'De otra', equipos: [rival, equipo('Otro', 'o')], partidos: [3, 0], ganador: 0, jugaron: ['x'] }, { ronda: 'Final', equipos: [rival, suyo], partidos: [1, 3], ganador: 1, jugaron: ['a', 'b', 'c', 'x', 'y', 'z'] }];
  const sinJugar = equipoDeUnJugador({ series }, { series: 0 }, 'yo');
  verificar(JSON.stringify(sinJugar) === JSON.stringify({ companeros: ['a', 'b', 'c'], series: [{ ronda: 'Final', rival: 'Rival', partidos: [3, 1], gano: true, jugo: false }] }), 'campeón sin jugar: quedan sus compañeros y la serie');
  verificar(equipoDeUnJugador({ series }, { series: 0 }, 'nadie') === null, 'quien no estuvo en ningún equipo no trae nada');
  const deSerie = filas.filter((f) => f.serie);
  verificar(deSerie.length && deSerie.every((f) => f.serie.marcador && f.serie.ganada === (f.serie.partidos[0] > f.serie.partidos[1])), `cada serie de la Liga y de la Copa trae su resultado (${deSerie.length})`);
}

console.log('\n5. Una partida de antes');
{
  /** Vuelve la Liga y la Copa a la forma del formato 29. */
  const comoAntes = (p) => {
    const { liga, copa } = p.mundo;
    const conDetalle = (zona) => { zona.series = zona.series.map(({ jugadores, semana, ...s }) => ({ ...s, detalle: s.wo === null ? [{ ids: jugadores }] : [] })); };
    for (const c of Object.values(liga.categorias)) {
      if (['playoff', 'terminada'].includes(c.etapa)) c.zonas = c.cerradas.at(-1).zonas.map((z) => ({ ...z, rondas: [], siguiente: 0 }));
      c.zonas.forEach(conDetalle);
      delete c.cerradas; delete c.playoff;
    }
    delete liga.anterior; delete copa.anterior; delete copa.playoff;
    [...Object.values(copa.zonas1), ...Object.values(copa.zonas2)].forEach(conDetalle);
    copa.resultados.reclasificacion &&= copa.resultados.reclasificacion.map(({ arriba, abajo, ids, ganador }) => ({ arriba, abajo, ids, ganador: ids[ganador] }));
    p.version = 29;
    return p;
  };
  const textos = [];
  const bien = viejas.map(({ texto }) => {
    const p = migrar(comoAntes(desempaquetar(texto)), 29, 30);
    const juego = crearJuego({ partida: p, autoguardar: false });
    const vistas = ['liga', 'copa'].map((torneo) => juego.enviar({ tipo: 'ver', pantalla: 'torneosPorEquipos', torneo }));
    textos.push(...vistas.flatMap((v) => v.datos.tusEquipos.map((t) => t.lugar.texto)));
    for (let i = 0; i < 8; i++) responderFrenos(p, jugarSemana(p, decisionesDeLaSemana(p)).frenos);
    return vistas.every((v) => v.ok && bienEscrito(v.datos)) && juego.enviar({ tipo: 'ver', pantalla: 'torneosPorEquipos' }).ok;
  });
  verificar(bien.every(Boolean), `se convierte y sigue desde cualquier etapa (${bien.length}): ${[...new Set(textos)].join('; ')}`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
