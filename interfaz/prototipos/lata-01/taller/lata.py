# El escritorio con la lata de ahorros abierta, la libreta y los pagarés. La mesa es el plano z=0; `-y` es hacia el que mira.
from taller import *
import json, sys, random, cairosvg
import cairocffi as C
from PIL import Image
from bpy_extras.object_utils import world_to_camera_view as pantalla
from escena import nodo_madera, hijos
from paleta import pelota, guardar_s, rgb
R,H=1.0,.74
def lam(w,h,fondo): s=C.ImageSurface(C.FORMAT_RGB24,w,h); c=C.Context(s); c.set_source_rgb(*rgb(fondo)); c.paint(); return s,c
def paletita(c,x,y,e,a,col='#d9372a',mango='#e6b877'):
    c.save(); c.translate(x,y); c.rotate(a); c.scale(e,e); c.set_source_rgb(*rgb(mango)); c.rectangle(-.13,.75,.26,.85); c.fill(); c.set_source_rgb(*rgb(col)); c.arc(0,0,.86,0,7); c.fill(); c.set_source_rgb(*rgb(mango)); c.arc(0,0,.86,.32*pi,.68*pi); c.fill(); c.restore()
def texturas():
    # costado de la lata: guarda de rombos, paletitas y pelotas
    W,h=4096,760; s,c=lam(W,h,'#14615c')
    for y,g,col in ((0,58,'#7a1235'),(58,10,'#ffb83c'),(h-68,10,'#ffb83c'),(h-58,58,'#7a1235')): c.set_source_rgb(*rgb(col)); c.rectangle(0,y,W,g); c.fill()
    n=16
    for i in range(n):
        x=W*(i+.5)/n; c.set_source_rgb(*rgb('#0e4d49')); c.move_to(x-W/n/2,h/2); c.line_to(x,90); c.line_to(x+W/n/2,h/2); c.line_to(x,h-90); c.close_path(); c.fill_preserve(); c.set_source_rgb(*rgb('#e9b44a')); c.set_line_width(5); c.stroke()
        if i%2: 
            c.set_source_rgb(*rgb('#fff3dc')); c.arc(x,h/2,46,0,7); c.fill(); c.set_source_rgb(*rgb('#e9b44a')); c.set_line_width(4); c.arc(x,h/2,64,0,7); c.stroke()
        else: paletita(c,x-26,h/2-26,82,.62,'#c92a22'); paletita(c,x+26,h/2-26,82,-.62,'#ec7a2c')
        for d in (-1,1): c.set_source_rgb(*rgb('#ffcf6e')); c.arc(x+W/n/2,h/2+d*215,11,0,7); c.fill()
    guardar_s(s,'t-lata.png')
    # tapa: sol de rayos, dos paletas cruzadas y la pelota
    N=2048; s,c=lam(N,N,'#7a1235'); c.translate(N/2,N/2)
    c.set_source_rgb(*rgb('#14615c')); c.arc(0,0,900,0,7); c.fill()
    for i in range(32): c.set_source_rgb(*rgb('#1b7a73' if i%2 else '#14615c')); c.move_to(0,0); c.arc(0,0,840,i/32*2*pi,(i+1)/32*2*pi); c.fill()
    c.set_source_rgb(*rgb('#ffb83c')); c.set_line_width(20); c.arc(0,0,870,0,7); c.stroke(); c.set_line_width(7); c.arc(0,0,930,0,7); c.stroke()
    for i in range(44): a=i/44*2*pi; c.arc(965*math.cos(a),965*math.sin(a),13,0,7); c.fill()
    c.set_source_rgb(*rgb('#0e4d49')); c.arc(0,20,600,0,7); c.fill(); c.set_source_rgb(*rgb('#fff0cf')); c.arc(0,20,575,0,7); c.fill()
    [(paletita(c,q*205,-90,238+22,q*-.62,'#4a1020','#4a1020'),paletita(c,q*205,-90,238,q*-.62,'#c4201c' if q<0 else '#e8862c','#a9683a')) for q in (-1,1)]; c.set_source_rgb(*rgb('#ffffff')); c.arc(0,-385,78,0,7); c.fill_preserve(); c.set_source_rgb(*rgb('#d9a441')); c.set_line_width(8); c.stroke()
    guardar_s(s,'t-tapa.png')
    # billetes inventados: guardas y un sol, sin letras ni números
    for k,(a,b,cl) in enumerate((('#6f9f86','#2f5f4c','#dcebdc'),('#a98bc0','#5a3d78','#eee3f3'),('#d99a5b','#8f4d1c','#fbe8cf'))):
        w,h=1240,520; s,c=lam(w,h,cl); c.set_source_rgb(*rgb(a)); c.rectangle(26,26,w-52,h-52); c.fill(); c.set_source_rgb(*rgb(cl)); c.rectangle(60,60,w-120,h-120); c.fill()
        for j in range(26):
            c.set_source_rgba(*rgb(a),.75); c.set_line_width(2.4); c.move_to(60,h/2)
            for x in range(60,w-59,12): c.line_to(x,h/2+(h/2-74)*math.sin(x/88+j*.24)*math.cos(x/310+j*.12))
            c.stroke()
        c.save(); c.translate(w*.72,h/2); c.set_source_rgb(*rgb(cl)); c.arc(0,0,158,0,7); c.fill(); c.set_source_rgb(*rgb(b))
        for j in range(16): c.save(); c.rotate(j/16*2*pi); c.move_to(-15,-84); c.line_to(0,-146); c.line_to(15,-84); c.fill(); c.restore()
        c.arc(0,0,74,0,7); c.fill(); c.set_source_rgb(*rgb(a)); c.arc(0,0,56,0,7); c.fill(); c.restore()
        c.set_source_rgb(*rgb(b)); c.set_line_width(7); c.rectangle(40,40,w-80,h-80); c.stroke()
        for x,y in ((60,60),(w-150,60),(60,h-150),(w-150,h-150)): c.rectangle(x,y,90,90); c.fill()
        guardar_s(s,f't-billete{k}.png')
    # hoja de libreta: renglones y margen
    w,h=1100,1500; s,c=lam(w,h,'#fdf8ea'); rs=np.random.RandomState(2)
    for y in range(150,h-40,62): c.set_source_rgba(.36,.58,.72,.5); c.set_line_width(2.6); c.move_to(0,y); c.line_to(w,y); c.stroke()
    guardar_s(s,'t-hoja-libreta.png')
    # pagaré: papel con guarda, vacío
    w,h=1500,980; s,c=lam(w,h,'#f3e6c4'); 
    for g,l,col in ((34,16,'#7a1235'),(62,4,'#b98a3c')): c.set_source_rgb(*rgb(col)); c.set_line_width(l); c.rectangle(g,g,w-2*g,h-2*g); c.stroke()
    for j in range(18):
        c.set_source_rgba(*rgb('#b98a3c'),.20); c.set_line_width(2); c.move_to(70,h/2)
        for x in range(70,w-69,14): c.line_to(x,h/2+(h/2-90)*math.sin(x/120+j*.35))
        c.stroke()
    guardar_s(s,'t-pagare.png')
