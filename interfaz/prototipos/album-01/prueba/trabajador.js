// El trabajador de la prueba: los casos de este prototipo y lo que la API todavía no dice (ver `comun/trabajador.js` y `historia.js`).

import { atender } from '../../comun/trabajador.js';
import { NICO } from '../../placard-01/prueba/casos.js';
import { CASOS } from './casos.js';
import { historia } from './historia.js';

atender({ casos: CASOS, nuevo: NICO, partidas: new URL('./partidas/', import.meta.url), propios: { historia } });
