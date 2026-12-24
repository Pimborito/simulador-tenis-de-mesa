# Los peinados. Los seis que ya existían salen de las mallas originales; los nuevos se peinan con mechones finos sobre la cabeza.
from mathutils import noise as ruido
def malla(f,cual):
    g,it=json.load(open(C+f+'.json')); L=Euler((rad(32),0,0)).to_matrix(); R0=Matrix.Rotation(rad(58),4,'Z')
    H0=R0@(Matrix.Translation(V((0,0,.892))+L@V((0,0,.922))+V((0,-.069,.394)))@Euler((.078,.013,rad(9))).to_matrix().to_4x4()); inv=H0.inverted()
    for j,(k,c,m,t) in enumerate(it):
        if f=='pelo':
            q=round(m[3]/3.5)
            if q!=cual: continue
            m=m[:]; m[3]-=3.5*q
        elif j<75: continue
        v,fa=g[k]; M=Matrix([m[i:i+4] for i in(0,4,8,12)]); bm=bmesh.new(); vs=[bm.verts.new(V(v[i:i+3])*.0001) for i in range(0,len(v),6)]
        for i in range(0,len(fa),3):
            try: bm.faces.new([vs[x] for x in fa[i:i+3]])
            except ValueError: pass
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002); d=b.data.meshes.new('Pelo'); bm.to_mesh(d); bm.free(); d.materials.append(mat(c)); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
        if repeinar(v,fa,inv@M,c,t): continue
        if t.startswith('Vincha'):
            MM=inv@M; I=MM.inverted()
            for w in d.vertices: q=MM@w.co; k=min(1,max(0,(q.y+.12)/.22)); f=V((q.x,q.y,0)).normalized(); w.co=I@(q+f*.052*k*k*(3-2*k))
        o=obj('Accesorio' if c in('ffedce','ed9853','ed5360') or cual==4 else 'Pelo',d,(0,0,0)); o.matrix_local=inv@M; smooth(o,1)
az=random.Random(5); u=az.uniform
CENTRO=V((0,.03,.06))
def dir_(a,e): a,e=rad(a),rad(e); return V((cos(e)*sin(a),-cos(e)*cos(a),sin(e)))
def en(d,alto=0): return CENTRO+V((d.x*(.492+alto),d.y*(.462+alto),d.z*(.492+alto)))
def curva(P,n):
    P=[V(p) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; o=[]
    for i in range(n):
        t=i/(n-1)*(len(P)-1); k=min(int(t),len(P)-2); t-=k; a,b_,c,d=Q[k:k+4]
        o.append(.5*((2*b_)+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3))
    return o
def mechon(P,ancho,grueso,tono=None,punta=.06,raiz=.55,n=16,surcos=5,hondo=.08,fuera=None,nace=0):
    """Un mechón que sigue la curva P, chato contra la cabeza, con surcos a lo largo y la punta afinada."""
    P=curva(P,n); F=[]; fase=u(0,6.3); m=30
    for i,p in enumerate(P):
        t=i/(n-1); tg=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); f=(V(fuera) if fuera else (p-CENTRO)); f=(f-tg*f.dot(tg)).normalized(); l=tg.cross(f)
        k=min(1,raiz+(1-raiz)*min(1,t/.28))*max(punta,min(1,((1-t)/.42))**.62); w=ancho*k; g=grueso*(.35+.65*k)*min(1,.5+k)*(min(1,.12+t/nace) if nace else 1)
        F.append([p+f*g*cos(a)*(1+hondo*2.2*cos(surcos*2*a+fase))+l*w*sin(a)*(1+hondo*.3*cos(surcos*2*a+fase)) for a in(2*pi*j/m for j in range(m))])
    o=rings('Pelo',F,'%06x'%(0x6a3420),1); o['tono']=u(.72,1.28) if tono is None else tono; return o
