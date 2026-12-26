// Íconos, figuritas e ilustraciones. Las imágenes son las de Semana 13 (GPT) y se leen de su carpeta, sin copiarlas.

const TRAZOS = {
  volver: 'M15 4l-8 8 8 8', lapiz: 'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4', candado: 'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3',
  amanecer: 'M2 18h20M4 21h16M6 18a6 6 0 0112 0M12 9V2m-3 3 3-3 3 3M3 11l2 2m14 0 2-2',
  tarde: 'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  noche: 'M20 16A10 10 0 018 3a10 10 0 1012 13M15 3v6m-3-3h6', energia: 'M14 2L4 14h7l-1 8 10-13h-7z',
  calendario: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h.2M7 17h2m3 0h2', ok: 'M4 12l5 5L20 6',
};
export const icono = (nombre, lado = 22) => `<svg width="${lado}" height="${lado}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TRAZOS[nombre] ?? TRAZOS.calendario}"/></svg>`;

/** Baja las dos láminas del cuaderno antes de mostrarlo. Si una falla, se sigue igual. */
export const esperarLaminas = () => Promise.allSettled(['libreta', 'figuras'].map((nombre) => {
  const imagen = new Image();
  imagen.src = `../semana-13/interfaz/inicio/${nombre}.webp`;
  return imagen.decode();
}));

// Lugar de cada figurita en la lámina de 4 por 4.
const FIGURAS = { escuela: 0, fisico: 1, porCuenta: 2, clase: 2, descanso: 3, preparador: 4, analisisVideo: 5, amigos: 6, videojuegos: 7, series: 8, redes: 9, psicologo: 10, kinesiologia: 11, nutricionista: 12, charlaProfe: 13, publicar: 14, estudiar: 15, facultad: 15 };

/** La figurita de una actividad. La de entrenar en el club es su escudo. */
export function figurita(actividad, escudo) {
  if (actividad.tipo === 'club') return escudo;
  if (actividad.tipo === 'libre') return '<i class="libre">+</i>';
  if (actividad.tipo === 'campamento') return '<i class="figura campamento"></i>';
  const n = FIGURAS[actividad.hobby ?? actividad.tipo];
  return n === undefined ? `<i class="otra">${icono('calendario', 24)}</i>` : `<i class="figura" style="background-position:${(n % 4) * 100 / 3}% ${Math.floor(n / 4) * 100 / 3}%"></i>`;
}

/** Lo que va en una casilla del cuaderno: la figurita, el escudo tenue si es un turno del club al que no va, y el candado de lo fijo; con un librito, la que se va a llevar el estudio si no elige otra. Con un campamento, lo que tapa y el fin de semana van vacíos. */
export const casilla = (f, escudo) => (f.delCampamento && f.actividad.tipo !== 'descanso' ? '' : `${f.turnoDelClub && f.actividad.tipo !== 'club' ? `<i class="turno">${escudo}</i>` : ''}${figurita(f.actividad, escudo)}${f.fija ? `<i class="candado">${icono('candado', 11)}</i>` : ''}${f.estudio === 'automatico' ? `<i class="va-a-estudiar">${figurita({ tipo: 'estudiar' })}</i>` : ''}`);

// Ilustración de cada actividad: lámina, cuadrante (sin cuadrante, la imagen entera) y el texto de las que no piden ejercicios.
export const LAMINAS = {
  fisico: ['deporte', 0], porCuenta: ['deporte', 1], clase: ['salud', 3], preparador: ['gestos', 0],
  charlaProfe: ['deporte', 2, 'Conversá con tu entrenador sobre cómo venís jugando.'], publicar: ['deporte', 3, 'Compartí algo de tu entrenamiento con quienes te siguen.'],
  descanso: ['ocio', 0, 'Tomate un respiro para recuperar energía.'], amigos: ['ocio', 1, 'Hacete un rato para compartir con tus amigos.'],
  videojuegos: ['gestos', 2, 'Despejate jugando un rato.'], series: ['ocio', 3, 'Elegí algo para ver y desconectá un rato.'],
  redes: ['salud', 0, 'Ponete al día con las publicaciones de tus amigos.'], psicologo: ['salud', 1, 'Hablá sobre la presión de competir y cómo te sentís.'],
  kinesiologia: ['salud', 2, 'Dedicá la sesión a tu recuperación física.'], nutricionista: ['gestos', 1, 'Revisá tu alimentación con la nutricionista.'],
  analisisVideo: ['video', null, 'Mirá jugadas y estudiá cómo se construye cada punto.'],
};
export const lamina = ([archivo, cuadrante]) => `<div class="pista"><div class="lamina ${cuadrante === null ? '' : 'cuarto'}" style="background-image:url(../semana-13/interfaz/inicio/${archivo}.webp);background-position:${cuadrante % 2 ? 'right' : 'left'} ${cuadrante > 1 ? 'bottom' : 'top'}"></div></div>`;

export const limpio = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
