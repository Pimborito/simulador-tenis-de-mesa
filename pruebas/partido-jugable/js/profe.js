// Lo que escribe el profe en el cuaderno: solo antes del partido y entre sets, una cosa por vez, lo que vio y una idea. Qué ve lo decide el motor (engine/carrera/consejos.js), con lo
// que se equivoca según cómo es; acá solo se escribe corto y con su carácter.

import { ajusteDeSet, consejoDePartido } from '../../../engine/carrera/consejos.js';
import { CONSEJOS } from '../../../data/consejos.js';
import { SAQUES_DETALLADOS } from '../../../data/golpes.js';

export const PROFES = {
  exigente: { nombre: 'Exigente', texto: 'Va al grano y no te regala nada.' },
  contenedor: { nombre: 'Contenedor', texto: 'Te dice lo mismo, pero dándote ánimo.' },
};
const NOMBRE = 'Marcelo';

const PLAN = {
  atacarReves: { exigente: ['Su revés es flojo.', 'Buscáselo siempre, sin lástima.'], contenedor: ['Del revés sufre.', 'Jugale ahí y vas a ver que se abre.'] },
  atacarDerecha: { exigente: ['Su derecha es floja.', 'Buscásela siempre, sin lástima.'], contenedor: ['De derecha sufre.', 'Jugale ahí y vas a ver que se abre.'] },
  agresivo: { exigente: ['Sos mejor que él.', 'Salí a atacar, no lo dejes pensar.'], contenedor: ['Tenés con qué ganarle.', 'Animate a ir al frente.'] },
  seguro: { exigente: ['Juega más que vos.', 'No regales ni una, que falle él.'], contenedor: ['Es bravo, pero se puede.', 'Con orden, y dejalo que falle.'] },
  equilibrado: { exigente: ['Están parejos.', 'Gana el más concentrado.'], contenedor: ['Están parejos.', 'Jugá lo tuyo, que alcanza.'] },
};
const RECIBILO = {
  tocarCorto: 'Dejásela cortita.', flip: 'Entrale con flip.', empujarLargo: 'Empujásela larga.', top: 'Entrale con top.', banana: 'Levantala con banana.', cortePesado: 'Cortásela pesada.', bloqueoRecepcion: 'Bloqueala y esperá la tuya.',
  contraataque: 'Contraatacala.',
};
const INSISTILE = { derecha: { exigente: ['De derecha se equivoca.', 'Insistile ahí.'], contenedor: ['De derecha no está cómodo.', 'Seguí buscándolo ahí.'] }, medio: { exigente: ['Al cuerpo no sabe qué hacer.', 'Insistile ahí.'], contenedor: ['Al cuerpo le molesta.', 'Seguí buscándolo ahí.'] }, reves: { exigente: ['De revés se equivoca.', 'Insistile ahí.'], contenedor: ['De revés no está cómodo.', 'Seguí buscándolo ahí.'] } };
const CIERRE = { exigente: { bien: 'Y no te relajes.', mal: 'Más concentrado.' }, contenedor: { bien: 'Venís muy bien.', mal: 'Tranquilo, se da vuelta.' } };
const REPITE = { veces: 4, parte: 0.3 }; // desde cuándo un saque del rival es una costumbre

/** El saque que más repitió el rival en esos puntos, si se nota. */
function saqueRepetido(puntos) {
  const suyos = puntos.filter((p) => !p.sacaElUsuario).map((p) => p.golpes[0].golpe); const cuenta = {}; for (const s of suyos) cuenta[s] = (cuenta[s] ?? 0) + 1;
  const [saque, veces] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] ?? []; return veces >= REPITE.veces && veces / suyos.length >= REPITE.parte ? saque : null;
}

/** @param {'exigente'|'contenedor'} caracter */
export function crearProfe(caracter) {
  return {
    nombre: NOMBRE,
    /** Antes de salir: por dónde ir. Si no lo tiene visto, lo dice. */
    antes({ usuario, rival }) {
      const profe = { id: 'profe', nivel: 60, especialidad: 'tactica', caracter }; const jugador = { ...usuario, clubId: 'club', profeId: 'profe' };
      const { plan, seguridad } = consejoDePartido({ mundo: { anio: 2027, semana: 30, clubes: [{ id: 'club', profes: [profe] }] }, usuario: jugador }, jugador, rival);
      return [...(seguridad < CONSEJOS.seguridad.umbralDeDuda ? ['No lo vi mucho.'] : []), ...PLAN[plan][caracter]];
    },
    /** Entre sets: el saque que más le repiten y cómo recibirlo; si no repite ninguno, el lado que más le cuesta al rival, y si tampoco se nota, que mire la paleta. */
    entreSets({ usuario, puntos, gano, ladoFlojo }) {
      const saque = saqueRepetido(puntos); const animo = CIERRE[caracter][gano ? 'bien' : 'mal'];
      if (!saque && ladoFlojo) return [...INSISTILE[ladoFlojo][caracter], animo];
      if (!saque) return ['Va cambiando el saque: mirale la paleta.', animo];
      const { recepcion } = ajusteDeSet([{ tipo: 'saques', golpe: saque }], usuario); return [`Te repite el ${SAQUES_DETALLADOS[saque].nombre.toLowerCase()}.`, RECIBILO[recepcion], animo];
    },
  };
}
