// Revisión de los chicos del lugar en los Regionales Abiertos (v0.147.0, engine/nacional/delLugar.js): que ninguna categoría de Menores ni Damas mayores se quede sin jugar, que no
// queden en el mundo ni en el Ranking Nacional, que no ganen de más, y que el usuario que se anota juegue.
// Uso: node pruebas/revisiones/regional-del-lugar.js [semilla]   (~1 min)
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO, SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { crearAzar } from '../../engine/azar.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { avanzarSemanaMundo, crearMundo } from '../../engine/mundo.js';
import { empaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7); const [minimo] = TORNEOS_ABIERTOS.regionalAbierto.delLugar.porCategoria;

console.log('1. Un año de Regionales');
{
  const azar = crearAzar(semilla); const mundo = crearMundo({ azar }); const regionales = []; let deOtros = 0;
  for (let i = 0; i < SEMANAS_POR_ANIO - 1; i++) for (const t of avanzarSemanaMundo(mundo, azar, {}).torneosAbiertos) { if (t.tipo === 'regionalAbierto') regionales.push(t); else deOtros += t.delLugar.length; }
  const categorias = regionales.flatMap((t) => t.competencias.filter((c) => !/maxi/.test(c.clave) && c.clave !== 'honor')); const suyos = new Set(regionales.flatMap((t) => t.delLugar));
  verificar(regionales.length === 7 && categorias.every((c) => !c.noSeJugo && c.inscriptos >= minimo), `en ${regionales.length} Regionales se jugaron las ${categorias.length} categorías, con ${Math.min(...categorias.map((c) => c.inscriptos))} inscriptos o más`);
  verificar(suyos.size > 100 && deOtros === 0, `con ${suyos.size} chicos del lugar, y ninguno en los demás torneos`);
  const conDelPadron = categorias.filter((c) => c.posiciones.some((p) => !suyos.has(p.id)) && c.posiciones.some((p) => suyos.has(p.id))); const ganan = conDelPadron.filter((c) => suyos.has(c.posiciones.find((p) => p.nivel === 1).id)).length;
  verificar(ganan / conDelPadron.length < 0.5, `contra los del padrón ganan ${Math.round((100 * ganan) / conDelPadron.length)} de cada 100`);
  const quedan = [...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((p) => p.jugadores)].filter((j) => suyos.has(j.id)).length; const { resultados, tablas } = mundo.rankingNacional;
  verificar(quedan === 0 && !resultados.some((r) => suyos.has(r.participante)) && !Object.values(tablas).flat().some((f) => suyos.has(f.participante)), 'no quedan en el mundo ni en el Ranking Nacional');
}

console.log('2. El usuario se anota a cada uno');
for (const [sexo, edad, categorias] of [['f', 12, ['sub13', 'sub15']], ['m', 9, ['sub11']], ['f', 15, ['sub17']]]) {
  const p = crearPartida({ semilla, arranque: 'deChico', sexo }); p.usuario.edad = edad; p.usuario.tmt.perfil = null; const j = crearJuego({ partida: p, autoguardar: false }); j.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const semanas = new Set(EVENTOS_CALENDARIO.filter((e) => e.tipo === 'regionalAbierto').map((e) => e.semana)); let anotado = 0; const sinJugar = [];
  while (p.mundo.semana <= Math.max(...semanas)) {
    p.economia.saldo = 5e7; Object.assign(p.usuario.estado, { lesion: null, estres: 20 });
    const suyo = j.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.torneos.find((t) => t.tipo === 'regionalAbierto');
    if (suyo) { const r = j.enviar({ tipo: 'inscribir', clave: suyo.clave, categorias }); if (r.ok) anotado += 1; else sinJugar.push(r.motivo); }
    j.enviar({ tipo: 'continuar' });
    for (let k = 0; k < 60 && j.enviar({ tipo: 'estado' }).estado.estado === 'frenoPendiente'; k++) { const { frenos = [], freno } = j.enviar({ tipo: 'estado' }).estado; for (const f of [freno, ...frenos]) if (f?.tipo === 'inscripcionesSinJugar') sinJugar.push(f.texto); j.enviar({ tipo: 'responderTodos' }); }
  }
  const filas = p.carrera.torneos.filter((t) => /Regional/.test(t.nombre ?? '') || t.tipo === 'regionalAbierto'); const texto = JSON.stringify(j.enviar({ tipo: 'ver', pantalla: 'torneosJugados' }).datos);
  const sinGente = sinJugar.filter((x) => !/la Liga de Equipos/.test(x)); // con la Liga el mismo fin de semana juega con su equipo, y ya se lo avisa la inscripción
  verificar(anotado >= 5 && filas.length >= (anotado - sinJugar.length) * categorias.length && !sinGente.length, `${sexo === 'f' ? 'una chica' : 'un chico'} de ${edad} en ${categorias.join(' y ')}: se anotó a ${anotado} y jugó ${filas.length} veces${sinGente.length ? `; no jugó: ${sinGente.join(' / ')}` : ''}`);
  verificar(!/undefined|NaN/.test(texto) && empaquetar(p).length > 0, 'los torneos jugados se leen bien y la partida se guarda');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
