// El trabajador de la prueba: los casos de este prototipo y las condiciones de los préstamos (ver `comun/trabajador.js`).

import { atender } from '../../comun/trabajador.js';
import { CASOS, NICO } from './casos.js';
import { condicionesDePrestamo } from './condiciones.js';

atender({ casos: CASOS, nuevo: NICO, partidas: new URL('../../placard-01/prueba/partidas/', import.meta.url), propios: { condicionesDePrestamo } });
