// De lo que contesta la API a lo que se ve en la pieza. Funciones puras: no tocan la pantalla.
import { hayAlgoEnElCelular } from '../celular-01/datos.js';
import { clubDeHoy, VIVE_ALLA } from '../comun/europa/equipos.js';
import { nivelDeLaLata, plural } from '../lata-01/datos.js';
import { medallaDe } from '../torneos-01/datos.js';

export const TORNEOS_QUE_SE_MIRAN = 200;
const TITULOS_SIN_COPA = ['tmt', 'interescuelas']; // dan medalla; la copa es para los torneos de la federación, los de afuera y el equipo
const CONVOCADO = ['porRanking', 'elegido', 'paseDirecto'];
const tiene = (lista) => lista.length > 0;

/** Lo llamaron a la Selección alguna vez: jugó un selectivo o un torneo con ella, o está en la lista de hoy. */
const loConvocaron = (jugados, { selecciones, selectivos }) => tiene(selecciones) || selectivos.some((s) => CONVOCADO.includes(s.estado)) || jugados.resumen.porTipo.some((t) => ['selectivo', 'continental'].includes(t.tipo));

/** Lo que ganó: qué medallas cuelgan, si hay una copa en el estante y la bandera argentina, para quien fue convocado. */
function loGanado(jugados, titulos, seleccion) {
  const medallas = new Set(jugados.torneos.map(medallaDe)); if (tiene(titulos)) medallas.add('oro');
  return [...['oro', 'plata', 'bronce'].filter((m) => medallas.has(m)).map((m) => `medalla-${m}`), ...(titulos.some((t) => !TITULOS_SIN_COPA.includes(t.clave)) ? ['copa'] : []), ...(loConvocaron(jugados, seleccion) ? ['argentina'] : [])];
}

/** Qué objetos tienen algo para hacer: llevan el borde dorado. */
function conAlgoParaHacer({ inicio, plantilla, inscripciones, redes, cursos, seleccion, economia, legado }) {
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

/** La lesión en dos renglones, para el cartelito al lado del jugador. */
function comoDuele({ lesion, volviendo }) {
  if (lesion) return [lesion.zona, plural(lesion.semanasRestantes, 'semana', 'semanas')];
  return volviendo ? ['Volviendo'] : null;
}

export function piezaALaVista({ inicio, plantilla, inscripciones, redes, cursos, seleccion, economia, historial, legado, jugados }) {
  const { persona, nivel, fecha, saldo, europa } = inicio;
  return {
    persona, nivel, fecha, saldo, club: clubDeHoy(inicio), donde: europa ? VIVE_ALLA : '',
    ganado: loGanado(jugados, legado.vidaActual.listaDeTitulos, seleccion), lata: nivelDeLaLata(economia, historial).nivel, lesion: comoDuele(inicio.estado),
    pendientes: conAlgoParaHacer({ inicio, plantilla, inscripciones, redes, cursos, seleccion, economia, legado }),
  };
}
