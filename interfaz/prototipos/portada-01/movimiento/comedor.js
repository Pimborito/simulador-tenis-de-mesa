// El comedor: la pelotita rueda unos centímetros y vuelve, y por la ventana entra luz con la sombra de unas hojas.
import { apoyarEn, proyectar, vista } from '../geometria.js';
import { PELOTA } from '../medidas.js';
import { animar, imagenDe } from './pelota.js';

// La luz sobre la mesa (en medidas de la mesa) y, en PC, la de la pared (en partes de la foto).
const LUZ = { pc: [[-5.6, -.75], [1.2, -.75], [-7, -5.6], [-.6, -5.6]], celular: [[-2, -.75], [1.5, -.75], [-2.4, -4.2], [1.2, -4.2]] };
const PARED = [[.775, .015], [.985, .045], [.755, .3], [.965, .36]];
const IDA = 3.4, PAUSA = 1.3; // segundos

const suave = (t) => t * t * t * (t * (6 * t - 15) + 10);
/** De 0 a 1 y vuelta, con una pausa en cada punta. */
function vaiven(t) { const q = t % (2 * (IDA + PAUSA)), vuelve = q > IDA + PAUSA, u = suave(Math.min(1, (vuelve ? q - IDA - PAUSA : q) / IDA)); return vuelve ? 1 - u : u; }

export function armar({ escena, ambiente, tablero, quieto, senal }) {
  ambiente.innerHTML = '<i class="luz"></i><i class="luz pared"></i>';
  const imagen = imagenDe('pelota-comedor'), [mesa, pared] = ambiente.children;
  // Gira lo que rueda.
  const dibujar = (t) => { const [x, y, r] = PELOTA[vista()], rodado = (vaiven(t) - .5) * (vista() === 'pc' ? .62 : .5); tablero.limpiar(); tablero.pelota(imagen, x + rodado, y, r, r, rodado / r); };
  const quieta = () => dibujar(IDA / 2);
  if (quieto) imagen.onload = quieta; else animar(dibujar, senal);
  return () => {
    apoyarEn(mesa, 900, 700, LUZ[vista()].map(([x, y]) => { const p = proyectar(x, y); return [p.x, p.y]; }), escena); apoyarEn(pared, 900, 700, PARED, escena);
    if (quieto) quieta();
  };
}
