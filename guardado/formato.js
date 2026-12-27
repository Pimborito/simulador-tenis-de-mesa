// Formato de la partida guardada: un archivo de texto con una línea de cabecera (JSON) y después los datos (JSON).
//   cabecera: { formato, fecha, resumen, largo, integridad }
//   datos:    { alias, partida }: la partida entera, con el azar reemplazado por su estado y su contador de ids
//             (azar.obtenerEstado()), y los objetos que estaban en dos lugares (ver referencias.js)
// La cabecera deja listar las ranuras sin abrir los datos (unos 8 MB), y la integridad detecta un guardado cortado
// o tocado. El número de formato es partida.version; si cambia, se suma el paso en migraciones.js.

import { restaurarAzar } from '../engine/azar.js';
import { VERSION_PARTIDA } from '../engine/carrera/partida.js';
import { hastaDondeLlego } from '../engine/carrera/hastaDonde.js';
import { migrar } from './migraciones.js';
import { separarReferencias, juntarReferencias } from './referencias.js';

/** Suma de control FNV-1a de 32 bits del texto (en hexadecimal). */
export function integridadDe(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** El club de la vida: donde juega o, de entrenador, el propio o donde trabaja; al retirarse, el último. null si no tiene. */
function clubDeLaVida({ mundo, usuario, entrenador, club: propio, etapa }) {
  const id = !entrenador ? usuario.clubId : propio?.clubId ?? entrenador.clubId ?? (etapa === 'retirado' ? entrenador.roles.at(-1)?.clubId : null);
  const club = mundo.clubes.find((c) => c.id === id);
  return club ? { id: club.id, nombre: propio?.nombre ?? club.nombre, identidad: club.identidad ?? null } : null;
}

/** Lo que se muestra de una ranura sin abrirla. `club` y `hastaDonde` (v0.106.0) `sexo` y `aspecto` (v0.111.0) y `mano` (v0.140.1) faltan en las guardadas antes. */
export function resumenDe(partida) {
  const { usuario, mundo } = partida;
  return {
    nombre: usuario.nombre ?? null,
    edad: usuario.edad,
    sexo: usuario.sexo,
    mano: usuario.mano ?? null,
    aspecto: usuario.aspecto ?? null,
    etapa: partida.etapa,
    anio: mundo.anio,
    semana: mundo.semana,
    club: clubDeLaVida(partida),
    hastaDonde: hastaDondeLlego(partida),
    ...(partida.dePrueba ? { dePrueba: true } : {}),
  };
}

/** El texto del archivo de guardado de una partida. */
export function empaquetar(partida, ahora = Date.now()) {
  const copia = { ...partida, azar: partida.azar.obtenerEstado() };
  const { alias, deshacer } = separarReferencias(copia);
  let datos;
  try {
    datos = `{"alias":${JSON.stringify(alias)},"partida":${JSON.stringify(copia)}}`;
  } finally {
    deshacer();
  }
  const cabecera = { formato: partida.version, fecha: ahora, resumen: resumenDe(partida), largo: datos.length, integridad: integridadDe(datos) };
  return `${JSON.stringify(cabecera)}\n${datos}`;
}

/** Separa la cabecera de los datos. */
function separar(texto) {
  const corte = texto.indexOf('\n');
  if (corte < 0) throw new Error('Archivo de guardado inválido: falta la cabecera.');
  return { cabecera: JSON.parse(texto.slice(0, corte)), datos: texto.slice(corte + 1) };
}

/** Solo la cabecera (formato, fecha y resumen), sin leer los datos. */
export function cabeceraDe(texto) {
  const corte = texto.indexOf('\n');
  if (corte < 0) throw new Error('Archivo de guardado inválido: falta la cabecera.');
  return JSON.parse(texto.slice(0, corte));
}

/** La partida de un texto de guardado: controla la integridad, migra si es vieja y recrea el azar. */
export function desempaquetar(texto, { migraciones, formatoActual = VERSION_PARTIDA } = {}) {
  const { cabecera, datos } = separar(texto);
  if (datos.length !== cabecera.largo || integridadDe(datos) !== cabecera.integridad) {
    throw new Error('La partida guardada está dañada (no coincide la suma de control).');
  }
  const { alias, partida } = JSON.parse(datos);
  juntarReferencias(partida, alias);
  const migrada = migrar(partida, cabecera.formato, formatoActual, migraciones);
  migrada.azar = restaurarAzar(migrada.azar);
  return migrada;
}
