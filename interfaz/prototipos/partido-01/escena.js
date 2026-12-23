// La mesa dibujada: el club, las dos paletas, la pelota y las zonas para elegir. Solo dibuja lo que le dicen; la geometría está en lugar.js.

import { MESA, enElAire } from './lugar.js';
import { CUADRO, proyectar, puntos } from './camara.js';
import { escudoDe } from '../comun/escudo.js';

const M = MESA.ancho / 2;
const L = MESA.largo / 2;
const Z = MESA.alto;
const plano = (x1, y1, x2, y2, z = Z) => puntos([{ x: x1, y: y1, z }, { x: x2, y: y1, z }, { x: x2, y: y2, z }, { x: x1, y: y2, z }]);
const parado = (x1, z1, x2, z2, y) => puntos([{ x: x1, y, z: z1 }, { x: x2, y, z: z1 }, { x: x2, y, z: z2 }, { x: x1, y, z: z2 }]);

function fondo() {
  const pared = 4.1;
  const tablas = Array.from({ length: 41 }, (_, i) => (i - 20) * 0.42).map((x) => `<polyline points="${puntos([{ x, y: -4.4, z: 0 }, { x, y: pared, z: 0 }])}"/>`).join('');
  // Las vallas que rodean la mesa en un torneo: de 1,4 m, con el escudo y el nombre del juego alternados.
  const vallas = Array.from({ length: 14 }, (_, i) => {
    const x = (i - 6.5) * 1.42;
    const c = proyectar({ x, y: pared, z: 0.38 });
    const lado = c.escala * 0.5;
    const dibujo = i % 2 ? `<svg x="${c.x - lado / 2}" y="${c.y - lado / 2}" width="${lado}" height="${lado}" viewBox="0 0 200 200">${escudoDe('tmr')}</svg>` : `<text x="${c.x}" y="${c.y - 1}">UNA VIDA</text><text x="${c.x}" y="${c.y + c.escala * 0.17}" fill="#66e3c3">DE MESA</text>`;
    return `<polygon points="${parado(x - 0.69, 0, x + 0.69, 0.76, pared)}" fill="${i % 2 ? '#0f3345' : '#0b2737'}" stroke="#1d5266" stroke-width="1.5"/><g style="font-size:${c.escala * 0.19}px">${dibujo}</g>`;
  }).join('');
  const ventanas = [-5.2, -3.4, -1.6, 1.6, 3.4, 5.2].map((x) => `<polygon points="${parado(x - 0.7, 1.25, x + 0.7, 4, pared + 3)}"/>`).join('');
  return `<g class="fondo">
    <rect x="-600" y="-300" width="1640" height="${300 + proyectar({ x: 0, y: pared, z: 0 }).y}" fill="url(#pared)"/>
    <g fill="url(#ventana)">${ventanas}</g>
    <rect x="-600" y="${proyectar({ x: 0, y: pared, z: 0 }).y}" width="1640" height="900" fill="url(#piso)"/>
    <g class="vallas">${vallas}</g>
    <g stroke="#5c2d16" stroke-opacity=".35" stroke-width="1" fill="none">${tablas}</g>
    <rect x="-600" y="-300" width="1640" height="1300" fill="url(#luz)"/>
  </g>`;
}

function mesa() {
  const patas = [[-M + 0.16, -L + 0.45], [M - 0.16, -L + 0.45], [-M + 0.16, L - 0.45], [M - 0.16, L - 0.45]].map(([x, y]) => `<polygon points="${puntos([{ x: x - 0.04, y, z: Z }, { x: x + 0.04, y, z: Z }, { x: x + 0.04, y, z: 0 }, { x: x - 0.04, y, z: 0 }])}"/>`).join('');
  return `<polygon points="${plano(-M - 0.15, -L - 0.25, M + 0.15, L + 0.1, 0)}" fill="#1b0b05" opacity=".38" filter="url(#suave)"/>
    <g fill="#1d2b38">${patas}</g>
    <polygon points="${parado(-M, Z - 0.09, M, Z, -L)}" fill="#12365f"/>
    <polygon points="${plano(-M, -L, M, L)}" fill="url(#tapa)"/>
    <g fill="none" stroke="#f4f8ff" stroke-linejoin="round"><polygon points="${plano(-M + 0.01, -L + 0.01, M - 0.01, L - 0.01)}" stroke-width="2.4"/><polyline points="${puntos([{ x: 0, y: -L, z: Z }, { x: 0, y: L, z: Z }])}" stroke-width="1" opacity=".6"/></g>`;
}

