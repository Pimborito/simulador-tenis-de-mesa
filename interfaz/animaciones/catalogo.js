// La fase distingue opciones con la misma clave. null reserva una opción sin contrato.
export const catalogo = Object.freeze([
  { fase: 'saque', golpe: 'cortoAbajo', nombre: 'Corto cortado', familia: 'Saque' },
  { fase: 'saque', golpe: 'cortoSinEfecto', nombre: 'Corto sin efecto', familia: 'Saque' },
  { fase: 'saque', golpe: 'largoRapido', nombre: 'Largo rápido', familia: 'Saque' },
  { fase: 'saque', golpe: 'lateral', nombre: 'Lateral', familia: 'Saque' },
  { fase: 'saque', golpe: null, nombre: 'Péndulo corto lateral cortado', familia: 'Saque' },
  { fase: 'saque', golpe: null, nombre: 'Péndulo inverso', familia: 'Saque' },
  { fase: 'saque', golpe: null, nombre: 'Tomahawk lateral topeado', familia: 'Saque' },
  { fase: 'saque', golpe: null, nombre: 'Largo cortado', familia: 'Saque' },
  { fase: 'recepcion', golpe: 'tocarCorto', nombre: 'Tocar corto', familia: 'Toque y empuje' },
  { fase: 'recepcion', golpe: 'flip', nombre: 'Flip', familia: 'Flip y banana' },
  { fase: 'recepcion', golpe: null, nombre: 'Banana', familia: 'Flip y banana' },
  { fase: 'recepcion', golpe: 'empujarLargo', nombre: 'Empujar largo', familia: 'Toque y empuje' },
  { fase: 'recepcion', golpe: null, nombre: 'Corte pesado', familia: 'Corte' },
  { fase: 'recepcion', golpe: null, nombre: 'Bloqueo de recepción', familia: 'Bloqueo' },
  { fase: 'recepcion', golpe: 'top', nombre: 'Top', familia: 'Top' },
  { fase: 'recepcion', golpe: null, nombre: 'Contraataque', familia: 'Plano y remate' },
  { fase: 'tercera', golpe: 'atacarFuerte', nombre: 'Atacar fuerte', familia: 'Plano y remate' },
  { fase: 'tercera', golpe: null, nombre: 'Salida con efecto', familia: 'Top' },
  { fase: 'tercera', golpe: 'topSeguro', nombre: 'Top seguro', familia: 'Top' },
  { fase: 'tercera', golpe: 'colocar', nombre: 'Colocar', familia: 'Bloqueo' },
  { fase: 'tercera', golpe: null, nombre: 'Toque corto', familia: 'Toque y empuje' },
  { fase: 'peloteo', golpe: 'ataque', nombre: 'Plano fuerte', familia: 'Plano y remate' },
  { fase: 'peloteo', golpe: 'top', nombre: 'Top', familia: 'Top' },
  { fase: 'peloteo', golpe: 'bloqueo', nombre: 'Bloqueo', familia: 'Bloqueo' },
  { fase: 'peloteo', golpe: 'corte', nombre: 'Corte', familia: 'Corte' },
  { fase: 'peloteo', golpe: null, nombre: 'Contraataque', familia: 'Plano y remate' },
  { fase: 'peloteo', golpe: null, nombre: 'Bloqueo activo', familia: 'Bloqueo' },
  { fase: 'peloteo', golpe: null, nombre: 'Corte agresivo', familia: 'Corte' },
  { fase: 'peloteo', golpe: null, nombre: 'Globo defensivo', familia: 'Globo' },
  { fase: 'peloteo', golpe: null, nombre: 'Remate', familia: 'Plano y remate' },
  { fase: 'peloteo', golpe: null, nombre: 'Top de potencia desde lejos', familia: 'Top' },
  { fase: 'peloteo', golpe: null, nombre: 'Toque corto', familia: 'Toque y empuje' },
].map(Object.freeze))

