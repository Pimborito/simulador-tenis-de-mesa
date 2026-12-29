// Lo que escribe el profe en el cuaderno: antes del partido, entre sets y en el minuto (ese lo escribe engine/partido/minuto.js), una cosa por vez, lo que vio y una idea. Qué ve lo decide el motor (engine/carrera/consejos.js), con lo
// que se equivoca según cómo es; acá solo se escribe corto y con su carácter.

import { ajusteDeSet, consejoDePartido } from '../../../engine/carrera/consejos.js';
import { CONSEJOS } from '../../../data/consejos.js';
import { PLANES_TACTICOS, SAQUES_DETALLADOS } from '../../../data/golpes.js';
import { columnaDe } from './cuaderno/golpes.js';

export const PROFES = {
  contenedor: { nombre: 'Contenedor', texto: 'En el minuto te calma si estás nervioso; si venís tranquilo, casi no cambia nada.' },
  equilibrado: { nombre: 'Equilibrado', texto: 'Un poco de cada cosa: te calma algo y te empuja algo.' },
  exigente: { nombre: 'Exigente', texto: 'Si estás tranquilo te empuja; si estás nervioso, te aprieta más.' },
};
export const NIVELES_DEL_PROFE = {
  bueno: { nivel: 85, texto: 'Guarda el minuto para cuando hace falta y casi siempre ve bien.' },
  flojo: { nivel: 30, texto: 'Lo pide temprano, tarde o cuando venías bien, y a veces ve cualquier cosa.' },
};
/** El profe como lo pide el motor. */
const comoProfe = (caracter, cual) => ({ nivel: NIVELES_DEL_PROFE[cual].nivel, especialidad: 'tactica', caracter, relacion: 60 });
const NOMBRE = 'Marcelo';

const PLAN = {
  atacarReves: { exigente: ['Su revés es flojo.', 'Buscáselo siempre, sin lástima.'], contenedor: ['Del revés sufre.', 'Jugale ahí y vas a ver que se abre.'], equilibrado: ['El revés le cuesta.', 'Andá ahí cada vez que puedas.'] },
  atacarDerecha: { exigente: ['Su derecha es floja.', 'Buscásela siempre, sin lástima.'], contenedor: ['De derecha sufre.', 'Jugale ahí y vas a ver que se abre.'], equilibrado: ['La derecha le cuesta.', 'Andá ahí cada vez que puedas.'] },
  agresivo: { exigente: ['Sos mejor que él.', 'Salí a atacar, no lo dejes pensar.'], contenedor: ['Tenés con qué ganarle.', 'Animate a ir al frente.'], equilibrado: ['Tenés más juego.', 'Tomá la iniciativa.'] },
  seguro: { exigente: ['Juega más que vos.', 'No regales ni una, que falle él.'], contenedor: ['Es bravo, pero se puede.', 'Con orden, y dejalo que falle.'], equilibrado: ['Viene mejor que vos.', 'Metela una más y que arriesgue él.'] },
  equilibrado: { exigente: ['Están parejos.', 'Gana el más concentrado.'], contenedor: ['Están parejos.', 'Jugá lo tuyo, que alcanza.'], equilibrado: ['Están parejos.', 'Jugá lo tuyo y mirá qué hace.'] },
};
const RECIBILO = {
  tocarCorto: 'Dejásela cortita.', flip: 'Entrale con flip.', empujarLargo: 'Empujásela larga.', top: 'Entrale con top.', banana: 'Levantala con banana.', cortePesado: 'Cortásela pesada.', bloqueoRecepcion: 'Bloqueala y esperá la tuya.',
  contraataque: 'Contraatacala.',
};
const INSISTILE = { derecha: { exigente: ['De derecha se equivoca.', 'Insistile ahí.'], contenedor: ['De derecha no está cómodo.', 'Seguí buscándolo ahí.'], equilibrado: ['De derecha afloja.', 'Volvé a buscarlo ahí.'] }, medio: { exigente: ['Al cuerpo no sabe qué hacer.', 'Insistile ahí.'], contenedor: ['Al cuerpo le molesta.', 'Seguí buscándolo ahí.'], equilibrado: ['Al cuerpo afloja.', 'Volvé a buscarlo ahí.'] }, reves: { exigente: ['De revés se equivoca.', 'Insistile ahí.'], contenedor: ['De revés no está cómodo.', 'Seguí buscándolo ahí.'], equilibrado: ['De revés afloja.', 'Volvé a buscarlo ahí.'] } };
const CIERRE = { equilibrado: { bien: 'Seguí así.', mal: 'Punto a punto.' }, exigente: { bien: 'Y no te relajes.', mal: 'Más concentrado.' }, contenedor: { bien: 'Venís muy bien.', mal: 'Tranquilo, se da vuelta.' } };
const REPITE = { veces: 4, parte: 0.3 }; // desde cuándo un saque del rival es una costumbre

