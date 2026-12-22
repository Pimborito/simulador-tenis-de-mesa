import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Un lote de color por vértice para los elementos fijos del cuarto.
export function agrupar(scene,room,player,windowG){
 scene.updateMatrixWorld(true)
 const parts=[],objects=[]
 function visit(o){
  if(o===player||o===windowG)return
  if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.map&&!o.material.transparent&&!o.material.vertexColors&&o.material.roughness===.79){
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   g.applyMatrix4(o.matrixWorld);g.deleteAttribute('uv')
   const color=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<color.length;i+=3)o.material.color.toArray(color,i)
   g.setAttribute('color',new T.BufferAttribute(color,3))
   parts.push(g);objects.push(o)
  }
  o.children.forEach(visit)
 }
 visit(room)
 if(!parts.length)return
 const merged=mergeGeometries(parts)
 if(!merged)return
 const batch=new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:.79}))
 batch.castShadow=batch.receiveShadow=true
 scene.add(batch);objects.forEach(o=>o.removeFromParent())
}
export function ritmo(r,resize){
 const gl=r.getContext(),label=document.querySelector('#fps'),step=1000/60
 let from=0,count=0,deadline=0,scale=1,slow=0,fast=0,sync
 function reset(reduced=false){
  from=count=deadline=slow=fast=0
  label.textContent=reduced?'Movimiento reducido':'Midiendo FPS…'
  if(sync){gl.deleteSync(sync);sync=null}
 }
 function ready(now){
  if(now+.6<deadline)return false
  if(sync){
   if(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)return false
   gl.deleteSync(sync);sync=null
  }
  deadline=deadline&&now-deadline<step?deadline+step:now+step
  if(!from){from=now;count=0}
  else if(++count&&now-from>=1000){
   const fps=count*1000/(now-from)
   label.textContent=fps.toFixed(1).replace('.',',')+' FPS'
   from=now;count=0
   slow=fps<48?slow+1:0;fast=fps>=57?fast+1:0
   const next=slow>=2?Math.max(.62,scale-.13):fast>=6?Math.min(1,scale+.065):scale
   if(scale!==next){scale=next;resize(scale);slow=fast=0}
  }
  return true
 }
 function done(){sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)}
 return {ready,done,reset}
}