def arco(a0,e0,a1,e1,alto=.05,base=.015,n=6,torcer=0,desde=None,cae=False):
    p,q=dir_(a0,e0),dir_(a1,e1); w=math.acos(max(-1,min(1,p.dot(q)))); o=[]
    for i in range(n):
        t=i/(n-1); d=(p*sin((1-t)*w)+q*sin(t*w))/sin(w) if w>.01 else p; d=(d+dir_(a1+90,0)*torcer*sin(pi*t)).normalized(); o.append(en(d,(base+((desde-base)*(1-t)**1.5 if desde else 0))+(alto*sin(pi/2*min(1,t*1.7)) if cae else alto*sin(pi*min(1,t*1.08))**.8 if t<.93 else 0)))
    return o
def casquete(linea,degrade=None,alto=.012,copa=.012):
    """La base pegada a la cabeza, pintada: del pelo a la piel siguiendo la línea del nacimiento."""
    Z=[(-.33,.335,.306,-.055),(-.2,.430,.380,-.030),(-.112,.452,.402,-.018),(.061,.474,.420,.008),(.187,.470,.405,.02),(.308,.424,.392,.03),(.42,.333,.322,.036),(.492,.19,.2,.035),(.507,.05,.07,.035)]
    PP=np.array([tuple(q) for q in curva([(q[0],q[1],q[2]) for q in Z],160)]); PO=np.array([q.x for q in curva([(q[3],0,0) for q in Z],160)]); PP=np.c_[PP,PO]; ZZ=PP[:,0]; zz=np.r_[np.linspace(-.33,.44,56),.44+.067*np.sin(np.linspace(.1,pi/2,14))]; R=[]; n=120
    for z in zz:
        x,y,o=[float(np.interp(z,ZZ,PP[:,i])) for i in(1,2,3)]
        R.append([V(((x+alto)*sp(cos(2*pi*j/n),.88),o+(y+alto)*sp(sin(2*pi*j/n),.88),z+copa*max(0,(z-.3)/.2))) for j in range(n)])
    o=None
    if o is None: mats['casq']=mats.get('casq') or material_casquete(); o=rings('Casquete',R,'casq',0)
    d=o.data; at=d.color_attributes.new('pinta','FLOAT_COLOR','POINT')
    for i,v in enumerate(d.vertices):
        p=v.co; a=math.degrees(math.atan2(p.x,-p.y)); k=linea(abs(a),p.z); f=1 if degrade is None else degrade(abs(a),p.z); at.data[i].color=(max(0,min(1,k)),max(0,min(1,f)),0,1)
    for v in d.vertices: # fuera de la línea del pelo se mete adentro de la cabeza: no queda escalón
        k=linea(abs(math.degrees(math.atan2(v.co.x,-v.co.y))),v.co.z); h=min(1,max(0,(-.1-k)/3)); h=h*h*(3-2*h); v.co=CENTRO+(v.co-CENTRO)*(1-.12*h)
    return o
def material_casquete():
    m=b.data.materials.new('casq'); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; bs=N['Principled BSDF']; at=N.new('ShaderNodeAttribute'); at.attribute_name='pinta'; se=N.new('ShaderNodeSeparateColor'); L.new(at.outputs['Color'],se.inputs[0])
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=95; no.inputs['Detail'].default_value=3
    def op(o,a,b_,c=None):
        q=N.new('ShaderNodeMath'); q.operation=o
        for i,x in enumerate((a,b_,c)):
            if x is None: continue
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: L.new(x,q.inputs[i])
        return q.outputs[0]
    borde=op('SMOOTH_MIN',1,op('MULTIPLY',op('MAXIMUM',op('ADD',op('MULTIPLY',se.outputs[0],1.7),op('MULTIPLY',op('SUBTRACT',no.outputs[0],.85),.9)),0),1.6),.1); fac=op('MULTIPLY',borde,se.outputs[1])
    tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); L.new(fac,mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(bs.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs[0]); bs.inputs['Roughness'].default_value=.62
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.006; n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=150; L.new(n2.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],bs.inputs['Normal']); return m
def linea_de(a,frente=.245,sien=.215,oreja=-.10): return float(np.interp(a,[0,30,44,56,70,82,100,125,180],[frente,frente-.006,sien+.03,.10,.045,oreja,oreja+.05,-.20,-.27]))
def nacimiento(a,z,frente=.245,sien=.215,oreja=-.10):
    h=linea_de(a,frente,sien,oreja); return .5+(z-h)/.05
