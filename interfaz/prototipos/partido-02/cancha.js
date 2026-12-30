// Quién es quién en la mesa: dos en singles, cuatro en dobles. Cada golpe sale de acá sabiendo de qué lado está el que le pega, con qué mano y quién la va a jugar, así que el dibujo
// no tiene que saber de qué partido se trata.

const apellidoDe = (nombre) => { const [primero, ...resto] = nombre.split(' '); return resto.join(' ') || primero; };
const elOtro = (lado) => (lado === 'usuario' ? 'rival' : 'usuario');

/**
 * @param {object} partido `datos.partido`
 * @param {{ nombre: string, mano: string }} persona la del usuario (`inicioJugador.persona`)
 * @param {{ usuario: string, rival: string }} [manos] las de los singles (`situacion.manos`)
 */
export function crearCancha(partido, persona, manos) {
  const dobles = Boolean(partido.companero);
  const de = (clave, quien, nombre, mano) => ({ clave, quien, lado: quien === 'rival' ? 'rival' : 'usuario', nombre, mano });
  const jugadores = dobles
    ? [de('usuario', 'usuario', persona.nombre, persona.mano), de(partido.companero.id, 'companero', apellidoDe(partido.companero.nombre), partido.companero.mano), ...partido.rivales.map((r) => de(r.id, 'rival', apellidoDe(r.nombre), r.mano))]
    : [de('usuario', 'usuario', persona.nombre, manos?.usuario ?? persona.mano), de('rival', 'rival', apellidoDe(partido.rival.nombre), manos?.rival ?? partido.rival.mano)];
  if (dobles) { // en la mesa, a los que no son él se los marca con la inicial; si dos empiezan igual, con dos letras
    const otros = jugadores.slice(1);
    for (const j of otros) j.inicial = j.nombre.slice(0, otros.some((o) => o !== j && o.nombre[0] === j.nombre[0]) ? 2 : 1);
  }
  const porClave = new Map(jugadores.map((j) => [j.clave, j]));
  const delLado = (lado) => jugadores.filter((j) => j.lado === lado);
  const conId = (id) => porClave.get(id) ?? porClave.get('usuario'); // el único que no viene con su id es él
  /** El orden en que pegan en un punto de dobles, por clave; en singles no hay. `orden`: ids o `situacion.dobles.orden`. */
  const turnos = (orden) => (dobles && orden ? orden.map((o) => conId(o.id ?? o).clave) : null);
  /** Los golpes de un punto, cada uno con `jugador`, `lado`, `mano` y `para` (quién la va a jugar). */
  function golpes(lista, orden) {
    const rueda = turnos(orden);
    return lista.map((g, i) => {
      const j = porClave.get(!dobles ? g.quien : g.quien === 'usuario' ? 'usuario' : g.jugadorId);
      return { ...g, jugador: j.clave, lado: j.lado, mano: j.mano, para: rueda ? rueda[(i + 1) % rueda.length] : elOtro(j.lado) };
    });
  }
  return {
    dobles, jugadores, delLado, conId, turnos, golpes,
    de: (clave) => porClave.get(clave),
    punto: (punto) => ({ ...punto, golpes: golpes(punto.golpes, punto.orden) }),
    /** Cómo se nombra a los de enfrente: "Acosta" o "Morales y Acosta". */
    ellos: delLado('rival').map((j) => j.nombre).join(' y '),
  };
}
