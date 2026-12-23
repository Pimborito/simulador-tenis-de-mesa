# Zapatilla de tenis de mesa. Largo 1, talón en x=-.5, punta en +.5. El corte se pinta en (u: talón a punta, v: suela a boca) y de ahí salen color y relieve.
from taller import *
from scipy.interpolate import PchipInterpolator as Pc
import cairocffi as C
from PIL import Image, ImageFilter
TW,TH=3000,1100
rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
f=lambda *p:Pc([a for a,_ in p],[b for _,b in p])
Wb=f((0,.118),(.12,.122),(.3,.108),(.45,.118),(.62,.158),(.76,.172),(.9,.15),(1,.13)); Wm=f((0,.128),(.12,.132),(.3,.118),(.45,.128),(.62,.162),(.76,.172),(.9,.148),(1,.128))
Wr=f((0,.075),(.1,.082),(.25,.092),(.36,.075),(.42,.055),(.5,.046),(.6,.04),(.66,.026),(.7,0),(1,0)); W2=f((0,.092),(.12,.098),(.3,.1),(.42,.088),(.5,.09),(.62,.1),(.7,.1),(.8,.11),(1,.1))
zs=f((0,.092),(.2,.088),(.45,.076),(.7,.062),(.88,.066),(1,.085)); zr=f((0,.325),(.05,.318),(.16,.262),(.27,.262),(.36,.305),(.42,.322),(.5,.298),(.6,.252),(.7,.214),(.8,.182),(.9,.16),(1,.15)); K2=f((0,.7),(.3,.74),(.42,.84),(.55,.93),(.7,1),(1,1)); eje=f((0,0),(.3,.004),(.6,-.004),(.8,-.014),(1,-.022))
def punta(u): u=np.asarray(u,float); a=np.sqrt(np.clip(1-(1-np.minimum(u,.11)/.11)**2,0,1)); k=np.clip((u-.80)/.20,0,1); return a*np.clip(1-k**2.5,0,1)**.46
def alto(u): k=np.clip((np.asarray(u,float)-.84)/.16,0,1); return np.clip(1-k**2.6,0,1)**.5
def corte(u,v,s):
    """s=1 afuera, -1 adentro; devuelve la malla de puntos u × v"""
    u=np.asarray(u,float)[:,None]; v=np.asarray(v,float)[None,:]; e=punta(u); z0=zs(u); h=(zr(u)-z0)*alto(u); B=[(Wb(u)*e,z0-.012),(Wm(u)*e*1.03,z0+h*.42),(W2(u)*e,z0+h*K2(u)),(Wr(u)*e,z0+h)]
    c=[(1-v)**3,3*v*(1-v)**2,3*v*v*(1-v),v**3]; y=sum(k*b[0] for k,b in zip(c,B)); z=sum(k*b[1] for k,b in zip(c,B)); return np.stack(np.broadcast_arrays(u-.5,s*y+eje(u),z),-1)