def hebra(P,W,G,tono,surcos=5,hondo=.08,n=26,fase=0):
    Q=curva([V(p) for p in P],n); R=curva([(w,g,0) for w,g in zip(W,G)],n); F=[]; m=30
    for i,p in enumerate(Q):
        tg=(Q[min(i+1,n-1)]-Q[max(i-1,0)]).normalized(); f=p-CENTRO; f=(f-tg*f.dot(tg)).normalized(); l=tg.cross(f); w,g=max(.003,R[i].x),max(.003,R[i].y)
        F.append([p+f*g*cos(a)*(1+hondo*2.2*cos(surcos*2*a+fase))+l*w*sin(a)*(1+hondo*.3*cos(surcos*2*a+fase)) for a in(2*pi*q/m for q in range(m))])
    o=rings('Pelo',F,'6a3420',1); o['tono']=tono
def repeinado(P,W,G,tono):
    """Un mechón original, con su mismo recorrido y grosor, abierto en hebras."""
    P=[V(p) for p in P]; hebra(P,[w*.93 for w in W],[g*.86 for g in G],tono*.92,6,.07,fase=u(0,6)); k=len(P)
    for q in(-.62,-.22,.2,.6):
        q+=u(-.07,.07); A=[]; WW=[]; GG=[]
        for i,p in enumerate(P):
            t=i/(k-1); tg=(P[min(i+1,k-1)]-P[max(i-1,0)]).normalized(); f=p-CENTRO; f=(f-tg*f.dot(tg)).normalized(); l=tg.cross(f); A.append(p+l*W[i]*q+f*G[i]*(1-q*q)**.5*.62); e=min(1,.35+t*3)*(1-.25*t); WW.append(W[i]*.36*e); GG.append(G[i]*.46*e)
        A[-1]+=(A[-1]-A[-2])*u(-.12,.08)+V((u(-1,1),u(-1,1),u(-1,1)))*.006; WW[-1]=GG[-1]=.004; hebra(A,WW,GG,tono*u(.88,1.2),3,.09,24,u(0,6))
def tono_de(c): return .85+.35*((lum(col(c[:6]))*40)%1)
def rizo_de(c,R): 
    for k in range(2): rulito(c+V((u(-1,1),u(-1,1),u(-1,1)))*R*.28,(c-CENTRO)+V((0,0,.1)),R*.70,R*.33)
def rodete(c,R):
    for i in range(16):
        a0=i*360/16+u(-4,4); P=[]
        for q in range(8):
            t=q/7; a,e=rad(a0+t*150),rad(84-t*150); P.append(c+V((cos(e)*sin(a),-cos(e)*cos(a),sin(e)))*R*(.95+.05*(i%2)))
        global CENTRO
        C0=CENTRO; CENTRO=c; hebra(P,[R*x for x in(.05,.14,.21,.25,.25,.22,.16,.06)],[R*.13]*8,u(.8,1.25),4,.09,22,u(0,6)); CENTRO=C0
