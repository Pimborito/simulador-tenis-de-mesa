// Revisión del jugador del usuario en lo nacional: que viaje al Campeonato Argentino y juegue sus partidos.
// Uso: node pruebas/revisiones/usuario-nacional.js [semilla] [edad] [nivel]

import { avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { argumento, mundoConUsuario, contadorDePartidos, semanaDelUsuario } from './comun.js';

const { azar, mundo, usuario } = mundoConUsuario({ semilla: argumento(0, 3), edad: argumento(1, 22), nivel: argumento(2, 85), techo: argumento(2, 85) + 10 });
const contador = contadorDePartidos(usuario);
for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
  semanaDelUsuario(mundo, usuario, azar);
  const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, jugarPartidoDe: contador.jugarPartidoDe });
  if (r.nacional) {
    console.log('Campeonato Argentino; viajó:', r.nacional.jugaron.includes(usuario.id), 'partidos del usuario:', contador.partidos,
      'títulos:', usuario.historial.titulosNacionales, 'nivel', nivelGeneral(usuario).toFixed(1));
  }
}
