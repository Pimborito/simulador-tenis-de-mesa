// Golpes del motor de partido.
// riesgo: 0 (muy seguro) a 1 (muy arriesgado). Más riesgo = pelota de más calidad y más chance de error.
// atributo: qué atributo se usa. 'lado' significa derecha o revés según la zona donde llega la pelota.
// calidadBase: calidad típica de la pelota que deja (0 a 1); el rival la recibe como dificultad.

export const SAQUES = {
  cortoAbajo: { nombre: 'Corto con efecto abajo', riesgo: 0.25, calidadBase: 0.42 },
  cortoSinEfecto: { nombre: 'Corto sin efecto', riesgo: 0.2, calidadBase: 0.36 },
  largoRapido: { nombre: 'Largo rápido', riesgo: 0.4, calidadBase: 0.5 },
  lateral: { nombre: 'Lateral', riesgo: 0.3, calidadBase: 0.44 },
};

export const RECEPCIONES = {
  tocarCorto: { nombre: 'Tocar corto', atributo: 'juegoCorto', riesgo: 0.3, calidadBase: 0.38 },
  flip: { nombre: 'Flip', atributo: 'juegoCorto', riesgo: 0.65, calidadBase: 0.58 },
  empujarLargo: { nombre: 'Empujar largo', atributo: 'recepcion', riesgo: 0.2, calidadBase: 0.3 },
  top: { nombre: 'Top', atributo: 'lado', riesgo: 0.6, calidadBase: 0.6 },
};

// Qué tan bien funciona cada recepción contra cada saque.
// Positivo = la recepción le conviene (menos error, más calidad); negativo = le cuesta.
export const EFECTIVIDAD_RECEPCION = {
  cortoAbajo: { tocarCorto: 0.08, flip: -0.12, empujarLargo: 0.05, top: -0.3 },
  cortoSinEfecto: { tocarCorto: 0, flip: 0.1, empujarLargo: -0.05, top: -0.25 },
  largoRapido: { tocarCorto: -0.35, flip: -0.2, empujarLargo: -0.05, top: 0.12 },
  lateral: { tocarCorto: 0.02, flip: 0, empujarLargo: 0.02, top: -0.1 },
};

export const TERCERAS_BOLAS = {
  atacarFuerte: { nombre: 'Atacar fuerte', atributo: 'lado', riesgo: 0.85, calidadBase: 0.78 },
  topSeguro: { nombre: 'Top seguro', atributo: 'lado', riesgo: 0.45, calidadBase: 0.55 },
  colocar: { nombre: 'Colocar', atributo: 'bloqueo', riesgo: 0.25, calidadBase: 0.42 },
};

// Golpes del peloteo libre (los elige la IA, también en el modo 2).
export const GOLPES_PELOTEO = {
  ataque: { nombre: 'Ataque', atributo: 'lado', riesgo: 0.75, calidadBase: 0.72 },
  top: { nombre: 'Top', atributo: 'lado', riesgo: 0.5, calidadBase: 0.56 },
  bloqueo: { nombre: 'Bloqueo', atributo: 'bloqueo', riesgo: 0.3, calidadBase: 0.45 },
  corte: { nombre: 'Corte', atributo: 'defensa', riesgo: 0.32, calidadBase: 0.36 },
};

export const ZONAS = ['derecha', 'medio', 'reves'];

// Planes tácticos para la IA y para el modo 1.
// agresividad: sesgo hacia golpes de más riesgo. zonaObjetivo: zona preferida para jugar.
export const PLANES_TACTICOS = {
  equilibrado: { nombre: 'Equilibrado', agresividad: 0.5, zonaObjetivo: null },
  agresivo: { nombre: 'Agresivo', agresividad: 0.8, zonaObjetivo: null },
  seguro: { nombre: 'Seguro', agresividad: 0.25, zonaObjetivo: null },
  atacarReves: { nombre: 'Atacar el revés', agresividad: 0.55, zonaObjetivo: 'reves' },
  atacarDerecha: { nombre: 'Atacar la derecha', agresividad: 0.55, zonaObjetivo: 'derecha' },
};