/** El saque que más repitió el rival en esos puntos, si se nota. */
function saqueRepetido(puntos) {
  const suyos = puntos.filter((p) => !p.sacaElUsuario).map((p) => p.golpes[0].golpe); const cuenta = {}; for (const s of suyos) cuenta[s] = (cuenta[s] ?? 0) + 1;
  const [saque, veces] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] ?? []; return veces >= REPITE.veces && veces / suyos.length >= REPITE.parte ? saque : null;
}

/** @param {string} caracter clave de PROFES @param {string} cual clave de NIVELES_DEL_PROFE */
export function crearProfe(caracter, cual) {
  return {
    enElBanco: comoProfe(caracter, cual),
    nombre: NOMBRE,
    /** Antes de salir: por dónde ir. Si no lo tiene visto, lo dice. */
    antes({ usuario, rival }) {
      const profe = { id: 'profe', ...comoProfe(caracter, cual) }; const jugador = { ...usuario, clubId: 'club', profeId: 'profe' };
      const { plan, seguridad } = consejoDePartido({ mundo: { anio: 2027, semana: 30, clubes: [{ id: 'club', profes: [profe] }] }, usuario: jugador }, jugador, rival);
      return { renglones: [...(seguridad < CONSEJOS.seguridad.umbralDeDuda ? ['No lo vi mucho.'] : []), ...PLAN[plan][caracter]], marca: { plan } };
    },
    /** Entre sets: el saque que más le repiten y cómo recibirlo; si no repite ninguno, el lado que más le cuesta al rival, y si tampoco se nota, que mire la paleta. */
    entreSets({ usuario, puntos, gano, ladoFlojo }) {
      const saque = saqueRepetido(puntos); const animo = CIERRE[caracter][gano ? 'bien' : 'mal'];
      if (!saque && ladoFlojo) return { renglones: [...INSISTILE[ladoFlojo][caracter], animo], marca: { zona: ladoFlojo } };
      if (!saque) return { renglones: ['Va cambiando el saque: mirale la paleta.', animo], marca: null };
      const { recepcion } = ajusteDeSet([{ tipo: 'saques', golpe: saque }], usuario); return { renglones: [`Te repite el ${SAQUES_DETALLADOS[saque].nombre.toLowerCase()}.`, RECIBILO[recepcion], animo], marca: { saque, recepcion } };
    },
  };
}

/**
 * Lo que se marca en la hoja para seguir un consejo, en la decisión que hay que tomar: `{ golpes, zona }`. `marca`: `{ plan }` (atacar o aguantar, o un lado), `{ zona }`,
 * `{ saque, recepcion }` (vale solo cuando llega ese saque) o null. Con el plan equilibrado no hay nada que marcar.
 */
export function loQueMarca(marca, { tipo: fase, elecciones, situacion }) {
  const { plan, saque, recepcion } = marca ?? {}; const zona = marca?.zona ?? PLANES_TACTICOS[plan]?.zonaObjetivo ?? null;
  if (saque) return { golpes: fase === 'recepcion' && situacion.puntoEnCurso.at(-1).golpe === saque ? [recepcion] : [], zona };
  const columna = { agresivo: 'atacar', seguro: 'aguantar' }[plan];
  return { golpes: columna && fase !== 'saque' ? elecciones.golpes.map((g) => g.clave).filter((clave) => columnaDe(fase, clave) === columna) : [], zona };
}