def tarro(g):
    ch=mat('chapa',img='t-lata.png',rug=.3,metal=.35,coat=.5,coatr=.15); inn=mat('chapa-int',0xd9b878,.32,.9,bump=('ruido',6,.12,.01)); bo=mat('borde',0xe9c98a,.22,1)
    A=np.linspace(0,2*pi,161); v,f,uv=rejilla([[(r*math.cos(a),r*math.sin(a),z) for r,z in ((R-.02,.0),(R,.02),(R,H-.03),(R-.004,H-.01))] for a in A]); uv[:,1]=np.tile([0,.02,.97,1],161); uv[:,0]*=2; objeto('costado',v,f,ch,uv,padre=g)
    v,f,uv=rejilla([[(r*math.cos(a),r*math.sin(a),z) for r,z in ((R-.012,H-.01),(R-.014,.05),(R-.04,.022),(R*.5,.02),(.001,.02))] for a in A]); objeto('interior',v,[q for q in f],inn,uv,padre=g)
    tubo('borde',[((R-.004)*math.cos(a),(R-.004)*math.sin(a),H) for a in A[:-1]],.02,bo,cierra=True,padre=g); tubo('canal',[(R*math.cos(a),R*math.sin(a),H-.07) for a in A[:-1]],.007,bo,cierra=True,padre=g); tubo('canal',[(R*math.cos(a),R*math.sin(a),.03) for a in A[:-1]],.012,bo,cierra=True,padre=g)
