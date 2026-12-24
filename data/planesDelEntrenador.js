// A quién le va cada plan táctico del entrenador (v0.114.0; ver engine/entrenador/ajusteDelPlan.js). Los planes están en PLANES_TACTICOS
// (data/golpes.js). Se edita sin tocar la lógica.

export const AJUSTE_DEL_PLAN = {
  // El perfil de un jugador: su ataque (el promedio de derecha y revés) menos su mejor defensa (bloqueo o defensa). `centro` es el de uno
  // común y con `escala` puntos más o menos llega al máximo. El del rival pesa menos: ataca más quien enfrenta a alguien que defiende poco.
  perfil: { centro: 3, escala: 14, pesoDelRival: 0.5 },
  // Lo que suma cada plan a la habilidad en todos los golpes: `base` compensa lo que el plan rinde de por sí en el motor (con `base` sola queda
  // igual que Equilibrado) y `porAjuste` es lo que ganan o pierden el que le va del todo y el que no le va nada.
  empuje: { agresivo: { base: 0.7, porAjuste: 1.6 }, seguro: { base: -1.15, porAjuste: -1.6 } },
  // El plan automático busca el lado flojo, salvo que el ajuste (de 0 a 1) pase de esto: más cuanto más flojo es ese lado.
  prefiereElEstilo: { base: 0.35, porDiferenciaDeLado: 0.05 },
  // Desde cuándo se dice que un plan le va bien o mal, desde cuándo cómo juega uno de los dos cuenta como razón, y desde qué diferencia un lado
  // es más flojo que el otro.
  seNota: { ajuste: 0.25, razon: 0.1, diferenciaDeLado: 3 },
  // Con qué chance lee bien al rival: base + lectura táctica del entrenador / 100, hasta `maximo`.
  lectura: { base: 0.3, maximo: 0.9 },
};

/** Por qué le va bien o mal un plan. */
export const TEXTOS_DEL_AJUSTE = {
  automatico: 'En cada partido se busca el plan que mejor le va contra ese rival. Con más lectura táctica tuya, más se acierta.',
  equilibrado: 'Su juego de siempre, sin forzar nada.',
  propio: { ataca: 'ataca mejor de lo que defiende', defiende: 'defiende mejor de lo que ataca' },
  rival: { ataca: 'el rival defiende menos de lo que ataca', defiende: 'el rival defiende mejor de lo que ataca' },
  sinDiferencia: 'entre lo que atacan y lo que defienden no hay mucha diferencia',
  estilo: { bien: 'Le va: {razones}.', igual: 'Ni le suma ni le resta: {razones}.', mal: 'No le va: {razones}.' },
  lado: {
    bien: 'Le va: {lado} es el lado flojo del rival.', igual: 'El rival es parejo de los dos lados: suma poco.', mal: 'No le va: {lado} es el lado fuerte del rival.',
    sinRival: 'Depende del rival: le va si {lado} es su lado flojo.',
  },
  lados: { derecha: 'la derecha', reves: 'el revés' },
};
