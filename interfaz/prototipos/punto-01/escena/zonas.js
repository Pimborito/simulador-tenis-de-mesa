// Los tres lugares de la mesa del rival a los que se puede tirar, encendidos sobre la tapa mientras se decide.
import * as T from '../lib/three.module.min.js';
import { MESA } from './medidas.js';

const ANCHO = MESA.ancho / 3 - 0.05;
const LARGO = 1.02;
export const CENTRO_DE_ZONA = { izquierda: { x: -MESA.ancho / 3, y: 1.12 }, centro: { x: 0, y: 1.12 }, derecha: { x: MESA.ancho / 3, y: 1.12 } };

export function crearZonas() {
  const grupo = new T.Group();
  const rayo = new T.Raycaster();
  const zonas = Object.entries(CENTRO_DE_ZONA).map(([id, { x, y }]) => {
    const material = new T.ShaderMaterial({
      vertexShader: `varying vec2 p; void main(){p=(uv-.5)*vec2(${ANCHO.toFixed(3)},${LARGO});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform float fuerza,elegida,t; uniform vec3 tono;
        void main(){
          vec2 q=abs(p)-vec2(${(ANCHO / 2 - 0.09).toFixed(3)},${LARGO / 2 - 0.09}); float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.08;
          float borde=1.-smoothstep(.006,.02,abs(d+.012)), dentro=1.-smoothstep(-.02,0.,d);
          float a=dentro*(.17+.05*sin(t*3.)+.3*elegida)+borde*.9;
          gl_FragColor=vec4(tono,a*fuerza);
        }`,
      uniforms: { fuerza: { value: 0 }, elegida: { value: 0 }, t: { value: 0 }, tono: { value: new T.Color() } }, transparent: true, depthWrite: false });
    const malla = new T.Mesh(new T.PlaneGeometry(ANCHO, LARGO), material);
    malla.position.set(x, y, MESA.alto + 0.012);
    malla.userData.zona = id;
    malla.renderOrder = 1;
    grupo.add(malla);
    return malla;
  });
  let se = 0;
  return {
    grupo,
    /** @param {Record<string, string>|null} tonos el color de cada zona; `null` las apaga */
    mostrar(tonos) { se = tonos ? 1 : 0; if (tonos) for (const z of zonas) z.material.uniforms.tono.value.set(tonos[z.userData.zona]); },
    avanzar(dt, tiempo) {
      for (const { material: { uniforms: u } } of zonas) { u.fuerza.value += (se - u.fuerza.value) * Math.min(1, dt * 9); u.t.value = tiempo; }
      grupo.visible = zonas[0].material.uniforms.fuerza.value > 0.01;
    },
    /** La zona que hay en un lugar de la pantalla (de -1 a 1), o `null`. */
    en(punto, camara) { rayo.setFromCamera(punto, camara); return rayo.intersectObjects(zonas)[0]?.object.userData.zona ?? null; },
    /** Dónde escribir el nombre de cada una, en la pantalla (de 0 a 1). */
    letreros(camara) {
      return zonas.map((z) => { const p = z.position.clone().project(camara); return { zona: z.userData.zona, x: p.x / 2 + 0.5, y: 0.5 - p.y / 2 }; });
    },
  };
}
