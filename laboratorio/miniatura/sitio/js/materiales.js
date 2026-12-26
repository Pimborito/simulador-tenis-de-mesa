// Los materiales de la miniatura: goma suave para la piel, tejido grueso, pelo esculpido, cuero y madera.
// Todo el dibujo de la ropa se calcula sobre el muñeco en reposo: queda nítido de cerca y no se corre al moverse.
import * as THREE from 'three';

const RUIDO = /* glsl */ `
float azar(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(azar(i),azar(i+vec3(1,0,0)),f.x),mix(azar(i+vec3(0,1,0)),azar(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(azar(i+vec3(0,0,1)),azar(i+vec3(1,0,1)),f.x),mix(azar(i+vec3(0,1,1)),azar(i+vec3(1,1,1)),f.x),f.y),f.z); }
float franja(float x,float a,float b){ float e=fwidth(x)*.75+1e-5; return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x)); }
float paso(float a,float x){ float e=fwidth(x)*.75+1e-5; return smoothstep(a-e,a+e,x); }`;

// Tejido de punto: columnas de puntos en V, como en la lana fina de las ilustraciones.
const TEJIDO = /* glsl */ `
float punto(vec2 p){ vec2 c=p*vec2(1.,1.35); float col=floor(c.x); vec2 q=vec2(fract(c.x)-.5,c.y); float v=abs(q.x)*1.5;
  float f=fract(q.y+v)-.5; return (1.-smoothstep(.12,.5,abs(f)))*(1.-smoothstep(.34,.5,abs(q.x))); }
float tejido(vec3 p,vec3 n,float k){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; p*=k; return punto(p.zy)*w.x+punto(p.xz)*w.y+punto(p.xy)*w.z; }`;

const RELIEVE = /* glsl */ `
vec3 relieve(vec3 n,float alto){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx); float d=dot(sx,r1);
  float hx=dFdx(alto),hy=dFdy(alto); vec3 g=sign(d)*(hx*r1+hy*r2); g*=min(1.,abs(d)*1.2/max(length(g),1e-20)); vec3 v=abs(d)*n-g; float l=dot(v,v); return l>1e-20?v*inversesqrt(l):n; }`;

/**
 * Agrega a un material lo que comparten todas las piezas de la figura.
 * @param {string} color    glsl que puede cambiar `col` (el color) y `asp` (la aspereza), con el lugar de reposo en `r` y la normal en `rn`
 * @param {string} [altura] glsl que deja en `h` el relieve, en metros
 */
export function deFigura(m, { color = '', altura = '', piel = 0, uniformes = {}, clave }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 extra; attribute vec3 rn0; varying vec3 vR,vRn; varying vec4 vX;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position; vRn=normal; vX=extra;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vR,vRn; varying vec4 vX; ${Object.entries(uniformes)
          .map(([k, u]) => `uniform ${u.tipo} ${k};`)
          .join(' ')} ${RUIDO} ${TEJIDO}`,
      )
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RELIEVE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nvec3 r=vR,rn=normalize(vRn),col=diffuseColor.rgb; float asp=-1.,h=0.; { ${color} } diffuseColor.rgb=col;`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(asp>=0.) roughnessFactor=asp;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${altura} } normal=relieve(normal,h);`)
      .replace(
        '#include <opaque_fragment>',
        'if(!(outgoingLight.r>=0.&&outgoingLight.g>=0.&&outgoingLight.b>=0.)) outgoingLight=diffuseColor.rgb*.3; outgoingLight=min(outgoingLight,diffuseColor.rgb*3.+.9);\n#include <opaque_fragment>',
      )
      // la sombra propia ya calculada, más cálida en lo hondo
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>\n{ float a=vX.x; a=mix(1.,a,.85); vec3 t=pow(vec3(a),vec3(.86,1.,1.05)); reflectedLight.indirectDiffuse*=t; reflectedLight.directDiffuse*=mix(vec3(1.),t,.55); reflectedLight.indirectSpecular*=a*a; reflectedLight.directSpecular*=a; }`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      'iblIrradiance*=vec3(.90,1.,1.16);\n#include <lights_fragment_end>',
    );
    if (piel) {
      // la luz entra un poco en la piel: el borde de la sombra es ancho y rojizo
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          `vec3 irradiance = mix(vec3(dotNL), smoothstep(vec3(-.42,-.20,-.12),vec3(1.05),vec3(dot(geometryNormal,directLight.direction)))*vec3(1.,.97,.95), ${piel.toFixed(2)}) * directLight.color;`,
        ),
      );
    }
  };
  m.customProgramCacheKey = () => 'figura' + clave;
  return m;
}