def repeinar(v,fa,M,c,t):
    N_=t.split('.')[0]
    if N_ not in('Base de pelo','Mechon','Rulo','Detalle') or c=='ed9853' or c=='ed5360': return False
    pts=[M@(V(v[i:i+3])*.0001) for i in range(0,len(v),6)]
    if N_=='Base de pelo': base_peinada(pts,fa); return True
    if N_ in('Rulo','Detalle'):
        k=sum(pts,V((0,0,0)))/len(pts); R=sum((p-k).length for p in pts)/len(pts); (rizo_de if N_=='Rulo' else rodete)(k,R); return True
    key={}; idx=[]; U=[]
    for p in pts:
        q=tuple(round(x,4) for x in p)
        if q not in key: key[q]=len(U); U.append(p)
        idx.append(key[q])
    ad=[set() for _ in U]
    for i in range(0,len(fa),3):
        a=[idx[x] for x in fa[i:i+3]]
        for x in a: ad[x].update(y for y in a if y!=x)
    def capas(o):
        d={o:0}; f=[o]
        while f:
            g=[]
            for x in f:
                for y in ad[x]:
                    if y not in d: d[y]=d[x]+1; g.append(y)
            f=g
        L=[[] for _ in range(max(d.values())+1)]
        for x,k in d.items(): L[k].append(x)
        return L
    L=min((capas(o) for o in sorted(range(len(U)),key=lambda x:-len(ad[x]))[:6]),key=lambda L:max(map(len,L))-len(L)*.01)
    K=[sum((U[x] for x in l),V((0,0,0)))/len(l) for l in L]
    P=[];W=[];G=[]
    for i,l in enumerate(L):
        tg=(K[min(i+1,len(K)-1)]-K[max(i-1,0)]).normalized(); f=K[i]-CENTRO; f=(f-tg*f.dot(tg)).normalized(); s_=tg.cross(f); P.append(K[i]); W.append(max(abs((U[x]-K[i]).dot(s_)) for x in l)); G.append(max(abs((U[x]-K[i]).dot(f)) for x in l))
    if W[0]<W[-1] and W[1]<W[-2]: P,W,G=P[::-1],W[::-1],G[::-1]
    q=list(range(0,len(P),2)); q=q if q[-1]==len(P)-1 else q+[len(P)-1]; repeinado([P[x] for x in q],[W[x] for x in q],[G[x] for x in q],tono_de(c)); return True
def base_peinada(pts,fa):
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in pts]
    for i in range(0,len(fa),3):
        try: bm.faces.new([vs[x] for x in fa[i:i+3]])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=3,use_grid_fill=True,smooth=.6); bm.normal_update()
    for w in bm.verts:
        a=math.atan2(w.co.x,-w.co.y+.08); z=w.co.z; e=min(1,max(0,(.56-z)/.12)); w.co+=w.normal*.0055*e*(cos(44*a+3*sin(5*a)+2.5*z)+.5*cos(71*a-2*z))
    d=b.data.meshes.new('Base de pelo'); bm.to_mesh(d); bm.free(); d.materials.append(mat('48201b')); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); o=obj('Base de pelo',d,(0,0,0)); o['tono']=.8
def puntas():
    L=[]; ant=globals()['sweep'],globals()['lathe']; B=[]
    globals()['sweep']=lambda n,p,ra,c,*k,**q:L.append((p,[x[1] for x in ra],[x[0] for x in ra],c)); globals()['lathe']=lambda n,q,*k,**kk:B.append((n,q))
    try: exec(ORIG,globals()); mechones_de_puntas()
    finally: globals()['sweep'],globals()['lathe']=ant
    o=lathe('Base de pelo',B[0][1],'48201b',.88,2,24); finish(o); P=[v.co.copy() for v in o.data.vertices]; F=[]
    for f in o.data.polygons: q=list(f.vertices); F+=[x for k in range(1,len(q)-1) for x in(q[0],q[k],q[k+1])]
    b.data.objects.remove(o,do_unlink=True); base_peinada(P,F)
    for p,w,g,c in L: repeinado(p,w,g,tono_de(c))
