// La heladera suelta, con los casos de prueba: la misma pantalla del juego.
import { abrirSuelta } from '../comun/pantalla/suelta.js';
import { pantalla, pantallaDelEntrenador } from './pantalla.js';
import { CASOS } from './prueba/casos.js';

const deEntrenador = new URLSearchParams(location.search).get('etapa') === 'entrenador';
abrirSuelta({ pantalla: deEntrenador ? pantallaDelEntrenador : pantalla, casos: CASOS.filter((c) => c.etapa === (deEntrenador ? 'entrenador' : 'jugador')), trabajador: new URL('./prueba/trabajador.js', import.meta.url), conSemana: true });
