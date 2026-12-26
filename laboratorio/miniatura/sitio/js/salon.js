// El club: la forma y la luz rebotada vienen de Blender; acá se dibujan la madera, la pared, el paño y el vidrio.
import * as THREE from 'three';

const RUIDO = /* glsl */ `
float az(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ru(p)*.5+ru(p*2.1+7.)*.27+ru(p*4.3+3.)*.15+ru(p*8.7)*.08; }
// veta a lo largo de y; s cambia el dibujo de cada tabla
float veta(vec2 p,float s){ p+=vec2(s*17.3,s*9.1); float a=fb(vec2(p.x*9.,p.y*.9)); return .55*fract(a*5.+p.x*3.)*(1.-fract(a*5.+p.x*3.))*4.*.5+.45*ru(vec2(p.x*110.,p.y*4.))+.12*a; }`;
const RELIEVE = /* glsl */ `
vec3 relieve(vec3 n,float alto){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx); float d=dot(sx,r1); vec3 g=sign(d)*(dFdx(alto)*r1+dFdy(alto)*r2); g*=min(1.,abs(d)*1.2/max(length(g),1e-20)); vec3 v=abs(d)*n-g; float l=dot(v,v); return l>1e-20?v*inversesqrt(l):n; }`;
// Los reflejos se corrigen por el tamaño del salón: la ventana se refleja en el piso donde corresponde.
const CAJA = /* glsl */ `
  vec3 enLaCaja(vec3 d){ d+=vec3(1e-5); vec3 a=(vec3(-4.4,0.,-6.6)-vP)/d,b=(vec3(6.6,3.7,5.8)-vP)/d,m=max(a,b); float t=min(min(m.x,m.y),m.z); return normalize(vP+d*max(t,.05)-vec3(.3,1.15,.6)); }`;

const plano = 'vec2 q=abs(nW.x)>.6?wP.zy:abs(nW.y)>.6?wP.xz:wP.xy;';
const maderaDe = (claro, oscuro) =>
  `${plano} if(abs(nW.y)<.6&&fract(floor(wP.x*3.)*.37)>2.) q=q.yx; float v=veta(q,floor(wP.x*1.7)+floor(wP.z*1.3)); col=mix(${oscuro},${claro},v); h=-v*.0006; asp=.5-.1*v;`;
const DIBUJOS = {
  // parquet en espiga: cada tabla con su veta, su tono y su junta
  piso: {
    asp: 0.4,
    codigo: `vec2 p=wP.xz; const float A=.115,L=.69; vec2 r=vec2(p.x+p.y,p.y-p.x)*.70711; float n=L/A;
      vec2 c=floor(r/A); float k=mod(c.x-c.y,2.*n); bool hor=k<n; vec2 o=hor?vec2(c.x-k,c.y):vec2(c.x,c.y-(2.*n-1.-k)); vec2 l=r/A-o; if(!hor) l=l.yx; // l.x a lo largo de la tabla, l.y a lo ancho
      float id=az(o+(hor?.3:.7)); vec2 t=vec2(l.y*A,l.x*A); float v=veta(t*vec2(1.,1.),id*31.);
      col=mix(vec3(.235,.098,.034),vec3(.47,.235,.090),v*.75+.25*id); col*=.80+.42*id; col=mix(col,col*vec3(1.12,.92,.78),az(o*1.7));
      vec2 e=min(l,vec2(n,1.)-l)*A; float j=smoothstep(.0,.0022,min(e.x,e.y)); float lejos=clamp(length(fwidth(p))*170.,0.,1.); col*=mix(mix(.35,.86,lejos),1.,mix(j,1.,lejos*.6)); h=(.0009*smoothstep(0.,.004,min(e.x,e.y))-v*.00025)*(1.-lejos); asp=.34+.16*v+.12*fb(p*2.3)+.3*(1.-j);`,
  },
  zocalo: { asp: 0.5, codigo: `${plano} float v=veta(q,floor(q.x/.17)); col*=.72+.5*v; h=-v*.0004; asp=.42+.12*v;` },
  pared: { asp: 0.92, codigo: `${plano} col*=.90+.16*fb(q*1.1)+.05*ru(q*60.); h=(fb(q*22.)+ru(q*120.)*.4)*.0011;` },
  techo: { asp: 0.95, codigo: `${plano} col*=.9+.15*fb(q*1.5);` },
  marco_ventana: { asp: 0.5, codigo: maderaDe('vec3(.115,.050,.022)', 'vec3(.045,.018,.008)') },
  tapajunta: { asp: 0.45, codigo: maderaDe('vec3(.26,.115,.045)', 'vec3(.11,.044,.017)') },
  mueble: { asp: 0.45, codigo: maderaDe('vec3(.27,.115,.045)', 'vec3(.12,.046,.017)') },
  estante: { asp: 0.45, codigo: maderaDe('vec3(.34,.155,.062)', 'vec3(.16,.066,.025)') },
  banco: { asp: 0.45, codigo: maderaDe('vec3(.36,.17,.07)', 'vec3(.17,.072,.028)') },
  mesa: { asp: 0.42, codigo: 'col*=.95+.08*fb(wP.xz*3.); asp=.40+.10*fb(wP.xz*5.); h=ru(wP.xz*520.)*.00022;' },
  valla: { asp: 0.9, codigo: 'float f=sin(wP.x*900.)*sin(wP.y*900.); col*=.95+.08*f;' },
  corcho: { asp: 0.95, codigo: 'col*=.72+.5*ru(wP.xy*90.)*ru(wP.xy*47.+3.)*2.; h=ru(wP.xy*90.)*.002;' },
  papel: {
    asp: 0.9,
    codigo:
      'vec2 q=fract(wP.xy*vec2(1.,26.)); col*=mix(1.,.62,step(.62,q.y)*step(.25,fract(wP.x*2.86+.18))*.6); col=mix(col,col*vec3(1.,.82,.5),step(.6,az(floor(wP.xy*vec2(2.86,2.)))));',
  },
  toalla: {
    asp: 0.98,
    codigo: `${plano} h=ru(q*190.)*.003; col*=.9+.14*ru(q*120.); col=mix(col,vec3(.42,.06,.09),step(.60,wP.z*0.+fract(wP.y*3.1))*step(wP.y,.32)*0.);`,
  },
  bolso: { asp: 0.7, codigo: `${plano} h=ru(q*260.)*.0008; col*=.9+.15*ru(q*30.);` },
  tierra: { asp: 1, codigo: 'h=ru(wP.xz*80.)*.008; col*=.6+.7*ru(wP.xz*60.);' },
  maceta: { asp: 0.55, codigo: 'col*=.95+.07*fb(vec2(atan(wP.x,wP.z)*3.,wP.y*6.)); ' },
};
const METAL = { oro: [0xe8a93c, 0.24], plata: [0xcfd3d8, 0.22], bronce: [0xb8713a, 0.3] };

