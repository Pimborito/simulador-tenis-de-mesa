# La camiseta: el molde se corta, se cose por los bordes y se deja caer sobre la percha (simulación de tela).
from taller import *
from scipy.spatial import Delaunay
from matplotlib.path import Path as MP
def curva(a,b,c,n): t=np.linspace(0,1,n)[:,None]; a,b,c=map(np.array,(a,b,c)); return (1-t)**2*a+2*t*(1-t)*b+t*t*c
def molde(cuello):
    r=[]  # contorno, sentido antihorario desde el centro del cuello hacia la derecha; cada tramo dice si va cosido
    der=[(curva((0,-cuello),(.062,-cuello+.002),(.088,-.004),16),0),(np.array([(.088,-.004),(.225,-.042)]),1),(curva((.225,-.042),(.32,-.075),(.392,-.155),12),1),(np.array([(.392,-.155),(.318,-.27)]),0),(np.array([(.318,-.27),(.262,-.225)]),1),(curva((.262,-.225),(.247,-.45),(.262,-.735),20),1),(curva((.262,-.735),(.13,-.75),(0,-.75),12),0)]
    izq=[(np.array(p)[::-1]*[-1,1],c) for p,c in der[::-1]]
    return der+izq
def remuestra(tramos,h):
    P=[];C=[]
    for p,c in tramos:
        p=np.array(p,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; n=max(2,int(round(d[-1]/h))); s=np.linspace(0,d[-1],n+1)[:-1]
        P.append(np.c_[np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1])]); C.append(np.full(n,c))
    return np.vstack(P),np.concatenate(C)
def panel(cuello,h,sem):
    B,_=remuestra(molde(cuello),h); T=molde(cuello); path=MP(B); rs=np.random.RandomState(sem)
    xs=np.arange(-.45,.45,h); ys=np.arange(-.8,.05,h*.866); g=np.array([(x+(j%2)*h/2,y) for j,y in enumerate(ys) for x in xs])+rs.uniform(-.12,.12,(len(xs)*len(ys),2))*h
    from scipy.spatial import cKDTree
    g=g[path.contains_points(g)]; g=g[cKDTree(B).query(g)[0]>h*.62]; V=np.vstack([B,g]); t=Delaunay(V).simplices; c=V[t].mean(1); t=t[path.contains_points(c)]
    a=V[t[:,1]]-V[t[:,0]];b=V[t[:,2]]-V[t[:,0]]; ar=a[:,0]*b[:,1]-a[:,1]*b[:,0]; t=t[abs(ar)>h*h*.02]; ar=ar[abs(ar)>h*h*.02]; t[ar<0]=t[ar<0][:,::-1]; return V,t,len(B)
def percha(padre=None,simple=False,giro=0):
    ma=bpy.data.materials.get('madera') or mat('madera',0x6b3a1e,.38,coat=.5,coatr=.2,bump=('ruido',(6,60,60),.15,.002)); cr=bpy.data.materials.get('cromo') or mat('cromo',0xdfe4e8,.14,1)
    # brazo: óvalo ancho que se afina hacia el cuello
    n=60; xs=np.linspace(-.205,.205,n); z=-.012-.052*(np.abs(xs)/.205)**1.35; R=[]
    for x,y in zip(xs,z):
        k=abs(x)/.205; a=.0125+.009*k**1.5; b=.011+.004*(1-k); f=min(1,((1.001-k)*9)**.5); R.append([(x,math.cos(t)*a*f+.006*k*k,y-.016+math.sin(t)*b*f) for t in np.linspace(0,2*pi,24,endpoint=False)])
    v,f,uv=rejilla(R,cierra_v=True); f+=[tuple(range(24)),tuple(range((n-1)*24,n*24))[::-1]]; br=objeto('percha',v,f,ma,uv,padre=padre)
    if not simple: gg=vacio('gg',rot=(0,0,giro),padre=padre); tubo('gancho',[(0,0,-.03),(0,0,.03),(0,0,.045),(.004,0,.058),(.03,0,.072),(.036,0,.098),(.018,0,.122),(-.008,0,.124),(-.026,0,.108),(-.028,0,.098)],.0021,cr,padre=gg); cil('casquillo',cr,(0,0,.004),.005,.014,padre=padre)
    return br
