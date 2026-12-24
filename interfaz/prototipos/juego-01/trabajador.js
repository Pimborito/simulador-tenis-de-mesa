// El trabajador del juego: uno solo para todas las pantallas. Suma los mensajes propios de cada una.
import { atender } from '../comun/vidas/atender.js';
import { sortear } from '../crear-01/sortear.js';

atender({ sortear });
