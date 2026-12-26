// Lo que se escribe en el cuaderno. Los nombres de los golpes son los del motor (data/golpes.js).

/** Los nombres que no entran debajo de su dibujo, más cortos. */
export const NOMBRES = {
  penduloCortoCortado: 'Péndulo corto', tomahawk: 'Tomahawk', topDePotencia: 'Top de lejos', bloqueoRecepcion: 'Bloqueo', salidaConEfecto: 'Con efecto', globo: 'Globo',
};

/** Lo que se anota del lado que más le cuesta. */
export const LE_CUESTA = { derecha: 'le cuesta la derecha', medio: 'le cuesta al cuerpo', reves: 'le cuesta el revés' };

/** Los efectos que puede traer un saque: cómo se llaman en los botones y cómo se anotan al lado de la pelota. */
export const EFECTOS = {
  cortado: { nombre: 'Cortada', dicho: 'cortada' },
  ninguno: { nombre: 'Sin efecto', dicho: 'sin efecto' },
  lateral: { nombre: 'Lateral', dicho: 'con efecto lateral' },
  topeado: { nombre: 'Con topspin', dicho: 'con topspin' },
};

const ALTURAS = { rasante: ', baja', media: '', alta: ', alta' };
/** Lo que la pelota que llega no muestra en el dibujo: qué efecto trae (null si no se vio) y si viene baja o alta. El lado, el largo y la velocidad ya se ven en la flecha. */
export const loQueTrae = ({ efecto, altura }) => `${efecto ? EFECTOS[efecto].dicho : '¿qué trae?'}${ALTURAS[altura]}`;

const LARGOS = { corta: 'corto', media: 'a media mesa', larga: 'largo' };
const LADOS = { derecha: 'a tu derecha', medio: 'al medio', reves: 'a tu revés' };
/** Un saque dicho por dónde cae: "corto a tu revés". */
export const dondeSaca = ({ pelota }) => `${LARGOS[pelota.profundidad]} ${LADOS[pelota.zona]}`;
/** Un golpe dicho entero, para seguir un punto despacio: "Top a su revés". */
export function golpeDicho({ quien, golpe, nombre, zona }) {
  const lado = { derecha: 'derecha', reves: 'revés' }[zona]; return `${NOMBRES[golpe] ?? nombre}${zona ? ` ${lado ? `a ${quien === 'usuario' ? 'su' : 'tu'} ${lado}` : 'al medio'}` : ''}`;
}

const COMO_FALLA = { red: 'a la red', largo: 'larga', ancho: 'afuera' };
/** Cómo terminó un punto. El `ganador` del motor es un golpe fallado llegando exigido: el mérito es del que pegó antes. */
export function finalDe({ motivo, falla, golpes, ganoElUsuario }) {
  if (motivo === 'resistencia') return ganoElUsuario ? 'Lo cansaste' : 'Te cansó';
  const donde = COMO_FALLA[golpes.at(-1).tipoDeError] ?? 'afuera';
  if (motivo === 'ganador') return ganoElUsuario ? '¡Lo obligaste!' : `Se te va ${donde}`;
  return falla === 'rival' ? `Medina la tira ${donde}` : `La tirás ${donde}`;
}

/** Lo que se juega en este punto, o null si es uno más. */
export function loQueSeJuega([yo, el], [misSets, susSets], paraGanar = 3) {
  const gana = (a, b) => a >= 10 && a > b;
  if (gana(yo, el)) return misSets === paraGanar - 1 ? 'Punto de partido' : 'Punto de set';
  if (gana(el, yo)) return susSets === paraGanar - 1 ? 'Punto de partido en contra' : 'Punto de set en contra';
  return null;
}
