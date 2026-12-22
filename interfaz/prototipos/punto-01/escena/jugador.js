// Un jugador del club: el cuerpo articulado de Club 17 con su ropa, su pelo y la paleta. Se puede ver entero o solo la paleta con la mano.
import * as T from '../lib/three.module.min.js';
import { pose, curve } from './gesto.js';
import { brazo } from './brazo.js';
import { RECIBIR } from './sombras.js';
import { ESCALA_DEL_JUGADOR, PELOTA } from './medidas.js';

const HUESOS = /* glsl */`
attribute float tinte; attribute vec4 pigmento; attribute vec3 huesos;
uniform vec3 piel,camiseta,contraste; uniform float contextura,mandibula; uniform vec4 giro[15]; uniform vec3 corrida[15];
varying vec4 color; varying vec3 lugar,nm;
vec3 girar(vec4 r,vec3 v){return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);}
void main(){
  int a=int(huesos.x),b=int(huesos.y); float k=huesos.z;
  vec4 qa=giro[a],qb=giro[b]; if(dot(qa,qb)<0.)qb=-qb;
  vec3 p=position;
  if(a==3)p.x*=1.+(1.-smoothstep(1.69,2.01,p.z))*(mandibula-1.);
  if((a==2||a==1)&&p.z<1.52){
    float nivel=p.z-.892, ancho=(contextura-1.)*smoothstep(-.06,.24,nivel)*(1.-smoothstep(.29,.61,nivel));
    p.x*=1.+ancho; p.y+=(p.y+nivel*.6249)*ancho*.87;
  }
  vec3 p1=girar(qa,p)+corrida[a],p2=girar(qb,p)+corrida[b];
  vec3 quieto=girar(vec4(-qa.xyz,qa.w),p2-p1);
  vec4 rel=vec4(qa.w*qb.xyz-qb.w*qa.xyz-cross(qa.xyz,qb.xyz),dot(qa,qb));
  float dn=1.-2.*k*(1.-k)*(1.-rel.w);
  vec3 w=mix(p1,p2,k)+k*(1.-k)/dn*girar(qa,-cross(rel.xyz,quieto)+(1.-2.*k)*(rel.w-1.)*quieto);
  vec4 m=modelMatrix*vec4(w,1.);
  lugar=m.xyz; nm=mat3(modelMatrix)*girar(normalize(mix(qa,qb,k)),normal); color=pigmento;
  if(tinte==1.||tinte<0.)color.rgb=piel;
  if(tinte==2.)color.rgb=camiseta;
  if(tinte==3.)color.rgb=contraste;
  if(tinte==4.)color.rgb=piel*vec3(.68,.45,.41);
  gl_Position=projectionMatrix*viewMatrix*m;
}`;

const LUZ_DEL_CUERPO = /* glsl */`
varying vec4 color; varying vec3 lugar,nm; uniform float tension;
${RECIBIR}
void main(){
  vec3 n=normalize(nm),ojo=normalize(cameraPosition-lugar),luz=normalize(vec3(-.62,-.71,.94)),contra=normalize(vec3(.38,.65,.52));
  float claro=mix(.35,1.,luzEn(lugar,n*2.4));
  float sol=max(0.,dot(n,luz))*claro, atras=pow(max(0.,dot(n,contra)),2.);
  float brillo=pow(max(0.,dot(n,normalize(ojo+luz))),32.)*.055*claro, canto=pow(max(0.,1.-abs(dot(n,ojo))),2.7), arriba=.5+.5*n.z;
  vec3 c=color.rgb*(vec3(.39,.415,.49)+arriba*vec3(.19,.19,.21)+sol*vec3(1.13,.92,.69)+atras*vec3(.79,.65,.46)+max(0.,dot(n,ojo))*.16);
  c=(c+vec3(.011,.008,.011))*color.a;
  c+=vec3(1.,.73,.48)*brillo*color.a+canto*(vec3(.82,.45,.21)*atras+vec3(.11,.25,.33)*max(0.,dot(n,vec3(-.7,.37,.4))));
  c*=mix(vec3(1.),vec3(.9,.88,.92),tension);
  gl_FragColor=vec4(sqrt(c/(.96+.216*c)),1.);
}`;

const v = (...a) => new T.Vector3(...a);
const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// Cuánto dura cada gesto y en qué momento le pega. El top se apura con la misma marcha que el peloteo de Club 17.
const MARCHA = [[0, 0], [0.11, 0.35], [0.22, 0.59], [0.32, 0.765], [0.4, 0.86], [0.52, 0.992], [0.617, 1.176], [0.829, 1.48], [1.12, 1.8]];
export const GESTOS = {
  top: { antes: 0.4, despues: 0.72, giro: -14, cara: 1, pose: (t) => pose(curve(MARCHA, t)[0]) },
  bloqueo: { antes: 0.46, despues: 0.3, giro: 9, cara: -1, pose: (t) => pose(t < 0.46 ? (t / 0.46) * 0.92 : 0.92 + ((t - 0.46) / 0.3) * 0.2, true) },
};

