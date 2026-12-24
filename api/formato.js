// Formato de textos y montos para la interfaz (v0.49). Todo lo que sale por la API sale ya escrito en español rioplatense:
// la interfaz no formatea plata, fechas ni nombres, solo los dibuja.

/** Plata en pesos: 12000 → "$ 12.000"; los negativos llevan el signo adelante. */
export function pesos(n) {
  const x = Math.round(n ?? 0);
  return `${x < 0 ? '-' : ''}$ ${Math.abs(x).toLocaleString('es-AR')}`;
}

/** Puntos de medalla que se esperan: 9,45 → 9 (enteros y al menos 1, porque la federación siempre espera algo). */
export const puntosEnPantalla = (n) => Math.max(1, Math.round(n));

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** La fecha del juego: { anio, semana } → "semana 12 de 2027". */
export function fechaEscrita({ anio, semana }) {
  return `semana ${semana} de ${anio}`;
}

/** Nombre del mes aproximado de una semana (52 semanas por año). */
export function mesDeLaSemana(semana) {
  return MESES[Math.min(11, Math.floor((semana - 1) / (52 / 12)))];
}

/** Plural simple: (3, 'semana') → "3 semanas". */
export function cantidad(n, singular, plural = `${singular}s`) {
  return `${n} ${n === 1 ? singular : plural}`;
}
