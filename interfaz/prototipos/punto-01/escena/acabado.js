// El acabado de la imagen, como en una foto: fondo fuera de foco, luces que se derraman, bordes oscuros y color.
import * as T from '../lib/three.module.min.js';

const PLANO = 'varying vec2 uvv; void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DISTANCIA = /* glsl */`
uniform highp sampler2D fondo; uniform float cerca,lejos,foco,rango;
float distancia(vec2 p){float z=texture2D(fondo,p).r*2.-1.;return 2.*cerca*lejos/(lejos+cerca-z*(lejos-cerca));}
float desenfoque(vec2 p){float d=distancia(p);return d>foco?smoothstep(foco+rango,foco+rango*4.2,d):.55*smoothstep(foco*.44,foco*.2,d);}`;

export function crearAcabado(renderer) {
  const escena = new T.Scene();
  const camara = new T.Camera();
  const cuadro = new T.Mesh(new T.PlaneGeometry(2, 2));
  cuadro.frustumCulled = false;
  escena.add(cuadro);
  let nitida; let chicas = [];
  const comun = { fondo: { value: null }, cerca: { value: 1 }, lejos: { value: 10 }, foco: { value: 6 }, rango: { value: 1.4 } };
  const achicar = new T.ShaderMaterial({ vertexShader: PLANO, uniforms: { ...comun, imagen: { value: null } }, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 uvv; uniform sampler2D imagen; ${DISTANCIA} void main(){gl_FragColor=vec4(texture2D(imagen,uvv).rgb,desenfoque(uvv));}` });
  const difuminar = new T.ShaderMaterial({ vertexShader: PLANO, uniforms: { imagen: { value: null }, paso: { value: new T.Vector2() } }, depthTest: false, depthWrite: false,
    // Solo se mezcla lo que está fuera de foco: así no aparece un halo alrededor del rival.
    fragmentShader: `varying vec2 uvv; uniform sampler2D imagen; uniform vec2 paso;
      void main(){vec4 t=vec4(0.);float w=0.;vec4 c=texture2D(imagen,uvv);
      for(int i=-6;i<=6;i++){float f=float(i);vec4 s=texture2D(imagen,uvv+paso*f);float k=exp(-f*f/14.)*(.02+s.a);t+=s*k;w+=k;}
      gl_FragColor=vec4((t/w).rgb,c.a);}` });
  const juntar = new T.ShaderMaterial({ vertexShader: PLANO, depthTest: false, depthWrite: false,
    uniforms: { ...comun, imagen: { value: null }, borrosa: { value: null }, tension: { value: 0 }, lento: { value: 0 }, proporcion: { value: 1 } },
    fragmentShader: `varying vec2 uvv; uniform sampler2D imagen,borrosa; uniform float tension,lento,proporcion; ${DISTANCIA}
      void main(){
        vec3 a=texture2D(imagen,uvv).rgb; vec4 b=texture2D(borrosa,uvv);
        vec3 c=mix(a,b.rgb,desenfoque(uvv));
        c+=max(b.rgb-.72,0.)*vec3(.62,.5,.36);
        float g=dot(c,vec3(.3,.59,.11));
        c=mix(vec3(g),c,1.07-.2*lento);
        c=mix(c,c*c*(3.-2.*c),.24);
        c*=mix(vec3(1.),vec3(.9,.98,1.07),.6*lento);
        vec2 q=(uvv-vec2(.5,.52))*vec2(min(1.,proporcion*1.1),1.);
        c*=1.-(.46+.2*tension+.08*lento)*smoothstep(.18,.86,length(q)*1.12);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
        gl_FragColor=vec4(c,1.);
      }` });
  const pasar = (material, destino) => { cuadro.material = material; renderer.setRenderTarget(destino); renderer.render(escena, camara); };

  return {
    ajustar(ancho, alto) {
      nitida?.dispose(); nitida?.depthTexture.dispose(); chicas.forEach((x) => x.dispose());
      nitida = new T.WebGLRenderTarget(ancho, alto, { samples: 4, depthTexture: new T.DepthTexture(ancho, alto, T.UnsignedIntType) });
      const [w, h] = [Math.ceil(ancho / 3), Math.ceil(alto / 3)];
      chicas = [0, 1].map(() => new T.WebGLRenderTarget(w, h, { depthBuffer: false }));
      juntar.uniforms.proporcion.value = ancho / alto;
    },
    dibujar(dibujarEscena, camaraDelPartido, { foco, rango, tension, lento }) {
      renderer.setRenderTarget(nitida);
      renderer.clear();
      dibujarEscena();
      comun.fondo.value = nitida.depthTexture;
      comun.cerca.value = camaraDelPartido.near; comun.lejos.value = camaraDelPartido.far;
      comun.foco.value = foco; comun.rango.value = rango;
      achicar.uniforms.imagen.value = nitida.texture;
      pasar(achicar, chicas[0]);
      const { width: w, height: h } = chicas[0];
      for (const k of [1.25, 0.6]) {
        difuminar.uniforms.imagen.value = chicas[0].texture; difuminar.uniforms.paso.value.set(k / w, 0); pasar(difuminar, chicas[1]);
        difuminar.uniforms.imagen.value = chicas[1].texture; difuminar.uniforms.paso.value.set(0, k / h); pasar(difuminar, chicas[0]);
      }
      juntar.uniforms.imagen.value = nitida.texture; juntar.uniforms.borrosa.value = chicas[0].texture;
      juntar.uniforms.tension.value = tension; juntar.uniforms.lento.value = lento;
      pasar(juntar, null);
    },
  };
}
