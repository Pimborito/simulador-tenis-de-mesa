import {agrupar,ritmo} from './fluidez.js'
import {articular} from './gestos.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const canvas=document.querySelector('canvas'),R=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),cam=new T.OrthographicCamera(),pi=Math.PI,V=(...a)=>new T.Vector3(...a)
let seed=46;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function group(p,n,x,y,z){let g=add(p,new T.Group(),x,y,z);g.name=n;return g}
const room=group(scene,'Dormitorio',0,0,0),wood=0x995538,oak=0xcc8650,dark=0x402b2d,sea=0x14636b,blue=0x203653,white=0xffefcd,gold=0xf7aa32,red=0xda4134,ink=0x182434
const materials=new Map()
function mat(c){if(c.isMaterial)return c;if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.79}));return materials.get(c)}
function mesh(p,g,c,x,y,z){let a=add(p,new T.Mesh(g,mat(c)),x,y,z);a.castShadow=a.receiveShadow=true;return a}
function box(p,c,x,y,z,w,h,d,r=.016){return mesh(p,r?new RoundedBoxGeometry(w,h,d,r>.045?3:1,r):new T.BoxGeometry(w,h,d),c,x,y,z)}
let sphere=new T.SphereGeometry(1,18,12)
function oval(p,c,x,y,z,w,h=w,d=w){let a=mesh(p,sphere,c,x,y,z);a.scale.set(w,h,d);return a}
function cyl(p,c,x,y,z,r,h,b=r){return mesh(p,new T.CylinderGeometry(r,b,h,36),c,x,y,z)}
function rod(p,c,u,v,r){let a=V(...u),b=V(...v),o=cyl(p,c,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b));o.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return o}
function line(p,c,points,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),32,r,9),c,0,0,0)}
function tex(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const ao=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#201124');g.addColorStop(.55,'#24121c66');g.addColorStop(1,'#29162900');c.fillStyle=g;c.fillRect(0,0,128,128)})
function shadow(p,x,y,z,w,d,opacity=.55){let o=add(p,new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,opacity})),x,y+.003,z);o.rotation.x=-pi/2;return o}
const floor=group(room,'Parqué',0,0,0)
box(floor,0x603633,0,-.115,0,5.02,.21,4.02,.05)
box(floor,oak,0,-.062,0,4.99,.032,4.01)
const pattern=tex(1536,1280,(c,w,h)=>{
for(let i=0;i<12;i++)for(let j=0;j<10;j++){
c.save();c.translate(i*128+64,j*128+64);if((i+j)%2)c.rotate(pi/2)
for(let k=0;k<4;k++){
c.fillStyle='hsl('+(23+rand()*8)+',54%,'+(55+rand()*11)+'%)';c.fillRect(-64,-64+32*k,128,32)
for(let l=0;l<38;l++){c.fillStyle=rand()<.5?'#9d41221a':'#fef8c618';c.fillRect(rand()*130-80,k*32-64+rand()*32,rand()*120,1)}
c.fillStyle='#612f252b';c.fillRect(-64,k*32-64,128,1)}c.restore()}})
box(floor,new T.MeshStandardMaterial({map:pattern}),0,-.017,0,4.9,.034,3.9,0)
function wall(p,w){
box(p,0xf1d7af,0,1.31,-.06,w,2.62,.12)
box(p,0x287278,0,.45,.01,w,.9,.04)
for(let i=-w/2;i<w/2;i+=.25)box(p,0x205963,i,.46,.034,.012,.85,.01,0)
for(let [y,h,c] of [[.07,.14,wood],[.89,.065,wood],[.94,.038,oak],[2.59,.105,wood]])box(p,c,0,y,0,w+.09,h,.19)
for(let x of [-w/2,w/2])box(p,wood,x,1.31,0,.115,2.61,.16)
}
let back=group(room,'Fondo',0,0,-1.9),left=group(room,'Ventana',-2.4,0,0);left.rotation.y=pi/2
wall(back,4.8);wall(left,3.8)
const glow=c=>new T.MeshBasicMaterial({color:c})
function light(p,c,x,y,z,i,d){return add(p,new T.PointLight(c,i,d),x,y,z)}
function plant(p,x,y,z,s){
let g=group(p,'Planta',x,y,z);g.scale.setScalar(s)
cyl(g,0xc96143,0,.105,0,.13,.21,.093);cyl(g,0xe48054,0,.193,0,.14,.045);cyl(g,dark,0,.217,0,.119,.008)
for(let j=0;j<14;j++){
let b=group(g,'Hoja',0,.21,0);b.rotation.y=j*2.4
let l=.13+.09*rand();oval(b,[0x33805f,0x72a541,0x4d9444][j%3],.045+j*.008,l*.81,0,.053,l,.03).rotation.z=-.25-j*.064
}}
const sky=tex(512,384,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#80cced');g.addColorStop(.72,'#fff2c5');g.addColorStop(1,'#ffba7d');c.fillStyle=g;c.fillRect(0,0,w,h)
for(let i=0;i<17;i++){let y=235+rand()*105;c.fillStyle=['#d3a398','#a2a9be','#89acb5'][i%3];c.fillRect(i*33,y,55,200);c.fillStyle='#ffffff75';for(let a=0;a<3;a++)for(let b=0;b<5;b++)c.fillRect(i*33+a*12+3,y+b*20+9,6,10)}
for(let i=0;i<40;i++){c.fillStyle=i%2?'#83ab70':'#619975';c.beginPath();c.arc(rand()*512,364+rand()*90,rand()*61+22,0,7);c.fill()}})
const windowG=group(left,'Ventanal',.28,1.68,.08)
box(windowG,new T.MeshBasicMaterial({map:sky}),0,0,0,1.66,1.23,.02,0)
const cloudTex=tex(512,128,c=>{
 c.filter='blur(6px)';c.fillStyle='#fff6ea'
 for(const [x,y,r] of [[112,82,24],[159,64,43],[211,54,50],[264,70,36],[309,82,23],[360,91,14]]){c.beginPath();c.ellipse(x,y,r*1.84,r,0,0,2*pi);c.fill()}
})
const cloud=add(windowG,new T.Mesh(new T.PlaneGeometry(.92,.23),new T.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.9,depthWrite:false})),0,.29,.015)
for(let x of [-.83,0,.83])box(windowG,wood,x,0,.034,.055,1.31,.07)
for(let y of [-.63,.18,.63])box(windowG,wood,0,y,.04,1.71,.053,.07)
box(windowG,oak,0,-.68,.06,1.93,.08,.26)
for(let i=0;i<5;i++)box(windowG,0xf6deb0,0,.63-i*.052,.106,1.78,.058,.074).rotation.x=.24
plant(windowG,-.58,-.64,.08,.66);const daylight=light(windowG,0xffe6bf,0,.06,.45,2,3)
function flag(p,x,y,z){
let g=group(p,'Bandera',x,y,z)
box(g,wood,0,.287,0,1.05,.036,.04)
for(let i=-1;i<=1;i++)box(g,i?0x66c8ed:0xfff7de,0,i*.18,0,.93,.181,.022,0)
for(let i=0;i<16;i++)box(g,gold,0,0,.023,.158,.008,.007,0).rotation.z=pi*i/16
oval(g,gold,0,0,.03,.056,.056,.01)}
flag(back,-1.38,1.86,.055)
const bed=group(room,'Cama',-1.39,0,-.44)
shadow(bed,0,0,0,2.28,3.55,.9)
for(let x of [-.59,.59])for(let z of [-1.1,1.1])box(bed,wood,x,.109,z,.115,.218,.115)
box(bed,wood,0,.77,-1.26,1.49,1.28,.114,.045)
for(let y of [.64,.86,1.08,1.3])box(bed,oak,0,y,-1.195,1.39,.19,.04)
box(bed,oak,0,.18,0,1.49,.19,2.48,.043)
box(bed,white,0,.308,0,1.42,.19,2.42,.088)
box(bed,0xfdf0d6,0,.515,-.94,1.17,.24,.59,.116).rotation.x=.22
box(bed,0x1a5268,0,.39,.253,1.49,.176,1.99,.088)
for(let i=0;i<10;i++)box(bed,0x22617a,0,.46,-.625+i*.192,1.49,.108,.21,.052)
box(bed,0x81bfc2,0,.536,-.594,1.51,.107,.33,.051)
for(let z of [-.66,-.6,.61,.68])box(bed,white,0,z>0?.513:.59,z,1.47,.008,.018,.003)
box(bed,0xeb9c32,-.39,.684,-.843,.53,.44,.235,.098).rotation.set(-.25,.23,.17)
let rug=group(room,'Alfombra',.5,0,.79)
box(rug,0x974337,0,.015,0,2.24,.028,1.54)
box(rug,0xc46043,0,.03,0,2.17,.008,1.47)
for(let k of [-1,1]){
for(let a of [.55,.61,.66])box(rug,white,0,.036,a*k,2.16,.006,.019,0)
for(let j=0;j<36;j++)box(rug,white,k*1.15,.019,j*.041-.72,.077,.014,.023,0)}
for(let j=-5;j<=5;j++)for(let k of [-1,1])box(rug,0xef9b62,j*.18,.038,.451*k,.084,.006,.084,0).rotation.y=pi/4
const desk=group(room,'Escritorio',1.182,0,-1.351)
shadow(desk,0,0,0,2.94,1.41)
box(desk,oak,0,.842,0,2.21,.099,.878,.032)
box(desk,wood,0,.775,0,2.132,.07,.799)
for(let z of [-.31,.31])box(desk,wood,-.97,.39,z,.091,.78,.091)
box(desk,wood,.726,.403,0,.601,.756,.743)
for(let i=0;i<3;i++){
box(desk,oak,.726,.188+i*.237,.382,.56,.217,.035)
box(desk,dark,.726,.212+i*.237,.416,.168,.029,.042)}
const laptop=group(desk,'Notebook',-.19,.894,-.035)
box(laptop,0x536171,0,.02,0,.69,.036,.418)
for(let j=0;j<5;j++)box(laptop,ink,0,.041,-.142+j*.043,.58,.008,.034,0)
box(laptop,0x758699,0,.04,.143,.184,.009,.094)
let lid=group(laptop,'Pantalla',0,0,-.208);lid.rotation.x=-.19
box(lid,ink,0,.244,0,.7,.434,.034)
const visor=add(lid,new T.Mesh(new T.PlaneGeometry(.662,.385),new T.MeshBasicMaterial()),0,.244,.024)
function books(p,x,y,z,n){
let off=x
for(let j=0;j<n;j++){
let w=.042+rand()*.052,h=.218+rand()*.17
box(p,[red,blue,0x4ca0a0,gold,white,0x456998][j%6],off,y+h/2,z,w,h,.21,.005)
for(let y0 of [.042,.072])box(p,white,off,y+y0,z+.106,w*.81,.009,.004,0);off+=w+.004}}
books(desk,.44,.896,-.23,5)
function lamp(p,x,y,z){
let g=group(p,'Velador',x,y,z)
cyl(g,sea,0,.027,0,.139,.054)
rod(g,sea,[0,0,0],[-.105,.34,0],.021);rod(g,sea,[-.105,.34,0],[.154,.536,0],.021)
oval(g,gold,-.105,.34,0,.041)
let h=group(g,'Pantalla',.181,.476,0);h.rotation.z=.427
cyl(h,sea,0,0,0,.074,.177,.166)
cyl(h,glow(0xffedab),0,-.089,0,.156,.009)
light(h,0xffcb74,0,-.158,0,.51,1.3)}
lamp(desk,-.896,.893,-.15)
let book=group(desk,'Cuaderno',.548,.917,.157);book.rotation.y=-.254
box(book,red,0,0,0,.348,.045,.368)
box(book,white,0,.021,0,.329,.031,.359)
for(let i=0;i<9;i++)box(book,0x9bb5ba,0,.038,-.123+.029*i,.287,.002,.003,0)
rod(book,gold,[-.1,.051,.14],[.125,.051,-.058],.011)
cyl(desk,blue,.922,1.005,-.16,.081,.222)
for(let i=0;i<7;i++)rod(desk,[red,white,gold,sea][i%4],[.922,1,-.16],[.922+rand()*.155-.078,1.19+rand()*.12,-.26+rand()*.19],.011)
const chair=group(room,'Silla',.81,0,-.445);chair.rotation.y=-.43
shadow(chair,0,0,0,1.1,1.1)
for(let x of [-1,1])for(let z of [-1,1])rod(chair,wood,[x*.243,0,z*.235],[x*.182,.483,z*.173],.032)
box(chair,sea,0,.452,0,.56,.116,.535,.057)
for(let x of [-.201,.201])rod(chair,wood,[x,.46,.19],[x,.944,.267],.026)
box(chair,sea,0,.842,.26,.556,.251,.086,.043).rotation.x=.14
const shelf=group(back,'Estante',1.015,2.013,.183)
box(shelf,oak,0,0,0,2.037,.065,.344)
for(let x of [-.765,.765])rod(shelf,wood,[x,-.236,-.14],[x,-.02,.079],.029)
books(shelf,-.894,.035,0,7);plant(shelf,.754,.035,0,.82)
for(let k=0;k<2;k++)box(shelf,k?gold:red,.215,.088+k*.109,0,.42,.105,.22)
let board=group(back,'Corcho',1.29,1.521,.083)
box(board,wood,0,0,0,1.028,.607,.045)
box(board,0xc98c57,0,0,.025,.968,.556,.022)
for(let j=0;j<4;j++){
let note=group(board,'Recuerdo',-.342+.226*j,.046*(j%2),.053)
note.rotation.z=rand()*.34-.17
box(note,j===1?0xf5d377:white,0,0,0,.19,.245,.012,.003)
if(j%2===0){
box(note,blue,0,.014,.009,.163,.17,.005,0)
box(note,0x388c99,0,-.029,.013,.158,.067,.003,0)
oval(note,gold,.037,.052,.012,.024,.024,.004)
}else for(let k=0;k<4;k++)box(note,wood,0,.046-.038*k,.009,.128,.007,.003,0)
oval(note,red,0,.11,.015,.016)}
const peg=group(back,'Equipo',-.466,1.983,.076)
box(peg,wood,0,0,0,.754,.09,.062)
function paddle(p,x,y,z,a){
let g=group(p,'Paleta',x,y,z);g.rotation.z=a
box(g,oak,0,-.174,0,.063,.222,.05)
box(g,blue,0,-.196,.027,.046,.167,.008)
box(g,white,0,-.198,.033,.008,.16,.004,0)
for(let i of [-1,0,1]){let o=cyl(g,i===0?oak:i>0?red:ink,0,0,i*.016,i===0?.146:.142,i===0?.022:.012)
o.scale.z=1.11;o.rotation.x=pi/2}return g}
paddle(peg,-.163,-.267,.076,pi-.19)
for(let j=0;j<2;j++){
let x=.097+j*.163,h=.409-.082*j
for(let s of [-1,1])rod(peg,j?red:0x4095c6,[x+s*.064,0,.056],[x,-h,.061],.017)
cyl(peg,j?0xb6c1cb:gold,x,-h,.061,.071,.027).rotation.x=pi/2}
const night=group(room,'Mesa de luz',-.319,0,-1.275)
shadow(night,0,0,0,1,1)
box(night,wood,0,.341,0,.592,.648,.622)
box(night,oak,0,.667,0,.636,.057,.648)
for(let y of [.203,.497]){box(night,oak,0,y,.32,.542,.26,.035);oval(night,gold,0,y,.356,.027)}
plant(night,0,.696,0,.79)
let bag=group(room,'Bolso de entrenamiento',1.782,.005,.677);bag.rotation.y=-.27
shadow(bag,0,0,0,1.64,1.04,.74)
box(bag,blue,0,.232,0,.95,.46,.53,.138)
box(bag,sea,0,.203,.213,.7,.297,.155,.056)
box(bag,white,0,.236,.293,.492,.026,.009)
for(let i of [-1,1]){
box(bag,0xd39348,i*.31,.243,0,.048,.464,.539,.025)
line(bag,wood,[[-.279,.418,i*.146],[-.16,.58,i*.131],[.16,.58,i*.131],[.279,.418,i*.146]],.023)}
let bat=paddle(rug,.424,.065,.214,-1.13);bat.rotation.x=-pi/2
cyl(bag,sea,-.667,.207,.04,.093,.412)
cyl(bag,ink,-.667,.437,.04,.076,.049);cyl(bag,white,-.667,.356,.04,.096,.026)
for(let [x,z] of [[-.329,.455],[-.48,.587]]){oval(bag,0xfff6d5,x,.085,z,.054);shadow(bag,x,.033,z,.177,.166)}
const player=group(room,'Jugador',-1.36,-.006,.586);player.scale.setScalar(.748);player.rotation.y=.29
const skin=0xe89a60,arms=[]
for(let s of [-1,1]){
let sh=[s*.406,1.396,.246],e=[s*.441,1.06,.471],wr=[s*.193,1.152,.844]
const upper=rod(player,skin,sh,e,.106),joint=oval(player,skin,...e,.108)
const lower=rod(player,skin,e,wr,.092),wrist=oval(player,skin,...wr,.096,.102,.09)
const palm=oval(player,skin,s*.158,1.19,.93,.071,.116,.077)
const thumb=oval(player,skin,s*.118,1.239,.866,.039,.073,.043);thumb.rotation.z=s*.453
arms.push({upper,lower,joint,wr:wrist,palm,thumb,sh:V(...sh),el:V(...e),s})
shadow(player,s*.35,.006,.64,.65,.85,.85)}
let phone=group(player,'Celular',0,1.249,.914);phone.rotation.x=.41
box(phone,ink,0,0,0,.267,.412,.042,.019)
box(phone,glow(0x85e0eb),0,0,-.023,.259,.334,.004)
oval(phone,0x516271,.087,.129,.022,.029,.029,.007)
shadow(bed,0,.52,1,1.22,.754)
const sun=add(scene,new T.DirectionalLight(0xffdfbd,2.09),-3.5,6,2.7)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-3.8,right:3.8,top:4,bottom:-4,near:.1,far:16});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.00021;sun.shadow.radius=3
add(scene,new T.HemisphereLight(0xfff6ec,0xffc8a4,1.46))
add(scene,new T.DirectionalLight(0xc4e6ff,1.04),4,3,1)
light(back,0xffbb66,-1.25,1.78,.59,.59,1.93)
for(let i of [-1,1]){
 oval(player,skin,i*.31,.68,.54,.13,.14,.143)
 rod(player,skin,[i*.31,.68,.54],[i*.33,.335,.56],.116)
 shadow(rug,.42,.039,.21,.517,.4,.56)
}
const fabric=tex(256,256,(c,w,h)=>{
c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
for(let i=0;i<255;i++){c.fillStyle='rgba(40,20,20,'+rand()*.14+')';c.fillRect(0,i,256,1);c.fillRect(i,0,1,256)}
})
for(let c of [0x22617a,0x1a5268,0xc46043,0xeb9c32,0xfdf0d6,sea,oak,wood])mat(c).map=fabric
const strip=group(room,'Luz de tarde',0,0,0)
for(let x of [-2.31,2.32])shadow(floor,x,.001,-1.8,1.02,1.26,.7)
for(let i=0;i<4;i++)shadow(floor,-1.37,.001,-1.06+.52*i,2.08,1.75,.63)
shadow(desk,.73,.001,0,1.09,1.28,.82)
shadow(desk,-.19,.892,0,1,.66,.74)
shadow(desk,-.897,.892,-.15,.47,.472)
shadow(night,0,.696,0,.46,.46)
shadow(shelf,-.68,.034,0,.776,.419)
shadow(shelf,.754,.034,0,.542,.37)
let fx=0,fy=0;let angle=innerWidth<innerHeight?.15:.474,el=innerWidth<innerHeight?.59:.47,zoom=1
let quality=1
function resize(){
const {clientWidth:w,clientHeight:h}=canvas.parentElement;if(w*h===0)return
const base=Math.min(devicePixelRatio*1.25,2,2200/Math.max(w,h))
R.setDrawingBufferSize(w,h,Math.max(Math.min(base,.9),base*quality))
}
function render(){
const {clientWidth:w,clientHeight:h}=canvas.parentElement;if(!w||!h)return
if(R.getSize(new T.Vector2()).x!==w||R.getSize(new T.Vector2()).y!==h)resize()
let target=V(0,1.16,0)
cam.position.set(Math.sin(angle)*9,Math.tan(el)*9,Math.cos(angle)*9).add(target);cam.lookAt(target);cam.updateMatrixWorld()
let bb=new T.Box3()
for(let x of [-2.54,2.54])for(let z of [-2.03,2.03])for(let y of [-.24,2.67])if(y<0||x<0||z<0)bb.expandByPoint(V(x,y,z).applyMatrix4(cam.matrixWorldInverse))
let center=bb.getCenter(V()),size=bb.getSize(V()),l=.525*Math.max(size.x,size.y*w/h)/zoom
center.x+=fx*l*(zoom-1);center.y+=fy*l*(zoom-1)
Object.assign(cam,{left:center.x-l,right:center.x+l,top:center.y+l*h/w,bottom:center.y-l*h/w,near:.01,far:50});cam.updateProjectionMatrix();R.render(scene,cam)}
async function startRoom(){
let buf=Uint8Array.from(atob(document.querySelector('#person').textContent),x=>x.charCodeAt(0))
let [p,c,f]=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
let g=new T.BufferGeometry()
for(let [key,a] of [['position',p],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(a.map(x=>x/10000),3))
g.setIndex(f);g.computeVertexNormals();const pose=articular(g,player,mesh,phone,arms,light);pose(0,false)
agrupar(scene,room,player,windowG);resize();render();document.body.dataset.ready='1';new ResizeObserver(render).observe(canvas.parentElement)
const fingers=new Map()
let last=0,down,span=0,queued=false
function request(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}}
function focus(x,y){
 const {left,top,width:innerWidth,height:innerHeight}=canvas.getBoundingClientRect();x-=left;y-=top; fx=T.MathUtils.clamp((x/innerWidth-.5)*2,-1,1)
 fy=T.MathUtils.clamp((innerHeight-2*y)/innerWidth,-1,1)
}
function toggle(e){focus(e.clientX,e.clientY);zoom=zoom>1?1:1.92;request()}
canvas.onpointerdown=e=>{
 fingers.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)
 down=fingers.size===1?e:null
 if(!down){span=0;last=0}
}
canvas.onpointermove=e=>{
 const prev=fingers.get(e.pointerId);if(!prev)return
 fingers.set(e.pointerId,e)
 if(fingers.size===2){
 const [a,b]=fingers.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 if(!span&&zoom===1)focus((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)
 if(span)zoom=T.MathUtils.clamp(zoom*d/span,1,2.6)
 span=d
 }else{
 angle=T.MathUtils.clamp(angle+(prev.clientX-e.clientX)*.006,.02,1.24)
 el=T.MathUtils.clamp(el+(e.clientY-prev.clientY)*.005,.14,1.03)
 }
 request()
}
canvas.onpointerup=e=>{
 if(down&&e.pointerType==='touch'&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<9){
 if(last&&e.timeStamp-last<380){toggle(e);last=0}else last=e.timeStamp
 }
 fingers.delete(e.pointerId);down=null
}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.ondblclick=e=>{if(!e.sourceCapabilities?.firesTouchEvents)toggle(e)}
canvas.onwheel=e=>{if(zoom===1)focus(e.clientX,e.clientY);zoom=T.MathUtils.clamp(zoom-e.deltaY*.0009,1,2.6);request()}

R.shadowMap.autoUpdate=false
const leaves=[]
windowG.traverse(obj=>{if(obj.name==='Hoja')leaves.push(obj)})
const dustGeo=new T.IcosahedronGeometry(1,0)
const dust=Array.from({length:24},(_,j)=>{
 const m=new T.MeshBasicMaterial({color:0xffedaf,transparent:true,depthWrite:false})
 const dot=add(windowG,new T.Mesh(dustGeo,m),0,0,0)
 dot.scale.setScalar(.007+rand()*.009)
 return {dot,x:rand()*1.45-.72,y:rand()*1.12-.48,z:.21+rand()*1.27,phase:rand()*6.28}
})
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let time=0,prev=0,raf
const clock=ritmo(R,value=>{quality=value;resize()})
function resume(){
 cancelAnimationFrame(raf);prev=0;clock.reset(motion.matches)
 if(!document.hidden&&!document.querySelector('dialog').open)breeze(performance.now())
}
function breeze(now){
 const on=!motion.matches
 if(on){
  raf=requestAnimationFrame(breeze)
  if(!clock.ready(now))return
  if(prev)time+=Math.min(.19,Math.max(0,now-prev)/1000)
  prev=now
 }
 const t=time
 pose(t,on)
 const wind=on?Math.sin(t*2.5)*(.63+.37*Math.sin(.91*t))+.24*Math.sin(4.7*t):0
 const passage=(t+2.4)%11.8
 cloud.visible=on;cloud.position.x=-1.32+passage*.227
 cloud.material.opacity=.94*beatCloud(cloud.position.x)
 function beatCloud(x){return 1-T.MathUtils.smootherstep(Math.abs(x),.45,.62)}
 const shade=on?Math.exp(-(((passage-5.9)/1.67)**2)):0
 daylight.intensity=on?2.65-1.52*shade+.21*wind:2
 sun.intensity=on?2.34-.71*shade+.06*wind:2.09
 leaves.forEach((leaf,i)=>leaf.rotation.z=wind*.39*Math.cos(i*2.4))
 dust.forEach(({dot,x,y,z,phase:a})=>{
  dot.visible=on
  dot.position.set(x+.14*Math.sin(t*.61+a),y+.16*Math.sin(t*.77+2*a)-.25*z,z+.12*Math.cos(a+t*.66))
  dot.material.opacity=.52*(.5+.5*Math.sin(t*1.54+a))
 })
 R.render(scene,cam)
 if(on)clock.done()
}
document.addEventListener('visibilitychange',resume)
motion.addEventListener('change',resume)
new MutationObserver(resume).observe(document.querySelector('dialog'),{attributes:true,attributeFilter:['open']})
resume()
const orig=g.attributes.color.array.slice()
return (club,map)=>{
 visor.material.map=map;visor.material.needsUpdate=true
 const attr=g.attributes.color,base=new T.Color(club.colores[0]),trim=new T.Color(club.colores[1])
 for(let k=0;k<orig.length;k+=3){
 const [r,u,b]=[orig[k],orig[k+1],orig[k+2]]
 if(r<.003&&u>.23&&u<.26&&b>.24&&b<.27)base.toArray(attr.array,k)
 if(r<.008&&u>.07&&u<.09&&b>.08&&b<.11)trim.toArray(attr.array,k)
 }
 attr.needsUpdate=true;render()
}
}
import {clubes,screen} from './identidad.js'
const listo=startRoom(),fondos=new Map()
let ultimo
export async function ambientar(id){
 const i=clubes.findIndex(c=>c.id===id)
 if(ultimo===i)return
 const pintar=await listo
 if(!fondos.has(i)){
 const mapa=i<0?tex(256,144,(c,w,h)=>{c.fillStyle='#114452';c.fillRect(0,0,w,h);c.fillStyle='#abf5de';c.textAlign='center';c.font='bold 20px sans-serif';c.fillText('UNA VIDA DE MESA',128,78)}):await new T.TextureLoader().loadAsync('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(screen(i)))
 mapa.colorSpace=T.SRGBColorSpace;mapa.anisotropy=4;fondos.set(i,mapa)
 }
 pintar(clubes[i]||{colores:['#008993','#005359']},fondos.get(i))
 ultimo=i
}
