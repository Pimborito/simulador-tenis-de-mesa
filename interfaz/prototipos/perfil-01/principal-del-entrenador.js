// El perfil del entrenador suelto, con los casos de prueba: la misma pantalla del juego.
import { abrirSuelta } from '../comun/pantalla/suelta.js';
import { pantalla } from './entrenador.js';
import { CASOS } from './prueba/casos-del-entrenador.js';

abrirSuelta({ pantalla, casos: CASOS, trabajador: new URL('./prueba/trabajador-del-entrenador.js', import.meta.url) });
