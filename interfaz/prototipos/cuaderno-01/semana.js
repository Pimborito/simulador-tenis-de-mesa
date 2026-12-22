// Cuentas sobre una semana de la API (`dias` de `plantilla` o de `planDelProfe`). Funciones puras, sin pantalla.

export const DIAS = 7;
export const FRANJAS = 3;

export const franjaDe = (dias, casilla) => dias[Math.floor(casilla / FRANJAS)].franjas[casilla % FRANJAS];
export const diaDe = (dias, casilla) => dias[Math.floor(casilla / FRANJAS)];
export const casillaDe = (dias, { dia, franja }) => {
  const d = dias.findIndex((x) => x.dia === dia);
  return d * FRANJAS + dias[d].franjas.findIndex((x) => x.franja === franja);
};

/** La entrada del catálogo de una actividad (con su nombre, su costo y sus ejercicios). */
export const enElCatalogo = (catalogo, actividad) => catalogo.find((x) => x.tipo === actividad.tipo && x.hobby === actividad.hobby);

const firma = ({ actividad: a }) => [a.tipo, a.hobby ?? '', a.intensidad ?? 'normal', (a.ejercicios ?? []).join()].join('|');
export const esDistinta = (a, b) => !a.fija && firma(a) !== firma(b);

/** Las casillas (0 a 20) en que dos semanas no coinciden. */
export const casillasDistintas = (unos, otros) => unos.flatMap((d, i) => d.franjas.map((f, k) => (esDistinta(f, otros[i].franjas[k]) ? i * FRANJAS + k : -1))).filter((c) => c >= 0);

/** Lo que cuestan las actividades de la semana. */
export const gastoDe = (dias, catalogo) => dias.flatMap((d) => d.franjas).reduce((n, f) => n + (f.fija ? 0 : enElCatalogo(catalogo, f.actividad)?.costo?.valor ?? 0), 0);

/** La misma semana con las sugerencias elegidas puestas en su franja. */
export function conSugerencias(dias, sugerencias) {
  const copia = structuredClone(dias);
  for (const { poner, nombre } of sugerencias) Object.assign(franjaDe(copia, casillaDe(copia, poner)), { actividad: poner.actividad, texto: nombre });
  return copia;
}

/** La semana con la forma que pide el mensaje `decidir`. */
export const comoPlantilla = (dias) => Object.fromEntries(dias.map((d) => [d.dia, Object.fromEntries(d.franjas.map((f) => [f.franja, f.actividad]))]));

/** Intensidad y ejercicios, escritos. `corto` es para cuando hay poco lugar. */
export function detalleDe(catalogo, actividad, { corto = false } = {}) {
  const opciones = enElCatalogo(catalogo, actividad)?.pideEjercicios?.opciones ?? [];
  const ejercicios = (actividad.ejercicios ?? []).map((clave) => opciones.find((o) => o.clave === clave)?.nombre.replace(/^Físico: /, ''));
  return [actividad.intensidad && `${corto ? '' : 'Intensidad '}${actividad.intensidad}`, ...ejercicios].filter(Boolean).join(' · ');
}

export const pesos = (n) => `$ ${Math.round(n).toLocaleString('es-AR')}`;
