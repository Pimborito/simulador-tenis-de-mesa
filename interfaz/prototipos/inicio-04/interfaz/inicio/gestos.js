import * as T from 'three'
const v=(...a)=>new T.Vector3(...a),up=v(0,1,0)
const step=(x,a,b)=>T.MathUtils.smootherstep(x,a,b)
const beat=(x,a,b,c,d)=>step(x,a,b)-step(x,c,d)
function pivot(parent,...xyz){
 const o=new T.Group();o.position.set(...xyz);parent.add(o);return o
}
// Rangos del modelo sentado de Habitación 01. Los tres segmentos comparten colores.
export function articular(g,player,mesh,phone,arms,light){
 const chest=pivot(player,0,.847,0),neck=pivot(chest,0,.865,.19)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 const all=g.index.array,faces=[[],[],[]]
 for(let k=0;k<all.length;k+=3){
  let a=all[k];faces[a<11327?0:a<24300?1:2].push(a,all[k+1],all[k+2])
 }
 ;[player,chest,neck].forEach((parent,i)=>{
  const part=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(g.attributes))part.setAttribute(name,attr)
  part.setIndex(faces[i]);mesh(parent,part,mat,0,[0,-.847,-1.712][i],i===2?-.19:0)
 })
 const glow=light(phone,0xa8eaff,0,.19,-.095,0,.84)
 const hands=pivot(player,0,1.249,.914)
 hands.attach(phone)
 for(const a of arms){
  a.base=a.sh.clone().sub(chest.position)
  a.l1=a.sh.distanceTo(a.el);a.l2=a.el.distanceTo(a.wr.position)
  for(const obj of [a.wr,a.palm,a.thumb])hands.attach(obj)
  a.tip=a.thumb.position.clone()
 }
 function bone(obj,p,q,len){
  obj.position.copy(p).lerp(q,.5)
  obj.scale.y=p.distanceTo(q)/len
  obj.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize())
 }
 return function pose(t,on){
  const breath=on?Math.sin(1.78*t-.9+.19*Math.sin(.94*t)):0
  const cycle=t%13.8
  const lift=on?beat(cycle,.22,1.21,2.29,3.51)+.59*beat(cycle,8.42,9.18,9.95,11.37):0
  const glance=on?beat((t+1)%17.6,5.38,6.25,7.02,8.09):0
  const swipe=on?beat(cycle,1.12,1.49,1.57,1.94)+beat(cycle,2,2.24,2.26,2.55)+beat(cycle,9.28,9.54,9.64,10.08):0
  chest.scale.y=1+.024*breath
  chest.rotation.x=-.076*lift-.071*glance-.019*breath
  chest.rotation.y=-.14*glance
  neck.rotation.order='YXZ'
  neck.rotation.set(-.125*lift-.449*glance+.049*swipe+.015*breath,-.76*glance+.067*lift,.092*lift-.04*glance,'YXZ')
  hands.position.set(.035*lift,1.249+.166*lift-.054*glance+.012*breath,.914+.018*lift-.037*glance)
  hands.rotation.set(-.202*lift+.075*glance+.02*swipe,-.053*lift,.047*lift)
  glow.intensity=on?.028+.072*lift+.109*swipe:0
  hands.updateMatrix();chest.updateMatrix()
  for(const a of arms){
   a.thumb.position.copy(a.tip)
   if(a.s<0){a.thumb.position.y+=.073*swipe;a.thumb.position.x+=.034*swipe;a.thumb.rotation.z=-.453-.21*swipe}
   // Codo en el círculo de intersección de los dos largos de brazo.
   const p=a.base.clone().applyMatrix4(chest.matrix),q=a.wr.position.clone().applyMatrix4(hands.matrix)
   const axis=q.clone().sub(p),d=axis.length();axis.normalize()
   const m=(d*d+a.l1*a.l1-a.l2*a.l2)/(2*d)
   const pole=a.el.clone().sub(p).projectOnPlane(axis).normalize()
   const e=p.clone().addScaledVector(axis,m).addScaledVector(pole,Math.sqrt(Math.max(0,a.l1*a.l1-m*m)))
   a.joint.position.copy(e);bone(a.upper,p,e,a.l1);bone(a.lower,e,q,a.l2)
  }
 }
}
