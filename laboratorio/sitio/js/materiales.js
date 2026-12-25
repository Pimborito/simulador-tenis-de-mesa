// Cada pieza tiene dos materiales (realista y dibujado) y un contorno; el estilo elige cual se usa.
import * as THREE from 'three';
const rampa = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const contornos = {};
function contorno(grosor) {
  if (contornos[grosor]) return contornos[grosor];
  const m = new THREE.MeshBasicMaterial({ color: 0x0d0f18, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 nC = normalize( normal );
      #ifdef USE_SKINNING
        nC = normalize( objectNormal );
      #endif`,
      )
      .replace(
        '#include <project_vertex>',
        `
      #ifndef USE_SKINNING
        transformed += nC * ${grosor.toFixed(5)};
      #else
        transformed += nC * ${grosor.toFixed(5)};
      #endif
      #include <project_vertex>`,
      );
  };
  m.customProgramCacheKey = () => 'contorno' + grosor;
  return (contornos[grosor] = m);
}
export function vestir(malla, real, dibujo = {}, grosor = 0.0035) {
  const toon = new THREE.MeshToonMaterial({
    gradientMap: rampa,
    side: real.side,
    map: real.map || null,
    alphaTest: real.alphaTest || 0,
    color: real.color.clone(),
    ...dibujo,
  });
  if (real.userData.parche) {
    toon.onBeforeCompile = real.onBeforeCompile;
    toon.customProgramCacheKey = real.customProgramCacheKey;
  }
  malla.material = real;
  malla.userData.mat = { real, toon };
  malla.castShadow = malla.receiveShadow = true;
  if (grosor) {
    const c = malla.isSkinnedMesh
      ? new THREE.SkinnedMesh(malla.geometry, contorno(grosor))
      : new THREE.Mesh(malla.geometry, contorno(grosor));
    if (malla.isSkinnedMesh) c.bind(malla.skeleton, malla.bindMatrix);
    c.frustumCulled = false;
    c.visible = false;
    c.userData.contorno = true;
    malla.add(c);
  }
  return malla;
}
export function usarEstilo(escena, dibujado) {
  escena.traverse((o) => {
    if (o.userData.mat) o.material = dibujado ? o.userData.mat.toon : o.userData.mat.real;
    if (o.userData.contorno) o.visible = dibujado;
    if (o.userData.soloReal) o.visible = !dibujado;
  });
}