_r=open(C+'rolo.py').read(); _i=_r.index(" # Volúmenes del pelo"); ORIG='def mechones_de_puntas():\n'+_r[_i:_r.index("def shoe(s):")]
def nuca(base=.016,a0=112,filas=2,ancho=.085):
    for capa in range(filas):
        N=11
        for i in range(N):
            a=a0+(360-2*a0)*(i+.5*(capa%2))/(N-.5); e=np.interp(min(a,360-a),[95,125,180],[-12,-29,-36]); mechon(arco(a*.35+180*.65+u(-4,4),66-capa*26,a+u(-3,3),e+7*(1-capa)*(filas>1)+u(-3,3),.022,base+.012*(filas-1-capa),7,desde=.012),ancho,.036,n=18,surcos=5,nace=.2)
def con_nuca(f,**k): return lambda:(f(),nuca(**k))
def rapado(): casquete(nacimiento,lambda a,z:np.interp(z,[-.15,.12,.3],[.72,.95,1]))
def rulito(p,f,r,g,vueltas=1.45,tono=None):
    f=(f.normalized()+V((u(-1,1),u(-1,1),u(-.6,.6)))*.75).normalized(); x=f.orthogonal().normalized(); y=f.cross(x); a0=u(0,6.3); s=az.choice((-1,1)); k=int(11*vueltas); P=[p+f*(r*1.25*i/k)+(x*cos(a0+s*i*vueltas*2*pi/k)+y*sin(a0+s*i*vueltas*2*pi/k))*r*(1-.35*i/k)*(1+.12*sin(3*i)) for i in range(k+1)]
    o=sweep('Pelo',P,[g*(.45 if i in(0,) else .5 if i==k else 1) for i in range(k+1)],'6a3420',n=8,steps=1); o['tono']=u(.7,1.3) if tono is None else tono
def cubrir(n,sirve):
    for i in range(n):
        z=1-2*(i+.5)/n; h=sqrt(1-z*z); a=i*2.39996; d=V((h*cos(a),h*sin(a),z))
        if sirve(math.degrees(math.atan2(d.x,-d.y)),math.degrees(math.asin(z))): yield d
def degrade():
    casquete(lambda a,z:nacimiento(a,z,.235),lambda a,z:np.interp(z,[-.12,.08,.26],[.12,.55,1]))
    for capa,(n,r) in enumerate(((300,.056),(260,.06))):
        for d in cubrir(n,lambda a,e:e>np.interp(abs(a),[0,45,80,180],[29,31,37,34])+u(-3,3)): rulito(en(d,.02+.06*capa+.05*max(0,d.z-.5)),d+V((0,0,.35)),r*u(.8,1.25),.026)
def corto():
    casquete(lambda a,z:nacimiento(a,z,.25),lambda a,z:np.interp(z,[-.14,.05,.2],[.45,.85,1]))
    for s in(-1,1):
        for capa,(e0,e1) in enumerate(((27,-3),(42,14))):
            for i in range(11):
                a=s*(80+i*10); mechon(arco(a+u(-4,4),e0+u(-4,4),a+s*u(4,12),e1+(8 if i<2 else -7 if i>4 else 0)+u(-4,4),.014,.006),.062,.024,n=10,surcos=4)
    for k in range(13):
        t=k/12; a0=34+t*120; a1=-(46+t*96); mechon(arco(a0+u(-3,3),43+13*sin(pi*t),a1+u(-6,6),20+u(-4,7),.075+.03*(1-t)+u(-.012,.012),.012,7),.098,.052,surcos=5)
    for k in range(9):
        t=k/8; mechon(arco(31+t*100,45+8*sin(pi*t),-8-t*120+u(-9,9),46+14*sin(pi*t),.10+.03*(1-t)+u(-.01,.01),.03,6),.082,.045,surcos=4)
    for k in range(5): mechon(arco(33+k*17,45,56+k*19+u(-4,4),20+u(-3,3),.03,.012),.075,.034,n=12)
    mechon(arco(30,46,-40,24,.13,.02,7),.10,.055,1.15); mechon(arco(26,43,-25,28,.085,.02,7),.075,.04,.9)
