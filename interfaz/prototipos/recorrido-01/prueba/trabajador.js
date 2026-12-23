// El trabajador de la prueba: los casos de este prototipo (ver `comun/trabajador.js`) y, hasta que lo mande la API, el valor entero de cada atributo.

import { atender } from '../../comun/trabajador.js';
import { NICO } from '../../placard-01/prueba/casos.js';
import { CASOS } from './casos.js';

atender({
  casos: CASOS, nuevo: NICO, partidas: new URL('./partidas/', import.meta.url),
  propios: { valoresDeAtributos: ({ usuario }) => ({ ok: true, valores: { ...usuario.atributos } }) },
});
