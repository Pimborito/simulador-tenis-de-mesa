// El punto de prueba, escrito a mano: no lo juega el motor. Cada golpe dice quién, con qué gesto, dónde le pega y dónde pica.
// `x` crece a la derecha del usuario. El rival es diestro y está de frente: su derecha queda a la izquierda de la pantalla.

const vos = (gesto, x, y, pica, efecto, velocidad, mas = {}) => ({ quien: 'usuario', gesto, x, y, pica: { x: pica[0], y: pica[1] }, efecto, velocidad, ...mas });
const rival = (gesto, x, y, pica, efecto, velocidad, mas = {}) => ({ quien: 'rival', gesto, x, y, pica: { x: pica[0], y: pica[1] }, efecto, velocidad, ...mas });

export const COMIENZO = [
  vos('bloqueo', -0.3, -2.0, [0.42, 0.85], 'corte', 5.4, { propio: { x: -0.12, y: -1.15 }, saque: true }),
  rival('bloqueo', 0.5, 2.0, [0.25, -1.2], 'corte', 5.6),
  vos('top', 0.62, -2.2, [0.52, 1.25], 'top', 7.4),
  rival('bloqueo', 0.62, 2.1, [0.5, -1.25], 'top', 6.4),
];

export const SITUACION = 'Bloqueo largo a tu derecha. Quedó tapando su revés.';

export const GOLPES = [
  { id: 'top', nombre: 'Top con efecto', riesgo: 'Riesgo medio', ayuda: 'Cae rápido y salta' },
  { id: 'plano', nombre: 'Plano fuerte', riesgo: 'Riesgo alto', ayuda: 'Para definir ya' },
  { id: 'bloqueo', nombre: 'Bloqueo', riesgo: 'Riesgo bajo', ayuda: 'Aguantar y esperar' },
];

export const ZONAS = {
  izquierda: { nombre: 'Su derecha', estado: 'Libre', tono: '#5fe6bd' },
  centro: { nombre: 'Medio', estado: 'Llega justo', tono: '#ffd06b' },
  derecha: { nombre: 'Su revés', estado: 'Cubierto', tono: '#ff9074' },
};

const DESTINO = { izquierda: [-0.66, 1.3], centro: [0.02, 1.25], derecha: [0.7, 1.3] };
const tuGolpe = (golpe, zona, mas) => {
  const [gesto, efecto, velocidad] = { top: ['top', 'top', 8], plano: ['top', 'plano', 11.5], bloqueo: ['bloqueo', 'top', 6.2] }[golpe];
  return vos(gesto, golpe === 'bloqueo' ? 0.6 : 0.68, golpe === 'bloqueo' ? -2.1 : -2.3, DESTINO[zona], efecto, velocidad, mas);
};

/** Cómo sigue el punto con cada elección. `gana` es quién se lo lleva; `cuenta`, lo que se dice al final. */
export const FINALES = {
  'top izquierda': { gana: 'usuario', cuenta: 'Llegó estirado y la dejó en la red.', golpes: [tuGolpe('top', 'izquierda'), rival('top', -0.85, 2.35, [-0.2, -1.1], 'top', 7, { final: 'red' })] },
  'top centro': { gana: 'usuario', cuenta: 'Lo apretaste al medio y el siguiente fue ganador.', golpes: [tuGolpe('top', 'centro'), rival('bloqueo', 0.12, 2.15, [0.2, -1.05], 'top', 5.6), vos('top', 0.36, -2.1, [-0.72, 1.3], 'plano', 11.5, { final: 'pasa' })] },
  'top derecha': { gana: 'rival', cuenta: 'Estaba esperando ahí y te cambió al otro lado.', golpes: [tuGolpe('top', 'derecha'), rival('bloqueo', 0.8, 2.15, [-0.78, -1.15], 'top', 8, { final: 'pasa' })] },
  'plano izquierda': { gana: 'usuario', cuenta: 'Lado libre y pelota a fondo. No llegó.', golpes: [tuGolpe('plano', 'izquierda', { final: 'pasa' })] },
  'plano centro': { gana: 'usuario', cuenta: 'Le llegó encima y el bloqueo se fue largo.', golpes: [tuGolpe('plano', 'centro'), rival('bloqueo', 0.08, 2.1, [-0.35, -1.2], 'plano', 8, { final: 'larga' })] },
  'plano derecha': { gana: 'rival', cuenta: 'Le pegaste fuerte adonde ya estaba parado.', golpes: [tuGolpe('plano', 'derecha'), rival('bloqueo', 0.8, 2.1, [-0.8, -1.2], 'top', 9, { final: 'pasa' })] },
  'bloqueo izquierda': { gana: 'rival', cuenta: 'Le diste tiempo de armar la derecha.', golpes: [tuGolpe('bloqueo', 'izquierda'), rival('top', -0.7, 2.3, [-0.82, -1.25], 'top', 9.5, { final: 'pasa' })] },
  'bloqueo centro': { gana: 'usuario', cuenta: 'Aguantaste el ataque y se equivocó él.', golpes: [tuGolpe('bloqueo', 'centro'), rival('top', -0.02, 2.3, [0.3, -1.25], 'top', 8), vos('bloqueo', 0.36, -2.05, [0.66, 1.3], 'top', 7), rival('bloqueo', 0.76, 2.15, [0.3, -1.1], 'top', 6, { final: 'red' })] },
  'bloqueo derecha': { gana: 'usuario', cuenta: 'Lo dejaste clavado en el revés y abriste la mesa.', golpes: [tuGolpe('bloqueo', 'derecha'), rival('bloqueo', 0.78, 2.1, [0.4, -1.15], 'top', 5.8), vos('top', 0.56, -2.2, [-0.74, 1.3], 'plano', 11.5, { final: 'pasa' })] },
};