export const LUZ_DE_ALREDEDOR = 2.5;
const lin = (hex) => new THREE.Color(hex);
const glsl = (hex) => {
  const c = lin(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};
const fisico = (o) => new THREE.MeshPhysicalMaterial(o);

/** Los materiales de una persona: `aspecto` trae sus colores y las telas de su camiseta. */
export function materiales(aspecto, medidas, entorno) {
  const { piel, pelo, camiseta, short, munequera } = aspecto;
  const [cx, cy] = [medidas.cabeza[0], medidas.cabeza[1]];
  const mejillas = `{ vec2 q=vec2(abs(r.x-${cx.toFixed(3)})-.27,r.y-${(cy - 0.17).toFixed(3)}); col=mix(col,col*vec3(1.05,.72,.66),.38*exp(-dot(q,q)*70.)*step(r.z,-.1)*step(${(cy - 0.5).toFixed(3)},r.y)); }`;
  const T = {};
  const goma = (color, clave, extra = '') =>
    deFigura(
      fisico({ color, roughness: 0.56, sheen: 0.25, sheenRoughness: 0.45, sheenColor: lin(0xff9a70), specularIntensity: 0.55 }),
      {
        piel: 0.85,
        clave,
        color: extra + 'col*=.965+.07*ruido(r*22.);',
        altura: 'h=(ruido(r*150.)*.5+ruido(r*70.)*.5)*.00075;',
      },
    );
  T.piel = goma(piel, 'piel', mejillas);
  T.oreja = goma(lin(piel).multiply(new THREE.Color(0.78, 0.55, 0.5)), 'oreja');

  const cadera = 1.1; // la altura de la cadera en reposo
  T.remera = deFigura(
    fisico({ color: 0xffffff, roughness: 0.86, sheen: 0.55, sheenRoughness: 0.55, sheenColor: lin(camiseta.brillo) }),
    {
      clave: 'remera' + camiseta.manga,
      uniformes: {
        tFrente: { value: camiseta.frente, tipo: 'sampler2D' },
        tEspalda: { value: camiseta.espalda, tipo: 'sampler2D' },
        tEscudo: { value: camiseta.escudo, tipo: 'sampler2D' },
        cPiel: { value: lin(piel), tipo: 'vec3' },
      },
      color: `
      float y=r.y-${cadera.toFixed(2)}, lado=abs(r.x);
      vec2 g=vec2(r.x/.375,-r.z/.265); float th=atan(g.x,g.y), at=step(1.5708,abs(th)); float x=at>.5?sign(th)*(3.14159-abs(th)):th;
      vec2 uv=vec2(.5-x/1.5708*.4835*(at>.5?-1.:1.), 1.-clamp(.024+(.868-y)/.94*.953,0.,1.));
      vec3 a=texture2D(tFrente,uv).rgb,b=texture2D(tEspalda,uv).rgb; col=mix(a,b,at);
      // manga: d corre a lo largo del brazo y e es la distancia a su eje
      vec3 q=vec3(lado,y,r.z)-vec3(.30,.70,0.); float d=dot(q,vec3(.7205,-.6905,-.05)), e=length(q-d*vec3(.7205,-.6905,-.05));
      float cs=d-.35*max(0.,e-.175)-.02; float m=paso(0.,cs)*step(e,.235)*step(.26,lado); vec3 man=${glsl(camiseta.manga)};
      man=mix(man,${glsl(camiseta.vivo)},franja(d,.236,.252)); man=mix(man,${glsl(camiseta.puno)},paso(.252,d));
      col=mix(col,man,m); col*=1.-.4*franja(cs,-.005,.004)*step(e,.235)*step(.26,lado);
      vec2 esc=(vec2(-r.x,y)-vec2(.165,.545))/.135+.5; if(r.z<0.&&all(greaterThan(esc,vec2(0.)))&&all(lessThan(esc,vec2(1.)))){ vec4 t=texture2D(tEscudo,esc); col=mix(col,t.rgb,t.a); }
      // cuello en V, con su ribete
      float v=(y-.66)-lado*1.45, ad=step(r.z,0.); float dentro=paso(0.,v)*ad;
      float rib=max(franja(v,-.062,0.)*ad*step(.60,y),step(.835,y)*(1.-dentro));
      col=mix(col,${glsl(camiseta.cuello)},rib); col=mix(col,${glsl(camiseta.vivo)},franja(v,-.075,-.062)*ad*step(.60,y));
      col=mix(col,cPiel,dentro*step(y,.90));
      float ruedo=franja(y,-.036,-.030); col*=(1.-.4*ruedo)*mix(1.,.2,smoothstep(-.5,-.8,rn.y)*step(y,-.02)); asp=mix(.86,.6,dentro);
      col*=.94+.1*ruido(r*9.);`,
      altura: `
      float y=r.y-${cadera.toFixed(2)}, v=(y-.66)-abs(r.x)*1.45, piel=smoothstep(-.004,.004,v)*step(r.z,0.);
      vec3 q=vec3(abs(r.x),y,r.z)-vec3(.30,.70,0.); float d=dot(q,vec3(.7205,-.6905,-.05));
      float k=smoothstep(2.2,.7,length(fwidth(r))*62.);
      h=tejido(r,rn,62.)*.0016*k*(1.-piel);
      h+=.0045*smoothstep(-.066,-.058,v)*(1.-piel)*step(r.z,0.)*step(.6,y)+.003*smoothstep(.232,.24,d)*step(.3,abs(r.x))*step(.42,y)+.002*smoothstep(-.03,-.036,y);`,
    },
  );
  T.short = deFigura(
    fisico({ color: short.color, roughness: 0.8, sheen: 0.4, sheenRoughness: 0.5, sheenColor: lin(short.brillo) }),
    {
      clave: 'short' + short.vivo,
      color: `
      float y=r.y-${cadera.toFixed(2)}, l=step(.14,abs(r.x))*step(y,.02);
      col=mix(col,${glsl(short.vivo)},franja(r.z,-.036,.036)*l); col=mix(col,${glsl(short.color)},franja(r.z,-.014,.014)*l);
      vec3 pierna=vec3(sign(r.x)*.2607,-.9654,0.); float d=dot(r-vec3(sign(r.x)*.169,1.1,0.),pierna); col=mix(col,${glsl(short.vivo)},franja(d,.326,.348)); col*=mix(1.,.10,smoothstep(.5,.75,dot(rn,pierna))*step(.3,d)); col*=.92+.14*ruido(r*11.);`,
      altura:
        'h=tejido(r,rn,95.)*.0008*smoothstep(2.2,.7,length(fwidth(r))*95.)+.002*smoothstep(.324,.328,dot(r-vec3(sign(r.x)*.169,1.1,0.),vec3(sign(r.x)*.2607,-.9654,0.)));',
    },
  );
  T.munequera = deFigura(
    fisico({
      color: munequera,
      roughness: 0.95,
      sheen: 0.8,
      sheenRoughness: 0.4,
      sheenColor: lin(munequera).lerp(lin(0xffffff), 0.35),
    }),
    {
      clave: 'munequera',
      color: 'col*=.86+.25*ruido(r*60.);',
      altura: 'h=(ruido(r*150.)*.6+tejido(r,rn,80.)*.6)*.0013;',
    },
  );
  T.media = deFigura(fisico({ color: 0xf3ecdf, roughness: 0.9, sheen: 0.4, sheenColor: lin(0xffffff) }), {
    clave: 'media' + camiseta.manga,
    color: `col=mix(col,${glsl(camiseta.manga)},max(franja(r.y,.392,.412),franja(r.y,.352,.372)));`,
    altura: 'h=(.5+.5*sin(atan(r.z,abs(r.x)-.2)*46.))*.0016*step(.29,r.y)+tejido(r,rn,90.)*.0007;',
  });
  T.pelo = deFigura(
    fisico({
      color: pelo,
      roughness: 0.5,
      sheen: 0.35,
      sheenRoughness: 0.35,
      sheenColor: lin(pelo).lerp(lin(0xffb070), 0.5),
      specularIntensity: 0.7,
    }),
    {
      clave: 'pelo',
      color: 'col*=mix(.62,1.28,vX.y); col*=mix(.42,1.,smoothstep(.12,.85,vX.x)); col*=.92+.16*ruido(r*vec3(26.,9.,26.));',
      altura: 'h=ruido(r*vec3(120.,34.,120.))*.0014;',
    },
  );
  const liso = (o, clave, extra = {}) => deFigura(fisico(o), { clave, ...extra });
  T.casquete = liso({ color: lin(pelo).multiplyScalar(0.7), roughness: 0.7 }, 'casquete');
  T.ceja = liso({ color: lin(pelo).multiplyScalar(0.42), roughness: 0.6 }, 'liso');
  T.pestania = liso({ color: 0x2b1611, roughness: 0.6 }, 'liso');
  T.boca = liso({ color: 0x5a2418, roughness: 0.55 }, 'liso');
  T.ojo = liso({ color: 0x1c1114, roughness: 0.42, specularIntensity: 0.35 }, 'liso');
  T.brillo = liso({ color: 0xffffff, emissive: 0xfff3e0, emissiveIntensity: 0.9, roughness: 0.3 }, 'liso');
  T.suela = liso({ color: 0xe9e2d2, roughness: 0.75 }, 'suela', { altura: 'h=ruido(r*90.)*.0008;' });
  T.calzado = liso({ color: 0xf6f1e6, roughness: 0.5, clearcoat: 0.12 }, 'cuero', {
    altura: 'h=(ruido(r*130.)*.6+ruido(r*50.)*.4)*.0011;',
  });
  T.vivo = liso({ color: camiseta.manga, roughness: 0.6 }, 'cuero');
  T.franja = liso({ color: camiseta.manga, roughness: 0.6 }, 'cuero');
  T.cordon = T.marfil = liso({ color: 0xf4ead8, roughness: 0.85 }, 'suela');
  const veta = { color: 'col*=.8+.34*ruido(vec3(r.x*60.,r.y*60.,r.z*7.));' };
  T.madera = liso({ color: 0xd9a45f, roughness: 0.5 }, 'madera', veta);
  T.cuello_de_madera = T.madera;
  T.madera_de_mango = liso({ color: 0xb9793e, roughness: 0.5, clearcoat: 0.2 }, 'madera', veta);
  T.taco = liso({ color: 0xc9973f, roughness: 0.35, metalness: 0.5 }, 'liso');
  const goma2 = { altura: 'h=ruido(r*210.)*.0011;' };
  T.goma_roja = liso({ color: 0xb5161c, roughness: 0.46, clearcoat: 0.18, clearcoatRoughness: 0.4 }, 'goma', goma2);
  T.goma_negra = liso({ color: 0x17161a, roughness: 0.46, clearcoat: 0.18, clearcoatRoughness: 0.4 }, 'goma', goma2);
  // a la persona le llega más luz de alrededor que al salón, y menos naranja: se despega del fondo, como en las láminas
  for (const m of new Set(Object.values(T))) {
    m.envMap = entorno;
    m.envMapIntensity = LUZ_DE_ALREDEDOR;
  }
  return T;
}