export const bases = Object.freeze([
  Object.freeze({ fase:'peloteo', golpe:'top', lado:'derecha', contacto:860, duracion:1800 }),
  Object.freeze({ fase:'peloteo', golpe:'bloqueo', lado:'reves', contacto:920, duracion:1120 }),
  Object.freeze({ fase:'peloteo', golpe:'top', lado:'reves', contacto:400, duracion:840 }),
  Object.freeze({ fase:'peloteo', golpe:'bloqueo', lado:'derecha', contacto:810, duracion:1800 })
])

// lado es la cara elegida por quien ejecuta, nunca la zona de destino.
// Las muestras están en milisegundos. El llamador controla la repetición.
export function resolver({fase, golpe, lado} = {}) {
  if (!golpe) return null
  return bases.find(b => b.fase===fase && b.golpe===golpe && b.lado===lado) ?? null
}

// Inyectar Three.js (probado con r180). No necesita DOM ni una partida.
export function crearBiblioteca(T) {
  const v=(...a)=>new T.Vector3(...a), q=()=>new T.Quaternion(), X=v(1,0,0),Z=v(0,0,1), r=Math.PI/180
  const rot=(ax,d)=>q().setFromAxisAngle(ax,r*d), yaw=d=>rot(Z,d), pitch=d=>rot(X,d)
  const plus=(p,a)=>p.clone().add(a),sub=(p,a)=>p.clone().sub(a), turn=(p,a)=>p.clone().applyQuaternion(a)
  const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const P=v(0,0,.892), chest0=pitch(32),neck0=plus(P,turn(v(0,0,.922),chest0))
  const palm=v(-.304,-.957,1.296), wrist=v(-.40831,-.81882,1.28286)
  const restHandle=q().setFromRotationMatrix(new T.Matrix4().makeBasis(v(.567,-.706,-.426),v(.816,.553,.17),v(.115,-.444,.889))).normalize()
  const gripCenter=sub(palm,wrist).applyQuaternion(restHandle.clone().invert())
  const S=[-1,1].map(s=>plus(P,turn(v(.295*s,0,.701),chest0)))
  const E=[v(-.541,-.481,1.112),v(.469,-.652,1.115)],W=[wrist,v(.36,-1.099,1.247)]
  const H=[-1,1].map(s=>v(s*.169,.008,.892)), K=[-1,1].map(s=>v(s*.419,-.324-s*.147,.538)), A=[-1,1].map(s=>v(s*.528,-s*.25,.222))
  // curvas Hermite con tangentes limitadas para evitar sobrepasar los extremos
  function curve(keys,t){
   let j=1;while(j<keys.length-1&&keys[j][0]<t)j++
   const a=keys[j-1],b=keys[j],dt=b[0]-a[0],u=T.MathUtils.clamp((t-a[0])/dt,0,1)
   return a.slice(1).map((_,k)=>{
    const i=k+1
    function slope(n){
     if(!n||n===keys.length-1)return 0
     const p=keys[n-1],c=keys[n],f=keys[n+1]
     const l=(c[i]-p[i])/(c[0]-p[0]),h=(f[i]-c[i])/(f[0]-c[0])
     return l*h<=0?0:2*l*h/(l+h)
    }
    return a[i]+(b[i]-a[i])*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*slope(j-1)-u*slope(j))
   })
  }
  const duration=1.8,impact=.86
  // desplazamiento, altura de pelvis, giro pelvis, giro hombros, inclinación y balance lateral
  const body=[
   [0,0,0,.892,-5,-3,32,0],[.14,0,0,.903,-4,-2,30,0],
   [.42,-.094,.032,.835,-17,-23,35,-4],[.598,-.194,.064,.782,-31,-46,38,-8],
   [.69,-.164,.058,.779,-20,-51,38,-8],[.78,-.063,.004,.821,0,-38,36,-5],
   [.86,.028,-.047,.886,12,-4,31,-1],[.94,.109,-.09,.92,22,26,28,3],
   [1.04,.143,-.089,.927,22,36,27,4],[1.16,.118,-.06,.905,15,28,29,3],
   [1.37,.018,-.017,.86,-2,2,34,1],[1.68,0,0,.898,-5,-3,31,0],[1.8,0,0,.892,-5,-3,32,0]]
  // direcciones de húmero y antebrazo en coordenadas del salón, azimut, elevación y cierre de la paleta
  const arm=[
   [0,-.245,-.11,-.375, .132,-.338,.17, -18,52,0],
   [.16,-.247,-.125,-.37, .13,-.35,.165,-19,51,0],
   [.38,-.31,.028,-.32, -.115,-.37,.033,-53,24,8],
   [.56,-.29,.124,-.33, -.33,-.13,-.115,-85,1,19],
   [.665,-.26,.18,-.34, -.34,.065,-.121,-101,-6,25],
   [.727,-.27,.165,-.35, -.36,.088,-.116,-106,-7,27],
   [.793,-.30,.008,-.335, -.37,-.044,-.08,-102,-5,27],
   [.86,-.25,-.268,-.266, -.188,-.338,.112,-69,7,22],
   [.928,-.135,-.44,.018, .099,-.288,.25,-33,28,36],
   [1.017,-.071,-.44,.162, .196,-.146,.306,29,47,60],
   [1.076,-.065,-.429,.192,.219,-.11,.317,48,44,72],
   [1.19,-.064,-.402,.105,.194,-.199,.283,35,46,59],
   [1.39,-.16,-.25,-.29,.104,-.328,.18,-21,48,4],
   [1.665,-.244,-.108,-.37,.13,-.341,.175,-18,52,0],
   [1.8,-.245,-.11,-.375,.132,-.338,.17,-18,52,0]]
  const free=[
   [0,.174,-.28,-.37,-.109,-.447,.132],
   [.24,.17,-.26,-.37,-.114,-.447,.12],
   [.62,.08,-.348,-.29,-.329,-.249,.207],
   [.76,.106,-.305,-.33,-.306,-.29,.193],
   [.88,.265,-.135,-.36,-.19,-.315,.264],
   [1.04,.31,.045,-.34,-.12,-.314,.315],
   [1.21,.29,.032,-.36,-.103,-.324,.295],
   [1.55,.178,-.271,-.37,-.102,-.447,.14],
   [1.8,.174,-.28,-.37,-.109,-.447,.132]]
  function paddle(az,up,closed){
   const z=v(Math.sin(az*r)*Math.cos(up*r),-Math.cos(az*r)*Math.cos(up*r),Math.sin(up*r))
   const y=v(Math.cos(az*r),Math.sin(az*r),0).applyAxisAngle(z,-closed*r)
   const x=y.clone().cross(z)
   return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  }
  const segment=(a,b,c,d)=>q().setFromUnitVectors(sub(b,a).normalize(),sub(d,c).normalize())
  function ik(h,k,a,h1,side,shift,bend){
   const len=h.distanceTo(k),l2=k.distanceTo(a),axis=sub(h1,a),d=axis.length()
   axis.normalize()
   const along=(l2*l2-len*len+d*d)/(2*d),depth=Math.sqrt(Math.max(.001,l2*l2-along*along))
   const pole=sub(k,a).add(v(shift*.45+bend*.002,-.06,0)).projectOnPlane(axis).normalize()
   return plus(a,axis.multiplyScalar(along)).addScaledVector(pole,depth)
  }
  // El jugador diestro recibe de revés. Hombro derecho hacia delante,
  // antebrazo recogido, el codo se mantiene cerca de la altura de la mano.
  const torsoB=[
   [0,0,.025,.895,3,5,28,0],[.34,0,0,.91,1,6,28,0],[.54,.037,.01,.857,6,9,31,0],
   [.78,.081,.04,.816,10,15,31,2],[.92,.052,-.023,.848,7,9,30,1],
   [1.015,.01,-.047,.871,4,3,29,0],[1.12,0,.025,.895,3,5,28,0]]
  const brazoB=[
   [0,-.065,-.36,-.31,.305,-.258,.077,49,29,-7],
   [.36,-.072,-.318,-.34,.216,-.32,.055,38,38,-5],
   [.585,-.099,-.393,-.19,.337,-.22,.01,67,16,-14],
   [.77,-.117,-.423,-.126,.39,-.10,-.046,94,9,-20],
   [.846,-.126,-.419,-.111,.387,-.10,-.05,93,9,-20],
   [.92,-.114,-.429,-.089,.338,-.217,-.027,80,13,-18],
   [.989,-.09,-.437,-.07,.273,-.303,.015,65,19,-15],
   [1.045,-.066,-.429,-.128,.283,-.302,.051,59,23,-12],
   [1.12,-.065,-.36,-.31,.305,-.258,.077,49,29,-7]]
  const libreB=[
   [0,.22,-.232,-.37,.06,-.429,.099],[.40,.22,-.265,-.32,.01,-.408,.08],
   [.795,.274,-.136,-.34,.084,-.401,.027],[.93,.273,-.199,-.31,.064,-.432,.026],
   [1.12,.22,-.232,-.37,.06,-.429,.099]]
  const mirarB=[[0,5,1],[.4,4,2],[.66,8,7],[.912,16,11],[1.04,9,5],[1.12,5,1]]
  
  // Revés compacto contra topspin. El codo prepara por delante de la mano.
  const cuerpoR=[
   [0,0,.025,.895,3,5,28,0],[.15,.026,.026,.874,5,9,30,1],
   [.295,.073,.036,.79,11,21,36,4],[.342,.058,.008,.788,10,18,36,3],
   [.40,.004,-.062,.833,4,6,32,0],[.485,-.052,-.078,.899,-2,-6,28,-1],
   [.59,-.042,-.045,.913,-2,-6,26,0],[.74,-.007,.019,.898,2,3,28,0],[.84,0,.025,.895,3,5,28,0]]
  const manoR=[
   [0,-.065,-.36,-.31,.305,-.258,.077,49,29,-7],
   [.12,-.083,-.348,-.295,.33,-.21,.018,69,14,-17],
   [.235,-.143,-.39,-.158,.347,-.102,-.17,98,-10,-38],
   [.308,-.226,-.398,-.039,.295,-.055,-.258,115,-15,-52],
   [.344,-.215,-.407,-.042,.31,-.104,-.22,112,-10,-51],
   [.375,-.165,-.43,-.062,.292,-.265,-.105,94,0,-42],
   [.40,-.135,-.44,-.055,.159,-.365,.004,72,14,-30],
   [.438,-.142,-.454,-.028,-.033,-.392,.098,48,31,-18],
   [.48,-.168,-.448,-.01,-.122,-.381,.141,35,44,-11],
   [.525,-.154,-.436,-.035,-.106,-.38,.147,31,48,-8],
   [.615,-.117,-.427,-.114,.055,-.362,.132,39,40,-12],
   [.745,-.08,-.383,-.255,.267,-.287,.07,54,22,-14],
   [.84,-.065,-.36,-.31,.305,-.258,.077,49,29,-7]]
  const apoyoR=[[0,.22,-.232,-.37,.06,-.429,.099],[.29,.189,-.297,-.302,-.042,-.382,.172],
   [.44,.27,-.187,-.316,.071,-.393,.138],[.595,.247,-.189,-.324,.08,-.4,.101],[.84,.22,-.232,-.37,.06,-.429,.099]]
  const miradaR=[[0,5,1],[.29,10,9],[.37,9,11],[.49,2,3],[.6,1,1],[.84,5,1]]
  const torsoD=[body[0],[.2,-.025,-.012,.885,-7,-6,34,-1],
    [.47,-.094,-.015,.856,-15,-17,38,-3],[.65,-.167,.004,.836,-21,-28,39,-5],
    [.735,-.167,-.01,.828,-15,-27,40,-5],[.81,-.128,-.062,.833,-4,-13,40,-3],
    [.93,-.062,-.079,.848,7,10,40,1],[1.025,-.047,-.074,.853,9,16,40,2],
    [1.15,-.034,-.054,.863,6,10,37,1],[1.44,-.013,-.021,.88,-3,-2,34,0],body.at(-1)]
  const manoD=[arm[0],[.21,-.215,-.149,-.379,.086,-.362,.153,-21,44,6],
    [.46,-.115,-.163,-.404,-.032,-.38,.134,-48,23,17],
    [.64,-.079,-.099,-.434,-.153,-.344,.126,-74,6,23],
    [.73,-.085,-.095,-.434,-.179,-.342,.119,-82,3,26],
    [.81,-.104,-.193,-.386,-.169,-.362,.103,-84,7,29],
    [.91,-.161,-.231,-.339,.018,-.344,.191,-67,24,31],
    [.995,-.166,-.232,-.342,.108,-.293,.245,-53,40,31],
    [1.1,-.158,-.217,-.354,.121,-.292,.238,-49,42,26],
    [1.27,-.121,-.215,-.372,.057,-.346,.17,-39,38,13],
    [1.52,-.234,-.129,-.374,.123,-.338,.171,-19,51,1],arm.at(-1)]
  const libreD=[free[0],[.38,.143,-.259,-.363,-.169,-.369,.191],
    [.695,.086,-.296,-.331,-.296,-.253,.225],[.81,.145,-.248,-.354,-.224,-.312,.233],
    [.985,.276,-.109,-.35,-.098,-.326,.238],[1.2,.235,-.171,-.34,-.083,-.367,.188],
    [1.54,.175,-.276,-.369,-.105,-.437,.14],free.at(-1)]
  const ojosD=[[0,-6,1],[.41,-13,5],[.69,-22,10],[.81,-20,12],[.99,-6,4],[1.22,-3,1],[1.8,-6,1]]
  function pose(t,bloqueo=false,enlace=null,reves=false,driveB=false){
   function sample(a,b){
    if(driveB)return curve(b===torsoB?torsoD:b===brazoB?manoD:b===libreB?libreD:ojosD,t)
    if(reves)return curve(b===torsoB?cuerpoR:b===brazoB?manoR:b===libreB?apoyoR:miradaR,t)
    if(enlace===null)return curve(bloqueo?b:a,t)
    const start=curve(a,0),end=curve(b,0)
    return start.map((x,i)=>x+(end[i]-x)*enlace)
   }
   const [px,py,pz,hips,tw,lean,side]=sample(body,torsoB)
   const pelvis=v(px,py,pz),hip=yaw(hips),torso=yaw(tw*.64).multiply(rot(v(0,1,0),side*.20)).multiply(pitch(lean)).multiply(yaw(tw*.36))
   const delta=torso.clone().multiply(chest0.clone().invert())
   const newNeck=plus(pelvis,turn(v(0,0,.922),torso))
   const [look,down]=sample([[0,-6,1],[.46,-18,5],[.715,-25,11],[.86,-21,10],[1.02,-6,2],[1.23,1,0],[1.8,-6,1]],mirarB)
   const face=yaw(look-9).multiply(pitch(down))
   const M=[],Q=[]
   function bone(idx,origin,target,rotation){
    M[idx]=sub(target,turn(origin,rotation));Q[idx]=rotation
   }
   bone(0,v(),v(),q());bone(1,P,pelvis,hip);bone(2,P,pelvis,delta);bone(3,neck0,newNeck,face)
   const toe=v(-.528-.27*Math.sin(.44),.25-.27*Math.cos(.44),.013)
   const [push]=curve([[0,0],[.719,0],[.86,4],[1.023,12],[1.15,10],[1.47,0],[1.8,0]],t)
   const foot=yaw(-.44/r).multiply(pitch(bloqueo||reves?0:push)).multiply(yaw(.44/r))
   bone(14,toe,toe,foot)
   const joints=[],dir=sample(arm,brazoB),off=sample(free,libreB)
   const grip=paddle(...dir.slice(6)),qHand=grip.clone().multiply(restHandle.clone().invert())
   for(let i=0;i<2;i++){
    const ankle=i?A[i]:plus(M[14],turn(A[0],foot))
    const h=plus(pelvis,turn(sub(H[i],P),hip)),k=ik(H[i],K[i],ankle,h,i,px,hips)
    bone(4+2*i,A[i],ankle,segment(A[i],K[i],ankle,k));bone(5+2*i,H[i],h,segment(H[i],K[i],h,k))
    const a=i?off:dir
    const sh=plus(pelvis,turn(sub(S[i],P),delta))
    const el=plus(sh,v(...a.slice(0,3)).setLength(E[i].distanceTo(S[i])))
    const wr=plus(el,v(...a.slice(3,6)).setLength(W[i].distanceTo(E[i])))
    const upper=segment(S[i],E[i],sh,el),lower=segment(E[i],W[i],el,wr)
    bone(8+i*3,S[i],sh,upper);bone(9+i*3,E[i],el,lower);bone(10+i*3,W[i],wr,i?lower:qHand)
    if(!i){
     const handOrigin=turn(sub(palm,wrist),qHand)
     const desired=turn(v(.081,.014,.052),grip).addScaledVector(sub(wr,el).normalize(),.031)
     M[10].add(sub(desired,handOrigin))
    }
    joints.push({h,k,sh,el,wr})
   }
   const center=plus(plus(M[10],turn(palm,qHand)),turn(v(0,0,.305),grip))
   return {Q,M,joints,center,normal:turn(v(0,1,0),grip),head:plus(newNeck,turn(v(0,-.069,.394),face)),pelvis}
  }
  // pesos por zona anatómica en la malla original
  function skin(i,p){
   const rigid=b=>[b,b,0]
   if(i>=58)return rigid(3)
   if(i<30){
    const s=i<15?0:1,foot=s?0:14,idx=i%15,n=4+s*2
    if(idx===0){
     const mid=K[s].clone().lerp(H[s],.47)
     const axis=sub(H[s],K[s]);const fact=smooth(sub(p,K[s]).dot(axis)/axis.lengthSq(),.31,.52)
     p.lerp(mid,fact*.97)
     if(p.z<.35)return [foot,n,smooth(p.z,.205,.342)]
     return [n,n+1,smooth(p.z,.446,.632)]
    }
    if(idx<4)return [foot,n,smooth(p.z,.199,.36)]
    if(idx===14)p.x*=.955; if(idx>=13)return [n+1,1,smooth(p.z,.694,.928)]
    return rigid(foot)
   }
   if(i===30)return [p.x<0?5:7,1,Math.max(smooth(p.z,.696,.918),1-smooth(Math.abs(p.x),.025,.185))]
   if(i<=42)return rigid(2)
   if(i<=44)return rigid(8)
   if(i<=51)return rigid(10)
   if(i===52||i===53)return rigid(11)
   if(i===54){
    const a=i===51?0:1,b=8+a*3
    const upper=sub(E[a],S[a]).normalize(), lower=sub(W[a],E[a]).normalize()
    const plane=upper.clone().add(lower).normalize()
    const s=sub(p,E[a]).dot(plane),u=sub(p,W[a]).dot(lower)
    return [b,b+1,smooth(s,-.10,.10)]
   }
   const h=turn(sub(p,P),chest0.clone().invert())
   if(h.z<.505)return [1,2,smooth(h.z,.042,.495)]
   const a=p.x<0?0:1
   const axis=sub(E[a],S[a]).normalize(),d=sub(p,S[a]).dot(axis)
   const sleeve=smooth(Math.abs(p.x),.22,.39)*smooth(d,-.061,.19)
   return [2,8+3*a,sleeve]
  }

  function muestra(solicitud, ms) {
    const base = resolver(solicitud)
    if (!base) return null
    if (!Number.isFinite(ms)) throw new TypeError('Tiempo inválido')
    const t = Math.max(0, Math.min(ms, base.duracion))
    return pose(t / 1000, base.golpe === 'bloqueo', null, base.golpe==='top' && base.lado==='reves',base===bases[3])
  }
  return {muestra, skin}
}
