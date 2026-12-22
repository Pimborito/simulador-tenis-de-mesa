// Los ojos del usuario: atrás de la mesa, un poco por encima. Acompaña el punto, al decidir se levanta para ver dónde hay lugar y en la repetición mira desde el costado.
import * as T from '../lib/three.module.min.js';

const v = (...a) => new T.Vector3(...a);
const acercar = (a, b, dt, ritmo) => a + (b - a) * (1 - Math.exp(-dt * ritmo));

/**
 * Dónde se para la cámara según la forma de la pantalla. En la PC, a la altura de los ojos y al decidir se levanta;
 * en el celular parado la mesa va a lo largo, así que mira desde más arriba y no hace falta que suba.
 */
function encuadre(proporcion) {
  const parado = T.MathUtils.clamp((1.3 - proporcion) / 0.75, 0, 1);
  const entre = (a, b) => a + (b - a) * parado;
  return { ojo: v(0, entre(-4.55, -5.3), entre(2.8, 5.1)), mira: v(0, entre(0.75, 0.6), entre(1.27, 2.02)), ancho: entre(2.5, 2.42), alto: 34, sube: entre(0.95, 0), entra: entre(0.55, 0) };
}

export function crearCamara() {
  const camara = new T.PerspectiveCamera(34, 1, 0.4, 40);
  camara.up.set(0, 0, 1);
  let base = encuadre(1);
  const hoy = { x: 0, miraX: 0, miraZ: 0, lento: 0, golpe: 0, corrida: 0 };
  let medida = [1, 1];
  const foco = v();
  return {
    camara,
    ajustar(ancho, alto) {
      medida = [ancho, alto];
      base = encuadre(ancho / alto);
      camara.aspect = ancho / alto;
    },
    sacudir(fuerza) { hoy.golpe = Math.max(hoy.golpe, fuerza); },
    /**
     * @param {number} dt segundos reales
     * @param {{ pelota: T.Vector3, usuario: T.Vector3, lento: number, tapado: number, repeticion: number|null, tiempo: number }} que `repeticion` de 0 a 1 mientras se repite el punto; `tapado`, la parte de la pantalla que ocupa el panel de abajo
     */
    seguir(dt, { pelota, usuario, lento, tapado, repeticion, tiempo }) {
      hoy.corrida = acercar(hoy.corrida, tapado, dt, 5);
      hoy.golpe *= Math.exp(-dt * 11);
      hoy.lento = acercar(hoy.lento, lento, dt, 4.5);
      if (repeticion !== null) {
        const parado = camara.aspect < 0.9;
        const a = parado ? -1.12 + repeticion * 0.22 : -0.62 + repeticion * 0.5;
        const lejos = parado ? 7.4 : 5.4;
        camara.position.set(lejos * Math.cos(a), lejos * Math.sin(a) - 0.2, parado ? 3.9 : 1.75);
        foco.set(0, acercar(foco.y, parado ? -0.15 : pelota.y * 0.42, dt, 4), parado ? 1.35 : 1.2);
        camara.fov = parado ? 50 : 2 * Math.atan(Math.max(0.36, 0.42 / camara.aspect)) * (180 / Math.PI);
      } else {
        hoy.x = acercar(hoy.x, usuario.x * 0.34, dt, 3.2);
        hoy.miraX = acercar(hoy.miraX, pelota.x * 0.16, dt, 5);
        hoy.miraZ = acercar(hoy.miraZ, (pelota.z - 1.2) * 0.05, dt, 5);
        const cerca = hoy.lento * base.entra;
        camara.position.copy(base.ojo).add(v(hoy.x + Math.sin(tiempo * 0.9) * 0.012, cerca, hoy.lento * base.sube + Math.sin(tiempo * 1.7) * 0.008));
        foco.copy(base.mira).add(v(hoy.miraX, 0, hoy.miraZ));
        const distancia = camara.position.distanceTo(v(0, -1.75, 1.09));
        const porAncho = 2 * Math.atan((base.ancho / 2) / distancia / camara.aspect) * (180 / Math.PI);
        camara.fov = Math.max(base.alto, porAncho) - hoy.lento * 1.2;
      }
      const s = hoy.golpe;
      camara.position.x += s * 0.03 * Math.sin(tiempo * 71);
      camara.position.z += s * 0.03 * Math.cos(tiempo * 83);
      camara.lookAt(foco);
      // Lo que tapa el panel de abajo no cuenta: la imagen se corre hacia arriba.
      camara.setViewOffset(...medida, 0, hoy.corrida * medida[1] * 0.5, ...medida);
      camara.updateProjectionMatrix();
      camara.updateMatrixWorld();
      return camara.position.distanceTo(v(0, 0.6, 1.1));
    },
  };
}