function material(nombre, base, conLuz, luzMapa, extra = {}) {
  const [metal, asp] = METAL[nombre] || [];
  const d = DIBUJOS[nombre] || {
    asp: { hierro: 0.5, cano: 0.45, lampara: 0.35, botella: 0.3, raya: 0.55, cinta: 0.7 }[nombre] ?? 0.65,
    codigo: '',
  };
  const m = new THREE.MeshStandardMaterial({ color: metal ?? base, roughness: asp ?? d.asp, metalness: metal ? 1 : 0, ...extra });
  if (conLuz) {
    m.lightMap = luzMapa.mapa;
    m.lightMapIntensity = luzMapa.fuerza * Math.PI;
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, extra.uniformes || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP,vNw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz; vNw=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP,vNw; ${RUIDO}`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RELIEVE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nvec3 wP=vP,nW=normalize(vNw),col=diffuseColor.rgb; float asp=-1.,h=0.; { ${d.codigo} } diffuseColor.rgb=col;`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(asp>=0.) roughnessFactor=asp;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=relieve(normal,h);')
      .replace(
        '#include <envmap_physical_pars_fragment>',
        CAJA +
          '\n' +
          THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
            'envMapRotation * reflectVec, roughness',
            'envMapRotation * enLaCaja(reflectVec), roughness',
          ),
      );
    if (conLuz) {
      // la luz de alrededor ya está calculada: del entorno solo quedan los reflejos, y menos donde llega poca luz
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <lights_fragment_maps>',
          THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''),
        )
        .replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\n{ float l=dot(lightMapIrradiance,vec3(.33)); reflectedLight.indirectSpecular*=clamp(l*.9,.12,1.); }',
        )
        .replace('void main() {', 'vec3 lightMapIrradiance;\nvoid main() {');
      s.fragmentShader = s.fragmentShader.replace(
        'vec3 lightMapIrradiance = lightMapTexel',
        'lightMapIrradiance = lightMapTexel',
      );
    }
  };
  m.customProgramCacheKey = () => 'salon' + nombre + conLuz;
  return m;
}

