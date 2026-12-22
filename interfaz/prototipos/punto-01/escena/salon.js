// El club: el salón, la mesa del partido con su red calada y las dos mesas de los costados.
import * as T from '../lib/three.module.min.js';
import { MESA, PARED } from './medidas.js';
import { RECIBIR } from './sombras.js';

const VERTICES = /* glsl */`
attribute vec3 color; attribute float material;
varying vec3 tinte, lugar, nm; varying float tipo;
void main(){ tinte=color*color; tipo=material; lugar=(modelMatrix*vec4(position,1.)).xyz; nm=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*vec4(lugar,1.); }`;

// Lo que refleja la tapa de la mesa y el piso encerado: las paredes, las ventanas y las lámparas, calculadas y no dibujadas.
const REFLEJO = /* glsl */`
vec3 enLaPared(vec3 p, vec3 r){
  float tn=r.y>.001?(${PARED.norte}-p.y)/r.y:99., tc=(${PARED.costado}-p.x*sign(r.x))/max(abs(r.x),.001);
  bool norte=tn<tc; vec3 q=p+r*min(tn,tc);
  vec3 c=mix(vec3(.012,.05,.055),vec3(.62,.37,.21),smoothstep(1.35,1.6,q.z));
  if(norte){ float d=abs(abs(abs(q.x)-4.15)-1.4); c+=vec3(1.4,.85,.4)*exp(-2.2*d*d-.9*(q.z-2.9)*(q.z-2.9)); }
  else { float v=abs(fract((q.y+4.5)/3.13)-.5)*3.13; c+=vec3(1.7,1.25,.66)*(1.-smoothstep(.95,1.4,v))*smoothstep(1.5,1.9,q.z)*(1.-smoothstep(3.,3.5,q.z)); }
  return c;
}`;

const FRAGMENTOS = /* glsl */`
varying vec3 tinte, lugar, nm; varying float tipo; uniform float tension;
${RECIBIR}
${REFLEJO}
void main(){
  vec3 ojo=normalize(cameraPosition-lugar), n=normalize(nm);
  vec3 medio=normalize(ojo+vec3(-.55,.66,.62));
  float canto=pow(1.-abs(dot(n,ojo)),3.)*max(0.,dot(n,vec3(-.4,.8,.5)));
  vec3 c=tinte+vec3(1.,.73,.42)*(.18*canto+pow(max(0.,dot(n,medio)),25.)*.055);
  float u=abs(lugar.x);
  if(lugar.y>4.52){
    float dx=min(abs(u-2.75),abs(u-5.55)), d=3.14-lugar.z;
    c*=vec3(.82,.86,.9)+vec3(1.9,1.12,.49)*.67*exp(-2.*dx*dx/(.28+abs(d)*.56)-.95*d*d)*smoothstep(-.06,.22,d);
  }
  bool piso=tipo>.5&&tipo<1.5, tapa=tipo>1.5&&tipo<2.5;
  if(piso){
    c*=.67+.33*clamp((7.45-u)*1.8,0.,1.)*clamp((4.7-lugar.y)*1.4,0.,1.);
    vec2 m=vec2(max(0.,abs(lugar.x)-${(MESA.ancho / 2).toFixed(2)}),max(0.,abs(lugar.y)-${(MESA.largo / 2).toFixed(2)}));
    c*=1.-.42*exp(-3.*dot(m,m));
  }
  float luz=luzEn(lugar,n);
  c*=mix(vec3(.43,.45,.58),vec3(1.),luz);
  if(piso||tapa){
    vec3 r=reflect(-ojo,n);
    float f=pow(1.-max(0.,dot(n,ojo)),tapa?3.4:4.);
    c+=enLaPared(lugar,r)*f*(tapa?.2:.28)*(.55+.45*luz);
  }
  // En un punto que define, el salón baja la luz y queda la mesa.
  float cerca=exp(-.17*dot(lugar.xy*vec2(1.,.75),lugar.xy*vec2(1.,.75)));
  vec3 baja=c*mix(vec3(.2,.25,.38),vec3(1.12,1.06,.97),cerca);
  if(tipo>2.5)baja=c*vec3(.62,.6,.62);
  c=mix(c,baja,tension);
  gl_FragColor=vec4(sqrt(max(c,0.)),1.);
}`;

const RED = /* glsl */`
varying vec2 uvv; uniform float tension;
void main(){
  vec2 g=uvv*vec2(96.,12.), w=fwidth(g)*.9, d=abs(fract(g-.5)-.5);
  vec2 hilo=1.-smoothstep(vec2(.09),vec2(.09)+w,d);
  float a=max(hilo.x,hilo.y); a=mix(a,.3,clamp(max(w.x,w.y)*1.1-.25,0.,1.));
  gl_FragColor=vec4(mix(vec3(.10,.17,.27),vec3(.07,.11,.19),tension),.2+.66*a);
}`;

export function crearSalon({ salon, mesa }, comunes) {
  const grupo = new T.Group();
  const material = new T.ShaderMaterial({ vertexShader: VERTICES, fragmentShader: FRAGMENTOS, uniforms: comunes, side: T.DoubleSide });
  const telaDeLaRed = new T.ShaderMaterial({ vertexShader: 'varying vec2 uvv; void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: RED, uniforms: comunes, side: T.DoubleSide, transparent: true, depthWrite: false });
  // Detrás del zócalo: tapa la luz que se colaba entre las tablas.
  const detras = new T.Mesh(new T.PlaneGeometry(15, PARED.zocalo - 0.05), new T.MeshBasicMaterial({ color: 0x0a2026 }));
  detras.rotation.x = Math.PI / 2;
  detras.position.set(0, PARED.norte + 0.08, PARED.zocalo / 2);
  grupo.add(new T.Mesh(salon, material), detras);
  const mesas = [[0, 0], [-4.75, 0.7], [4.75, 0.7]].map(([x, y]) => {
    const g = new T.Group();
    const red = new T.Mesh(new T.PlaneGeometry(2.16, 0.25), telaDeLaRed);
    red.rotation.x = Math.PI / 2;
    red.position.z = 1.222;
    red.renderOrder = 2;
    g.add(new T.Mesh(mesa, material), red);
    g.position.set(x, y, 0);
    grupo.add(g);
    return g;
  });
  const sombra = new T.Mesh(mesa, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  return { grupo, sombra, mesaDelPartido: mesas[0] };
}
