// El trabajador de la prueba: los casos de este prototipo (ver `comun/trabajador.js`).

import { atender } from '../../comun/trabajador.js';
import { CASOS, NICO } from './casos.js';

atender({ casos: CASOS, nuevo: NICO, partidas: new URL('../../placard-01/prueba/partidas/', import.meta.url) });
