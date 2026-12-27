// Qué pantallas tienen algo para hacer. Lo usan la habitación y el menú. Función pura: no toca la pantalla.
import { hayAlgoEnElCelular } from '../../celular-01/datos.js';

const tiene = (lista) => lista.length > 0;
/** Las pantallas de la API que hacen falta para saberlo. */
export const DE_DONDE_SALE = { inicio: 'inicioJugador', plantilla: 'plantilla', inscripciones: 'inscripciones', redes: 'redes', cursos: 'cursos', seleccion: 'seleccion', economia: 'economia', legado: 'legado' };

/** Qué pantallas tienen algo para hacer, por el objeto que las abre en la habitación. Ahí llevan el borde dorado y en el menú, también. Uno nuevo se suma acá. */
export function conAlgoParaHacer({ inicio, plantilla, inscripciones, redes, cursos, seleccion, economia, legado }) {
  const { torneos } = inscripciones; const semanaVacia = plantilla.dias.every((d) => d.franjas.every((f) => f.fija || f.actividad.tipo === 'libre'));
  return Object.entries({
    cuaderno: semanaVacia || plantilla.avisoDelPlan,
    laptop: torneos.some((t) => t.puedeAnotarse) && !torneos.some((t) => t.inscripto),
    celular: hayAlgoEnElCelular({ redes, cursos, seleccion, edad: inicio.persona.edad }),
    jugador: inicio.estado.lesion,
    bandera: inicio.competenciasDeLaSemana.some((c) => c.tipo === 'libroPases'),
    lata: economia.enAjuste || economia.saldoNumero < 0,
    album: tiene(legado.album.porAbrir) || tiene(legado.album.sueltas),
  }).filter(([, si]) => si).map(([cual]) => cual);
}