def raya(t):
    """Un punto de la raya: de la frente (0) a la nuca (1), siempre en el medio de la cabeza."""
    f=42+118*t; return (0,f) if f<=90 else (180,180-f)
def lados(largo,sigue,sep=9,angosto=1,pasa=0):
    casquete(lambda a,z:nacimiento(a,z,.27,.235),alto=.012,copa=.045)
    for s in(-1,1):
        for capa in range(2):
            N=10
            for i in range(N):
                t=(i+.5*capa)/(N-.5); a=54+t*124; p=arco(*raya(t),s*(a+u(-3,3)),4-6*t,.030+.016*(1-capa)+u(-.004,.004),.030-.010*capa,7,desde=.048-.012*capa,cae=True)
                mechon(p+sigue(s,t,capa,V(p[-1])),.112*angosto,.046,punta=.10,raiz=.8,n=24,surcos=5,hondo=.09,nace=.16)
        for i in range(3):
            p=arco(0,46-i*4,s*(50+i*6),-5-i*3,.034,.030,7,desde=.05,cae=True); mechon(p+sigue(s,.02+i*.05,0,V(p[-1])),.07,.034,u(1,1.3),n=22)
def caer(z1,meter,ancho=1.0,onda=0):
    def f(s,t,capa,p):
        z=z1+u(-.05,.05)+(.07 if capa else 0)-.07*sin(pi*t); fa=u(0,6); o=[]
        for i,k in enumerate((.35,.7,1)):
            o.append(V((p.x*(ancho-(meter*k*k))+onda*sin(fa+i*2.4),(p.y*(ancho-meter*k*k*.7)+.02*k)+onda*.6*cos(fa+i*2.4),p.z+(z-p.z)*k)))
        return o
    return f
def melena(): lados(-.36,caer(-.36,.24,1.04))
def largo(): lados(-.86,caer(-.86,.10,1.06,.022))
def lazo(p,f,r,c='ffb735'):
    f=V(f).normalized(); x=f.orthogonal().normalized(); y=f.cross(x); n=26
    for d in(-.4,.4): sweep('Accesorio',[V(p)+f*r*d*.7+(x*cos(2*pi*i/n)+y*sin(2*pi*i/n))*r*(1+.05*(i%2)) for i in range(n+1)],[r*.36*(1+.16*(i%2)) for i in range(n+1)],c,n=10,steps=1)
def tapar_orejas():
    for o in list(S.objects):
        if o.parent==parent and abs(o.location.x)>.43 and -.13<o.location.z<-.08: b.data.objects.remove(o,do_unlink=True)