def simular(archivo,h=.0085,cuadros=150,sem=3,viento=0,sub=25,dobla=4e-6):
    limpiar(); s=bpy.context.scene
    VF,TF,nf=panel(.092,h,sem); VB,TB,nb=panel(.006,h,sem+1)
    # los bordes cosidos de adelante y atrás son los mismos vértices
    def marca(c): P=[];C=[];
    BF,cf=remuestra(molde(.092),h); BB,cb=remuestra(molde(.006),h)
    from scipy.spatial import cKDTree
    seg=[]; 
    for p,c in molde(.092):
        if c: p=np.array(p); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; q=np.linspace(0,d[-1],400); seg.append(np.c_[np.interp(q,d,p[:,0]),np.interp(q,d,p[:,1])])
    ks=cKDTree(np.vstack(seg)); alt=lambda V:.034*np.sqrt(np.clip(ks.query(V)[0]/.03,0,1))
    P=np.vstack([np.c_[VF[:,0],-alt(VF),VF[:,1]],np.c_[VB[:,0],alt(VB)+.0,VB[:,1]]]); T=np.vstack([TF,TB[:,::-1]+len(VF)]); uv=np.vstack([VF,VB]); lado=np.r_[np.zeros(len(VF)),np.ones(len(VB))]
    # coser: cada vértice de borde con costura de atrás se junta con el más cercano de adelante
    kf=cKDTree(BF); m=np.arange(len(P))
    for i,(b,c) in enumerate(zip(BB,cb)):
        d,j=kf.query(b)
        if d<h*.3 and (c or cb[i-1]): m[len(VF)+i]=j
    us=np.unique(m); nuevo=-np.ones(len(P),int); nuevo[us]=np.arange(len(us)); F=nuevo[m[T]]; bien=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])
    F=F[bien]; Tuv=T[bien]; P2=P[us]; print('vértices',len(P2),'cosidos',len(P)-len(us))
    P2[:,2]+=.006
    import ctypes,time; t0=time.time(); X=P2.astype(np.float32).copy(order='C'); e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e=np.unique(e,axis=0)
    op={}
    for q in F:
        for k in range(3): op.setdefault((min(q[k],q[k-1]),max(q[k],q[k-1])),[]).append(q[k-2])
    dob=np.array([v for v in op.values() if len(v)==2]); rs=np.random.RandomState(sem)
    # el largo de reposo sale del molde plano, no de la forma abierta con que arranca
    plano=lambda E:np.linalg.norm((P2[E[:,0]]-P2[E[:,1]])[:,[0,2]],axis=1)
    costura=np.zeros(len(P2),bool); costura[nuevo[m[len(VF):][m[len(VF):]<len(VF)]]]=True
    le=np.maximum(plano(e),h*.3); ld=np.maximum(plano(dob),h*.5); cr=costura[dob].any(1); 
    E=np.vstack([e,dob]).astype(np.int32); L=np.r_[le,ld].astype(np.float32); C=np.r_[np.full(len(le),2e-8),np.where(cr,dobla,dobla)].astype(np.float32); o_=rs.permutation(len(E)); E=E[o_].copy(order='C'); L=L[o_].copy(); C=C[o_].copy()
    nv=24; vec=-np.ones((len(P2),nv),np.int32); ct=np.zeros(len(P2),int)
    for a,b in np.vstack([e,dob]):
        for p,r in ((a,b),(b,a)):
            if ct[p]<nv: vec[p,ct[p]]=r; ct[p]+=1
    lib=ctypes.CDLL('./tela.so'); f=lambda a:a.ctypes.data_as(ctypes.c_void_p); F_=ctypes.c_float
    lib.caer(len(X),f(X),len(E),f(E),f(L),f(C),cuadros,sub,F_(.8),F_(9.8),F_(.0055),f(vec),nv,F_(viento),sem); print('caja',X.min(0),X.max(0),round(time.time()-t0,1),'s')
    np.savez(archivo,X=X.astype(float),F=F,uv=uv[Tuv],lado=lado[Tuv][:,0],plano=P2)
if __name__=='__main__':
    import sys; simular(sys.argv[1],h=float(sys.argv[2]),cuadros=int(sys.argv[3]),viento=float(sys.argv[4]),sem=int(sys.argv[5]),dobla=float(sys.argv[6]))
