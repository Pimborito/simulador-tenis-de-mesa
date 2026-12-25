// Los tres acabados. Cada uno dibuja la misma escena en una franja de la pantalla.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { usarEstilo } from './materiales.js';

const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const salida = `vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,0.),vec3(1./2.4))-.055, step(.0031308,c)); }`;

// Desenfoque de lo que esta lejos (tribuna), usando la profundidad que ya calcula el sombreado ambiental.
const lejos = {
  uniforms: {
    tDiffuse: { value: null },
    z: { value: null },
    e: { value: new THREE.Vector2() },
    n: { value: 0.1 },
    f: { value: 60 },
  },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
  varying vec2 u; uniform sampler2D tDiffuse,z; uniform vec2 e; uniform float n,f;
  float c(vec2 p){ float d=texture2D(z,p).x; d=n*f/(f-d*(f-n)); return smoothstep(7.5,14.,d); }
  void main(){ float k=min(c(u),min(min(c(u+vec2(e.x,0.)*.12),c(u-vec2(e.x,0.)*.12)),min(c(u+vec2(0.,e.y)*.12),c(u-vec2(0.,e.y)*.12)))); vec4 s=texture2D(tDiffuse,u); if(k>.01){ float w=1.-.92*k; s*=w; for(int i=1;i<40;i++){ float a=float(i)*2.39996,r=sqrt(float(i)/40.)*k; vec2 p=u+vec2(cos(a),sin(a))*r*e; float q=c(p); s+=texture2D(tDiffuse,p)*q; w+=q; } s/=w; } gl_FragColor=s; }`,
};

export class Estilos {
  constructor(renderer, escena, calidad) {
    Object.assign(this, { renderer, escena, calidad });
    this.compositores = {};
    this.pix = new FullScreenQuad(
      new THREE.ShaderMaterial({
        vertexShader: VS,
        uniforms: {
          t: { value: null },
          z: { value: null },
          r: { value: new THREE.Vector2() },
          n: { value: 0.1 },
          f: { value: 60 },
        },
        fragmentShader: `
      varying vec2 u; uniform sampler2D t,z; uniform vec2 r; uniform float n,f; ${salida}
      float prof(vec2 p){ float d=texture2D(z,p).x; return n*f/(f-d*(f-n)); }
      float bayer(vec2 p){ p=mod(floor(p),4.); float m=mod(p.x+p.y*4.,16.); vec4 a=vec4(0.,8.,2.,10.),b=vec4(12.,4.,14.,6.),c=vec4(3.,11.,1.,9.),d=vec4(15.,7.,13.,5.); vec4 q=p.y<1.?a:p.y<2.?b:p.y<3.?c:d; return ((p.x<1.?q.x:p.x<2.?q.y:p.x<3.?q.z:q.w)+.5)/16.-.5; }
      void main(){ vec2 c=(floor(u*r)+.5)/r, e=1./r; float d=prof(c), dm=0.;
        dm=max(max(prof(c+vec2(e.x,0.))-d,prof(c-vec2(e.x,0.))-d),max(prof(c+vec2(0.,e.y))-d,prof(c-vec2(0.,e.y))-d));
        vec3 k=srgb(clamp(texture2D(t,c).rgb*.62,0.,1.)); float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,1.18);
        k=pow(k,vec3(.94)); k=floor(k*11.+.5+bayer(u*r)*.55)/11.;
        float borde=step(.22,dm)*step(d,9.); k=mix(k,k*vec3(.18,.16,.28),borde*.85);
        gl_FragColor=vec4(k,1.); }`,
      }),
    );
    this.pix.material.toneMapped = false;
  }
  compositor(w, h, cam) {
    const id = `${w}x${h}`;
    let c = this.compositores[id];
    if (!c) {
      Object.values(this.compositores).forEach((x) => x.c.dispose());
      this.compositores = {};
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }),
        comp = new EffectComposer(this.renderer, rt);
      comp.setPixelRatio(1);
      comp.setSize(w, h);
      const pase = new RenderPass(this.escena, cam);
      comp.addPass(pase);
      let ao = null;
      if (this.calidad.ao) {
        ao = new GTAOPass(this.escena, cam, w, h);
        ao.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 0.6, scale: 1.1, samples: 12 });
        ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
        comp.addPass(ao);
        const orig = ao.render.bind(ao);
        ao.render = (...a) => {
          const o = [];
          this.escena.traverse((x) => {
            if (x.userData.sinAO && x.visible) {
              x.visible = false;
              o.push(x);
            }
          });
          orig(...a);
          o.forEach((x) => (x.visible = true));
        };
        const d = new ShaderPass(lejos);
        d.uniforms.z.value = ao.normalRenderTarget.depthTexture;
        d.uniforms.e.value.set((0.013 * h) / w, 0.013);
        d.uniforms.n.value = cam.near;
        d.uniforms.f.value = cam.far;
        comp.addPass(d);
      }
      comp.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.12, 0.5, 1.6));
      comp.addPass(new OutputPass());
      c = this.compositores[id] = { c: comp, pase, ao };
    }
    c.pase.camera = cam;
    if (c.ao) c.ao.camera = cam;
    return c.c;
  }
  objetivoPixel(w, h) {
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        magFilter: THREE.NearestFilter,
        minFilter: THREE.NearestFilter,
      });
      this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    }
    return this.rt;
  }
  dibujar(estilo, cam, x, w, h) {
    const r = this.renderer,
      e = this.escena,
      pr = r.getPixelRatio(),
      W = Math.max(1, Math.round(w * pr)),
      H = Math.max(1, Math.round(h * pr));
    usarEstilo(e, estilo !== 'realista');
    r.setRenderTarget(null);
    r.setViewport(x, 0, w, h);
    r.setScissor(x, 0, w, h);
    r.setScissorTest(true);
    e.environmentIntensity = estilo === 'realista' ? 1.0 : 0.2;
    if (estilo === 'realista') {
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 0.78;
      this.compositor(W, H, cam).render();
    } else if (estilo === 'anime') {
      r.toneMapping = THREE.NeutralToneMapping;
      r.toneMappingExposure = 0.5;
      r.render(e, cam);
    } else {
      const ph = 234,
        pw = Math.max(1, Math.round((ph * w) / h)),
        rt = this.objetivoPixel(pw, ph);
      r.toneMapping = THREE.NoToneMapping;
      r.setRenderTarget(rt);
      r.setScissorTest(false);
      r.render(e, cam);
      r.setRenderTarget(null);
      r.setViewport(x, 0, w, h);
      r.setScissor(x, 0, w, h);
      r.setScissorTest(true);
      const u = this.pix.material.uniforms;
      u.t.value = rt.texture;
      u.z.value = rt.depthTexture;
      u.r.value.set(pw, ph);
      u.n.value = cam.near;
      u.f.value = cam.far;
      this.pix.render(r);
    }
  }
}