function red() {
  const a = M + 0.15;
  const hilos = Array.from({ length: 34 }, (_, i) => -a + (2 * a * i) / 33).map((x) => `<polyline points="${puntos([{ x, y: 0, z: Z }, { x, y: 0, z: Z + MESA.red }])}"/>`).join('');
  return `<g pointer-events="none"><polygon points="${parado(-a, Z, a, Z + MESA.red, 0)}" fill="#0b2233" opacity=".34"/><g stroke="#dfe9ef" stroke-opacity=".28" stroke-width=".6">${hilos}</g>
    <polygon points="${parado(-a, Z + MESA.red - 0.018, a, Z + MESA.red, 0)}" fill="#fff"/><g fill="#20303c"><polygon points="${parado(-a - 0.03, Z - 0.03, -a, Z + MESA.red + 0.01, 0)}"/><polygon points="${parado(a, Z - 0.03, a + 0.03, Z + MESA.red + 0.01, 0)}"/></g></g>`;
}

const sombraDe = (quien) => `<ellipse class="piso" data-quien="${quien}" rx=".2" ry=".08"/>`;
/** Una paleta mide 1 de alto en su propio dibujo; `escena` la agranda según la distancia. */
const paleta = (quien) => `<g class="ficha" data-quien="${quien}"><g class="paleta">
    <path d="M-.045 .1h.09l.02 .24q-.065 .05 -.13 0z" fill="#c98d4f" stroke="#7b4a22" stroke-width=".012"/>
    <ellipse rx=".195" ry=".205" cy="-.06" fill="#e8b878"/><ellipse rx=".18" ry=".19" cy="-.065" class="goma"/><path d="M-.12 -.14q.06 -.09 .16 -.085" stroke="#fff" stroke-opacity=".45" stroke-width=".022" fill="none" stroke-linecap="round"/></g></g>`;

const DEFINICIONES = `<defs>
  <linearGradient id="pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2431"/><stop offset="1" stop-color="#7d5146"/></linearGradient>
  <linearGradient id="piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8c4c26"/><stop offset=".4" stop-color="#a65e2e"/><stop offset="1" stop-color="#6c3517"/></linearGradient>
  <linearGradient id="ventana" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf9a"/><stop offset="1" stop-color="#f3a862"/></linearGradient>
  <linearGradient id="tapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6fb4"/><stop offset="1" stop-color="#1b4f8d"/></linearGradient>
  <radialGradient id="luz" gradientUnits="userSpaceOnUse" cx="220" cy="190" r="420"><stop offset="0" stop-color="#ffdca0" stop-opacity=".2"/><stop offset=".55" stop-color="#1a0f18" stop-opacity=".06"/><stop offset="1" stop-color="#0b1420" stop-opacity=".62"/></radialGradient>
  <radialGradient id="roja"><stop offset="0" stop-color="#f0523f"/><stop offset="1" stop-color="#c22a22"/></radialGradient>
  <radialGradient id="negra"><stop offset="0" stop-color="#4a5564"/><stop offset="1" stop-color="#1f2733"/></radialGradient>
  <radialGradient id="blanca" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d9d3c6"/></radialGradient>
  <filter id="suave" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>`;

const TAMANO = { usuario: 0.68, rival: 0.86 }; // la propia, más chica de lo real para no tapar la mesa
const ZONAS = 3;
/** Los tres tercios del lado del rival, de izquierda a derecha como los ve el usuario. */
const tercio = (i) => plano(-M + (2 * M * i) / ZONAS, 0.03, -M + (2 * M * (i + 1)) / ZONAS, L);

