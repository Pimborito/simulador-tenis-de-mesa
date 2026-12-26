// La luz de la tarde: el sol con sombras que se ablandan con la distancia, los rayos que entran por las ventanas y el polvo.
import * as THREE from 'three';

// Primero mira a qué distancia está lo que tapa y después ablanda: el borde es nítido junto a los pies y suave lejos de la ventana.
const SOMBRA = /* glsl */ `
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    shadowCoord.xyz /= shadowCoord.w; float z = shadowCoord.z + shadowBias; vec2 uv = shadowCoord.xy;
    if ( uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. || z > 1. ) return 1.;
    float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832;
    float tapa = 0., n = 0., ancho = 14. / shadowMapSize.x;
    for ( int i = 0; i < 10; i ++ ) { float a = g + float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 10. ) * ancho; float d = unpackRGBAToDepth( texture2D( shadowMap, uv + vec2( cos( a ), sin( a ) ) * r ) ); if ( d < z ) { tapa += d; n += 1.; } }
    if ( n < .5 ) return 1.;
    float r0 = clamp( ( z - tapa / n ) * shadowRadius, 1.1 / shadowMapSize.x, 26. / shadowMapSize.x ), s = 0.;
    for ( int i = 0; i < 18; i ++ ) { float a = g + float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 18. ) * r0; s += texture2DCompare( shadowMap, uv + vec2( cos( a ), sin( a ) ) * r, z ); }
    return mix( 1., s / 18., shadowIntensity );
  }`;
{
  const c = THREE.ShaderChunk.shadowmap_pars_fragment,
    a = c.indexOf('float getShadow('),
    b = c.indexOf('\n\t}', a) + 3;
  THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + SOMBRA + c.slice(b);
}

export function crearSol(escena, datos, movil) {
  const sol = new THREE.DirectionalLight(
      new THREE.Color().setRGB(...datos.color).multiply(new THREE.Color().setRGB(1, 0.9, 0.8)),
      datos.fuerza * 0.72,
    ),
    hacia = new THREE.Vector3(...datos.hacia),
    centro = new THREE.Vector3(0.6, 1.2, -0.4);
  sol.position.copy(centro).addScaledVector(hacia, 11);
  sol.target.position.copy(centro);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(movil ? 2048 : 4096);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 24 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.012;
  sol.shadow.radius = 0.048; // cuánto se abre la sombra por cada metro que la separa de lo que tapa
  escena.add(sol, sol.target);
  return sol;
}

const VENTANA = { x: -4.4, centros: [3.5, 0.55, -2.4, -5.1], ancho: 1.95, desde: 1.18, hasta: 3.18 };
// Por dónde pasa el sol en el plano de las ventanas: los vidrios, entre los parteluces.
const VIDRIOS = /* glsl */ `
  float vidrios(vec2 p, float e){ float s=0.; for(int i=0;i<4;i++){ float c=i==0?${VENTANA.centros[0].toFixed(2)}:i==1?${VENTANA.centros[1].toFixed(2)}:i==2?${VENTANA.centros[2].toFixed(2)}:${VENTANA.centros[3].toFixed(2)};
    vec2 u=vec2((p.x-c)/${VENTANA.ancho.toFixed(2)}+.5,(p.y-${VENTANA.desde.toFixed(2)})/${(VENTANA.hasta - VENTANA.desde).toFixed(2)}); vec2 m=smoothstep(vec2(-e),vec2(e),u)*(1.-smoothstep(vec2(1.-e),vec2(1.+e),u));
    vec2 g=abs(fract(u*vec2(4.,5.)+.5)-.5); vec2 k=mix(smoothstep(vec2(.02),vec2(.06)+e*3.,g),vec2(.88),clamp(e*7.,0.,1.)); s+=m.x*m.y*k.x*k.y; } return s; }`;

/** Los rayos: láminas muy tenues, una detrás de otra, con el dibujo de los vidrios corrido en la dirección del sol. */
export function crearRayos(escena, datos) {
  const [sx, sy, sz] = datos.hacia,
    N = 46,
    P = [],
    L = [],
    I = [];
  for (let i = 0; i < N; i++) {
    const t = 0.25 + ((i + 0.5) / N) * 6.6,
      x = VENTANA.x + t,
      dy = (-sy / -sx) * t,
      dz = (-sz / -sx) * t;
    for (const [z, y] of [
      [-7, 0.6],
      [5.4, 0.6],
      [5.4, 3.6],
      [-7, 3.6],
    ]) {
      P.push(x, y + dy, z + dz);
      L.push(z, y, t);
    }
    const a = i * 4;
    I.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('lugar', new THREE.Float32BufferAttribute(L, 3));
  g.setIndex(I);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { tiempo: { value: 0 }, color: { value: new THREE.Color().setRGB(...datos.color) } },
      vertexShader:
        'attribute vec3 lugar; varying vec3 l,w; void main(){ l=lugar; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `varying vec3 l,w; uniform float tiempo; uniform vec3 color; ${VIDRIOS}
        float az(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); } float ru(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(az(i),az(i+vec3(1,0,0)),f.x),mix(az(i+vec3(0,1,0)),az(i+vec3(1,1,0)),f.x),f.y),mix(mix(az(i+vec3(0,0,1)),az(i+vec3(1,0,1)),f.x),mix(az(i+vec3(0,1,1)),az(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){ if(w.y<.01) discard; float v=vidrios(l.xy,.012+l.z*.011); float n=.55+.75*ru(w*1.3+vec3(tiempo*.05,-tiempo*.03,0.));
          float cerca=smoothstep(.25,1.4,distance(w,cameraPosition)); gl_FragColor=vec4(color*vec3(1.,.82,.62)*v*n*cerca*.0034*exp(-l.z*.12),1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.userData.sinAO = true;
  m.renderOrder = 5;
  escena.add(m);
  return m;
}

/** Motas de polvo que solo brillan donde les da el sol. */
export function crearPolvo(escena, datos, cuantas = 420) {
  const P = [],
    S = [];
  for (let i = 0; i < cuantas; i++) {
    P.push(-4 + Math.random() * 7.5, 0.1 + Math.random() * 2.7, -5 + Math.random() * 9);
    S.push(Math.random(), Math.random());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('suerte', new THREE.Float32BufferAttribute(S, 2));
  const [sx, sy, sz] = datos.hacia;
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { tiempo: { value: 0 }, alto: { value: 800 }, color: { value: new THREE.Color().setRGB(...datos.color) } },
      vertexShader: /* glsl */ `attribute vec2 suerte; uniform float tiempo,alto; varying float a; ${VIDRIOS}
        void main(){ vec3 p=position; float t=tiempo*(.5+suerte.x)+suerte.y*40.; p+=vec3(sin(t*.31+suerte.x*9.),sin(t*.23+suerte.y*7.)*.7,cos(t*.27))*.28; p.y=mod(p.y-tiempo*.012*(.4+suerte.x),2.9);
          float k=(${VENTANA.x.toFixed(2)}-p.x)/${sx.toFixed(4)}; vec2 q=vec2(p.z+k*${sz.toFixed(4)},p.y+k*${sy.toFixed(4)}); a=.10+.9*vidrios(q,.05);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(alto*(.0035+.004*suerte.x)/-v.z*2.,1.5,9.); a*=.5+.5*sin(t*1.7); }`,
      fragmentShader:
        'varying float a; uniform vec3 color; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(color*1.7*a*pow(max(0.,1.-r),1.6),1.); }',
    }),
  );
  m.frustumCulled = false;
  m.userData.sinAO = true;
  escena.add(m);
  return m;
}