def tapa(g):
    im=mat('tapa',img='t-tapa.png',rug=.45,metal=.1,coat=.2,coatr=.3); bo=mat('borde2',0x7a1235,.3,.4,coat=.5); be=mat('borde3',0xe9c98a,.22,1); A=np.linspace(0,2*pi,161); r1=R+.035
    pf=((.001,.115),(.55,.115),(.60,.128),(.90,.128),(.94,.112),(r1-.03,.108),(r1-.006,.098),(r1,.08),(r1,.005)); v,f,_=rejilla([[(r*math.cos(a),r*math.sin(a),z) for r,z in pf] for a in A]); o=objeto('tapa',v,[q[::-1] for q in f],im,np.c_[v[:,0]/2.1+.5,v[:,1]/2.1+.5],padre=g); mod(o,'SUBSURF',levels=1,render_levels=2); mod(o,'SOLIDIFY',thickness=.012)
    tubo('canto',[(r1*math.cos(a),r1*math.sin(a),.008) for a in A[:-1]],.013,be,cierra=True,padre=g)
def moneda(p,rot,k,padre=None,r=.1,esp=.02):
    m=bpy.data.materials.get(f'moneda{k}') or mat(f'moneda{k}',(0xe0b04a,0xc9ced3,0xb8733c)[k],.26,1); g=vacio('moneda',p,rot,padre=padre); pf=((.001,esp*.8),(r*.3,esp*.8),(r*.86,esp*.8),(r*.89,esp),(r*.975,esp),(r,esp*.86),(r,esp*.12),(r*.97,0),(.001,0))
    v,f,uv=rejilla([[(q*(1+(.008 if i%2 and q>r*.99 else 0))*math.cos(a),q*(1+(.008 if i%2 and q>r*.99 else 0))*math.sin(a),z) for q,z in pf] for i,a in enumerate(np.linspace(0,2*pi,73))]); objeto('m',v,[q[::-1] for q in f],m,uv,padre=g)
    for i in range(8): a=i/8*2*pi; o=caja('rayo',m,r*.56*math.cos(a),r*.56*math.sin(a),esp*.8,r*.1,r*.07,esp*.2,.001,2,padre=g); o.rotation_euler=(0,0,a)
    cil('sol',m,(0,0,esp*.82),r*.36,esp*.24,bisel=.0025,padre=g)
    return g
def billete_m(k): return bpy.data.materials.get(f'billete{k}') or mat(f'billete{k}',img=f't-billete{k}.png',rug=.85)
def rollo(p,rot,k,padre,r=.15,al=.6):
    """Billetes enrollados con una gomita: una espiral de varias vueltas."""
    g=vacio('rollo',p,rot,padre=padre); T=np.linspace(0,5.4*2*pi,320); rs=np.random.RandomState(int(abs(p[0]*991+p[1]*313))+k); fase=rs.rand()*6; P=[]
    for t in T:
        q=.035+(r-.035)*t/T[-1]; q*=1+.02*math.sin(3*t+fase); P.append([(q*math.cos(t+fase),q*math.sin(t+fase),z+.006*math.sin(t*2)*(1 if z>.1 else -1)) for z in (0,al*.33,al*.66,al)])
    v,f,uv=rejilla(P); uv=np.c_[uv[:,0]*3.2,uv[:,1]]; o=objeto('rollo',v,f,billete_m(k),uv,padre=g); mod(o,'SOLIDIFY',thickness=.0035)
    go=bpy.data.materials.get('gomita') or mat('gomita',0xc92a22,.5); 
    for d in (-.012,.012): tubo('gomita',[(r*1.035*math.cos(a),r*1.035*math.sin(a),al*.5+d+.012*math.sin(a*2+d*90)) for a in np.linspace(0,2*pi,24,endpoint=False)],.0085,go,cierra=True,padre=g)
    return g