export function crearEscena(caja, { alTocarZona }) {
  caja.innerHTML = `<svg class="escena" viewBox="0 0 ${CUADRO.ancho} ${CUADRO.alto}" role="group" aria-label="La mesa vista desde tu lado">${DEFINICIONES}${fondo()}
    ${sombraDe('rival')}${sombraDe('usuario')}<g class="mesa-dibujada">${mesa()}</g><g class="zonas"></g>${paleta('rival')}<g class="atras"></g>${red()}${paleta('usuario')}<g class="adelante"></g><g class="toques"></g></svg>`;
  const $ = (s) => caja.querySelector(s);
  const pelota = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  pelota.innerHTML = '<polyline class="estela"/><ellipse class="sombra"/><circle class="bola" fill="url(#blanca)"/>';
  const [estela, sombra, bola] = pelota.children;
  let cuadroPedido = 0;
  let terminar = null; // corta la animación en curso

  function ubicar(quien, lugar) {
    const ficha = $(`.ficha[data-quien=${quien}]`);
    const { x, y, escala } = proyectar(lugar);
    const piso = proyectar({ ...lugar, z: 0 });
    const costado = lugar.x < 0 ? -1 : 1;
    const inclinacion = (1 - lugar.equilibrio) * 75 * costado; // desarmado se ve inclinado
    ficha.querySelector('.paleta').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(escala * TAMANO[quien]).toFixed(1)}) rotate(${inclinacion.toFixed(1)})`);
    $(`.piso[data-quien=${quien}]`).setAttribute('transform', `translate(${piso.x.toFixed(1)} ${piso.y.toFixed(1)}) scale(${piso.escala.toFixed(1)})`);
  }

  function ponerPelota(p) {
    const { x, y, escala } = proyectar(p);
    const sobreLaMesa = Math.abs(p.x) < M && Math.abs(p.y) < L;
    const abajo = proyectar({ ...p, z: sobreLaMesa ? Z : 0 });
    const capa = $(p.y > 0 ? '.atras' : '.adelante');
    if (pelota.parentNode !== capa) capa.append(pelota);
    bola.setAttribute('cx', x); bola.setAttribute('cy', y); bola.setAttribute('r', Math.max(3.6, escala * 0.034));
    for (const [k, v] of [['cx', abajo.x], ['cy', abajo.y], ['rx', escala * 0.036], ['ry', escala * 0.015]]) sombra.setAttribute(k, v);
  }

  function dibujarEstela(recorrido, hasta, quien) {
    const n = Math.max(2, Math.round(36 * hasta));
    estela.setAttribute('points', Array.from({ length: n + 1 }, (_, i) => { const { x, y } = proyectar(enElAire(recorrido, (hasta * i) / n)); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' '));
    estela.dataset.quien = quien;
  }

  const entre = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));

  return {
    /** Deja a los dos en su lugar. */
    ubicarJugadores(lugares) { for (const quien of ['usuario', 'rival']) ubicar(quien, lugares[quien]); },
    quitarPelota() { pelota.remove(); },
    /** La pelota quieta en un momento de su recorrido, con la línea de por dónde vino. */
    congelar(recorrido, hasta, quien) { dibujarEstela(recorrido, hasta, quien); ponerPelota(enElAire(recorrido, hasta)); },

    /**
     * Mueve la pelota por su recorrido mientras los dos van de un lugar al otro.
     * @returns {Promise<void>} termina al llegar, o enseguida si se llama a `cortar`
     */
    mover({ recorrido, quien, antes, despues, hasta = 1, duracion }) {
      return new Promise((listo) => {
        const paso = (t) => {
          const u = t * hasta;
          this.congelar(recorrido, Math.max(u, 0.001), quien);
          for (const q of ['usuario', 'rival']) ubicar(q, entre(antes[q], despues[q], 1 - (1 - t) ** 2));
        };
        const fin = () => { cancelAnimationFrame(cuadroPedido); terminar = null; paso(1); listo(); };
        if (!duracion) return fin();
        terminar = fin;
        const inicio = performance.now();
        const cuadro = (ahora) => { const t = (ahora - inicio) / duracion; if (t >= 1) return fin(); paso(Math.max(0, t)); cuadroPedido = requestAnimationFrame(cuadro); };
        cuadroPedido = requestAnimationFrame(cuadro);
      });
    },
    cortar() { terminar?.(); },

    /**
     * Muestra las zonas del rival. `zonas`: de izquierda a derecha, `{ clave, nombre, hueco }`; `null` las saca.
     * @param {boolean} activas si ya se puede tocar (hay un golpe elegido)
     */
    mostrarZonas(zonas, activas = false) {
      caja.classList.toggle('eligiendo', activas);
      $('.zonas').innerHTML = (zonas ?? []).map((z, i) => `<polygon class="zona" points="${tercio(i)}" style="--hueco:${z.hueco}"/>`).join('');
      $('.toques').innerHTML = (zonas ?? []).map((z, i) => {
        const c = proyectar({ x: -M + (2 * M * (i + 0.5)) / ZONAS, y: 0.7, z: Z });
        return `<g class="toque" role="button" tabindex="${activas ? 0 : -1}" aria-disabled="${!activas}" aria-label="${z.nombre}${z.libre ? ', descubierto' : ''}" data-zona="${z.clave}"><polygon points="${tercio(i)}"/><text x="${c.x}" y="${c.y + 4}">${z.nombre}</text>${z.libre ? `<text class="libre" x="${c.x}" y="${c.y + 17}">libre</text>` : ''}</g>`;
      }).join('');
      for (const g of caja.querySelectorAll('.toque')) {
        g.onclick = () => alTocarZona(g.dataset.zona);
        g.onkeydown = (e) => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); alTocarZona(g.dataset.zona); } };
      }
    },
  };
}
