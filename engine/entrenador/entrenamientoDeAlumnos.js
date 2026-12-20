// El entrenamiento de la semana de cada alumno del entrenador (v0.70.0): un observador que mira lo que `simularSemana` ya calculó para ellos en
// `avanzarSemanaMundo` y lo deja resumido (sesiones por tipo, ejercicios, cómo vino el día, lo que ganó en cada atributo, lo que no pudo hacer y si
// se lesionó). Solo lee: no cambia nada de lo que se simula ni gasta azar. Se guarda en `partida.ultimaSemana.alumnos` (opcional, se sobreescribe
// cada semana). Los alumnos que entrenan afuera (Mirandela) no pasan por ahí y no figuran.

/**
 * @param {Iterable<string>} ids los alumnos de la semana (los de antes de que avance el mundo)
 * @returns {{ alEntrenar: function, resumen: function }} `alEntrenar(jugador, resumen)` es el observador de `avanzarSemanaMundo`;
 *   `resumen()` devuelve `{ [id]: { sesiones, porTipo, ejercicios, estadosDelDia, ganancias, omitidas, lesion } }` (JSON puro)
 */
export function observarEntrenamientoDeAlumnos(ids) {
  const buscados = new Set(ids);
  const vistos = {};
  return {
    alEntrenar(jugador, resumen) {
      if (!buscados.has(jugador.id)) return;
      const porTipo = {};
      const estadosDelDia = { malo: 0, normal: 0, inspirado: 0 };
      const ejercicios = new Set();
      for (const s of resumen.sesiones) {
        porTipo[s.tipo] = (porTipo[s.tipo] ?? 0) + 1;
        if (s.estadoDia in estadosDelDia) estadosDelDia[s.estadoDia] += 1;
        for (const e of s.ejercicios) ejercicios.add(e);
      }
      const omitidas = {};
      for (const o of resumen.omitidas) omitidas[o.motivo] = (omitidas[o.motivo] ?? 0) + 1;
      const ganancias = {};
      for (const [clave, g] of Object.entries(resumen.ganancias)) if (g > 0) ganancias[clave] = Math.round(g * 1000) / 1000;
      vistos[jugador.id] = {
        sesiones: resumen.sesiones.length, porTipo, ejercicios: [...ejercicios], estadosDelDia, ganancias, omitidas,
        lesion: resumen.lesion ? { zona: resumen.lesion.zona ?? null, gravedad: resumen.lesion.gravedad ?? null } : null,
      };
    },
    resumen: () => vistos,
  };
}
