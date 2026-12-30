// La serie de equipos alrededor de un partido en vivo (v0.87.0): el marcador, la formación de los dos equipos, lo que pasó y lo que falta, y qué se juega
// el usuario en su partido. Son funciones puras: leen `info.serie` (ver jugarSerie de engine/equipos/serie.js) y devuelven JSON propio, visto desde su equipo.

import { SISTEMAS } from '../data/series.js';

const propioPrimero = (par, lado) => (lado === 0 ? [par[0], par[1]] : [par[1], par[0]]);

/** Qué pasa con la serie según cómo salga el partido: `{ siGana, siPierde, texto }` (`siGana`: la gana; `siPierde`: la pierde). */
function loQueDefine([propios, ajenos], aGanar) {
  if (Math.max(propios, ajenos) >= aGanar) {
    return { siGana: false, siPierde: false, texto: propios > ajenos ? 'La serie ya está ganada.' : 'La serie ya está perdida.' };
  }
  const [siGana, siPierde] = [propios === aGanar - 1, ajenos === aGanar - 1];
  const texto = siGana && siPierde ? 'Este partido define la serie.' : siGana ? 'Si ganás, tu equipo gana la serie.' : siPierde ? 'Si perdés, tu equipo pierde la serie.' : null;
  return { siGana, siPierde, texto };
}

/**
 * El equipo con lo que hace falta para dibujar su escudo (`clubId` e `identidadDelClub`, en `null` si no es de un club), su formación (`lugar`: A, B, C
 * o D; quien está solo en el dobles va sin lugar) y los que quedaron de suplentes.
 */
function equipoDeLaSerie({ equipos, presentes, formaciones, resultado }, lado, usuario, escudoDe) {
  const { lugares, pareja } = formaciones[lado];
  const ficha = (j, lugar = null) => ({ id: j.id, nombre: j.nombre, lugar, nivel: Math.round(j.elo ?? 0), esVos: j === usuario, enElDobles: Boolean(pareja?.includes(j)), lesionado: resultado.abandonos.includes(j.id) });
  const conLugar = Object.entries(lugares).map(([lugar, j]) => ficha(j, lugar));
  const puestos = new Set(Object.values(lugares));
  const soloDobles = (pareja ?? []).filter((j) => !puestos.has(j));
  return {
    id: equipos[lado].id, nombre: equipos[lado].nombre, ...escudoDe(equipos[lado].clubId), formacion: [...conLugar, ...soloDobles.map((j) => ficha(j))],
    suplentes: presentes[lado].filter((j) => !puestos.has(j) && !soloDobles.includes(j)).map((j) => ficha(j)),
  };
}

/** Quiénes juegan un partido del sistema según la formación (en los que puede entrar un reemplazo, el titular). */
const segunLaFormacion = (partido, { lugares, pareja }, lado) => (partido.tipo === 'dobles' ? pareja : [lugares[partido.lugares[lado]]]);

/** Todos los partidos del sistema en orden: lo que se jugó, el que se está jugando (`enJuego`) y los que faltan. */
function partidosDeLaSerie({ sistema, presentes, formaciones, numero, resultado }, enJuego, lado, usuario) {
  const porId = new Map(presentes.flat().map((j) => [j.id, j]));
  const ficha = (j) => ({ id: j.id, nombre: j.nombre, esVos: j === usuario });
  const partidos = SISTEMAS[sistema].partidos.map((partido, i) => {
    const jugado = resultado.detalle[i] ?? null;
    const estado = jugado ? 'jugado' : i + 1 === numero ? 'ahora' : 'falta';
    const lados = jugado ? jugado.ids.map((ids) => ids.map((id) => porId.get(id))) : estado === 'ahora' ? enJuego : formaciones.map((f, l) => segunLaFormacion(partido, f, l));
    const [propios, rivales] = propioPrimero(lados, lado);
    return {
      numero: i + 1, modalidad: partido.tipo === 'dobles' ? 'dobles' : 'singles', estado, propios: propios.map(ficha), rivales: rivales.map(ficha), esTuyo: propios.includes(usuario),
      puedeCambiar: estado === 'falta' && Boolean(partido.reemplazo),
      ganado: jugado && jugado.ganador === lado, sets: jugado && jugado.sets.map((s) => propioPrimero(s, lado)), wo: Boolean(jugado?.wo),
    };
  });
  return partidos;
}

/**
 * La serie en el momento de un partido del usuario.
 * @param {object} serie `info.serie`
 * @param {Array<Array>} enJuego los jugadores de cada lado en este partido
 * @param {{ lado: number, usuario: object, escudoDe: function }} mira `escudoDe(clubId)` devuelve `{ clubId, identidadDelClub }`
 */
export function vistaDeLaSerie(serie, enJuego, { lado, usuario, escudoDe }) {
  const { sistema, numero, aGanar, cortaAlDefinir, respuestaDelCapitan, resultado } = serie;
  const partidos = partidosDeLaSerie(serie, enJuego, lado, usuario);
  const marcador = propioPrimero(resultado.partidos, lado);
  return {
    sistema: SISTEMAS[sistema].nombre, propio: equipoDeLaSerie(serie, lado, usuario, escudoDe), rival: equipoDeLaSerie(serie, 1 - lado, usuario, escudoDe),
    marcador, aGanar, cortaAlDefinir, numeroDePartido: numero, partidos, define: loQueDefine(marcador, aGanar), respuestaDelCapitan,
  };
}

/** Cómo va o cómo terminó la serie de un partido ya jugado: `{ propio, rival, marcador, terminada, ganada, partidos }`. */
export function resumenDeLaSerie(serie, { lado, usuario }) {
  const { equipos, resultado } = serie;
  const terminada = resultado.ganador !== null;
  const [propio, rival] = propioPrimero(equipos.map((e) => e.nombre), lado);
  return {
    propio, rival, marcador: propioPrimero(resultado.partidos, lado), terminada, ganada: terminada ? resultado.ganador === lado : null,
    partidos: partidosDeLaSerie(serie, null, lado, usuario), // ya jugado el del usuario, ninguno está en juego
  };
}

/** La serie en una línea, para el texto del plan del partido. */
export function textoDeLaSerie({ propio, rival, marcador, define }) {
  return `${propio.nombre} ${marcador[0]} - ${marcador[1]} ${rival.nombre}.${define.texto ? ` ${define.texto}` : ''}`;
}
