// Qué piezas del patio tiene una escuelita: crece con los chicos y se va poniendo linda con el nombre que se hace en el barrio. Función pura: las medidas de cada una están en `medidas.js`.

/** Desde qué nombre en el barrio (0 a 100) se ve cada cosa. Son los mismos escalones con que la API lo dice. */
const RENOMBRE = { conocida: 15, querida: 40, orgullo: 70 };
/** Cuántos chicos entran con una mesa y con dos. */
const CON_UNA = 12; const CON_DOS = 24;
/** Lugares en un banco: si hay alguien sentado, el banco tiene que estar. */
const EN_EL_FONDO = [31, 32, 33];

/**
 * @param {{ chicos: number, renombre: number } | null} escuelita `null`: todavía no la abrió
 * @returns {{ base: string, sueltas: string[], conNombre: boolean, conEntrenador: boolean }}
 */
export function piezasDe(escuelita) {
  if (!escuelita) return { base: 'base-gastada', sueltas: ['yuyos', 'trastos', 'ropa', 'perro', 'balde-vacio'], conNombre: false, conEntrenador: false };
  const { chicos, renombre } = escuelita;
  const conocida = renombre >= RENOMBRE.conocida; const querida = renombre >= RENOMBRE.querida; const orgullo = renombre >= RENOMBRE.orgullo;
  const mesas = chicos <= CON_UNA ? ['mesa-0', 'cocina'] : chicos <= CON_DOS ? ['mesa-0', 'mesa-1'] : ['mesa-0', 'mesa-1', 'mesa-2'];
  const sueltas = [...mesas, conocida ? 'cartel-nuevo' : 'cartel-gastado', 'canasto', 'pelotas', 'macetas', 'banco-solo', ...Array.from({ length: chicos }, (_, i) => `chico-${i}`)];
  const si = (cuando, ...piezas) => { if (cuando) sueltas.push(...piezas); };
  si(conocida, 'cancha'); si(querida, 'mural', 'banderines'); si(orgullo, 'vecinos'); si(!querida, 'yuyos'); si(!orgullo, 'bici');
  si(chicos < 13, 'ropa'); si(chicos < 18, 'perro', 'balde-vacio'); si(chicos < 30, 'trastos'); si(chicos >= 13, 'conos'); si(chicos >= 18, 'rayuela');
  si(chicos >= 30, 'merienda'); si(EN_EL_FONDO.some((i) => i < chicos), 'banco-fondo');
  return { base: querida ? 'base-cuidada' : 'base-gastada', sueltas, conNombre: true, conEntrenador: true };
}
