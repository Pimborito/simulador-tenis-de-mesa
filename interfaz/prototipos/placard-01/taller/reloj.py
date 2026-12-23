# Reloj deportivo: caja con bisel, corona, correa de silicona con agujeros y trabilla. La esfera queda negra: la dibuja el juego. Alto de caja 1.
from taller import *
def torno(nombre,perfil,m,g,n=160,onda=None):
    """perfil: (radio, y) de adelante hacia atrás; `onda` = (cantidad, hondura) para un borde moleteado"""
    A=[[(r*(1+(onda[1]*(math.cos(onda[0]*a)>.2) if onda else 0))*math.cos(a),y,r*(1+(onda[1]*(math.cos(onda[0]*a)>.2) if onda else 0))*math.sin(a)) for a in np.linspace(0,2*pi,n,endpoint=False)] for r,y in perfil]
    v,f,uv=rejilla(A,cierra_v=True); o=objeto(nombre,v,[q[::-1] for q in f],m,uv,padre=g); mod(o,'EDGE_SPLIT',split_angle=.6); return o
def reloj(padre=None,luz=None):
    g=vacio('reloj',padre=padre); gr=mat('grafito',0x596069,.32,.75); neg=mat('bisel',0x0c0d10,.16,coat=1,coatr=.05); vid=mat('vidrio',0x020304,.05,coat=1,coatr=.02); ace=mat('acero',0xc3cad0,.2,1); si=mat('silicona',0x7a1235,.55,sheen=.15,bump=('ruido',420,.12,.002)); am=mat('ambar',0xffb83c,.5)
    torno('caja',[(.44,-.095),(.475,-.09),(.492,-.07),(.497,-.02),(.497,.05),(.48,.09),(.40,.11),(0,.112)],gr,g)
    torno('aro',[(.415,-.128),(.452,-.127),(.472,-.115),(.478,-.095),(.478,-.08)],ace,g,360,(60,-.014)); torno('bisel',[(.352,-.118),(.36,-.132),(.372,-.137),(.41,-.133),(.424,-.12)],neg,g); torno('vidrio',[(0,-.1262),(.30,-.126),(.345,-.123),(.354,-.118)],vid,g)
    # marcas del bisel: una por minuto, cada cinco más larga y arriba ámbar
    ma=mat('marca',0xe9edf0,.5)
    for i in range(60):
        a=i/60*2*pi; gde=i%5==0; o=caja('marca',am if i in (59,0,1) else ma,.390*math.sin(a),-.1352,.390*math.cos(a),.0085 if gde else .0035,.002,.03 if gde else .017,.0006,1,padre=g); o.rotation_euler=(0,a,0)
    # pulsadores y tornillos
    for a in (.62,0,-.62): o=cil('pulsador',ace if a else am,(.525*math.cos(a),-.005,.525*math.sin(a)),.045,.085,'x',bisel=.012,padre=g); o.rotation_euler=(0,pi/2-a,0)
    for sx in (1,-1):
        for sz in (1,-1): cil('tornillo',ace,(.285*sx,-.083,.46*sz),.022,.012,'y',bisel=.004,padre=g); caja('ranura',neg,.285*sx,-.09,.46*sz,.032,.004,.006,.0005,1,padre=g).rotation_euler=(0,.6*sx,0)
    for s in (1,-1): caja('asa',gr,0,-.0,s*.45,.68,.15,.2,.045,6,padre=g)
    # correa: cae hacia atrás; perfil con nervadura
    for s in (1,-1):
        L=[]; T=np.linspace(0,1,70); th=1.62*T; Y=.0+.62*(1-np.cos(th)); Z=s*(.50+.62*np.sin(th))
        ny=-np.cos(th); nz=s*np.sin(th); W=.30-.06*T**.8
        for t,y,z,a,b,w in zip(T,Y,Z,ny,nz,W):
            pr=[]; 
            for x,h in ((-1,-.02),(-1,.012),(-.965,.03),(-.80,.034),(-.76,.026),(-.3,.024),(0,.0235),(.3,.024),(.76,.026),(.80,.034),(.965,.03),(1,.012),(1,-.02),(.9,-.03),(-.9,-.03)): pr.append((x*w,y+a*h,z+b*h))
            L.append(pr)
        v,f,uv=rejilla(L,cierra_v=True); f=f if s<0 else [q[::-1] for q in f]; o=objeto('correa',v,f,si,uv,padre=g); mod(o,'EDGE_SPLIT',split_angle=.9)
        pass
        ag=mat('agujero',0x2c0613,.8)
        for i in range(5):
            a=.34+i*.2; p=(0,.62*(1-math.cos(a))-math.cos(a)*.0245,s*(.50+.62*math.sin(a))+s*math.sin(a)*.0245)
            for x in ((0,) if s<0 else (-.075,.075)):
                o=cil('ag',ag,(x,p[1],p[2]),.026 if s<0 else .022,.004,'y',padre=g); o.rotation_euler=(pi/2-s*a,0,0); o.scale=(1,1.5,1)
        if s>0:
            a=1.0; R=[]
            for t in np.linspace(a-.07,a+.07,8):
                y=.62*(1-math.cos(t)); z=.50+.62*math.sin(t); q=[(-1,-.03),(-1.05,.0),(-1.0,.045),(0,.047),(1.0,.045),(1.05,0),(1,-.03)]; w=.30-.06*(t/1.62)**.8; R.append([(x*w,y-math.cos(t)*h,z+math.sin(t)*h) for x,h in q])
            v,f,uv=rejilla(R); o=objeto('trabilla',v,[k[::-1] for k in f],si,uv,padre=g); mod(o,'SOLIDIFY',thickness=.014)
    return g
if __name__=='__main__':
    import sys; limpiar(); estudio(1.1,1.0); q=vacio('q',(0,0,0),(0,0,-.0)); reloj(q); camara((0,-8,.0),(0,0,0),15.6); n=int(sys.argv[1]); sacar('r-rel.png',n,n,int(sys.argv[2]))