def suelto(p,rot,k,padre,onda=.05,pliegue=0,w=1.02,h=.43):
    """Un billete suelto: hoja con onda; `pliegue` lo dobla al medio."""
    g=vacio('billete',p,rot,padre=padre); P=[]
    for x in np.linspace(-w/2,w/2,40):
        fila=[]
        for y in np.linspace(-h/2,h/2,12):
            z=onda*math.sin(x*3.4+y*1.3)+onda*.4*math.sin(y*7+x*2); X=x
            if pliegue: a=pliegue*(1 if x>0 else -1)*min(1,abs(x)/.05); X=x*math.cos(pliegue); z+=abs(x)*math.sin(pliegue)
            fila.append((X,y,z))
        P.append(fila)
    v,f,uv=rejilla(P); o=objeto('suelto',v,f,billete_m(k),uv,padre=g); mod(o,'SOLIDIFY',thickness=.004); return g
def fajo(p,rot,k,padre,n=16,w=1.02,h=.43):
    g=vacio('fajo',p,rot,padre=padre); rs=np.random.RandomState(k+n)
    for i in range(n): dx,dy,dr=rs.uniform(-.006,.006),rs.uniform(-.005,.005),rs.uniform(-.004,.004); q=suelto((dx,dy,i*.0095+.01),(0,0,dr),k,g,.003)
    fa=mat('faja',0xf6efdf,.8); e=n*.0095+.02; P=[(-.0,-h/2-.012,.0),(-.0,-h/2-.012,e),(0,h/2+.012,e),(0,h/2+.012,0)]
    v,f,uv=rejilla([[(x,y,z) for _,y,z in P+[P[0]]] for x in (-.12,.12)]); o=objeto('faja',v,f,fa,uv,padre=g,suave=False); mod(o,'SOLIDIFY',thickness=.004); return g
# Lo que hay adentro cae de verdad: cada pieza se suelta sobre la lata y se guarda dónde quedó apoyada, así nada se atraviesa.
def piezas(n):
    """Qué se suelta en cada nivel y desde dónde: (tipo, variante, lugar, giro)."""
    rs=np.random.RandomState(7+n); L=[]
    hx=[(x*.33+(y%2)*.165,y*.29) for y in range(-3,4) for x in range(-4,5)]; hx=sorted((q for q in hx if math.hypot(*q)<.80),key=lambda q:(-q[1],q[0])); alta=[.75]
    def monedas(c,frente=1):
        for k in range(c):
            while True:
                x,y=rs.uniform(-.8,.8,2)
                if math.hypot(x,y)<.82 and y<frente: break
            L.append(('moneda',int(rs.choice(3,p=[.5,.3,.2])),(x,y,.08+.045*k),(rs.uniform(-.2,.2),rs.uniform(-.2,.2),rs.rand()*6)))
        alta[0]=max(alta[0],.3+.045*c)
    def encima(tipo,k,x,y,a,rx=0,ry=0): alta[0]+=.34; L.append((tipo,k,(x,y,alta[0]),(rx,ry,a)))
    if n==1: monedas(34); encima('suelto',0,-.05,.12,.5)
    if n==2: monedas(38); encima('suelto',0,-.15,.2,.5); encima('suelto',2,.15,-.2,-.35); encima('rollo',0,.2,.35,.6,pi/2)
    if n==3:
        for i,q in enumerate(hx[:9]): L.append(('rollo',(0,1,2,0,0,2,1,0,2)[i],(*q,.03),(0,0,i)))
        monedas(34,-.28); encima('suelto',0,-.1,-.46,.1); encima('suelto',2,.12,-.44,-.25)
    if n>=4:
        for q in hx: L.append(('rollo',int(rs.randint(3)),(*q,.03),(0,0,rs.rand()*6)))
        alta[0]=.8
    if n==4: encima('fajo',0,-.22,.2,-.35); encima('suelto',1,.12,-.15,.4)
    if n==5:
        for q in (('fajo',0,-.3,.38,-.2),('fajo',2,-.15,-.42,.12),('fajo',1,.42,.05,1.3),('fajo',2,.1,.42,.1),('fajo',0,.05,-.2,.75),('fajo',1,-.4,-.05,1.5)): encima(*q)
        for k,x,y,a in ((2,-.1,.25,.7),(1,.38,-.38,-.3),(0,-.42,-.3,1.4),(2,.35,.3,.2),(1,0,0,-.6)): encima('rollo',k,x,y,a,pi/2)
        for q in (('suelto',1,.3,.3,.25),('suelto',0,-.3,-.15,1.1),('suelto',2,.15,-.4,-.35)): encima(*q)
        for k in range(3): encima('moneda',k,.12*k-.1,-.1+.15*k,0)
    return L
