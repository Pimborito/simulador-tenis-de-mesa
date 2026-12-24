// La foto quieta del cuarto y dónde cae cada objeto en ella. Va pegado al final de la copia de escena.js que arma foto.py.
// Las cajas se miden acá, antes de que el cuarto junte sus piezas en una sola.
scene.updateMatrixWorld(true)
const OBJETOS={cuaderno:book,laptop:laptop,celular:phone,placard:ropero,lata,album}
const CAJAS=Object.entries(OBJETOS).map(([k,o])=>[k,new T.Box3().setFromObject(o)])
window.sacarFoto=async({ancho,alto,giro,altura,mitad,dx,dy})=>{
 canvas.parentElement.style.cssText=`width:${ancho}px;height:${alto}px`
 await ambientar('ninguno');const target=V(0,1.16,0)
 R.setPixelRatio(1);R.setSize(ancho,alto,false)
 cam.position.set(Math.sin(giro)*9,Math.tan(altura)*9,Math.cos(giro)*9).add(target);cam.lookAt(target);cam.updateMatrixWorld()
 const h=mitad*alto/ancho;Object.assign(cam,{left:dx-mitad,right:dx+mitad,top:dy+h,bottom:dy-h,near:.01,far:50});cam.updateProjectionMatrix()
 R.shadowMap.needsUpdate=true;R.render(scene,cam)
 const donde={}
 for(const [k,b] of CAJAS){const c=[1,-1,1,-1]
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=V(x,y,z).project(cam),u=(p.x+1)/2,v=(1-p.y)/2;c[0]=Math.min(c[0],u);c[1]=Math.max(c[1],u);c[2]=Math.min(c[2],v);c[3]=Math.max(c[3],v)}
  donde[k]=[c[0],c[2],c[1],c[3]].map(n=>+n.toFixed(4))}
 return {foto:canvas.toDataURL('image/png'),donde}}
window.lista=listo