def pintar():
    def lamina(fmt=C.FORMAT_RGB24): s=C.ImageSurface(fmt,TW,TH); c=C.Context(s); c.scale(TW,-TH); c.translate(0,-1); return s,c
    s,c=lamina(); r,d=lamina(); d.set_source_rgb(0,0,0); d.paint(); c.set_source_rgb(*rgb('#ece7dc')); c.paint()
    # malla: agujeritos en tresbolillo
    for i in range(210):
        for j in range(62):
            x=(i+(j%2)/2)/210; y=j/62; c.save(); c.translate(x,y); c.scale(1/TW,1/TH); c.arc(0,0,4.1,0,7); c.restore(); c.set_source_rgb(*rgb('#b9b2a6')); c.fill()
    def pieza(p,col,alt=.55,borde=None,cos=True):
        for k,x in ((0,c),(1,d)):
            p(x)
            if k: x.set_source_rgb(alt,alt,alt); x.fill()
            else:
                x.set_source(col) if not isinstance(col,str) else x.set_source_rgb(*rgb(col)); x.fill_preserve() 
                x.save(); x.identity_matrix(); x.set_line_width(5); x.set_source_rgba(0,0,0,.38); x.stroke_preserve(); x.restore()
                if cos:
                    x.save(); x.clip_preserve(); x.identity_matrix(); x.set_line_width(34); x.set_source_rgba(0,0,0,.0); x.stroke_preserve(); x.restore(); x.save(); x.scale(1,1); x.restore()
                x.new_path()
    def grad(a,b,x0,x1): g=C.LinearGradient(x0,0,x1,0); g.add_color_stop_rgb(0,*rgb(a)); g.add_color_stop_rgb(1,*rgb(b)); return g
    def guarda(x): x.move_to(.5,0); x.curve_to(.6,.02,.64,.2,.72,.25); x.curve_to(.8,.3,.85,.5,.875,1); x.line_to(1.01,1); x.line_to(1.01,-.01); x.close_path()
    def talon(x): x.move_to(-.01,-.01); x.line_to(.29,-.01); x.curve_to(.25,.12,.24,.3,.2,.46); x.curve_to(.17,.6,.12,.66,.085,.88); x.line_to(-.01,.88); x.close_path()
    def ojal(x): x.move_to(.375,1.01); x.curve_to(.4,.8,.44,.72,.5,.7); x.curve_to(.58,.68,.66,.66,.7,.72); x.curve_to(.745,.8,.75,.95,.745,1.01); x.close_path()
    def banda(k):
        def g(x): x.move_to(.27+k,-.01); x.line_to(.33+k-k*.35,-.01); x.curve_to(.4+k-k*.35,.25,.45+k-k*.35,.5,.525+k*.45,.72); x.line_to(.485+k*.7,.72); x.curve_to(.4+k,.52,.33+k,.28,.27+k,-.01); x.close_path()
        return g
    pieza(banda(.0),grad('#ec4833','#ff8a30',.27,.53),.4); pieza(banda(.085),'#7a1235',.4); pieza(guarda,grad('#6a0f2e','#8f1a40',.5,1),.6); pieza(talon,grad('#5b0c27','#8a173d',0,.28),.75); pieza(ojal,'#7a1235',.6)
    def costura(p,col=(1,.85,.6,.75)):
        c.save(); p(c); c.identity_matrix(); c.set_line_width(4.5); c.set_dash([15,9]); c.set_source_rgba(*col); c.stroke(); c.restore()
    costura(lambda x:(x.move_to(.52,.02),x.curve_to(.61,.05,.65,.25,.715,.3),x.curve_to(.78,.34,.835,.52,.86,1))); costura(lambda x:(x.move_to(.272,0),x.curve_to(.235,.12,.225,.3,.188,.43),x.curve_to(.16,.56,.108,.63,.072,.86))); costura(lambda x:(x.move_to(.393,1),x.curve_to(.415,.83,.45,.76,.5,.74),x.curve_to(.58,.72,.65,.7,.69,.75),x.curve_to(.725,.82,.735,.95,.73,1)))
    # línea ámbar del talón y respiraderos de la puntera
    c.set_source_rgb(*rgb('#ffb83c')); c.move_to(.0,.36); c.curve_to(.08,.36,.14,.3,.2,.1); c.line_to(.212,.1); c.curve_to(.15,.36,.09,.42,.0,.42); c.close_path(); c.fill()
    for i in range(6):
        for j in range(4): c.save(); c.translate(.775+i*.014+j*.007,.62+j*.09); c.scale(1/TW,1/TH); c.arc(0,0,7,0,7); c.restore(); c.set_source_rgb(*rgb('#9b9488')); c.fill()
    a=lambda q:Image.fromarray(np.frombuffer(q.get_data(),np.uint8).reshape(TH,q.get_stride()//4,4)[:,:TW,2::-1].copy())
    a(s).save('t-zap.png'); al=a(r).convert('L').filter(ImageFilter.GaussianBlur(5)); al.save('t-zap-alto.png')
def zapatilla(padre=None,espejo=1,sem=0):
    if not os.path.exists('t-zap.png') or os.path.getmtime('t-zap.png')<os.path.getmtime('zapatilla.py'): pintar()
    g=vacio('zapatilla',padre=padre); al=np.asarray(Image.open('t-zap-alto.png'),float)/255
    m=mat('corte',img='t-zap.png',rug=.55,coat=.12,coatr=.4,bump=('uvmalla',(240,75,1),.25,.0012))
    n=m.node_tree.nodes; bs=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    U=np.r_[.00002+.11*(1-np.cos(np.linspace(0,pi/2,40))),np.linspace(.11,.80,230)[1:],.80+.1996*np.sin(np.linspace(0,pi/2,70))[1:]]; Vv=np.linspace(0,1,110)
    def capa(nombre,s,desp,ma,U=U,V=Vv,rel=True,solo=None):
        P=corte(U,V,s); du=np.gradient(P,axis=0); dv=np.gradient(P,axis=1); N=np.cross(du,dv)*-s; N/=np.linalg.norm(N,axis=2)[...,None]+1e-12
        h=desp+ (al[np.clip(((1-V)*(TH-1)).astype(int),0,TH-1)][:,np.clip((U*(TW-1)).astype(int),0,TW-1)].T*.0062 if rel else 0); P=P+N*(h[...,None] if rel else h)
        v,fa,_=rejilla(P); uv=np.stack(np.meshgrid(U,V,indexing='ij'),-1).reshape(-1,2); fa=[q if s>0 else q[::-1] for q in fa]
        if solo is not None: k=solo(uv); fa=[q for q in fa if all(k[i] for i in q)]
        return objeto(nombre,v,fa,ma,uv,padre=g)
    for s in (1,-1): capa('corte',s,0,m)
    forro=mat('forro',0x2a2f3a,.95,sheen=.4,bump=('uvmalla',(150,60,1),.5,.002)); 
    for s in (1,-1): capa('forro',s,-.012,forro,U=np.linspace(.004,.72,120),rel=False)
    # plantilla
    x=np.linspace(.03,.6,40); objeto('plantilla',*rejilla([[(a-.5,eje(a)+t*(Wb(a)-.012)*punta(a),zs(a)+.03+.01*abs(t)) for t in np.linspace(-1,1,12)] for a in x])[:2],mat('plantilla',0xc8402f,.9),padre=g)
    # boca acolchada: sigue el borde hasta el arranque de los cordones
    ub=np.linspace(.0,.405,60); R=lambda s:corte(ub,[1.0],s)[:,0]; a,b=R(1),R(-1); p=np.vstack([a[::-1],b[1:]]); p[:,2]-=.006; ra=np.interp(np.abs(np.linspace(-1,1,len(p))),[0,.5,1],[1.12,1.0,.5]); tubo('boca',p,.0165,mat('acolchado',0x6a0f2e,.85,sheen=.5,bump=('malla',160,.35,.0015)),padre=g,radios=ra,n=20)
    tubo('ribete',p+[0,0,.0125],.003,mat('ribete',0xffb83c,.7),padre=g,radios=np.clip(ra,.6,1))
    # tirador del talón
    t=mat('cinta',0xffb83c,.7,bump=('onda',120,.5,.002)); tubo('tirador',[(-.492,0,.2),(-.515,0,.28),(-.516,0,.345),(-.5,0,.37),(-.482,0,.35),(-.47,0,.3)],.006,t,padre=g).scale=(1,2.6,1)
    # lengüeta: por debajo de los ojales y asoma arriba
    L=[]; us=np.linspace(.715,.325,46)
    for u in us:
        w=np.interp(u,[.325,.34,.42,.6,.715],[.052,.068,.07,.062,.045]); c=zs(u)+(zr(u)-zs(u))*alto(u); up=np.interp(u,[.325,.36,.42,.5,.715],[.05,.034,.010,-.002,-.012]); L.append([(u-.5+up*.12,eje(u)+t_*w,c+up-.03*t_*t_-.0*abs(t_)) for t_ in np.linspace(-1,1,20)])
    lg=objeto('lengüeta',*rejilla(L)[:2],mat('lengua',0xdcd5c6,.85,bump=('malla',130,.45,.002)),padre=g); mod(lg,'SOLIDIFY',thickness=.013,offset=0); mod(lg,'SUBSURF',levels=1,render_levels=2)
    # etiqueta en la lengüeta
    E=[[np.array(L[i][j])+[-.004,0,.0105] for j in range(5,15)] for i in range(37,44)]; objeto('etiqueta',*rejilla(E)[:2],mat('etq',0xec4833,.5,coat=.4),padre=g)
    # cordones: van planos de ojal a ojal, cruzados
    co=mat('cordon',0xfffaf0,.75,sheen=.3,bump=('uvmalla',(70,8,1),.6,.0012)); oj=mat('ojalillo',0xffb83c,.25,1); us=np.linspace(.68,.435,6)
    def sobre(u,y,h=.012): c=zs(u)+(zr(u)-zs(u)); w=.075; return np.array([u-.5,eje(u)+y,c-.05*(abs(y)/w)**2.2*.55+h])
    def cinta(p,an=.0105,gr=.0042,nombre='cordon'):
        p=np.array(p); from scipy.interpolate import make_interp_spline as B; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; q=B(d,p,k=min(3,len(p)-1))(np.linspace(0,d[-1],max(24,len(p)*7))); t=np.gradient(q,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; ar=np.array([0,-.15,1]); la=np.cross(t,ar); la/=np.linalg.norm(la,axis=1)[:,None]+1e-9; no=np.cross(la,t); A=np.linspace(0,2*pi,14,endpoint=False)
        R=[[c+l*math.copysign(abs(math.cos(a))**.6,math.cos(a))*an+n_*math.sin(a)*gr for a in A] for c,l,n_ in zip(q,la,no)]; v,fa,uv=rejilla(R,cierra_v=True); m_=len(q); fa+=[tuple(range(14)),tuple(range((m_-1)*14,m_*14))[::-1]]; return objeto(nombre,v,fa,co,uv*[m_/12,1],padre=g)
    ya=[float(Wr(u))+.017 for u in us]
    for i,(u,y) in enumerate(zip(us,ya)):
        for s in (1,-1):
            q=sobre(u,s*y,.001); o=cil('ojal',oj,tuple(q),.0088,.004,padre=g); o.rotation_euler=(-s*.7,-.32,0)
            if i<5: 
                w=ya[i+1]; cinta([sobre(u,s*y,.003),sobre(u-.004,s*y*.8,.014),sobre((u+us[i+1])/2,0,.019+.004*s),sobre(us[i+1]+.004,-s*w*.8,.014),sobre(us[i+1],-s*w,.003)])
    cinta([sobre(us[0],ya[0],.003),sobre(us[0],ya[0]*.5,.015),sobre(us[0],0,.017),sobre(us[0],-ya[0]*.5,.015),sobre(us[0],-ya[0],.003)])
    # moño: dos lazos y dos puntas que caen a los costados
    k=sobre(.437,0,.024); 
    for s in (1,-1):
        cinta([sobre(.435,s*ya[-1],.004),k+[.004,s*.03,.004],k]); 
        cinta([k,k+[.018,s*.035,.016],k+[.05,s*.085,.002],k+[.075,s*.125,-.045],k+[.062,s*.137,-.075],k+[.04,s*.122,-.05],k+[.02,s*.075,.0],k+[.004,s*.028,.012],k],.0098)
        p=[k,k+[.03,s*.02,.012],k+[.085,s*.055,-.018],k+[.125,s*.098,-.062],k+[.135,s*.12,-.095]]; cinta(p,.0095); tubo('punta',[p[-1],p[-1]+np.array([.004,s*.008,-.018])],.0055,mat('punta',0xffb83c,.3),padre=g)
    caja('nudo',co,*(k+[0,0,.007]),.028,.03,.018,.008,padre=g)
    # suela: entresuela blanca con canal, y goma caramelo que sube en la punta
    def planta(u,ex): return punta(np.clip(u,0,1)), 
    uu=np.r_[.12*(1-np.cos(np.linspace(0,pi/2,24))),np.linspace(.12,.78,70)[1:],.78+.22*np.sin(np.linspace(0,pi/2,40))[1:]]
    def anillo(ex,zf): 
        w=(Wb(uu)*punta(uu)); xs=(uu-.5)*(1+2*ex); return np.vstack([np.c_[xs,eje(uu)+w+np.sign(w)*ex,zf(uu)],np.c_[xs,eje(uu)-w-np.sign(w)*ex,zf(uu)][::-1][1:-1]])
    lev=lambda u:.016*np.clip((u-.7)/.3,0,1)**2+.006*np.clip((.12-u)/.12,0,1)**2
    def pila(nombre,capas,ma,tapa=True):
        A=[anillo(e,z) for e,z in capas]; v,fa,uv=rejilla(A,cierra_v=True); n_=A[0].shape[0]; fa=[q[::-1] for q in fa]
        if tapa: 
            for b in (0,len(A)-1):
                m_=len(uu); r=[b*n_+i for i in range(n_)]; ar=r[:m_]; ab=[r[0]]+r[m_:][::-1]+[r[m_-1]]; fa+=[(ar[i],ar[i+1],ab[i+1],ab[i]) for i in range(m_-1)]
        o=objeto(nombre,v,fa,ma,uv*[1,1],padre=g); return o
    h=lambda k:(lambda u:.02+lev(u)+(zs(u)+.012-.02-lev(u))*k)
    pila('entresuela',[(.006,h(0)),(.012,h(.06)),(.0165,h(.2)),(.0165,h(.38)),(.0125,h(.43)),(.0125,h(.5)),(.0165,h(.55)),(.0145,h(.8)),(.009,h(.97)),(.003,h(1.0)),(-.02,h(1.0))],mat('goma-eva',0xf7f3ea,.5,bump=('ruido',260,.25,.002)))
    pila('filete',[(.0128,h(.43)),(.0142,h(.45)),(.0142,h(.48)),(.0128,h(.5))],mat('filete',0xec4833,.45),False)
    car=mat('caramelo',0xb06a2c,.42,coat=.25,coatr=.35,Transmission_Weight=.0,bump=('onda',(45,45,1),.5,.004))
    pila('suela',[(.004,lambda u:lev(u)),(.013,lambda u:.003+lev(u)),(.0155,lambda u:.012+lev(u)),(.0155,lambda u:.02+lev(u)+.03*np.clip((u-.88)/.12,0,1)**1.5),(.010,lambda u:.024+lev(u)+.034*np.clip((u-.88)/.12,0,1)**1.5)],car)
    if espejo<0: g.scale=(.88,-1.04,1.08)
    else: g.scale=(.88,1.04,1.08)
    return g
if __name__=='__main__':
    import sys; limpiar(); estudio(.8,.85); q=vacio('par'); a=zapatilla(q); a.rotation_euler=(0,0,-.55); a.location=(-.08,-.2,-.2); b=zapatilla(q,-1); b.rotation_euler=(0,0,-.3); b.location=(.12,.2,-.2)
    camara((0,-3.4,1.25),(.0,0,-.04),21); sacar('r-zap.png',int(sys.argv[1]),int(sys.argv[1]*1) if False else int(int(sys.argv[1])*.72),int(sys.argv[2]))