/** Dónde queda la pelota al pegarle, visto desde los pies de alguien que mira hacia `mira` grados. */
function golpeDesdeLosPies(gesto, mira) {
  const { antes, giro, cara, pose: p } = GESTOS[gesto];
  const a = p(antes);
  const r = new T.Matrix4().makeRotationZ(((mira + giro) * Math.PI) / 180);
  const c = a.center.clone().multiplyScalar(ESCALA_DEL_JUGADOR).applyMatrix4(r);
  return c.addScaledVector(a.normal.clone().transformDirection(r).multiplyScalar(cara), 0.02 + PELOTA);
}

/**
 * @param {object} mallas las de recursos/jugador.gz
 * @param {object} comunes los uniformes de la luz
 * @param {{ piel, camiseta, contraste, pelo, contextura?, mandibula?, anteojos? }} aspecto
 * @param {number} mira 0 si mira hacia el usuario, 180 si mira hacia el rival
 */
export function crearJugador(mallas, comunes, aspecto, mira) {
  const grupo = new T.Group();
  grupo.scale.setScalar(ESCALA_DEL_JUGADOR);
  const color = (c) => ({ value: new T.Color(c).convertSRGBToLinear() });
  const uniformes = { ...comunes, giro: { value: [] }, corrida: { value: [] }, piel: color(aspecto.piel), camiseta: color(aspecto.camiseta), contraste: color(aspecto.contraste), contextura: { value: aspecto.contextura ?? 1 }, mandibula: { value: aspecto.mandibula ?? 1 } };
  const material = new T.ShaderMaterial({ vertexShader: HUESOS, fragmentShader: LUZ_DEL_CUERPO, uniforms: uniformes, side: T.DoubleSide });
  material.defaultAttributeValues.tinte = [-1];
  const materialDeSombra = new T.ShaderMaterial({ vertexShader: HUESOS, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', uniforms: uniformes, side: T.DoubleSide });
  materialDeSombra.defaultAttributeValues = material.defaultAttributeValues;
  const malla = (g) => { const m = new T.Mesh(g, material); m.frustumCulled = false; grupo.add(m); return m; };
  malla(mallas.paleta);
  const cuerpo = [malla(mallas.cuerpo), malla(mallas[`pelo${aspecto.pelo}`])];
  if (aspecto.anteojos) cuerpo.push(malla(mallas.anteojos));
  const acomodarBrazo = brazo(grupo, material, aspecto.piel);
  const elBrazo = grupo.children.at(-1);
  // brazo.js nombra los atributos como Club 17: acá se llaman distinto.
  elBrazo.geometry.setAttribute('pigmento', elBrazo.geometry.getAttribute('pigment'));
  elBrazo.geometry.setAttribute('huesos', elBrazo.geometry.getAttribute('bones'));

  let ultima = null;
  const aplicar = (a) => {
    acomodarBrazo(a);
    uniformes.giro.value = a.Q;
    uniformes.corrida.value = a.M;
    ultima = a;
  };
  const desde = Object.fromEntries(Object.keys(GESTOS).map((g) => [g, golpeDesdeLosPies(g, mira)]));

  return {
    grupo,
    /** A qué altura le pega con cada gesto. */
    altura: (gesto) => desde[gesto].z,
    /** Dónde tiene que pararse para pegarle a una pelota en ese lugar. */
    pies: (gesto, lugar) => v(lugar.x - desde[gesto].x, lugar.y - desde[gesto].y, 0),
    /** Para el paso de las sombras, los mismos dibujos con un material sin luz. */
    enSombra(si) { for (const m of grupo.children) if (m.isMesh) m.material = si ? materialDeSombra : material; },
    ver(entero, conBrazo = entero) { for (const m of cuerpo) m.visible = entero; elBrazo.visible = conBrazo; },
    centroDeLaPaleta: () => ultima.center.clone().applyMatrix4(grupo.matrixWorld),
    /**
     * Lo pone como está en ese momento.
     * @param {{ gesto, t, mezcla?, siguiente? }} accion `t` segundos desde que arranca el gesto; `gesto` null = esperando, entre un gesto y otro
     * @param {T.Vector3} pies
     * @param {number} tiempo para que respire mientras espera
     */
    poner({ gesto, t, mezcla = 0 }, pies, tiempo) {
      if (gesto) aplicar(GESTOS[gesto].pose(t));
      else aplicar(pose(0, false, suave(mezcla)));
      const giro = gesto ? GESTOS[gesto].giro : GESTOS.top.giro + (GESTOS.bloqueo.giro - GESTOS.top.giro) * suave(mezcla);
      grupo.rotation.z = ((mira + giro) * Math.PI) / 180;
      grupo.position.copy(pies);
      grupo.position.z += 0.007 + (gesto ? 0 : 0.012 * Math.sin(tiempo * 7.4) ** 2);
      grupo.updateMatrixWorld(true);
    },
  };
}