def trenzas():
    tapar_orejas()
    casquete(lambda a,z:nacimiento(a,z,.27,.235),copa=.045)
    for s in(-1,1):
        fin=V((s*.485,.02,-.235)); baja=V((s*.12,-.42,-.90)).normalized(); la=baja.cross(V((s,0,0))).normalized(); fu=baja.cross(la)
        def juntar(p,k,m,tono=None): # cada mechón termina en su lugar del atado, no todos en el mismo punto
            q=2*pi*k/m; x=fin+la*.052*cos(q)+fu*.045*sin(q); u_=V(p[-1]); mechon(p+[u_.lerp(x,.55)+(u_.lerp(x,.55)-CENTRO).normalized()*.022,x-baja*.02,x+baja*.07],.10,.042,tono,punta=.52,raiz=.8,n=24,nace=.16)
        for capa in range(2):
            for i in range(8):
                t=(i+.5*capa)/7.5; juntar(arco(*raya(t*.95),s*(48+t*78),6-8*t,.026+.012*(1-capa),.026-.010*capa,7,desde=.044-.012*capa),i,8)
        for i in range(6): # la nuca: desde la raya de atrás hacia el costado
            e=14-i*8.5; juntar(arco(180,e,s*(128-i*2),-3-i*4.5,.018,.030,6,desde=.034),i+.5,6)
        lazo(fin+baja*.055,baja,.082)
        C_=curva([fin+baja*.03,(s*.505,-.10,-.41),(s*.44,-.27,-.60),(s*.36,-.36,-.82),(s*.33,-.38,-1.0)],40); T=[[],[],[]]
        for i,c in enumerate(C_):
            t=i/39; tg=(C_[min(i+1,39)]-C_[max(i-1,0)]).normalized(); fr=V((s*.35,-1,.1)); fr=(fr-tg*fr.dot(tg)).normalized(); la=tg.cross(fr); e=1.22-.60*t
            for q in range(3):
                th=t*2*pi*3.2+q*2*pi/3; T[q].append(c+la*.062*e*sin(th)+fr*.036*e*sin(2*th))
        for q in range(3):
            o=sweep('Pelo',T[q],[(.040*(1.22-.6*i/39),.052*(1.22-.6*i/39)) for i in range(40)],'6a3420',n=16,steps=1,flute=.07); o['tono']=(.85,1.05,1.22)[q]
        k=C_[-1]; lazo(k,(0,0,1),.042); 
        for j in range(6): mechon([k,k+V((u(-.03,.03),u(-.03,.03),-.07)),k+V((u(-.045,.045),u(-.04,.04),-.17+u(-.02,.02)))],.034,.026,n=9,fuera=(cos(j),sin(j)-.5,0))
def cola_alta():
    casquete(lambda a,z:nacimiento(a,z,.262,.23)); nudo=dir_(180,66); K=en(nudo,.05)
    for capa in range(2):
        N=26
        for i in range(N):
            a=-180+(i+.5*capa)*360/N+u(-2,2); e=math.degrees(math.asin(max(-.95,min(.95,(linea_de(abs(a),.262,.23)-.06)/.492))))+((-4+3*(capa==0)) if abs(a)<75 else 3+6*(capa==0)+u(-1.5,1.5)); p=arco(a,e,180,66,.022+.012*capa,.004+.010*capa,7); p[0]=en(dir_(a,e-7),-.035); mechon(p[:-1]+[K-V((0,.0,.03))],.072,.026,punta=.45,raiz=.6,n=18,surcos=5,hondo=.10,nace=.30)
    lazo(K+V((0,.01,.045)),(0,.25,1),.082)
    for i in range(16):
        q=i/15-.5; b0=K+V((q*.05,.01,.06)); dx=u(-.05,.05)+q*.17; dy=u(-.06,.06); f=u(-.07,.07); mechon([b0,b0+V((.10+dx*.5,.05+dy,.17+abs(q)*-.05)),b0+V((.32+dx,.10+dy,.16)),b0+V((.50+dx*1.2,.10+dy,-.06)),b0+V((.54+dx*1.4,.06+dy,-.34+f)),b0+V((.47+dx*1.7,.02+dy,-.56+f))],.088,.055,punta=.05,raiz=.4,n=24,surcos=5,fuera=(.6,-.6,.55))
    for s in(-1,1): mechon(arco(s*44,24,s*55,-8,.03,.02,4)+[V((s*.455,-.27,-.16)),V((s*.43,-.29,-.25))],.030,.018,1.2,n=16)
def tirabuzon(P,r,g,vueltas):
    n=int(vueltas*11); P=curva(P,n+1); a0=u(0,6.3); s=az.choice((-1,1)); Q=[]
    for i,p in enumerate(P):
        t=i/n; tg=(P[min(i+1,n)]-P[max(i-1,0)]).normalized(); x=(V((0,-1,.01))-tg*V((0,-1,.01)).dot(tg)).normalized(); y=tg.cross(x); a=a0+s*2*pi*vueltas*t; rr=r*min(1,.3+t*3)*(1-.35*max(0,t-.6)/.4); Q.append(p+(x*cos(a)+y*sin(a))*rr)
    o=sweep('Pelo',Q,[g*(.4+.6*min(1,i/6))*(1 if i<n-3 else .3+.23*(n-i)) for i in range(n+1)],'6a3420',n=8,steps=1); o['tono']=u(.7,1.3)
