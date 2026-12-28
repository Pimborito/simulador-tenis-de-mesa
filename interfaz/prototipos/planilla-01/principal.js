// Planilla 01 suelta, con los casos de prueba: la misma pantalla del juego.
import { abrirSuelta } from '../comun/pantalla/suelta.js';
import { pantalla } from './pantalla.js';
import { CASOS } from './prueba/casos.js';

abrirSuelta({ pantalla, casos: CASOS, trabajador: new URL('./prueba/trabajador.js', import.meta.url), conSemana: true });
