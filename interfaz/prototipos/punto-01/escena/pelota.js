// La pelota: gira según su efecto, deja una estela y hace una sombra marcada abajo para que se lea la altura.
import * as T from '../lib/three.module.min.js';
import { MESA, PELOTA } from './medidas.js';

const LARGO = 22;
const PINTURA = /* glsl */`
varying vec3 n,local,lugar; uniform float tension;
void main(){
  vec3 m=normalize(n),ojo=normalize(cameraPosition-lugar),luz=normalize(vec3(-.5,-.6,.95));
  float s=.5+.5*dot(m,luz);
  vec3 c=mix(vec3(.50,.49,.60),vec3(1.12,1.07,.96),smoothstep(.12,.86,s));
  c+=vec3(.5)*pow(max(0.,dot(m,normalize(ojo+luz))),50.);
  float costura=1.-smoothstep(.02,.05,abs(local.z));
  float sello=(1.-smoothstep(.40,.46,length(local.xz)))*step(0.,local.y)*step(.22,length(local.xz));
  c=mix(c,vec3(.13,.36,.42),max(costura*.42,sello*.8));
  gl_FragColor=vec4(sqrt(min(c,1.2)),1.);
}`;

export function crearPelota(comunes) {
  const grupo = new T.Group();
  const bola = new T.Mesh(new T.SphereGeometry(PELOTA, 32, 24), new T.ShaderMaterial({
    vertexShader: `varying vec3 n,local,lugar; void main(){local=position/${PELOTA};n=mat3(modelMatrix)*normal;lugar=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(lugar,1.);}`,
    fragmentShader: PINTURA, uniforms: comunes }));
  const sombra = new T.Mesh(new T.CircleGeometry(1, 32), new T.ShaderMaterial({
    vertexShader: 'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 p; uniform float fuerza; void main(){float d=1.-length(p);gl_FragColor=vec4(.01,.015,.06,fuerza*smoothstep(0.,.75,d));}',
    uniforms: { fuerza: { value: 0.5 } }, transparent: true, depthWrite: false }));
  const g = new T.BufferGeometry();
  const puntos = new Float32Array(LARGO * 2 * 3);
  const peso = new Float32Array(LARGO * 2);
  const caras = [];
  for (let i = 0; i < LARGO; i++) {
    peso[i * 2] = peso[i * 2 + 1] = 1 - i / (LARGO - 1);
    if (i < LARGO - 1) caras.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute('position', new T.BufferAttribute(puntos, 3));
  g.setAttribute('peso', new T.BufferAttribute(peso, 1));
  g.setIndex(caras);
  const estela = new T.Mesh(g, new T.ShaderMaterial({
    vertexShader: 'attribute float peso; varying float k; void main(){k=peso;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float k; uniform vec3 tono; void main(){gl_FragColor=vec4(tono,.5*k*k);}',
    uniforms: { tono: { value: new T.Color(1, 1, 1) } }, transparent: true, depthWrite: false, side: T.DoubleSide }));
  estela.frustumCulled = false;
  estela.renderOrder = 3;
  grupo.add(sombra, estela, bola);

  const TONO = { top: [1, 0.86, 0.58], corte: [0.55, 0.93, 1], plano: [1, 1, 1] };
  const EJE = new T.Vector3();
  const giro = new T.Quaternion();
  return {
    grupo, bola,
    /**
     * @param {(t: number) => { lugar: T.Vector3, efecto: string, giro: number, sentido: number }} donde el recorrido
     * @param {number} t @param {number} dt segundos de juego desde el cuadro anterior
     */
    poner(donde, t, dt, camara) {
      const { lugar, efecto, giro: vueltas, sentido, visible } = donde(t);
      grupo.visible = visible;
      bola.position.copy(lugar);
      EJE.set(-sentido * (efecto === 'corte' ? -1 : 1), 0.12, 0).normalize();
      bola.quaternion.premultiply(giro.setFromAxisAngle(EJE, vueltas * dt));
      const enLaMesa = Math.abs(lugar.x) < MESA.ancho / 2 && Math.abs(lugar.y) < MESA.largo / 2 && lugar.z > MESA.alto - 0.02;
      const base = enLaMesa ? MESA.alto + 0.007 : 0.012;
      const alto = Math.max(0, lugar.z - base);
      sombra.position.set(lugar.x + alto * 0.1, lugar.y + alto * 0.08, base);
      sombra.scale.setScalar(PELOTA * (1.15 + Math.min(1.6, alto * 0.9)));
      sombra.material.uniforms.fuerza.value = 0.74 / (1 + alto * 0.9);
      const tono = TONO[efecto];
      estela.material.uniforms.tono.value.setRGB(...tono);
      const dir = new T.Vector3(); const costado = new T.Vector3();
      let antes = lugar;
      for (let i = 0; i < LARGO; i++) {
        const p = donde(t - i * 0.0062).lugar;
        dir.copy(antes).sub(donde(t - (i + 1) * 0.0062).lugar);
        costado.copy(camara.position).sub(p).cross(dir).normalize().multiplyScalar(PELOTA * 0.86 * (1 - i / LARGO));
        puntos.set([p.x + costado.x, p.y + costado.y, p.z + costado.z, p.x - costado.x, p.y - costado.y, p.z - costado.z], i * 6);
        antes = p;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
