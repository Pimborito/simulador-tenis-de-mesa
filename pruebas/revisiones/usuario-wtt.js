// Revisión del jugador del usuario en los WTT en un año: se anota en los torneos pedidos (ids de torneosParaAnotarse),
// juega su cuadro partido por partido, viaja, paga y suma al ranking mundial.
// Uso: node pruebas/revisiones/usuario-wtt.js [semilla] [edad] [nivel] [ids separados por coma]
// Ejemplo: node pruebas/revisiones/usuario-wtt.js 3 17 92 youthContender-10,youthContender-23,contender-28

import { avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { torneosParaAnotarse } from '../../engine/internacional/mundoExterior.js';
import { puestoMundial } from '../../engine/internacional/rankingMundial.js';
import { argumento, mundoConUsuario, contadorDePartidos, semanaDelUsuario } from './comun.js';

const { azar, mundo, usuario } = mundoConUsuario({ semilla: argumento(0, 3), edad: argumento(1, 17), nivel: argumento(2, 92) });
const torneos = (process.argv[5] ?? 'youthContender-10,youthContender-23,youthStarContender-24,contender-28').split(',');
const deAmerica = torneosParaAnotarse(mundo.anio).filter((t) => t.sede === 'america');
console.log('Torneos de América para anotarse:', deAmerica.map((t) => `${t.id} ${t.nombre}`).join(' | '));

const contador = contadorDePartidos(usuario);
const esDelUsuario = (a) => a.id === usuario.id || a.ids?.includes(usuario.id);
for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
  const semana = mundo.semana;
  semanaDelUsuario(mundo, usuario, azar);
  const r = avanzarSemanaMundo(mundo, azar, {
    jugadorUsuario: usuario, inscripcionesUsuario: { internacional: { torneos } }, jugarPartidoDe: contador.jugarPartidoDe,
  });
  for (const c of r.internacional) {
    if (!c.usuario && !c.argentinos.some(esDelUsuario)) continue;
    console.log(`sem ${semana} ${c.nombre}: ${c.inscriptos} inscriptos; usuario ${JSON.stringify(c.usuario ?? null)}; ronda ${c.argentinos.find(esDelUsuario)?.ronda ?? '-'}`);
  }
}
console.log('partidos del usuario', contador.partidos);
console.log('viajes', JSON.stringify(usuario.historial.viajes));
for (const lista of ['sub17', 'sub19', 'mayores']) console.log(`puesto mundial ${lista}:`, puestoMundial(mundo.internacional.ranking, lista, usuario.id));
