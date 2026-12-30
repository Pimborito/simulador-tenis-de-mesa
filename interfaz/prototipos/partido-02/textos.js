// Lo que se escribe en el cuaderno. Los nombres de los golpes son los del motor (data/golpes.js).

/** Los nombres que no entran debajo de su dibujo, más cortos. */
export const NOMBRES = {
  penduloCortoCortado: 'Péndulo corto', tomahawk: 'Tomahawk', topDePotencia: 'Top de lejos', bloqueoRecepcion: 'Bloqueo', salidaConEfecto: 'Con efecto', globo: 'Globo',
};

/** Lo que se anota del lado que más le cuesta. */
export const LE_CUESTA = { derecha: 'le cuesta la derecha', medio: 'le cuesta al cuerpo', reves: 'le cuesta el revés' };
export const LES_CUESTA = { derecha: 'les cuesta la derecha', medio: 'les cuesta al cuerpo', reves: 'les cuesta el revés' };

/** Los efectos que puede traer una pelota: cómo se anotan al lado. */
export const EFECTOS = { cortado: 'cortada', ninguno: 'sin efecto', lateral: 'con efecto lateral', topeado: 'con topspin' };

const ALTURAS = { rasante: ', baja', media: '', alta: ', alta' };
/** Lo que la pelota que llega no muestra en el dibujo: qué efecto trae y si viene baja o alta. El lado, el largo y la velocidad ya se ven en la flecha. */
export const loQueTrae = ({ efecto, altura }) => `${EFECTOS[efecto]}${ALTURAS[altura]}`;

const LARGOS = { corta: 'corto', media: 'a media mesa', larga: 'largo' };
const LADOS = { derecha: 'a tu derecha', medio: 'al medio', reves: 'a tu revés' };
/** Un saque dicho por dónde cae: "corto a tu revés". En dobles va siempre a la mitad cruzada y lo recibe cualquiera de los dos, así que alcanza con si va al medio o abierto. */
export const dondeSaca = ({ pelota }, dobles) => `${LARGOS[pelota.profundidad]} ${dobles ? (pelota.zona === 'medio' ? 'al medio' : 'abierto') : LADOS[pelota.zona]}`;
/** Un golpe dicho entero, para seguir un punto despacio: "Top a su revés". */
export function golpeDicho({ para, golpe, nombre, zona }) {
  const donde = { derecha: 'derecha', reves: 'revés' }[zona]; return `${NOMBRES[golpe] ?? nombre}${zona ? ` ${donde ? `a ${para === 'usuario' ? 'tu' : 'su'} ${donde}` : 'al medio'}` : ''}`;
}

const COMO_FALLA = { red: 'a la red', largo: 'larga', ancho: 'afuera' };
/** Cómo terminó un punto. El `ganador` del motor es un golpe fallado llegando exigido: el mérito es del que pegó antes. */
export function finalDe({ motivo, falla, golpes, ganoElUsuario }, cancha) {
  const { dobles } = cancha;
  if (motivo === 'resistencia') return dobles ? (ganoElUsuario ? 'Se cansaron ellos' : 'Se cansaron ustedes') : ganoElUsuario ? 'Lo cansaste' : 'Te cansó';
  const ultimo = golpes.at(-1); const donde = COMO_FALLA[ultimo.tipoDeError] ?? 'afuera'; const quien = cancha.de(ultimo.jugador).nombre;
  if (motivo === 'ganador') {
    if (ganoElUsuario) return dobles ? '¡Los obligaron!' : '¡Lo obligaste!';
    return falla === 'companero' ? `A ${quien} se le va ${donde}` : `Se te va ${donde}`;
  }
  return falla === 'usuario' ? `La tirás ${donde}` : `${quien} la tira ${donde}`;
}

/** Lo que se juega en este punto, o null si es uno más. */
export function loQueSeJuega([yo, el], [misSets, susSets], paraGanar = 3) {
  const gana = (a, b) => a >= 10 && a > b;
  if (gana(yo, el)) return misSets === paraGanar - 1 ? 'Punto de partido' : 'Punto de set';
  if (gana(el, yo)) return susSets === paraGanar - 1 ? 'Punto de partido en contra' : 'Punto de set en contra';
  return null;
}
