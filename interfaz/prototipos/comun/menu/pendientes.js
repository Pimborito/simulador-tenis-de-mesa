// Qué pantallas tienen algo para hacer, en cada etapa. Lo usan la habitación, la oficina y el menú. Funciones puras: no tocan la pantalla.
import { hayAlgoEnElCelular } from '../../celular-01/datos.js';
import { hayAlgoEnElCelularDelEntrenador } from '../../celular-01/datos-del-entrenador.js';

const tiene = (lista) => lista.length > 0;
/** Las pantallas de la API que hacen falta para saberlo. */
export const DE_DONDE_SALE = { inicio: 'inicioJugador', plantilla: 'plantilla', inscripciones: 'inscripciones', redes: 'redes', cursos: 'cursos', seleccion: 'seleccion', economia: 'economia', legado: 'legado', familia: 'familia', bienes: 'bienes' };

/** Qué pantallas tienen algo para hacer, por el objeto que las abre en la habitación. Ahí llevan el borde dorado y en el menú, también. Uno nuevo se suma acá. */
export function conAlgoParaHacer({ inicio, plantilla, inscripciones, redes, cursos, seleccion, economia, legado, familia, bienes }) {
  const { torneos } = inscripciones; const semanaVacia = plantilla.dias.every((d) => d.franjas.every((f) => f.fija || f.actividad.tipo === 'libre'));
  return Object.entries({
    cuaderno: semanaVacia || plantilla.avisoDelPlan,
    laptop: torneos.some((t) => t.puedeAnotarse) && !torneos.some((t) => t.inscripto),
    celular: hayAlgoEnElCelular({ redes, cursos, seleccion, edad: inicio.persona.edad, concentracion: inicio.concentracion }),
    jugador: inicio.estado.lesion,
    bandera: inicio.competenciasDeLaSemana.some((c) => c.tipo === 'libroPases'),
    lata: plataEnRojo(economia),
    album: figuritasPorPegar(legado),
    retrato: enCasaPasaAlgo(familia, bienes),
  }).filter(([, si]) => si).map(([cual]) => cual);
}

/** La lata, el álbum y el portarretratos piden algo por lo mismo en las dos etapas. */
const plataEnRojo = (economia) => economia.enAjuste || economia.saldoNumero < 0;
const figuritasPorPegar = (legado) => tiene(legado.album.porAbrir) || tiene(legado.album.sueltas);
const enCasaPasaAlgo = ({ hayFamilia, pareja, hijos }, { lugar, arreglo }) => hayFamilia && ([pareja, ...hijos].some((p) => p?.enCrisis) || Boolean(lugar.falta || arreglo));

/** Las del entrenador: las pantallas de la API y, de lo que ya anda, por el objeto que lo abre en la oficina. */
export const DE_DONDE_SALE_ENTRENADOR = { inicio: 'inicio', plantel: 'plantel', economia: 'economia', legado: 'legado', redes: 'redes', cursos: 'cursos', familia: 'familia', bienes: 'bienes' };
export const conAlgoParaHacerElEntrenador = ({ plantel, inicio, economia, legado, redes, cursos, familia, bienes }) => Object.entries({
  celular: hayAlgoEnElCelularDelEntrenador({ redes, cursos }), pizarra: plantel.conAviso, tablilla: inicio.acciones.quedan > 0, lata: plataEnRojo(economia), album: figuritasPorPegar(legado), retrato: enCasaPasaAlgo(familia, bienes),
}).filter(([, si]) => si).map(([cual]) => cual);