FAJO=16; ALTO_FAJO=FAJO*.0095+.03
MOLDES={'moneda':('CYLINDER',.021,.6),'rollo':('CYLINDER',.61,1.2),'fajo':('BOX',ALTO_FAJO,2.5),'suelto':('BOX',.05,.25)}  # forma, alto y peso
def caer(n):
    """Suelta las piezas del nivel y devuelve dónde quedó cada una (se guarda en caida-N.json)."""
    f=f'caida-{n}.json'
    if os.path.exists(f) and os.path.getmtime(f)>os.path.getmtime('lata.py'): return json.load(open(f))
    limpiar(); s=bpy.context.scene; bpy.ops.rigidbody.world_add(); w=s.rigidbody_world; w.substeps_per_frame=30; w.solver_iterations=60; w.point_cache.frame_end=420; m=mat('x'); O=[]
    def cuerpo(o,tipo,forma,masa=1,roce=.7):
        bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.rigidbody.object_add(type=tipo); o.select_set(False); b=o.rigid_body; b.collision_shape=forma; b.friction=roce; b.restitution=.02; b.use_margin=True; b.collision_margin=.002; b.mass=masa; b.linear_damping=.12; b.angular_damping=.35
    cuerpo(caja('piso',m,0,0,-.069,2.4,2.4,.2,0),'PASSIVE','BOX')
    for i in range(56):  # la pared; arriba del borde se abre, para que lo que rebalsa pueda asomar
        a=i/56*2*pi
        for z,al,inc,r in ((H/2,H,0,R-.022),(H+.75,1.52,.16,R+.11)) : o=caja('pared',m,(r+.05)*math.cos(a),(r+.05)*math.sin(a),z,.1,.13,al,0); o.rotation_euler=Euler((0,inc,a),'XYZ'); cuerpo(o,'PASSIVE','BOX',roce=.35)
    P=piezas(n)
    for t,k,p,g in P:
        forma,al,peso=MOLDES[t]; o=cil(t,m,p,.105 if t=='moneda' else .160,al,seg=32) if forma=='CYLINDER' else caja(t,m,*p,1.04,.45,al,0)
        q=Euler(g).to_matrix(); o.rotation_euler=g; o.location=Vector(p)+q@Vector((0,0,al/2)); cuerpo(o,'ACTIVE',forma,peso); O.append((o,al))
    s.frame_end=420
    for c in range(1,421): s.frame_set(c)
    e=bpy.context.evaluated_depsgraph_get(); D=[]
    for (o,al),(t,k,_,_) in zip(O,P): M=o.evaluated_get(e).matrix_world@Matrix.Translation((0,0,-al/2)); D.append([t,k,[list(r) for r in M]])
    json.dump(D,open(f,'w')); print('nivel',n,'más alto',max(d[2][2][3] for d in D),'afuera',sum(math.hypot(d[2][0][3],d[2][1][3])>1.2 or d[2][2][3]<-.1 for d in D)); return D
