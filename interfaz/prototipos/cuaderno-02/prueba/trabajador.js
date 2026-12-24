// El trabajador de la prueba: los casos de este prototipo (ver `comun/trabajador.js`).

import { planDelProfe } from '../../../../engine/carrera/planDelProfe.js';
import { atender } from '../../comun/trabajador.js';
import { NICO } from '../../placard-01/prueba/casos.js';
import { CASOS } from './casos.js';

atender({
  casos: CASOS.map((c) => ({ ...c, preparar: (partida) => c.preparar?.(partida, { planDelProfe }) })),
  nuevo: NICO, partidas: new URL('../../recorrido-01/prueba/partidas/', import.meta.url),
});
