// Lo que cambió cada atributo del usuario en la semana y por qué (v0.104.0): las sesiones, las series y el análisis de video, haber entrenado poco, la edad y los partidos.
// Función pura sobre lo ya calculado: no cambia nada de la semana ni gasta azar. Queda en `partida.ultimaSemana.atributos`.

/** Menos que esto es ruido de las cuentas con decimales, no un cambio. */
const RUIDO = 1e-9;

/**
 * @param {object} fotos los atributos exactos: `antes` de la semana, `trasEntrenar` (con el cierre semanal ya hecho) y `despues` de los partidos
 * @param {{ sesiones: Array, lecturaFuera: { series: number, analisisVideo: number }, perdidas: { pocasSesiones: object, edad: object } }} entrenamiento lo que devolvió `simularSemana`
 * @returns {Array<{ atributo, antes, despues, motivos: { entrenamiento?, series?, analisisVideo?, pocasSesiones?, edad?, partidos? } }>} solo los que se movieron; los motivos suman el cambio
 */
export function cambiosDeAtributos({ antes, trasEntrenar, despues }, { sesiones, lecturaFuera, perdidas }) {
  return Object.keys(antes).map((atributo) => {
    const motivos = {
      entrenamiento: sesiones.reduce((s, x) => s + (x.ganancias[atributo] ?? 0), 0),
      ...(atributo === 'lecturaTactica' ? lecturaFuera : {}),
      pocasSesiones: -(perdidas.pocasSesiones[atributo] ?? 0),
      edad: -(perdidas.edad[atributo] ?? 0),
      partidos: despues[atributo] - trasEntrenar[atributo],
    };
    return { atributo, antes: antes[atributo], despues: despues[atributo], motivos: Object.fromEntries(Object.entries(motivos).filter(([, n]) => Math.abs(n) > RUIDO)) };
  }).filter((c) => Object.keys(c.motivos).length);
}