def contenido(n,g,D=None):
    """Lo que hay adentro según cuánta plata: 0 vacía … 5 rebalsa. `D` es lo que devolvió `caer`."""
    if n==0:
        moneda((.25,-.2,.022),(0,0,1),0,g); bo=mat('boton',0xb03a55,.35,coat=.4); q=vacio('boton',(-.35,.1,.022),(0,0,.4),padre=g); v,f,uv=rejilla([[(r*math.cos(a),r*math.sin(a),z) for r,z in ((.001,.012),(.05,.012),(.07,.024),(.09,.018),(.094,.004))] for a in np.linspace(0,2*pi,49)]); objeto('boton',v,[t[::-1] for t in f],bo,uv,padre=q)
        for a in range(4): cil('ag',mat('agb',0x2a0a12,.9),(.024*math.cos(a*pi/2+.78),.024*math.sin(a*pi/2+.78),.0122),.0095,.003,padre=q)
        tubo('gomita-s',[(.05+.2*math.cos(a)*(1+.25*math.sin(3*a)),.42+.13*math.sin(a),.032) for a in np.linspace(0,2*pi,18,endpoint=False)],.009,mat('gomi',0xc92a22,.5),cierra=True,padre=g)
        tubo('clip',[(-.05,-.5,.03),(-.05,-.28,.03),(.0,-.24,.03),(.045,-.28,.03),(.045,-.47,.03),(.01,-.505,.03),(-.022,-.47,.03),(-.022,-.31,.03)],.007,mat('clipm',0xc9d0d6,.2,1),padre=g); return
    for i,(t,k,M) in enumerate(D):
        q=vacio('pieza',padre=g); q.matrix_basis=Matrix(M)
        if t=='moneda': moneda((0,0,0),(0,0,0),k,q)
        elif t=='rollo': rollo((0,0,.005),(0,0,0),k,q,.15,.6)
        elif t=='fajo': fajo((0,0,.008),(0,0,0),k,q,FAJO)
        else: suelto((0,0,.025),(0,0,0),k,q,.013)
def libreta(g,W=1.36,L=1.9):
    """Libreta abierta con espiral al medio; las hojas quedan casi planas para que el juego escriba encima."""
    ta=mat('tapa-l',0x8a1a3c,.6,bump=('ruido',60,.2,.002)); ho=mat('hoja-l',img='t-hoja-libreta.png',rug=.9); ca=mat('canto-l',0xf1e8d3,.9,bump=('onda',(1,1,60),.8,.004)); al=mat('alambre',0x8d959c,.25,1); ag=mat('agu',0x4a3b30,1)
    for s in (-1,1):
        caja('tapa',ta,s*(W/2+.05),0,.018,W+.06,L+.08,.022,.012,padre=g); caja('hojas',ca,s*(W/2+.05),0,.06,W-.02,L-.01,.062,.006,2,padre=g)
        P=[[(s*(.055+W*u),L*(v-.5),.0935+.016*math.sin(u*pi)*(1-.3*v)+.012*u*u*(v-.4)) for v in np.linspace(0,1,14)] for u in np.linspace(0,1,24)]; v,f,uv=rejilla(P); objeto('hoja',v,f if s>0 else [q[::-1] for q in f],ho,uv,padre=g)
        P=[[(s*(.05+(W-.012)*u),L*(v-.5)-.012,.0905+.012*math.sin(u*pi)) for v in np.linspace(0,1,6)] for u in np.linspace(0,1,12)]; v,f,uv=rejilla(P); objeto('hoja2',v,f if s>0 else [q[::-1] for q in f],mat('h2',0xf4ecd8,.9),uv,padre=g)
    for i in range(21):
        y=-L/2+.09+i*(L-.18)/20
        for s in (-1,1): cil('ag',ag,(s*.095,y,.0975),.02,.004,padre=g)
        tubo('aro',[(.1*math.cos(a),y+.012*math.sin(a),.085+.085*math.sin(a)) for a in np.linspace(-.25,pi+.25,16)],.0095,al,padre=g)
