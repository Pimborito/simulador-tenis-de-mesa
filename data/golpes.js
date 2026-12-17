// Golpes del motor de partido.
// riesgo: 0 (muy seguro) a 1 (muy arriesgado). Más riesgo = pelota de más calidad y más chance de error.
// atributo: qué atributo se usa. 'lado' significa derecha o revés según la zona donde llega la pelota.
// calidadBase: calidad típica de la pelota que deja (0 a 1); el rival la recibe como dificultad.
// pelota: cómo sale la pelota de ese golpe cuando el partido se juega con el motor detallado (engine/partido/puntoDetallado.js y
//   pelota.js): efecto ('ninguno', 'cortado', 'topeado', 'lateral') con su intensidad (0 a 1), velocidad (0 a 1), altura ('rasante',
//   'media', 'alta') y profundidad ('corta', 'media', 'larga'). El motor rápido no la usa.

export const SAQUES = {
  cortoAbajo: { nombre: 'Corto con efecto abajo', riesgo: 0.25, calidadBase: 0.42, pelota: { efecto: 'cortado', intensidad: 0.7, velocidad: 0.25, altura: 'rasante', profundidad: 'corta' } },
  cortoSinEfecto: { nombre: 'Corto sin efecto', riesgo: 0.2, calidadBase: 0.36, pelota: { efecto: 'ninguno', intensidad: 0, velocidad: 0.25, altura: 'rasante', profundidad: 'corta' } },
  largoRapido: { nombre: 'Largo rápido', riesgo: 0.4, calidadBase: 0.5, pelota: { efecto: 'topeado', intensidad: 0.2, velocidad: 0.85, altura: 'media', profundidad: 'larga' } },
  lateral: { nombre: 'Lateral', riesgo: 0.3, calidadBase: 0.44, pelota: { efecto: 'lateral', intensidad: 0.7, velocidad: 0.45, altura: 'media', profundidad: 'media' } },
};

export const RECEPCIONES = {
  tocarCorto: { nombre: 'Tocar corto', atributo: 'juegoCorto', riesgo: 0.3, calidadBase: 0.38, pelota: { efecto: 'cortado', intensidad: 0.4, velocidad: 0.2, altura: 'rasante', profundidad: 'corta' } },
  flip: { nombre: 'Flip', atributo: 'juegoCorto', riesgo: 0.65, calidadBase: 0.58, pelota: { efecto: 'topeado', intensidad: 0.55, velocidad: 0.6, altura: 'media', profundidad: 'media' } },
  empujarLargo: { nombre: 'Empujar largo', atributo: 'recepcion', riesgo: 0.2, calidadBase: 0.3, pelota: { efecto: 'cortado', intensidad: 0.5, velocidad: 0.4, altura: 'media', profundidad: 'larga' } },
  top: { nombre: 'Top', atributo: 'lado', riesgo: 0.6, calidadBase: 0.6, pelota: { efecto: 'topeado', intensidad: 0.8, velocidad: 0.7, altura: 'alta', profundidad: 'larga' } },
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
  atacarFuerte: { nombre: 'Atacar fuerte', atributo: 'lado', riesgo: 0.85, calidadBase: 0.78, pelota: { efecto: 'topeado', intensidad: 0.4, velocidad: 0.95, altura: 'media', profundidad: 'larga' } },
  topSeguro: { nombre: 'Top seguro', atributo: 'lado', riesgo: 0.45, calidadBase: 0.55, pelota: { efecto: 'topeado', intensidad: 0.8, velocidad: 0.5, altura: 'alta', profundidad: 'larga' } },
  colocar: { nombre: 'Colocar', atributo: 'bloqueo', riesgo: 0.25, calidadBase: 0.42, pelota: { efecto: 'ninguno', intensidad: 0.1, velocidad: 0.3, altura: 'media', profundidad: 'media' } },
};

// Golpes del peloteo libre (los elige la IA, también en el modo 2).
export const GOLPES_PELOTEO = {
  ataque: { nombre: 'Ataque', atributo: 'lado', riesgo: 0.75, calidadBase: 0.72, pelota: { efecto: 'topeado', intensidad: 0.4, velocidad: 0.95, altura: 'media', profundidad: 'larga' } },
  top: { nombre: 'Top', atributo: 'lado', riesgo: 0.5, calidadBase: 0.56, pelota: { efecto: 'topeado', intensidad: 0.85, velocidad: 0.55, altura: 'alta', profundidad: 'larga' } },
  bloqueo: { nombre: 'Bloqueo', atributo: 'bloqueo', riesgo: 0.3, calidadBase: 0.45, pelota: { efecto: 'ninguno', intensidad: 0.1, velocidad: 0.4, altura: 'rasante', profundidad: 'media' } },
  corte: { nombre: 'Corte', atributo: 'defensa', riesgo: 0.32, calidadBase: 0.36, pelota: { efecto: 'cortado', intensidad: 0.8, velocidad: 0.25, altura: 'alta', profundidad: 'larga' } },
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