def rulos_largos():
    casquete(lambda a,z:nacimiento(a,z,.27,.235),alto=.012,copa=.045)
    for s in(-1,1):
        for capa in range(3):
            for i in range(10):
                t=(i+.33*capa)/9.7; pa=8+t*160; a=s*(38+t*140); p=arco(s*3+(pa if s>0 else -pa),48+22*sin(pi*min(1,t*1.1))-9*capa,a+u(-4,4),8,.09+.04*(1-capa/2),.055,4); z=-.52+u(-.12,.08)+.08*capa; k=V(p[-1]); e=1.16-.05*capa
                tirabuzon(p+[V((k.x*e,k.y*e,-.12)),V((k.x*e*1.03,k.y*e,(z-.12)/2)),V((k.x*e*.97,k.y*e*.96,z))],.052,.032,7.2)
    for d in cubrir(230,lambda a,e:e>38 or (e>25 and abs(a)<40)): rulito(en(d,.06),d+V((0,0,.2)),.062*u(.85,1.25),.03)
PELOS=dict(puntas=puntas,rodete=lambda:malla('pelo',0),rulos=lambda:malla('nico',0),lacio=con_nuca(lambda:malla('pelo',1),base=.082,a0=98),copete=con_nuca(lambda:malla('pelo',2)),flequillo=con_nuca(lambda:malla('pelo',3)),rapado=rapado,corto=corto,melena=melena,largo=largo,trenzas=trenzas,cola=cola_alta,degrade=degrade,rulos_largos=rulos_largos)
COLORES=dict(negro='2a2026',castanio='6a3420',claro='a8693a',rubio='e0a448',pelirrojo='94401f',canas='c9c6d2')
def pelo(): az.seed(5); PELOS[PELO]()
def lum(c): return .3*c[0]+.59*c[1]+.11*c[2]
def tenir():
    """El color de pelo elegido: cada mechón conserva su diferencia de tono, y las ranuras quedan más oscuras."""
    t=col(COLORES[COLOR]); P=[o for o in S.objects if o.type=='MESH' and o.name.split('.')[0] in('Pelo','Base de pelo')]; D={o:lum(o.data.materials[0].diffuse_color) for o in P}; m=sorted(D.values())[len(D)//2] if D else 1; hechos={}
    for o,l in D.items():
        k=round(o.get('tono') or min(1.5,max(.6,(l/m)**.85)),1)
        if k not in hechos:
            q=b.data.materials.new('pelo%s'%k); q.use_nodes=True; N=q.node_tree.nodes; L=q.node_tree.links; bs=N['Principled BSDF']; ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.09; ao.samples=6
            r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.25; r.color_ramp.elements[0].color=tuple(min(1,c*k*.42) for c in t[:3])+(1,); r.color_ramp.elements[1].position=.85; r.color_ramp.elements[1].color=tuple(min(1,c*k) for c in t[:3])+(1,)
            L.new(ao.outputs['AO'],r.inputs[0]); L.new(r.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=.54; hechos[k]=q
        o.data=o.data.copy(); o.data.materials.clear(); o.data.materials.append(hechos[k])
    c=mat('3b2021').node_tree.nodes['Principled BSDF'].inputs['Base Color']; c.default_value=tuple(x*(.5 if COLOR!='negro' else .8) for x in t[:3])+(1,)
    if 'casq' in mats: mats['casq'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=tuple(q*.8 for q in t[:3])+(1,)
