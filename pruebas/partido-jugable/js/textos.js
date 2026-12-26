// Lo que se dice de cada golpe, en pocas palabras. Los nombres son los del motor (data/golpes.js).

export const GOLPES = {
  cortoAbajo: 'Pica bajo y frena', cortoSinEfecto: 'Parece cortado y no lo es', largoRapido: 'Lo agarra encima', lateral: 'Se le va de costado',
  penduloCortoCortado: 'Corto y engañoso', penduloInverso: 'Dobla para el otro lado', tomahawk: 'Largo y saltón', largoCortado: 'Largo y pesado',
  tocarCorto: 'No la puede atacar', flip: 'Lo sorprendés', empujarLargo: 'Lo sacás de la mesa', top: 'Tomás la iniciativa', banana: 'La levantás con efecto',
  cortePesado: 'Pesada y larga', bloqueoRecepcion: 'Usás su fuerza', contraataque: 'Con su fuerza',
  atacarFuerte: 'A definir', topSeguro: 'Con margen, para seguir', colocar: 'Al hueco, sin fuerza', salidaConEfecto: 'Con mucho efecto', toqueCorto: 'La dejás cortita',
  ataque: 'A definir', bloqueo: 'Aguantás firme', corte: 'La frenás de lejos', bloqueoActivo: 'Bloqueás empujando', corteAgresivo: 'Cortás con todo', remate: 'De arriba',
  globo: 'Ganás tiempo', topDePotencia: 'Con todo',
};

/** Los nombres que no entran en un botón, más cortos. */
export const NOMBRES = { penduloCortoCortado: 'Péndulo cortado', tomahawk: 'Tomahawk', topDePotencia: 'Top de lejos', bloqueoRecepcion: 'Bloqueo' };

/** Los efectos que puede traer un saque, con lo que hace la pelota si uno se equivoca. */
export const EFECTOS = {
  cortado: { nombre: 'Cortada', texto: 'Se te va a la red' },
  ninguno: { nombre: 'Sin efecto', texto: 'Se te levanta' },
  lateral: { nombre: 'Lateral', texto: 'Se te va de costado' },
  topeado: { nombre: 'Con topspin', texto: 'Se te va larga' },
};

/** La pelota que llega y, si importa, desde dónde se le pega. */
export function loQueLlega({ pelotaQueLlega, posicion }) {
  const donde = { cerca: 'pegado a la mesa', lejos: 'lejos de la mesa' }[posicion?.cercania];
  return pelotaQueLlega ? `${pelotaQueLlega.texto}${donde ? ` · ${donde}` : ''}` : '';
}

const LARGOS = { corta: 'corto', media: 'a media mesa', larga: 'largo' };
const LADOS = { derecha: 'a tu derecha', medio: 'al medio', reves: 'a tu revés' };
/** Un saque dicho por dónde cae: "corto a tu revés". */
export const dondeSaca = ({ pelota }) => `${LARGOS[pelota.profundidad]} ${LADOS[pelota.zona]}`;

export const RIESGO = ['segura', 'media', 'arriesgada'];
/** El riesgo de un golpe, de 0 a 2. */
export const riesgoDe = ({ riesgo }) => (riesgo < 0.35 ? 0 : riesgo < 0.6 ? 1 : 2);

const COMO_FALLA = { red: 'a la red', largo: 'larga', ancho: 'afuera' };
/** Cómo terminó un punto. */
export function finalDe({ motivo, falla, golpes, ganoElUsuario }) {
  if (motivo === 'resistencia') return ganoElUsuario ? 'Lo cansaste' : 'Te cansó';
  if (motivo === 'ganador') return ganoElUsuario ? '¡No llega!' : 'No llegás';
  const donde = COMO_FALLA[golpes.at(-1).tipoDeError] ?? 'afuera';
  return falla === 'rival' ? `Medina la tira ${donde}` : `La tirás ${donde}`;
}

/** Lo que se juega en este punto, o null si es uno más. */
export function loQueSeJuega([yo, el], [misSets, susSets], paraGanar = 3) {
  const gana = (a, b) => a >= 10 && a > b;
  if (gana(yo, el)) return misSets === paraGanar - 1 ? 'Punto de partido' : 'Punto de set';
  if (gana(el, yo)) return susSets === paraGanar - 1 ? 'Punto de partido en contra' : 'Punto de set en contra';
  return null;
}
