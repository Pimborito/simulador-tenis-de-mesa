// Los ajustes de la sesión (mensaje `ajustes`, v0.91.0, antes en juego.js): cuáles partidos se juegan en vivo, cuánto y con cuánto detalle decide el usuario —en
// general y para cada tipo de partido—, la dificultad y el autoguardado. Viven en la sesión, no en la partida.

import { PARTIDO_EN_VIVO } from '../data/partidoEnVivo.js';

export const ajustesDeArranque = () => ({
  partidosEnVivo: PARTIDO_EN_VIVO.modoPorDefecto, doblesEnVivo: PARTIDO_EN_VIVO.doblesEnVivoPorDefecto, dificultad: PARTIDO_EN_VIVO.dificultadPorDefecto,
  intervencion: PARTIDO_EN_VIVO.intervencionPorDefecto, detalle: PARTIDO_EN_VIVO.detallePorDefecto, porTipoDePartido: {},
});

/** Lo que vale cada ajuste que se elige de una lista. */
const VALORES = {
  partidosEnVivo: PARTIDO_EN_VIVO.modos,
  intervencion: Object.keys(PARTIDO_EN_VIVO.intervenciones),
  detalle: Object.keys(PARTIDO_EN_VIVO.detalles),
  dificultad: Object.keys(PARTIDO_EN_VIVO.dificultades),
};
const POR_TIPO = ['intervencion', 'detalle'];
const motivoDeValor = (clave, valor) => (VALORES[clave].includes(valor) ? null : `"${clave}" tiene que ser uno de: ${VALORES[clave].join(', ')}`);

/** Lo que está mal en `porTipoDePartido` (`{ tipo: { intervencion?, detalle? } | null }`), o `null`. */
function motivoDeLosTipos(tipos) {
  if (typeof tipos !== 'object' || tipos === null || Array.isArray(tipos)) return '"porTipoDePartido" es un objeto con los tipos de partido que querés cambiar';
  for (const [tipo, propios] of Object.entries(tipos)) {
    if (!Object.hasOwn(PARTIDO_EN_VIVO.tiposDePartido, tipo)) return `No existe el tipo de partido "${tipo}". Los que hay: ${Object.keys(PARTIDO_EN_VIVO.tiposDePartido).join(', ')}`;
    if (propios === null) continue;
    if (typeof propios !== 'object') return `"${tipo}" tiene que ser un objeto con "intervencion" o "detalle", o null para que use lo general`;
    for (const [clave, valor] of Object.entries(propios)) {
      if (!POR_TIPO.includes(clave)) return `En un tipo de partido solo se cambia: ${POR_TIPO.join(', ')}`;
      const motivo = valor === null ? null : motivoDeValor(clave, valor);
      if (motivo) return motivo;
    }
  }
  return null;
}

/** Los ajustes propios de cada tipo con lo que se pidió encima: `null` borra lo propio y vuelve a lo general. */
function conLosPedidos(actuales, pedidos) {
  const nuevos = structuredClone(actuales);
  for (const [tipo, propios] of Object.entries(pedidos)) {
    const suyos = propios === null ? {} : Object.fromEntries(Object.entries({ ...nuevos[tipo], ...propios }).filter(([, valor]) => valor !== null));
    if (Object.keys(suyos).length) nuevos[tipo] = suyos;
    else delete nuevos[tipo];
  }
  return nuevos;
}

/** Cambia los ajustes que trae el mensaje (todos o, si alguno está mal, ninguno). @returns {{ ok: boolean, motivo?: string }} */
export function cambiarAjustes(sesion, m) {
  const delPartido = [...Object.keys(VALORES), 'doblesEnVivo', 'porTipoDePartido'].filter((clave) => m[clave] !== undefined);
  for (const clave of delPartido) {
    const motivo = VALORES[clave] ? motivoDeValor(clave, m[clave])
      : clave === 'porTipoDePartido' ? motivoDeLosTipos(m[clave])
        : typeof m[clave] === 'boolean' ? null : `"${clave}" tiene que ser true o false`;
    if (motivo) return { ok: false, motivo };
  }
  if (delPartido.length && sesion.enVivo) return { ok: false, motivo: 'No se puede cambiar con un partido a medias' };
  for (const clave of delPartido) sesion[clave] = clave === 'porTipoDePartido' ? conLosPedidos(sesion[clave], m[clave]) : m[clave];
  if (typeof m.autoguardar === 'boolean') sesion.autoguardar = m.autoguardar;
  return { ok: true };
}

const listaDe = (opciones) => Object.entries(opciones).map(([clave, { nombre, texto }]) => ({ clave, nombre, texto }));

/** Los ajustes de ahora con las opciones de cada uno, para armar el menú. */
export function vistaDeAjustes(sesion) {
  return {
    autoguardar: sesion.autoguardar, partidosEnVivo: sesion.partidosEnVivo, doblesEnVivo: sesion.doblesEnVivo,
    intervencion: sesion.intervencion, intervenciones: listaDe(PARTIDO_EN_VIVO.intervenciones),
    detalle: sesion.detalle, detalles: listaDe(PARTIDO_EN_VIVO.detalles),
    tiposDePartido: Object.entries(PARTIDO_EN_VIVO.tiposDePartido).map(([clave, { nombre }]) => ({ clave, nombre, intervencion: sesion.porTipoDePartido[clave]?.intervencion ?? null, detalle: sesion.porTipoDePartido[clave]?.detalle ?? null })),
    dificultad: sesion.dificultad, dificultades: listaDe(PARTIDO_EN_VIVO.dificultades),
  };
}