def pagares(g,w=1.5,h=.98):
    pa=mat('pagare',img='t-pagare.png',rug=.85); rs=np.random.RandomState(3)
    for i in range(4):
        q=vacio('pag',(rs.uniform(-.02,.02)*(3-i),rs.uniform(-.02,.02)*(3-i),.006+i*.007),(0,0,(3-i)*.035*(-1)**i),padre=g); P=[[(w*(u-.5),h*(v-.5),.02*(v<.0)+.012*math.sin(u*pi)*(1-v)+.03*(1-v)**4*u*u) for v in np.linspace(0,1,14)] for u in np.linspace(0,1,20)]; v,f,uv=rejilla(P); objeto('pag',v,f,pa,uv,padre=q)
    # broche de oficina
    ne=mat('broche',0x1b1d22,.35,.5,coat=.4); cr=mat('bcr',0xd5dbe0,.18,1); v,f,uv=rejilla([[(x,h/2-.10+.0+y,z) for y,z in ((0,.045),(.04,.075),(.14,.13),(.17,.12),(.17,-.0))] for x in (-.2,.2)]); o=objeto('broche',v,f,ne,uv,padre=g,suave=False); mod(o,'SOLIDIFY',thickness=.016); mod(o,'BEVEL',width=.006,segments=2)
    tubo('asa',[(-.13,h/2+.07,.13),(-.12,h/2-.08,.2),(-.07,h/2-.2,.19),(.07,h/2-.2,.19),(.12,h/2-.08,.2),(.13,h/2+.07,.13)],.011,cr,padre=g)
def birome(g):
    b=mat('birome',0x7a1235,.25,coat=.8); o=mat('biro',0xe0b04a,.22,1); cil('cuerpo',b,(0,0,.055),.055,1.15,'x',padre=g); cil('punta',o,(-.66,0,.055),.055,.2,'x',r2=.012,padre=g).rotation_euler=(0,-pi/2,0); cil('aro',o,(.12,0,.055),.0575,.035,'x',padre=g); cil('cola',o,(.6,0,.055),.05,.06,'x',bisel=.012,padre=g); cil('pulsa',o,(.67,0,.055),.026,.09,'x',padre=g); caja('clip',o,.4,0,.118,.4,.035,.012,.005,padre=g); caja('clip2',o,.585,0,.09,.03,.03,.06,.005,padre=g)
def mesa(ancho,alto):
    m=nodo_madera('mesa',(0x4a2512,0x71401f,0x96602f),'x',.4,.3,1.1)
    n=max(3,round(alto/1.15)); w=alto/n
    for i in range(n): caja('tabla',m,0,-alto/2+w*(i+.5),-.05,ancho,w-.006,.1,.008,3)
    caja('bajo',mat('bajo',0x120804,1),0,0,-.2,ancho,alto,.1,0)
FICHA={}
def esquinas(g,x0,y0,x1,y1,z): return [tuple(g.matrix_world@Vector(q)) for q in ((x0,y1,z),(x1,y1,z),(x1,y0,z),(x0,y0,z))]
def armar(cual,nivel):
    D=caer(nivel) if nivel else None; limpiar(); pc=cual=='pc'; mesa(12,9) if pc else mesa(9,12)
    P=dict(lata=((-1.93,.1,0),-.1),tapa=((-3.0,1.86,.0),.35),lib=((1.12,.47,0),-.03,1.16),pag=((2.55,-1.35,0),.09,.86),bir=((.72,-1.3,0),.16)) if pc else dict(lata=((-.28,1.55,0),-.1),tapa=((1.32,2.90,0),.35),lib=((0,-.78,0),-.03,.93),pag=((.52,-2.32,0),.06,.86),bir=((-.88,-2.2,0),1.25))
    g=vacio('lata',P['lata'][0],(0,0,P['lata'][1])); tarro(g); c=vacio('cont',padre=g); contenido(nivel,c,D); FICHA['lata']=g
    t=vacio('tapa',P['tapa'][0],(0,0,P['tapa'][1])); tapa(t); t.rotation_euler=(.0,0,P['tapa'][1]) 
    l=vacio('lib',P['lib'][0],(0,0,P['lib'][1]),P['lib'][2]); libreta(l); FICHA['lib']=l; q=vacio('pag',P['pag'][0],(0,0,P['pag'][1]),P['pag'][2]); pagares(q); FICHA['pag']=q; b=vacio('bir',P['bir'][0],(0,0,P['bir'][1]),.9); birome(b)
    for x,y,k in (((-.62,-1.2,0),(-.44,-1.36,1),(-2.75,-1.32,2),(-2.93,-1.2,0)) if pc else ((1.15,.62,0),(1.3,.44,1),(-1.35,-2.62,2))): moneda((x,y,0),(0,0,x*3),k)
    pelota((-3.12,-.85,.17) if pc else (-1.32,.52,.15),.17 if pc else .15,rot=(.5,.3,.9))
    mundo(.45,0xfff2e2,0x6a5444); area((-4.2,3.4,5.2),(0,0,0),1.5,430,0xffe2bd); area((4.5,-2.5,5),(0,0,0),2.6,120,0xd8e8ff); area((0,5.5,2.4),(0,0,0),2,90,0xffc890)
    # la mira desde arriba y un poco de frente
    an,ra,cy=(7.05,16/9,.0) if pc else (3.3,1290/2400,-.12); d=17; a=math.radians(27); cam=camara((0,cy-d*math.sin(a),d*math.cos(a)),(0,cy,.1),10); cam.data.sensor_fit='HORIZONTAL'; cam.data.angle_x=2*math.atan(an/2/d); return cam,ra
