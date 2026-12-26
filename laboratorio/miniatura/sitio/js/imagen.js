// El acabado, como la foto de una maqueta: sombra de contacto, fondo fuera de foco, luces que se derraman y color de tarde.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VERTICE = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

// Desenfoque de lente: cada punto junta lo que lo tapa según qué tan lejos está del foco. Lo nítido no se derrama sobre lo borroso.
const LENTE = {
  uniforms: {
    tDiffuse: { value: null },
    z: { value: null },
    aspecto: { value: 1 },
    n: { value: 0.1 },
    f: { value: 40 },
    foco: { value: 4 },
    apertura: { value: 0.03 },
    tope: { value: 0.016 },
  },
  vertexShader: VERTICE,
  fragmentShader: /* glsl */ `varying vec2 u; uniform sampler2D tDiffuse,z; uniform float aspecto,n,f,foco,apertura,tope;
    float lejos(vec2 p){ float d=texture2D(z,p).x; return n*f/(f-d*(f-n)); }
    float disco(float d){ return clamp((abs(d-foco)-foco*.13)/d*apertura,0.,tope); }
    void main(){ float d0=lejos(u),c0=disco(d0); vec3 s=min(texture2D(tDiffuse,u).rgb,vec3(40.)); float w=1.;
      for(int i=0;i<64;i++){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/64.)*tope; vec2 p=u+vec2(cos(a)/aspecto,sin(a))*r; float d=lejos(p),c=disco(d); if(d>d0) c=min(c,c0*1.6);
        float k=smoothstep(r-.0012,r+.0012,c); vec3 t=min(texture2D(tDiffuse,p).rgb,vec3(14.)); s+=mix(s/w,t,k); w+=1.; }
      gl_FragColor=vec4(s/w,1.); }`,
};

const COLOR = {
  uniforms: { tDiffuse: { value: null }, tiempo: { value: 0 }, aspecto: { value: 1 } },
  vertexShader: VERTICE,
  fragmentShader: /* glsl */ `varying vec2 u; uniform sampler2D tDiffuse; uniform float tiempo,aspecto;
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.59,.11));
      c=mix(vec3(l),c,1.22); c=max(vec3(0.),(c-.028)/.972); c=mix(c,c*c*(3.-2.*c),.52); c*=mix(vec3(.95,.98,1.06),vec3(1.04,1.,.95),smoothstep(.05,.6,l));
      vec2 q=(u-.5)*vec2(min(aspecto,1.5),1.); c*=1.-.42*smoothstep(.35,1.05,length(q)*1.25);
      c+=(fract(sin(dot(gl_FragCoord.xy+tiempo,vec2(12.9898,78.233)))*43758.5453)-.5)*.014; gl_FragColor=vec4(c,1.); }`,
};

export class Imagen {
  constructor(renderer, escena, camara) {
    Object.assign(this, { renderer, escena, camara });
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.55;
  }
  ajustar(w, h) {
    const r = this.renderer,
      pr = r.getPixelRatio(),
      [W, H] = [Math.max(2, Math.round(w * pr)), Math.max(2, Math.round(h * pr))];
    this.compositor?.dispose();
    this.ao?.dispose();
    const c = (this.compositor = new EffectComposer(
      r,
      new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }),
    ));
    c.setPixelRatio(1);
    c.setSize(W, H);
    c.addPass(new RenderPass(this.escena, this.camara));
    const ao = (this.ao = new GTAOPass(this.escena, this.camara, W, H));
    ao.updateGtaoMaterial({ radius: 0.24, distanceExponent: 1.3, thickness: 0.7, scale: 1.0, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
    ao.blendIntensity = 1;
    const dibujar = ao.render.bind(ao);
    ao.render = (...a) => {
      const ocultos = [];
      this.escena.traverse((x) => {
        if (x.userData.sinAO && x.visible) {
          x.visible = false;
          ocultos.push(x);
        }
      });
      dibujar(...a);
      ocultos.forEach((x) => (x.visible = true));
    };
    c.addPass(ao);
    this.lente = new ShaderPass(LENTE);
    this.lente.uniforms.z.value = ao.normalRenderTarget.depthTexture;
    this.lente.uniforms.aspecto.value = W / H;
    c.addPass(this.lente);
    c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.6, 1.5));
    c.addPass(new OutputPass());
    this.color = new ShaderPass(COLOR);
    this.color.uniforms.aspecto.value = W / H;
    c.addPass(this.color);
  }
  dibujar(foco, apertura, tiempo) {
    const l = this.lente.uniforms;
    l.n.value = this.camara.near;
    l.f.value = this.camara.far;
    l.foco.value = foco;
    l.apertura.value = apertura;
    this.color.uniforms.tiempo.value = tiempo % 10;
    this.compositor.render();
  }
}
