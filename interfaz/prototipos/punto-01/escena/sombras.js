// La sombra que hacen la mesa, los jugadores, las paletas y la pelota, vista desde la luz. El salón ya trae las suyas en el color.
import * as T from '../lib/three.module.min.js';
import { LUZ } from './medidas.js';

const LADO = 1024;

export function crearSombras(renderer) {
  const destino = new T.WebGLRenderTarget(LADO, LADO, { depthTexture: new T.DepthTexture(LADO, LADO, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const camara = new T.OrthographicCamera(-3.6, 3.6, 4.4, -4.4, 0.5, 16);
  camara.up.set(0, 1, 0);
  camara.position.fromArray(LUZ).normalize().multiplyScalar(8).add(new T.Vector3(0, 0.1, 0.8));
  camara.lookAt(0, 0.1, 0.8);
  camara.updateMatrixWorld();
  const matriz = new T.Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(0.5, 0.5, 0.5).multiply(camara.projectionMatrix).multiply(camara.matrixWorldInverse);
  return {
    uniformes: { sombras: { value: destino.depthTexture }, desdeLaLuz: { value: matriz } },
    dibujar(escena) { renderer.setRenderTarget(destino); renderer.clear(); renderer.render(escena, camara); },
  };
}

/** Lo que usan los materiales que reciben sombra: 1 con luz, 0 tapado. */
export const RECIBIR = /* glsl */`
uniform highp sampler2D sombras; uniform mat4 desdeLaLuz;
float luzEn(vec3 p, vec3 n){
  vec3 s=(desdeLaLuz*vec4(p+n*.02,1.)).xyz;
  if(s.x<.01||s.x>.99||s.y<.01||s.y>.99)return 1.;
  float giro=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  float total=0.;
  for(int i=0;i<10;i++){
    float a=giro+float(i)*2.4, r=sqrt((float(i)+.5)/10.)*.0042;
    total+=step(s.z-.0012,texture2D(sombras,s.xy+r*vec2(cos(a),sin(a))).r);
  }
  return total/10.;
}`;
