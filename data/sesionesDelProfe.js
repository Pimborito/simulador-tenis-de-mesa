// Cómo trabaja el profe los turnos del club del jugador (v0.158.0, engine/carrera/ejerciciosDeLaSemana.js y planDelProfe.js). Cuanto mejor es,
// más varía dentro de su estilo, no deja afuera lo básico, enfoca la semana y usa las franjas que quedan libres. Los ejercicios que prefiere
// según su estilo y su especialidad siguen en SESION_DEL_PROFE (data/carrera.js).

export const TRABAJO_DEL_PROFE = {
  // Qué tan bueno es para esto, de 0 a 1, según su nivel como profe (en el mundo van de 30 a 95, la mayoría alrededor de 65).
  porNivel: [[40, 0], [80, 1]],
  repertorioMinimo: 7, // el más flojo anda siempre con los mismos; el mejor usa todos los que hay a esa edad (con menos de 7, el chico queda muy atrás)
  // Lo que no se puede dejar de lado: el buen profe se asegura de que cada grupo aparezca en la semana.
  basicos: [['saqueTerceraBola', 'recepcionVariada', 'canastoSaques'], ['trianguloDesplazamiento', 'peloteoIrregular']],
  // El foco de la semana, que va rotando: esos ejercicios pesan más. Solo lo marca un profe de `focoDesde` para arriba.
  focoDesde: 0.5,
  pesoDelFoco: 2.5,
  focos: [
    { nombre: 'el saque y la recepción', ejercicios: ['saqueTerceraBola', 'recepcionVariada', 'canastoSaques'] },
    { nombre: 'las piernas', ejercicios: ['trianguloDesplazamiento', 'peloteoIrregular'] },
    { nombre: 'el ataque', ejercicios: ['multibolaDerecha', 'multibolaReves'] },
    { nombre: 'el control', ejercicios: ['bloqueoContraAtaque', 'toqueCortoFlip', 'corteDesdeLejos', 'partidoDesde8a8'] },
  ],
  textoDelFoco: 'Esta semana hago foco en {foco}.',
  // Las franjas libres que usa en una semana normal o de ritmo: desde cada valor de 0 a 1, cuántas cosas suma (en este orden).
  extras: { desde: [[0.5, 1], [0.85, 2]], orden: ['porCuenta', 'charlaProfe'] },
  textos: {
    porCuenta: 'Sumé un rato suave por tu cuenta: {ejercicio}.',
    charlaProfe: 'Te guardé un rato para que charlemos.',
  },
};
