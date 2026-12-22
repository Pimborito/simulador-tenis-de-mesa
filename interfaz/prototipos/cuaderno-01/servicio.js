// La conexión con la API, con el trabajador que arma los casos de `prueba/casos.js`.

import { crearServicio } from '../comun/servicio.js';

export const { iniciar, enviar, ver } = crearServicio(new URL('./prueba/trabajador.js', import.meta.url));
