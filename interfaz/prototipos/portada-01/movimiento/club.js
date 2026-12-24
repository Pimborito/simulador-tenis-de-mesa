// El club: cada tanto cruza picando una pelotita de otra mesa, y un tubo de luz parpadea muy de vez en cuando (eso es solo estilo).
import { vista } from '../geometria.js';
import { alAzar, cadaTanto } from './movimiento.js';
import { animar, imagenDe } from './pelota.js';

// En medidas de la mesa y segundos: medio ancho de la mesa, desde dónde entra, a qué distancia de la red pasa, radio, velocidad, primer pique y gravedad.
const CRUCE = {
  pc: { mesa: 4.8, desde: 8.6, lejos: [2.6, 2.95], radio: .14, velocidad: [4.4, 5.4], alto: .92, gravedad: 34 },
  celular: { mesa: 1.95, desde: 3.4, lejos: [1.45, 1.75], radio: .1, velocidad: [2.3, 2.9], alto: .72, gravedad: 20 },
};
const EFECTO = .45; // cuánto gira en el aire, contra lo que giraría rodando
const REBOTE = .86; // qué parte de la velocidad conserva en cada pique

function cruzar(tablero, imagen, silueta, senal) {
  const c = CRUCE[vista()], lado = Math.random() < .5 ? -1 : 1, v = alAzar(...c.velocidad), y0 = alAzar(...c.lejos), entra = alAzar(.55, .8) * c.mesa;
  // Cae sobre la mesa cerca del borde por el que entra; antes viene por el aire.
  const cae = (c.desde - entra) / v; let pique = cae, vz = Math.sqrt(2 * c.gravedad * c.alto), previo = 0;
  animar((t) => {
    const x = lado * (c.desde - v * t); tablero.limpiar();
    if (Math.abs(x) > c.desde && t > cae) return false;
    let z;
    if (t < cae) z = c.alto * 1.15 - c.gravedad / 2 * Math.max(0, t - cae + Math.sqrt(2 * c.alto * 1.15 / c.gravedad)) ** 2;
    else {
      let q = t - pique;
      while (q > 2 * vz / c.gravedad && Math.abs(lado * (c.desde - v * (pique + 2 * vz / c.gravedad))) < c.mesa) { pique += 2 * vz / c.gravedad; q = t - pique; vz *= REBOTE; }
      z = vz * q - c.gravedad / 2 * q * q;
    }
    const enLaMesa = Math.abs(x) < c.mesa; tablero.pelota(imagen, x, y0 + previo, z + c.radio, c.radio, x / c.radio * EFECTO, enLaMesa); previo = .12 * t;
    if (!enLaMesa) tablero.tapar(silueta); // al caer por el costado, la mesa, la red y el balde quedan adelante
  }, senal);
}

export function armar({ ambiente, tablero, quieto, senal }) {
  if (quieto) return;
  ambiente.innerHTML = '<i class="tubo"></i>';
  const imagen = imagenDe('pelota-club'), siluetas = { pc: imagenDe('silueta-club-pc'), celular: imagenDe('silueta-club-celular') }, una = () => cruzar(tablero, imagen, siluetas[vista()], senal);
  setTimeout(() => { if (!senal.aborted) una(); }, 1500); cadaTanto(7, 12, una, senal);
}
