// El botiquín: la ficha médica con la lesión, la vuelta y lo que te protege.

import { imagen } from '../imagenes.js';
import { mayuscula, plural } from '../datos.js';
import { aMano, datosAMano, deCerca, foto } from '../../comun/objetos/piezas.js';

const semanas = (n) => plural(n, 'semana', 'semanas');

function comoEsta({ lesion, volviendo }) {
  if (lesion) return `<p class="sello-medico mal">Lesionado</p>${datosAMano(aMano('Zona', mayuscula(lesion.zona)), aMano('Gravedad', mayuscula(lesion.gravedad)), aMano('Falta', semanas(lesion.semanasRestantes)))}<p class="nota">Hasta que te recuperes, los entrenamientos pasan a descanso.</p>`;
  if (volviendo) return `<p class="sello-medico medio">Volviendo</p>${datosAMano(aMano('Con cuidado', `${semanas(volviendo.semanasRestantes)} más`))}<p class="nota">Ya podés entrenar, pero una recaída es más fácil.</p>`;
  return '<p class="sello-medico bien">Apto</p><p class="nota">Sin lesiones. Podés entrenar y jugar.</p>';
}
const proteccion = (n) => (n ? `Te cuida ${semanas(n)} más` : 'No fuiste hace poco');

export const vistaDelBotiquin = (d) => deCerca(foto(imagen('botiquin')), `<h2>Ficha médica</h2>${comoEsta(d)}<h3>Lo que me cuida</h3>${datosAMano(aMano('Kinesiología', proteccion(d.proteccion.kine)), aMano('Nutrición', proteccion(d.proteccion.nutri)))}<h3>Historia</h3>${datosAMano(aMano('Lesiones en la carrera', d.lesiones || 'Ninguna'))}`, 'receta');