def zonas(cam,w,h):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; bpy.context.view_layer.update(); P=lambda q:(lambda k:(round(k.x,4),round(1-k.y,4)))(pantalla(s,cam,Vector(q)))
    g=FICHA['lata'].matrix_world; q=[P(g@Vector((R*1.03*math.cos(a),R*1.03*math.sin(a),z))) for a in np.linspace(0,2*pi,40) for z in (0,H)]; l=FICHA['lib']; W,L=1.36,1.9
    top=[P(g@Vector((1.22*math.cos(a),1.22*math.sin(a),z))) for a in np.linspace(0,2*pi,40) for z in (.3,1.35)]
    return dict(lata=[min(a for a,_ in q),min(b for _,b in q),max(a for a,_ in q),max(b for _,b in q)],contenido=[min(a for a,_ in top),min(b for _,b in top),max(a for a,_ in top),max(b for _,b in top)],hojaI=[P(v) for v in esquinas(l,-W-.03,-L/2+.03,-.15,L/2-.03,.1)],hojaD=[P(v) for v in esquinas(l,.15,-L/2+.03,W+.03,L/2-.03,.1)],pagare=[P(v) for v in esquinas(FICHA['pag'],-.69,-.43,.69,.43,.035)])
def tomar(cual,ancho,m,nivel=3,recorte=False):
    cam,ra=armar(cual,nivel); h=round(ancho/ra); Z=zonas(cam,ancho,h); json.dump(Z,open(f'z-lata-{cual}.json','w')); s=bpy.context.scene; s.render.film_transparent=False; s.render.use_simplify=True; s.render.simplify_subdivision_render=1
    if recorte:
        x0,y0,x1,y1=Z['contenido']; s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x=max(0,x0); s.render.border_max_x=min(1,x1); s.render.border_min_y=max(0,1-y1); s.render.border_max_y=min(1,1-y0)
    sacar(f'l-{cual}{"-n%d"%nivel if recorte else ""}.png',ancho,h,m)
def heroe(nivel,l,m):
    D=caer(nivel) if nivel else None; limpiar(); estudio(2.1,1.0); g=vacio('g',(0,0,-.42),(0,0,.12)); tarro(g); contenido(nivel,g,D); t=vacio('t',(1.12,.55,-.10),(1.08,.28,.5),padre=None); 
    camara((0,-8.8,6.0),(.16,.25,.22),20.5); bpy.data.objects.remove(t); t=vacio('t',(.5,1.42,.42),(1.25,0,-.2)); tapa(t); s=bpy.context.scene; s.render.use_simplify=True; s.render.simplify_subdivision_render=1; sacar(f'l-heroe{nivel}.png',l,l,m)
if __name__=='__main__':
    if not os.path.exists('t-lata.png') or '--tex' in sys.argv: texturas()
    q=sys.argv[1]
    if q=='heroe': heroe(int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]))
    else: tomar(q,int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),'recorte' in sys.argv)
