# De la tela ya caída a la camiseta terminada: grosor, cuello, puños y la percha.
from taller import *
from prenda import percha
from clubes import CLUBES
def bordes(F):
    e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,n=np.unique(e,axis=0,return_counts=True); u=u[n==1]; vec={}
    for a,b in u: vec.setdefault(a,[]).append(b); vec.setdefault(b,[]).append(a)
    vis=set(); L=[]
    for a in vec:
        if a in vis: continue
        l=[a]; vis.add(a)
        while True:
            s=[b for b in vec[l[-1]] if b not in vis]
            if not s: break
            l.append(s[0]); vis.add(s[0])
        L.append(l)
    return L
def suave1(P,k):
    for _ in range(k): P=(np.roll(P,1,0)+2*P+np.roll(P,-1,0))/4
    return P
def camiseta(tela,frente,espalda,remate,padre=None,giro=0,fina=True):
    d=np.load(tela); X,F,uv,lado,pl=(d[k] for k in ('X','F','uv','lado','plano')); L=bordes(F); vec=[[] for _ in X]
    for t in F:
        for a in range(3): vec[t[a]]+= [t[a-1],t[a-2]]
    U=np.c_[(uv.reshape(-1,2)[:,0]+.44)/.88,(uv.reshape(-1,2)[:,1]+.8)/.82]
    me=bpy.data.meshes.new('camiseta'); me.from_pydata(X.tolist(),[],F.tolist()); u=me.uv_layers.new(name='uv'); u.data.foreach_set('uv',U.ravel()); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.polygons.foreach_set('material_index',lado.astype(int))
    o=bpy.data.objects.new('camiseta',me); bpy.context.scene.collection.objects.link(o); o.parent=padre
    for im in (frente,espalda): me.materials.append(mat('tela-'+im,img=im,rug=.72,sheen=.25,bump=('uvmalla',(330,308,1),.35,.0006)))
    mod(o,'SMOOTH',factor=.5,iterations=2); mod(o,'SUBSURF',levels=0,render_levels=2) if fina else None; mod(o,'SOLIDIFY',thickness=.0014,offset=0)
    ma=mat('remate-'+hex(remate),remate,.8,sheen=.3,bump=('uvonda',(260,1,1),.5,.0008))
    L=[l for l in L if len(l)>8]
    for l in L:
        l=np.array(l); P=X[l]; q=pl[l]; tipo='cuello' if q[:,2].min()>-.13 else 'ruedo' if q[:,2].max()<-.6 else 'puño'
        if tipo=='ruedo': continue
        D=np.array([X[a]-X[[b for b in vec[a] if b not in set(l)] or [a]].mean(0) for a in l]); t=np.roll(P,-1,0)-np.roll(P,1,0); t/=np.linalg.norm(t,axis=1)[:,None]; D-=(D*t).sum(1)[:,None]*t; D=suave1(D,6); D/=np.linalg.norm(D,axis=1)[:,None]+1e-9; P=suave1(P,2); N=np.cross(t,D); an=.0165 if tipo=='cuello' else .009
        n=len(l); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([P,P[:1]]),axis=0),axis=1))]; R=[]
        for i in range(n+1):
            j=i%n; R.append([P[j]+D[j]*(an*w-.002)+N[j]*.0016*math.sin(w*pi)*1.2 for w in np.linspace(0,1,6)])
        v,f,uvv=rejilla(R); uvv=np.c_[np.repeat(s,6),np.tile(np.linspace(0,an,6),n+1)]; b=objeto(tipo,v,f,ma,uvv,padre=padre); mod(b,'SUBSURF',levels=1,render_levels=1); mod(b,'SOLIDIFY',thickness=.0032,offset=0)
    percha(padre=padre,giro=giro); return o
def tela_del_club(club):
    """El estampado de adelante, el de atrás y el color de cuello y puños."""
    return ('t-b-frente.png','t-b-espalda.png',0xffb83c) if club=='tmr' else (f't-{club}-frente.png',f't-{club}-espalda.png',CLUBES[club]['remate'])
def de_cerca(tela,club,archivo,alto,muestras):
    limpiar(); bpy.context.scene.render.use_simplify=True; bpy.context.scene.render.simplify_subdivision_render=1; estudio(.5,1.15); g=vacio('g',(0,0,.31),(0,0,.14)); camiseta(tela,*tela_del_club(club),g); camara((0,-3.2,.05),(0,0,-.02),17.5); sacar(archivo,alto,alto,muestras)
if __name__=='__main__':
    # python3 vestir.py <tela> <alto> <muestras> <club>…
    import sys
    for club in sys.argv[4:]: de_cerca(sys.argv[1],club,f'r-camiseta-{club}.png',int(sys.argv[2]),int(sys.argv[3]))