const RED = /* glsl */ `varying vec2 u; void main(){ vec2 g=u*vec2(150.,15.),w=fwidth(g),d=abs(fract(g-.5)-.5); vec2 k=1.-smoothstep(vec2(.10),vec2(.10)+w,d); float a=mix(max(k.x,k.y),.34,clamp(max(w.x,w.y)*1.2-.3,0.,1.)); gl_FragColor=vec4(.012,.016,.028,a*.92); }`;
// Afuera: follaje y cielo de tarde, fuera de foco.
const AFUERA = /* glsl */ `varying vec3 w; ${RUIDO} void main(){ vec2 p=w.zy; vec3 c=mix(vec3(1.5,1.12,.66),vec3(1.25,1.35,1.45),smoothstep(1.8,5.,p.y)); float f=0.;
  for(int i=0;i<26;i++){ float k=float(i); vec2 o=vec2(az(vec2(k,1.3))*22.-13.,az(vec2(k,7.1))*4.6-1.1); float r=.35+az(vec2(k,3.7))*.75; float b=1.-smoothstep(r*.78,r,length(p-o)); c=mix(c,mix(vec3(.18,.26,.06),vec3(1.15,.95,.28),az(vec2(k,9.)))*(.6+az(vec2(k,5.))),b*.55); }
  gl_FragColor=vec4(c*2.1,1.); }`;

export function crearSalon(escena, datos, bin, luzMapa, escudo) {
  const grupo = new THREE.Group(),
    de = (T, [o, n]) => new T(bin, o, n),
    BASE = datos.colores;
  for (const p of datos.piezas) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(de(Float32Array, p.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(de(Int8Array, p.nor), 4, true));
    g.setAttribute('uv1', new THREE.BufferAttribute(de(Uint16Array, p.uv), 2, true));
    g.setIndex(new THREE.BufferAttribute(de(Uint32Array, p.caras), 1));
    let m,
      sombra = true;
    if (p.material === 'red') {
      m = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        vertexShader:
          'attribute vec2 uv1; varying vec2 u; void main(){ u=uv1; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: RED,
      });
      // una vuelta de red por mesa: de poste a poste
      g.attributes.uv1 = redUv(g);
      sombra = false;
    } else if (p.material === 'afuera') {
      m = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: AFUERA,
      });
      sombra = false;
    } else if (p.material === 'foco') {
      m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.66, 0.34).multiplyScalar(9) });
      sombra = false;
    } else if (p.material === 'hoja')
      m = new THREE.MeshStandardMaterial({ color: 0x5c8a30, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.75 });
    else m = material(p.material, BASE[p.material], p.luz, luzMapa, p.material === 'tela_banderin' ? {} : {});
    const o = new THREE.Mesh(g, m);
    o.castShadow = sombra && !METAL[p.material];
    o.receiveShadow = sombra;
    o.name = p.material;
    if (p.material === 'red') {
      o.renderOrder = 4;
      o.userData.sinAO = true;
    }
    grupo.add(o);
  }
  // el grueso de la pared de las ventanas, del lado de afuera: no se ve, pero no deja pasar sol por las juntas
  const ciego = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const bloque = (y0, y1, z0, z1) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, y1 - y0, z1 - z0), ciego);
    b.position.set(-4.56, (y0 + y1) / 2, (z0 + z1) / 2);
    b.castShadow = true;
    b.userData.sinAO = true;
    grupo.add(b);
  };
  bloque(-0.1, 1.2, -7, 6.2);
  bloque(3.16, 3.8, -7, 6.2);
  const jambas = [-7, ...[-5.1, -2.4, 0.55, 3.5].flatMap((c) => [c - 0.955, c + 0.955]), 6.2];
  for (let i = 0; i < jambas.length; i += 2) bloque(1.1, 3.3, jambas[i], jambas[i + 1]);
  // el escudo, sobre los dos banderines
  for (const [x, y, z, giro, lado] of [
    [1.15, 2.12, 5.8 - 0.075, Math.PI, 0.62],
    [0, 2.15, -6.6 + 0.075, 0, 0.68],
  ]) {
    const e = new THREE.Mesh(
      new THREE.PlaneGeometry(lado, lado),
      new THREE.MeshStandardMaterial({
        map: escudo,
        transparent: true,
        roughness: 0.75,
        envMapIntensity: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    e.position.set(x, y, z);
    e.rotation.y = giro;
    e.receiveShadow = true;
    grupo.add(e);
  }
  escena.add(grupo);
  return grupo;
}

function redUv(g) {
  const p = g.attributes.position,
    U = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      c = x > 2 ? 4.4 : 0;
    U[i * 2] = (x - c) / 1.765 + 0.5;
    U[i * 2 + 1] = (p.getY(i) - 0.763) / 0.139;
  }
  return new THREE.BufferAttribute(U, 2);
}
