// Golpes del motor de partido.
// riesgo: 0 (muy seguro) a 1 (muy arriesgado). Más riesgo = pelota de más calidad y más chance de error.
// atributo: qué atributo se usa. 'lado' significa derecha o revés según la zona donde llega la pelota.
// calidadBase: calidad típica de la pelota que deja (0 a 1); el rival la recibe como dificultad.
// pelota: cómo sale la pelota de ese golpe cuando el partido se juega con el motor detallado (engine/partido/puntoDetallado.js y
//   pelota.js): efecto ('ninguno', 'cortado', 'topeado', 'lateral') con su intensidad (0 a 1), velocidad (0 a 1), altura ('rasante',
//   'media', 'alta') y profundidad ('corta', 'media', 'larga'). El motor rápido no la usa.

export const SAQUES = {
  cortoAbajo: { nombre: 'Corto cortado', riesgo: 0.25, calidadBase: 0.42, pelota: { efecto: 'cortado', intensidad: 0.7, velocidad: 0.25, altura: 'rasante', profundidad: 'corta' } },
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

// --- El catálogo ampliado del motor detallado (v0.62.1 saques y recepciones; v0.62.2 terceras bolas y peloteo)  ---------------------------------------------------------------------
// Los partidos del usuario se juegan con el motor de punto detallado (engine/partido/puntoDetallado.js), que tiene 8 saques y 8
// recepciones: los 4 de siempre y 4 más de cada uno. El resto del mundo sigue con los 4 y 4 de arriba y con la tabla
// EFECTIVIDAD_RECEPCION (el motor rápido no cambia). En el detallado no hay tabla: lo bien que le sale a una recepción un saque sale de las
// reglas de AFINIDAD_DE_RECEPCION aplicadas a la pelota que llega (engine/partido/efectividad.js), así que sumar un golpe es sumar su
// descriptor y su afinidad y no 8 números nuevos contra cada otro.

export const SAQUES_NUEVOS = {
  penduloCortoCortado: { nombre: 'Péndulo corto lateral cortado', riesgo: 0.35, calidadBase: 0.46, pelota: { efecto: 'lateral', intensidad: 0.75, velocidad: 0.25, altura: 'rasante', profundidad: 'corta' } },
  penduloInverso: { nombre: 'Péndulo inverso', riesgo: 0.5, calidadBase: 0.44, pelota: { efecto: 'lateral', intensidad: 0.8, velocidad: 0.35, altura: 'media', profundidad: 'media' } },
  tomahawk: { nombre: 'Tomahawk lateral topeado', riesgo: 0.5, calidadBase: 0.52, pelota: { efecto: 'topeado', intensidad: 0.7, velocidad: 0.6, altura: 'media', profundidad: 'larga' } },
  largoCortado: { nombre: 'Largo cortado', riesgo: 0.3, calidadBase: 0.4, pelota: { efecto: 'cortado', intensidad: 0.6, velocidad: 0.4, altura: 'media', profundidad: 'larga' } },
};

export const RECEPCIONES_NUEVAS = {
  banana: { nombre: 'Banana', atributo: 'juegoCorto', riesgo: 0.7, calidadBase: 0.6, pelota: { efecto: 'lateral', intensidad: 0.7, velocidad: 0.55, altura: 'media', profundidad: 'media' } },
  cortePesado: { nombre: 'Corte pesado', atributo: 'defensa', riesgo: 0.3, calidadBase: 0.36, pelota: { efecto: 'cortado', intensidad: 0.85, velocidad: 0.25, altura: 'alta', profundidad: 'larga' } },
  bloqueoRecepcion: { nombre: 'Bloqueo de recepción', atributo: 'bloqueo', riesgo: 0.25, calidadBase: 0.33, pelota: { efecto: 'ninguno', intensidad: 0, velocidad: 0.4, altura: 'rasante', profundidad: 'media' } },
  contraataque: { nombre: 'Contraataque', atributo: 'lado', riesgo: 0.8, calidadBase: 0.66, pelota: { efecto: 'topeado', intensidad: 0.45, velocidad: 0.9, altura: 'media', profundidad: 'larga' } },
};

export const SAQUES_DETALLADOS = { ...SAQUES, ...SAQUES_NUEVOS };
export const RECEPCIONES_DETALLADAS = { ...RECEPCIONES, ...RECEPCIONES_NUEVAS };

/**
 * Qué tan bien le sale a cada recepción la pelota que llega: se suma, sobre la pelota del saque,
 *   corta / media / larga (la profundidad), velocidad × (velocidad − 0.4), cortado / lateral / topeado × la intensidad de ese efecto.
 * Positivo = le conviene (menos error, más calidad); negativo = le cuesta. Para los 4 saques de siempre da casi lo mismo que
 * EFECTIVIDAD_RECEPCION (lo mira pruebas/revisiones/golpes-ampliados.js: así el balance del detallado es el del rápido).
 */
export const AFINIDAD_DE_RECEPCION = {
  tocarCorto: { corta: 0, media: 0, larga: -0.27, velocidad: -0.12, cortado: 0.09, lateral: 0.03, topeado: 0 },
  flip: { corta: 0.06, media: 0, larga: -0.15, velocidad: -0.08, cortado: -0.23, lateral: 0, topeado: 0 },
  empujarLargo: { corta: -0.04, media: 0, larga: -0.04, velocidad: -0.01, cortado: 0.1, lateral: 0.03, topeado: 0 },
  top: { corta: -0.23, media: 0, larga: 0.08, velocidad: 0.06, cortado: -0.07, lateral: -0.13, topeado: 0 },
  banana: { corta: 0.08, media: -0.08, larga: -0.3, velocidad: -0.2, cortado: 0.05, lateral: -0.1, topeado: -0.1 },
  cortePesado: { corta: -0.25, media: 0, larga: 0.12, velocidad: -0.2, cortado: -0.05, lateral: -0.05, topeado: 0.1 },
  bloqueoRecepcion: { corta: -0.4, media: -0.05, larga: 0.06, velocidad: 0.08, cortado: -0.15, lateral: -0.02, topeado: 0.05 },
  contraataque: { corta: -0.45, media: 0.02, larga: 0.1, velocidad: 0.05, cortado: -0.2, lateral: -0.1, topeado: 0.05 },
};

/**
 * Cuánto usa cada jugador los golpes nuevos: se calcula de lo que ya tiene (las tendencias guardadas de su `perfilTactico`), sin guardar
 * nada ni gastar azar. peso = la tendencia del golpe `padre` × `peso` × lo que el estilo lo empuja.
 */
export const TENDENCIA_DE_GOLPES_NUEVOS = {
  penduloCortoCortado: { padre: 'cortoAbajo', peso: 0.7, estilos: {} },
  penduloInverso: { padre: 'lateral', peso: 0.6, estilos: {} },
  tomahawk: { padre: 'largoRapido', peso: 0.6, estilos: { atacante: 1.4, defensor: 0.7 } },
  largoCortado: { padre: 'largoRapido', peso: 0.5, estilos: { atacante: 0.7, defensor: 1.4 } },
  banana: { padre: 'flip', peso: 0.8, estilos: { atacante: 1.3, defensor: 0.6 } },
  cortePesado: { padre: 'empujarLargo', peso: 0.6, estilos: { atacante: 0.3, defensor: 2 } },
  bloqueoRecepcion: { padre: 'tocarCorto', peso: 0.5, estilos: {} },
  contraataque: { padre: 'top', peso: 0.7, estilos: { atacante: 1.4, defensor: 0.5 } },
};

export const TERCERAS_BOLAS = {
  atacarFuerte: { nombre: 'Atacar fuerte', atributo: 'lado', riesgo: 0.85, calidadBase: 0.78, pelota: { efecto: 'topeado', intensidad: 0.4, velocidad: 0.95, altura: 'media', profundidad: 'larga' } },
  topSeguro: { nombre: 'Top seguro', atributo: 'lado', riesgo: 0.45, calidadBase: 0.55, pelota: { efecto: 'topeado', intensidad: 0.8, velocidad: 0.5, altura: 'alta', profundidad: 'larga' } },
  colocar: { nombre: 'Colocar', atributo: 'bloqueo', riesgo: 0.25, calidadBase: 0.42, pelota: { efecto: 'ninguno', intensidad: 0.1, velocidad: 0.3, altura: 'media', profundidad: 'media' } },
};

// Golpes del peloteo libre (los elige la IA, también en el modo 2).
export const GOLPES_PELOTEO = {
  ataque: { nombre: 'Plano fuerte', atributo: 'lado', riesgo: 0.75, calidadBase: 0.72, pelota: { efecto: 'topeado', intensidad: 0.4, velocidad: 0.95, altura: 'media', profundidad: 'larga' } },
  top: { nombre: 'Top', atributo: 'lado', riesgo: 0.5, calidadBase: 0.56, pelota: { efecto: 'topeado', intensidad: 0.85, velocidad: 0.55, altura: 'alta', profundidad: 'larga' } },
  bloqueo: { nombre: 'Bloqueo', atributo: 'bloqueo', riesgo: 0.3, calidadBase: 0.45, pelota: { efecto: 'ninguno', intensidad: 0.1, velocidad: 0.4, altura: 'rasante', profundidad: 'media' } },
  corte: { nombre: 'Corte', atributo: 'defensa', riesgo: 0.32, calidadBase: 0.36, pelota: { efecto: 'cortado', intensidad: 0.8, velocidad: 0.25, altura: 'alta', profundidad: 'larga' } },
};

// --- Terceras bolas y peloteo del motor detallado (v0.62.2) ---------------------------------------------------------------
// 8 terceras bolas y 15 golpes de peloteo (los de siempre y los nuevos). Cada golpe, viejo o nuevo, tiene su afinidad con la pelota que llega
// (AFINIDAD_DE_GOLPE, aplicada por engine/partido/efectividad.js): un ajuste que se suma a la probabilidad de error y a la calidad, igual que
// el de las recepciones. Los de siempre casi no dependen de la pelota (salvo atacar una pelota cortada, que cuesta más); los nuevos rinden
// en lo suyo y cuestan fuera de eso. Cuáles se pueden hacer con cada pelota y desde dónde lo dice CUANDO_SE_PUEDE.

const SALIDA_CON_EFECTO = { nombre: 'Salida con efecto', atributo: 'lado', riesgo: 0.45, calidadBase: 0.52, pelota: { efecto: 'topeado', intensidad: 0.9, velocidad: 0.5, altura: 'alta', profundidad: 'larga' } };
const TOQUE_CORTO = { nombre: 'Toque corto', atributo: 'juegoCorto', riesgo: 0.3, calidadBase: 0.4, pelota: { efecto: 'cortado', intensidad: 0.5, velocidad: 0.2, altura: 'rasante', profundidad: 'corta' } };

/** El golpe defensivo del que juega lejos de la mesa: pelota alta, larga y lenta que le da tiempo para acomodarse (`tiempo`: recuperación extra). */
const GLOBO = { nombre: 'Globo defensivo', atributo: 'defensa', riesgo: 0.15, calidadBase: 0.3, tiempo: 0.3, pelota: { efecto: 'topeado', intensidad: 0.5, velocidad: 0.1, altura: 'alta', profundidad: 'larga' } };
/** El golpe de ataque del que está lejos de la mesa: un top lanzado con todo. */
const TOP_DE_POTENCIA = { nombre: 'Top de potencia desde lejos', atributo: 'lado', riesgo: 0.6, calidadBase: 0.52, pelota: { efecto: 'topeado', intensidad: 0.8, velocidad: 0.8, altura: 'alta', profundidad: 'larga' } };

/** Los de la recepción que también sirven más adelante en el punto, con una pelota corta (v0.92.0). */
const CON_PELOTA_CORTA = { flip: RECEPCIONES.flip, banana: RECEPCIONES_NUEVAS.banana, empujarLargo: RECEPCIONES.empujarLargo };

export const TERCERAS_NUEVAS = { salidaConEfecto: SALIDA_CON_EFECTO, toqueCorto: TOQUE_CORTO, ...CON_PELOTA_CORTA };

export const PELOTEO_NUEVO = {
  salidaConEfecto: SALIDA_CON_EFECTO,
  toqueCorto: TOQUE_CORTO,
  bloqueoActivo: { nombre: 'Bloqueo activo', atributo: 'bloqueo', riesgo: 0.45, calidadBase: 0.46, pelota: { efecto: 'topeado', intensidad: 0.3, velocidad: 0.6, altura: 'rasante', profundidad: 'media' } },
  contraataque: { nombre: 'Contraataque', atributo: 'lado', riesgo: 0.8, calidadBase: 0.6, pelota: { efecto: 'topeado', intensidad: 0.45, velocidad: 0.9, altura: 'media', profundidad: 'larga' } },
  corteAgresivo: { nombre: 'Corte agresivo', atributo: 'defensa', riesgo: 0.5, calidadBase: 0.4, pelota: { efecto: 'cortado', intensidad: 0.9, velocidad: 0.45, altura: 'media', profundidad: 'larga' } },
  remate: { nombre: 'Remate', atributo: 'lado', riesgo: 0.9, calidadBase: 0.66, pelota: { efecto: 'topeado', intensidad: 0.2, velocidad: 1, altura: 'media', profundidad: 'larga' } },
  globo: GLOBO,
  topDePotencia: TOP_DE_POTENCIA,
  ...CON_PELOTA_CORTA,
};

export const TERCERAS_DETALLADAS = { ...TERCERAS_BOLAS, ...TERCERAS_NUEVAS };
export const PELOTEO_DETALLADO = { ...GOLPES_PELOTEO, ...PELOTEO_NUEVO };

/** Los golpes que cortan la pelota: la que sigue es "cortada" (la IA lo tiene en cuenta). */
export const GOLPES_CORTADOS = ['corte', 'corteAgresivo', 'toqueCorto', 'empujarLargo'];

/**
 * Cuánto le conviene a cada golpe la pelota que llega (mismas reglas que AFINIDAD_DE_RECEPCION, más `alta` y `rasante` por la altura).
 * Sin una clave vale 0. Los golpes de siempre casi no dependen de la pelota.
 */
export const AFINIDAD_DE_GOLPE = {
  atacarFuerte: {},
  topSeguro: {},
  colocar: {},
  ataque: { cortado: -0.075 },
  top: {},
  bloqueo: { media: -0.07, larga: -0.06, velocidad: 0.12 }, // usa la velocidad del otro: contra una pelota lenta no lastima
  corte: { topeado: 0.08 }, // le devuelve el giro al que topea
  toqueCorto: { corta: 0.12, media: -0.15, velocidad: -0.15, cortado: 0.05, alta: -0.15 },
  salidaConEfecto: { velocidad: -0.1, cortado: 0.15, topeado: -0.05, rasante: -0.05 },
  bloqueoActivo: { larga: 0.02, velocidad: 0.04, topeado: 0.04, alta: -0.1 },
  contraataque: { larga: 0.08, velocidad: 0.15, lateral: -0.12, topeado: 0.05 },
  corteAgresivo: { media: -0.03, larga: 0.05, velocidad: -0.1, lateral: -0.05, topeado: 0.08, alta: 0.05 },
  remate: { velocidad: -0.05, alta: 0.12 },
  globo: { media: -0.05, larga: -0.01, velocidad: 0.06, cortado: 0.05, rasante: -0.05 },
  topDePotencia: { larga: 0.03, velocidad: -0.08, cortado: -0.1, lateral: -0.1, topeado: 0.06, alta: 0.1, rasante: -0.1 },
  flip: AFINIDAD_DE_RECEPCION.flip,
  banana: AFINIDAD_DE_RECEPCION.banana,
  empujarLargo: AFINIDAD_DE_RECEPCION.empujarLargo,
};

// --- Qué golpes se pueden hacer (v0.92.0) ---------------------------------------------------------------------------------
// Lo que en la realidad no se puede hacer, en el partido no existe: ni se le ofrece al usuario ni lo elige la IA (engine/partido/posibles.js). De cada
// golpe se dice qué pelotas admite (`profundidad`, `altura`, `efecto`: las que valen) y a qué `distancia` de la mesa se hace (`desde`, `hasta`; ver
// data/posicion.js). Lo que no se nombra vale siempre; un golpe posible puede igual quedarle mal (AFINIDAD_DE_GOLPE).

const NO_CORTA = { profundidad: ['media', 'larga'] };
const NO_LARGA = { profundidad: ['corta', 'media'] };
const SOLO_CORTA = { profundidad: ['corta'] };
/** Bloquear o contraatacar pide una pelota larga o a media mesa que no venga cortada. */
const CONTRA_LA_PELOTA = { ...NO_CORTA, efecto: ['ninguno', 'lateral', 'topeado'] };
/** Los de la recepción, en la tercera y el peloteo, son para meterse sobre la mesa. */
const SOBRE_LA_MESA = { flip: SOLO_CORTA, banana: SOLO_CORTA, empujarLargo: SOLO_CORTA };
const CERCA_DE_LA_MESA = { ...NO_LARGA, distancia: { hasta: 0.55 } };

export const CUANDO_SE_PUEDE = {
  recepcion: { tocarCorto: NO_LARGA, flip: NO_LARGA, banana: NO_LARGA, top: NO_CORTA, cortePesado: NO_CORTA, bloqueoRecepcion: CONTRA_LA_PELOTA, contraataque: CONTRA_LA_PELOTA },
  tercera: { atacarFuerte: NO_CORTA, topSeguro: NO_CORTA, salidaConEfecto: NO_CORTA, toqueCorto: CERCA_DE_LA_MESA, ...SOBRE_LA_MESA },
  peloteo: {
    ataque: NO_CORTA, top: NO_CORTA, salidaConEfecto: NO_CORTA, corte: NO_CORTA, corteAgresivo: NO_CORTA,
    bloqueo: CONTRA_LA_PELOTA, contraataque: CONTRA_LA_PELOTA, bloqueoActivo: { ...CONTRA_LA_PELOTA, distancia: { hasta: 0.6 } },
    toqueCorto: CERCA_DE_LA_MESA, remate: { altura: ['alta'], distancia: { hasta: 0.6 } },
    globo: { ...NO_CORTA, distancia: { desde: 0.5 } }, topDePotencia: { ...NO_CORTA, distancia: { desde: 0.45 } }, ...SOBRE_LA_MESA,
  },
};

/**
 * Cómo elige la IA los golpes nuevos (no hay tendencias guardadas para terceras y peloteo): peso base, cuánto lo empuja el estilo y de
 * qué tipo es (`ataque`: más con pelotas fáciles y más agresividad; `defensa`: más con pelotas difíciles; `neutro`: solo lo decide la pelota
 * que llega). Se multiplica además por la afinidad con la pelota (engine/partido/ia.js).
 */
export const GOLPES_NUEVOS_DE_LA_IA = {
  tercera: {
    salidaConEfecto: { peso: 0.6, tipo: 'neutro', estilos: { atacante: 1.1, defensor: 0.7 } },
    toqueCorto: { peso: 0.5, tipo: 'neutro', estilos: { atacante: 0.7, defensor: 1.2 } },
    flip: { peso: 0.6, tipo: 'ataque', estilos: { atacante: 1.3, defensor: 0.6 } },
    banana: { peso: 0.6, tipo: 'ataque', estilos: { atacante: 1.3, defensor: 0.6 } },
    empujarLargo: { peso: 0.6, tipo: 'neutro', estilos: { atacante: 0.8, defensor: 0.9 } },
  },
  peloteo: {
    salidaConEfecto: { peso: 0.7, tipo: 'neutro', estilos: { atacante: 1.1, defensor: 0.7 } },
    toqueCorto: { peso: 0.8, tipo: 'neutro', estilos: { atacante: 0.7, defensor: 1.2 } },
    bloqueoActivo: { peso: 0.6, tipo: 'defensa', estilos: { atacante: 1, defensor: 0.6 } },
    contraataque: { peso: 0.5, tipo: 'ataque', estilos: { atacante: 1.4, defensor: 0.4 } },
    corteAgresivo: { peso: 0.8, tipo: 'defensa', estilos: { atacante: 0.2, defensor: 2 } },
    remate: { peso: 0.27, tipo: 'ataque', estilos: { atacante: 1.3, defensor: 0.5 } },
    globo: { peso: 0.5, tipo: 'defensa', estilos: { atacante: 0.1, defensor: 2.2 } },
    topDePotencia: { peso: 0.2, tipo: 'ataque', estilos: { atacante: 0.5, defensor: 1.6 } },
    flip: { peso: 0.6, tipo: 'ataque', estilos: { atacante: 1.3, defensor: 0.6 } },
    banana: { peso: 0.6, tipo: 'ataque', estilos: { atacante: 1.3, defensor: 0.6 } },
    empujarLargo: { peso: 0.6, tipo: 'neutro', estilos: { atacante: 0.8, defensor: 0.9 } },
  },
};

// --- Familias de golpe (v0.62.3) -------------------------------------------------------------------------------------------
// Cada golpe del catálogo pertenece a una familia por función: la interfaz anima por familia y no por las 40 claves (ver
// registro/13-animaciones-del-punto.md). Un golpe que aparece en dos fases (top, contraataque, toque corto...) está en la misma familia.

export const FAMILIAS = {
  saque: { nombre: 'Saque' },
  toqueYEmpuje: { nombre: 'Toque y empuje' },
  flipYBanana: { nombre: 'Flip y banana' },
  top: { nombre: 'Top' },
  planoYRemate: { nombre: 'Plano y remate' },
  bloqueo: { nombre: 'Bloqueo' },
  corte: { nombre: 'Corte' },
  globo: { nombre: 'Globo' },
};

export const FAMILIA_DE_GOLPE = {
  // saques
  cortoAbajo: 'saque', cortoSinEfecto: 'saque', largoRapido: 'saque', lateral: 'saque',
  penduloCortoCortado: 'saque', penduloInverso: 'saque', tomahawk: 'saque', largoCortado: 'saque',
  // recepciones
  tocarCorto: 'toqueYEmpuje', empujarLargo: 'toqueYEmpuje', flip: 'flipYBanana', banana: 'flipYBanana',
  top: 'top', cortePesado: 'corte', bloqueoRecepcion: 'bloqueo', contraataque: 'planoYRemate',
  // terceras bolas y peloteo
  atacarFuerte: 'planoYRemate', topSeguro: 'top', colocar: 'bloqueo', toqueCorto: 'toqueYEmpuje',
  ataque: 'planoYRemate', bloqueo: 'bloqueo', corte: 'corte', salidaConEfecto: 'top', bloqueoActivo: 'bloqueo',
  corteAgresivo: 'corte', remate: 'planoYRemate', globo: 'globo', topDePotencia: 'top',
};

export const ZONAS = ['derecha', 'medio', 'reves'];

// Planes tácticos para la IA y para el modo 1.
// agresividad: sesgo hacia golpes de más riesgo. zonaObjetivo: zona preferida para jugar.
export const PLANES_TACTICOS = {
  equilibrado: { nombre: 'Equilibrado', agresividad: 0.5, zonaObjetivo: null },
  agresivo: { nombre: 'Agresivo', agresividad: 0.7, zonaObjetivo: null },
  seguro: { nombre: 'Seguro', agresividad: 0.25, zonaObjetivo: null },
  atacarReves: { nombre: 'Atacar el revés', agresividad: 0.55, zonaObjetivo: 'reves' },
  atacarDerecha: { nombre: 'Atacar la derecha', agresividad: 0.55, zonaObjetivo: 'derecha' },
};
