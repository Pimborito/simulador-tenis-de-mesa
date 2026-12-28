// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

import { FIGURITAS } from './album.js';

const DIVISION_MAS_BAJA = 8;
export const DIFICULTAD = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro' };
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const deCuantos = (actual, min) => ({ texto: `${Math.floor(actual ?? 0)} de ${min}`, parte: (actual ?? 0) / min });
/** Cómo se dice lo que falta, según el dato que mira la meta. Lo que no está acá es un sí o no, o una cuenta. */
const COMO_SE_DICE = {
  'mejores.divisionNro': (actual, { max }, vida) => (actual === null ? { texto: 'Todavía sin división' } : { texto: `Tu mejor: ${vida.mejores.nombreDeLaDivision}`, parte: (DIVISION_MAS_BAJA - actual) / (DIVISION_MAS_BAJA - max) }),
  'mejores.puestoNacional': (actual) => ({ texto: actual === null ? 'Todavía sin puesto' : `Tu mejor: ${actual}°` }),
  'mejores.puestoMundial': (actual) => ({ texto: actual === null ? 'Todavía sin puesto' : `Tu mejor: ${actual}°` }),
  'retiro.edad': () => ({ texto: 'Se sabe al retirarte' }),
};

/** Lo que falta para una figurita: un texto corto y, si se puede medir, qué parte ya está hecha. */
function loQueFalta({ progreso: [primera], alAlcance }, { vida, etapa }) {
  if (alAlcance) return { texto: 'Ganada: llega al cerrar el año', parte: 1 };
  if (etapa === 'jugador' && primera.campo.startsWith('entrenador.')) return { texto: 'De entrenador', parte: null };
  const { campo, actual, min } = primera;
  const { texto, parte = null } = COMO_SE_DICE[campo]?.(actual, primera, vida) ?? (min > 1 ? deCuantos(actual, min) : { texto: 'Todavía no' });
  return { texto, parte: parte === null ? null : Math.min(1, Math.max(0, parte)) };
}

function figuritaDe(meta, contexto) {
  const { numero, nombre, pagina } = FIGURITAS.get(meta.id);
  return { id: meta.id, numero, nombre, pagina, titulo: meta.titulo, metal: meta.dificultad.clave, puntos: contexto.sonLogros ? null : meta.dificultad.puntos, lugar: meta.figurita, cuando: meta.cuando, falta: meta.cumplida ? null : loQueFalta(meta, contexto) };
}

/** Los años seguidos en un mismo club van juntos (los que no tuvo club no cuentan). El club de hoy está aunque todavía no haya cerrado un año. */
export function clubesDe(anios, club) {
  const lista = [];
  for (const a of anios.filter((x) => x.club)) {
    const ultimo = lista.at(-1);
    if (ultimo?.id === a.club.id) { ultimo.hasta = a.anio; ultimo.anios.push(a); } else lista.push({ ...a.club, desde: a.anio, hasta: a.anio, anios: [a] });
  }
  if (club && lista.at(-1)?.id !== club.id) lista.push({ ...club, desde: null, hasta: null, anios: [] });
  return lista.map(({ anios: suyos, ...c }) => ({ ...c, cuantos: suyos.length, partidos: sumar(suyos, 'partidos'), ganados: sumar(suyos, 'ganados'), titulos: juntarTitulos(suyos) })).reverse();
}
const sumar = (lista, que) => lista.reduce((total, x) => total + x[que], 0);
function juntarTitulos(anios) {
  const cuenta = new Map();
  for (const { titulos } of anios) for (const { clave, veces } of titulos) cuenta.set(clave, (cuenta.get(clave) ?? 0) + veces);
  return [...cuenta].map(([clave, veces]) => ({ clave, veces }));
}

function rivalDe(r, partidos) {
  return { ...r, perdidos: r.partidos - r.ganados, ultimos: partidos.flatMap((t) => t.partidos.filter((p) => p.rival?.id === r.id).map((p) => ({ anio: t.anio, torneo: t.titulo, ronda: p.ronda, gano: p.gano, marcador: p.marcador }))) };
}

export function albumALaVista({ estado, legado, historia, partidosPorRival, retrato, fecha }) {
  const { vidaActual: vida, metas, logros, vidasAnteriores } = legado;
  const figuritas = [...metas.lista.map((m) => figuritaDe(m, { vida, etapa: estado.etapa })), ...logros.lista.map((l) => figuritaDe(l, { vida, etapa: estado.etapa, sonLogros: true }))];
  return {
    fecha, saldo: `${legado.album.pegadas} de ${legado.album.total}`, figuritas: new Map(figuritas.map((f) => [f.id, f])), porAbrir: legado.album.porAbrir, sueltas: legado.album.sueltas,
    portada: { retrato, nombre: vida.nombre, club: historia.club, edad: vida.edad, desde: vida.desde, puntaje: Math.round(vida.puntaje), mejores: vida.mejores, partidos: vida.partidos, etapa: estado.etapa },
    titulos: { lista: vida.listaDeTitulos, medallas: vida.medallas },
    anios: [...historia.anios].reverse(), clubes: clubesDe(historia.anios, historia.club),
    rivales: historia.rivales.map((r) => rivalDe(r, partidosPorRival.get(r.id))), vidasAnteriores,
  };
}
