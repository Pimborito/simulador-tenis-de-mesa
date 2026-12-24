// El gran torneo: la tribuna se mueve, brillan flashes entre la gente y el tanteador sigue un partido.
import { apoyarEn, proyectar, vista } from '../geometria.js';
import { TANTEADOR } from '../medidas.js';
import { alAzar, cadaTanto } from './movimiento.js';

const RED = { pc: [3.5, .93], celular: [1.3, .55] }; // el borde de arriba de la red delante del tanteador: lugar y alto
const TRIBUNA = { pc: 13, celular: 16 }; // hasta dónde llega la gente, en % del alto

/** Un punto más: el set va a 11 con dos de diferencia y el partido, a 4 sets. */
function sumar(p) {
  if (p.sets.includes(4)) return { puntos: [0, 0], sets: [0, 0] };
  const i = Math.random() < .5 ? 0 : 1, puntos = [...p.puntos], sets = [...p.sets]; puntos[i] += 1;
  if (puntos[i] >= 11 && puntos[i] - puntos[1 - i] >= 2) { sets[i] += 1; return { puntos: [0, 0], sets }; }
  return { puntos, sets };
}

function mostrar(numero, valor) {
  if (numero.textContent === String(valor)) return;
  numero.classList.remove('gira'); void numero.offsetWidth; numero.classList.add('gira'); setTimeout(() => { numero.textContent = valor; }, 210);
}

export function armar({ escena, ambiente, quieto, senal }) {
  ambiente.innerHTML = '<i class="tribuna"></i><i class="flashes"></i><i class="sombra"></i><div class="atras"><div class="tanteador"><b>10</b><b>3</b><b>3</b><b>9</b></div></div>';
  const [, flashes, , atras] = ambiente.children, tanteador = atras.firstChild, [a, setsA, setsB, b] = tanteador.children; let partido = { puntos: [10, 9], sets: [3, 3] };
  if (!quieto) {
    cadaTanto(6, 10, () => { partido = sumar(partido); mostrar(a, partido.puntos[0]); mostrar(b, partido.puntos[1]); mostrar(setsA, partido.sets[0]); mostrar(setsB, partido.sets[1]); }, senal);
    cadaTanto(.35, 1.5, () => {
      const f = document.createElement('i'); f.style.cssText = `left:${alAzar(1, 99)}%;top:${alAzar(1, TRIBUNA[vista()])}%;--t:${alAzar(.7, 1.3)}`; f.addEventListener('animationend', () => f.remove()); flashes.append(f);
    }, senal);
  }
  return () => {
    const [x, z] = RED[vista()]; atras.style.clipPath = `inset(0 0 ${(100 * (1 - proyectar(x, 0, z).y)).toFixed(2)}% 0)`; // el tanteador está detrás de la red
    apoyarEn(tanteador, 1200, 620, TANTEADOR[vista()], escena);
  };
}
