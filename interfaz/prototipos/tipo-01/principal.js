// Tipo 01 suelto, con los casos de prueba: la pantalla para elegir qué tipo de entrenador ser.
import { abrirSuelta } from '../comun/pantalla/suelta.js';
import { pantalla } from './pantalla.js';
import { CASOS } from './prueba/casos.js';

abrirSuelta({ pantalla, casos: CASOS, trabajador: new URL('./prueba/trabajador.js', import.meta.url) });
