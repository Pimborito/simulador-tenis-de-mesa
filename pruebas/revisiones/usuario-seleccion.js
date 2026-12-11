// Revisión del jugador del usuario con la Selección en dos años: selectivos, torneos continentales y torneos de afuera
// por selección (Mundial, JJOO). Con nivel 92 queda afuera; con 102, titular (semilla 3). Ir a los JJOO 2028 depende de
// cómo le vaya: hasta la v0.22, con la semilla 3 iba; desde la v0.23 (el mundo arranca con Europa) sale tercero en
// el Sudamericano y el Panamericano y no lo eligen.
// Uso: node pruebas/revisiones/usuario-seleccion.js [semilla] [edad] [nivel]

import { avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { puestoMundial } from '../../engine/internacional/rankingMundial.js';
import { jugadoresArgentinos } from '../../engine/internacional/seleccion.js';
import { argumento, mundoConUsuario, contadorDePartidos, semanaDelUsuario } from './comun.js';

const { azar, mundo, usuario } = mundoConUsuario({ semilla: argumento(0, 3), edad: argumento(1, 22), nivel: argumento(2, 102), techo: argumento(2, 102) + 4 });
const contador = contadorDePartidos(usuario);
for (let s = 0; s < SEMANAS_POR_ANIO * 2; s++) {
  semanaDelUsuario(mundo, usuario, azar);
  const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, jugarPartidoDe: contador.jugarPartidoDe });
  for (const sel of r.selectivos) {
    if (sel.convocados.includes(usuario.id)) console.log(mundo.anio, sel.nombre, 'titular:', sel.titulares.includes(usuario.id), 'partidos', contador.partidos);
  }
  for (const c of r.continentales) {
    if (c.viajaron.includes(usuario.id)) console.log(mundo.anio, c.nombre, 'viajó; medallas', JSON.stringify(usuario.historial.medallasInternacionales), 'partidos', contador.partidos);
  }
  for (const c of r.internacional) {
    if (c.usuario) console.log(mundo.anio, c.nombre, JSON.stringify(c.usuario), 'ronda', c.argentinos.find((a) => a.id === usuario.id)?.ronda ?? '-');
  }
}
console.log('puesto mundial', puestoMundial(mundo.internacional.ranking, 'mayores', usuario.id), 'nivel', nivelGeneral(usuario).toFixed(1),
  'reputación', JSON.stringify(usuario.reputacion?.valores));
const mejores = jugadoresArgentinos(mundo, usuario)
  .filter((j) => j.sexo === usuario.sexo && j.edad >= 18)
  .map((j) => ({ id: j.id, usuario: j === usuario, nivel: Number(nivelGeneral(j).toFixed(1)), rating: j.ratingFatm }))
  .sort((a, b) => b.nivel - a.nivel)
  .slice(0, 10);
console.table(mejores);
console.log('Selección de mayores del año:', JSON.stringify(mundo.internacional.seleccion.porAnio[mundo.anio]?.[`mayores-${usuario.sexo}`]));
