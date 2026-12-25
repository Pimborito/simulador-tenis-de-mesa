// Revisión de las dos decisiones grandes del jugador (v0.126.0): qué se sabe antes de pedir la recategorización y desde cuándo se puede dejar de jugar.
// Mira engine/carrera/recategorizacion.js, engine/carrera/partida.js y api/acciones.js.
// Uso: node pruebas/revisiones/recategorizarse-y-retirarse.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { aniosInactivo, dondeQuedaria, recategorizar, referenciaDeDivisiones } from '../../engine/carrera/recategorizacion.js';
import { crearAzar } from '../../engine/azar.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { PASE_A_ENTRENADOR, RECATEGORIZACION } from '../../data/carrera.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { argumento } from './comun.js';

const semilla = argumento(0, 7);
let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const FECHAS_POR_ANIO = EVENTOS_CALENDARIO.filter((e) => e.tipo === 'superSerieTC').length;
/** Un adulto federado que lleva esos años sin jugar, con todos sus atributos en ese nivel. */
function sinJugar(anios, nivel = 55) {
  const partida = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  Object.assign(partida.usuario.federacion, { puntos: 1500, puntosPublicados: 1500, division: 'tercera', posicion: null, inactivo: anios > 0, fechasSinJugar: Math.round(anios * FECHAS_POR_ANIO) });
  for (const clave of Object.keys(ATRIBUTOS)) partida.usuario.atributos[clave] = nivel;
  return partida;
}
const accionDe = (partida, id) => crearJuego({ partida }).enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === id);

console.log('1) La recategorización antes de pedirla');
verificar(!accionDe(sinJugar(0), 'pedirRecategorizacion'), 'el que está activo no la ve');
{
  const casi = accionDe(sinJugar(3.5), 'pedirRecategorizacion');
  verificar(casi?.disponible === false && casi.anios === 3 && casi.hacenFalta === RECATEGORIZACION.aniosInactivo, `con 3 años y medio: "${casi?.motivo}"`);
  verificar(/menos de uno/.test(accionDe(sinJugar(0.5), 'pedirRecategorizacion')?.motivo), 'con medio año dice que lleva menos de uno');
  const limite = sinJugar(RECATEGORIZACION.aniosInactivo);
  verificar(accionDe(limite, 'pedirRecategorizacion').disponible && aniosInactivo(limite.usuario) === RECATEGORIZACION.aniosInactivo, 'justo a los 5 años ya se puede');
  verificar(crearJuego({ partida: sinJugar(3.5) }).enviar({ tipo: 'accion', id: 'pedirRecategorizacion' }).ok === false, 'pedirla antes se rechaza');
}

console.log('2) Dónde quedaría, contra lo que después pasa');
for (const nivel of [30, 46, 52, 60, 80]) {
  const partida = sinJugar(6, nivel);
  const { quedaria, anios } = accionDe(partida, 'pedirRecategorizacion');
  const referencia = referenciaDeDivisiones(partida.mundo.jugadores);
  const veces = {}; const azar = crearAzar(semilla); const N = 4000;
  for (let i = 0; i < N; i++) {
    const { division } = recategorizar({ ...partida.usuario, federacion: { ...partida.usuario.federacion }, historial: {} }, referencia, azar);
    veces[division] = (veces[division] ?? 0) + 1;
  }
  const lejos = Math.max(...quedaria.map((q) => Math.abs(q.chance - (100 * (veces[q.division] ?? 0)) / N)));
  verificar(anios === 6 && lejos <= 3 && quedaria.every((q) => q.divisionTexto && q.puntos > 0), `nivel ${nivel}: ${quedaria.map((q) => `${q.divisionTexto} ${q.chance} %`).join(', ')} (a ${lejos.toFixed(1)} puntos de lo que pasa)`);
}
{
  const partida = sinJugar(6);
  const posibles = dondeQuedaria(partida.usuario, referenciaDeDivisiones(partida.mundo.jugadores));
  const antes = JSON.stringify(partida.azar.obtenerEstado()); accionDe(partida, 'pedirRecategorizacion');
  verificar(antes === JSON.stringify(partida.azar.obtenerEstado()), 'mirarla no gasta azar');
  const r = crearJuego({ partida }).enviar({ tipo: 'accion', id: 'pedirRecategorizacion' });
  const quedo = posibles.find((x) => x.division === partida.usuario.federacion.division);
  verificar(r.ok && (!quedo || quedo.puntos === partida.usuario.federacion.puntos), 'al pedirla queda con los puntos que decía');
  verificar(accionDe(partida, 'pedirRecategorizacion')?.disponible !== true, 'y no se puede pedir de nuevo enseguida');
}

console.log('3) Dejar de jugar');
{
  const chico = crearPartida({ semilla, arranque: 'deChico' });
  const accion = accionDe(chico, 'retirarse');
  verificar(accion.disponible === false && accion.desdeEdad === PASE_A_ENTRENADOR.retiroDesdeEdad, `a los ${chico.usuario.edad}: "${accion.motivo}"`);
  let tiro = false; try { retirarse(chico); } catch { tiro = true; }
  verificar(tiro && chico.etapa === 'jugador' && !crearJuego({ partida: chico }).enviar({ tipo: 'accion', id: 'retirarse' }).ok, 'y no lo deja de ninguna manera');
  chico.usuario.edad = 17; verificar(!accionDe(chico, 'retirarse').disponible, 'a los 17 tampoco');
  chico.usuario.edad = 18; verificar(accionDe(chico, 'retirarse').disponible, 'a los 18 sí');
  verificar(crearJuego({ partida: chico }).enviar({ tipo: 'accion', id: 'retirarse' }).ok && chico.etapa === 'entrenador', 'y pasa a entrenador');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
