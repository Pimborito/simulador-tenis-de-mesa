// El brazo que sostiene la paleta, tal cual salió de Club 17 (GPT).
import * as T from '../lib/three.module.min.js'
const v=(...a)=>new T.Vector3(...a)
export function brazo(scene,mat,iSkin){
 const N=24,R=34,G=new T.BufferGeometry()
 const P=new Float32Array(N*R*3),C=new Float32Array(N*R*4),F=[]
 for(let i=0;i<R;i++)for(let j=0;j<N;j++){
  let p=i*N+j,l=i*N+(j+1)%N
  if(i<R-1) F.push(p,l,l+N,p,l+N,p+N)
  const c=new T.Color(iSkin)
  c.toArray(C,p*4);C[p*4+3]=.995-.23*(1-T.MathUtils.smoothstep(i,3,8))-.20*T.MathUtils.smoothstep(i,27,32)
 }
 for(const [name,arr,n] of [['position',P,3],['pigment',C,4],['bones',new Float32Array(N*R*3),3]])G.setAttribute(name,new T.BufferAttribute(arr,n))
 G.setIndex(F)
 const mesh=new T.Mesh(G,mat);mesh.frustumCulled=false;scene.add(mesh)
 const pts=Array.from({length:R},()=>v()),width=new Float32Array(R)
 let k=0
 function row(p,r){pts[k].copy(p);width[k++]=r}
 function between(a,b,t,r){row(a.clone().lerp(b,t),r)}
 return function arm(a){
  const {sh,el,wr}=a.joints[0]
  const lower=wr.clone().sub(el).normalize(),upper=el.clone().sub(sh).normalize()
  const hand=v(-.304,-.957,1.296).applyQuaternion(a.Q[10]).add(a.M[10])
  const end=wr.clone().lerp(hand,.22)
  k=0
  for(let [t,w] of [[.21,.076],[.31,.106],[.42,.116],[.5,.118],[.6,.115],[.68,.109]])between(sh,el,t,w)
  const A=el.clone().addScaledVector(upper,-.126),B=el.clone().addScaledVector(lower,.126)
  const bend=upper.angleTo(lower),relax=Math.min(1,bend/1.7)
  for(let i=0;i<13;i++){
   const t=i/12,m=Math.sin(Math.PI*t)
   const p=el.clone().addScaledVector(upper,-.126*(1-t)*(1-t)).addScaledVector(lower,.126*t*t)
   row(p,.106-.004*m+.0018*t)
  }
  for(let [t,w] of [[.36,.109],[.405,.108],[.46,.105],[.52,.099],[.59,.092],[.66,.086],[.72,.082],[.78,.078],[.835,.075],[.88,.074],[.92,.073],[.96,.073],[1,.069],[1.055,.055],[1.11,.015]])between(el,end,t,w)
  let u=v(0,-1,0)
  for(let i=0;i<R;i++){
   const dir=pts[Math.min(i+1,R-1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
   const w=dir.clone().cross(u).normalize()
   u=w.clone().cross(dir).normalize()
   for(let j=0;j<N;j++){
    const x=j*2*Math.PI/N, coord=pts[i].clone().addScaledVector(u,width[i]*Math.cos(x)).addScaledVector(w,width[i]*Math.sin(x))
    coord.toArray(P,(i*N+j)*3)
   }
  }
  G.attributes.position.needsUpdate=true;G.computeVertexNormals()
 }
}
