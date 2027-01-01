// El trabajador de la prueba: los casos de este prototipo (ver `comun/trabajador.js`).

import { armarSituacion } from '../../../../engine/vidaDePrueba/situaciones.js';
import { atender } from '../../comun/trabajador.js';
import { CASOS, NICO } from './casos.js';

const casos = CASOS.map((c) => (c.situacion ? { ...c, crear: () => armarSituacion(c.situacion, { semilla: 7, nombre: NICO.nombre, sexo: NICO.sexo }) } : c));

atender({ casos, nuevo: NICO, partidas: new URL('../../comun/prueba/partidas/', import.meta.url) });
