// De lo que contesta la API a lo que se ve en la repisa. Funciones puras: no tocan la pantalla.

const MENOR_DE_FOTO = 6; // más chicos no hay figura para la foto: va un dibujo hecho por ellos
const DIBUJOS = 3;
const ROPAS = [['0e4f5a', 'f5ecd7'], ['7d1536', 'f3b90d'], ['1b2f6e', 'f5ecd7'], ['cf7740', 'f5ecd7'], ['1f7a43', 'f5bb12'], ['5b2d91', 'f5ecd7']]; // de las telas que las figuras saben pintar

const huella = (texto) => [...texto].reduce((suma, c) => (suma * 31 + c.codePointAt(0)) >>> 0, 7);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const CLASE_DEL_ESTADO = { 'Muy bien': 'muy-bien', Bien: 'bien', Distante: 'distante', 'En crisis': 'en-crisis' };
const conClase = (vinculo) => ({ ...vinculo, clase: CLASE_DEL_ESTADO[vinculo.estado] });

/** La remera de cada uno en la foto: siempre la misma para la misma persona. */
export const ropaDeFamiliar = ({ nombre }) => ROPAS[huella(nombre) % ROPAS.length];

/** De quién se puede pintar la cara: hace falta cómo es (la API lo manda en `aspecto`) y que tenga edad para una foto. */
export const conCara = ({ aspecto, edad }) => Boolean(aspecto) && (edad === undefined || edad >= MENOR_DE_FOTO);

/** La pareja y los hijos, con lo que va en el cuadro de cada uno. */
function personas({ pareja, hijos }) {
  return {
    pareja: pareja && { ...conClase(pareja), quien: 'pareja', parentesco: pareja.conviven ? 'Tu pareja · viven juntos' : 'Tu pareja · de novios' },
    hijos: hijos.map((h, i) => ({
      ...conClase(h), quien: `hijo:${i}`,
      parentesco: `Tu ${h.sexo === 'f' ? 'hija' : 'hijo'} · ${h.edad === 0 ? 'recién nacido' : plural(h.edad, 'año', 'años')}`,
      dibujo: h.edad < MENOR_DE_FOTO ? (huella(h.nombre) % DIBUJOS) : null,
    })),
  };
}

/** La casa en su papel: si los chicos entran, lo que se puede sumar y el arreglo pendiente. */
function laCasa({ lugar, arreglo, vivienda }) {
  const pendientes = [...(lugar.falta ? ['Falta lugar para los chicos'] : []), ...(arreglo ? ['Hay un arreglo pendiente'] : [])];
  const donde = vivienda.actual === 'alquiler' ? 'Casa alquilada' : vivienda.nombre;
  return { lugar, arreglo, vivienda: donde, pendientes, entran: `${lugar.lugares === 1 ? 'Entra 1 chico' : `Entran ${lugar.lugares} chicos`}` };
}

/**
 * Cuánto tiempo les está haciendo esta semana: el jugador, en su semana; el entrenador, con una acción.
 * @param {{ etapa: 'jugador'|'entrenador', familia: object, plantilla?: object, acciones?: { quedan: number } }} datos
 */
function esteMomento({ etapa, familia, plantilla, acciones }) {
  if (etapa === 'entrenador') return { etapa, va: familia.estaSemana, puede: familia.estaSemana || acciones.quedan > 0 };
  const veces = plantilla.dias.flatMap((d) => d.franjas).filter((f) => f.actividad.tipo === 'familia').length;
  return { etapa, va: veces > 0, veces };
}

export function repisaALaVista({ etapa, fecha, saldo, familia, bienes, plantilla, acciones }) {
  const { pareja, hijos } = personas(familia);
  return {
    fecha, saldo, etapa, pareja, hijos, hayFamilia: familia.hayFamilia,
    embarazo: familia.embarazo && { semanas: plural(familia.embarazo.faltanSemanas, 'semana', 'semanas'), faltan: familia.embarazo.faltanSemanas, licencia: familia.licencia?.texto ?? null, sinLugar: bienes.lugar.hijosEnCasa + 1 > bienes.lugar.lugares },
    casa: laCasa(bienes),
    tiempo: esteMomento({ etapa, familia, plantilla, acciones }),
  };
}
