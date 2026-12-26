# Las cosas del club y de la pieza: maderas, toallas, vincha, botiquín, bolso, botella y pelotas. Coordenadas: x, alto y hacia el que mira; `p` las pasa a Blender.
from taller import *
import json, sys, cairosvg
from bpy_extras.object_utils import world_to_camera_view as pantalla
from vestir import camiseta, tela_del_club
from zapatilla import zapatilla
from paleta import paleta, pelota, fuente, rgb
from reloj import reloj
import cairocffi as C
p=lambda x,y,z:(x,-z,y)
def nodo_madera(nombre,tonos,eje='z',rug=.46,coat=.18,esc=1):
    m=bpy.data.materials.new(nombre); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]; N=lambda t,**k:(lambda q:[setattr(q,a,v) for a,v in k.items()] and q or q)(n.new(t))
    co=N('ShaderNodeTexCoord'); oi=N('ShaderNodeObjectInfo'); su=N('ShaderNodeVectorMath'); mu=N('ShaderNodeVectorMath'); mu.operation='SCALE'; mu.inputs[0].default_value=(7.3,3.1,11.7); l.new(oi.outputs['Random'],mu.inputs['Scale']); l.new(co.outputs['Object'],su.inputs[0]); l.new(mu.outputs[0],su.inputs[1])
    def mp(s,al): 
        q=N('ShaderNodeMapping'); q.inputs['Scale'].default_value=tuple((al if e==eje else s)*esc for e in 'xyz'); l.new(su.outputs[0],q.inputs[0]); return q
    g=N('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=1; g.inputs['Detail'].default_value=3; g.inputs['Distortion'].default_value=.6; l.new(mp(2.6,.32).outputs[0],g.inputs[0])
    an=N('ShaderNodeMath'); an.operation='MULTIPLY'; an.inputs[1].default_value=13; l.new(g.outputs[0],an.inputs[0]); fr=N('ShaderNodeMath'); fr.operation='PINGPONG'; fr.inputs[1].default_value=1; l.new(an.outputs[0],fr.inputs[0])
    fi=N('ShaderNodeTexNoise'); fi.inputs['Scale'].default_value=1; fi.inputs['Detail'].default_value=5; l.new(mp(85,2.2).outputs[0],fi.inputs[0])
    ma=N('ShaderNodeMix'); ma.data_type='FLOAT'; ma.inputs[0].default_value=.42; l.new(fr.outputs[0],ma.inputs[2]); l.new(fi.outputs[0],ma.inputs[3])
    r=N('ShaderNodeValToRGB'); l.new(ma.outputs[0],r.inputs[0]); cr=r.color_ramp; cr.elements[0].position=.12; cr.elements[0].color=lin(tonos[0]); cr.elements[1].position=.85; cr.elements[1].color=lin(tonos[2]); q=cr.elements.new(.42); q.color=lin(tonos[1])
    hs=N('ShaderNodeHueSaturation'); mr=N('ShaderNodeMapRange'); mr.inputs[3].default_value=.86; mr.inputs[4].default_value=1.1; l.new(oi.outputs['Random'],mr.inputs[0]); l.new(mr.outputs[0],hs.inputs['Value']); l.new(r.outputs[0],hs.inputs['Color']); l.new(hs.outputs[0],b.inputs['Base Color'])
    bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.004; l.new(ma.outputs[0],bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rug; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.35; return m
ROBLE=(0x80512f,0xb27c4e,0xcd9d6e); FONDO=(0x5c361f,0x85552f,0xa0714a); OSCURO=(0x2c0f08,0x4d1f10,0x6b3019)
def gancho(x,y,z):
    la=mat('laton-g',0xe0a43c,.24,1); caja('chapa',la,*p(x,y,z),.055,.012,.1,.006); 
    for k in (-.034,.034): cil('tor',mat('tg',0x8a6320,.3,1),p(x,y+k,z+.008),.007,.004,'y')
    tubo('gancho',[p(x,y-.01,z+.006),p(x,y-.03,z+.05),p(x,y-.028,z+.085),p(x,y,z+.1),p(x,y+.018,z+.098)],.0085,la)
    cil('cola',la,p(x,y+.02,z+.098),.0125,.012,bisel=.004)
def tela_m(n,c,esc=300,**k): return mat(n,c,.85,sheen=.3,bump=('malla',esc,.4,.0015),**k)
def toalla(g,y,c,franja,w=1.14,d=.62):
    """Una toalla doblada: tres vueltas con el lomo redondeado hacia adelante."""
    rs=np.random.RandomState(int(y*1000)+3); m=mat('toalla%x'%c,c,1,sheen=.7,bump=('ruido',95,.9,.012)); m2=mat('franja%x'%franja,franja,.9,sheen=.4,bump=('ruido',95,.5,.008))
    for k in range(3):
        P=[]; h=.036
        for x in np.linspace(-w/2,w/2,60):
            pr=[]; b=.004*math.sin(x*9+k*2+y*30)+.003*math.sin(x*23+k)
            for a in np.linspace(pi/2,1.5*pi,12): pr.append((x,-d/2+.02+math.cos(a)*h*.55*1.5+b,y+.02+k*h+math.sin(a)*h*.52+b*.6))
            pr+=[(x,d/2,y+.02+k*h-h*.5),(x,d/2,y+.02+k*h+h*.5)]; P.append(pr)
        v,f,uv=rejilla(P,cierra_v=True); q=len(P[0]); f+=[tuple(range(q)),tuple(range(len(v)-q,len(v)))[::-1]]; o=objeto('toalla',v,[t[::-1] for t in f],m,uv,padre=g); o.data.materials.append(m2)
        for t in o.data.polygons: t.material_index=1 if .30<abs(t.center.x-.0)<.36 or .38<abs(t.center.x)<.4 else 0
def vincha(g):
    m=mat('felpa',0x8a1a3c,1,sheen=1,bump=('ruido',62,1,.014)); m2=mat('felpa2',0xf0a830,1,sheen=.7,bump=('ruido',62,.8,.01))
    for ma,h,e in ((m,.125,.05),(m2,.02,.0565)):
        P=[[(math.cos(a)*(.47+e*math.copysign(abs(math.cos(t))**.5,math.cos(t))+.006*math.sin(a*9))*1.06,-math.sin(a)*(.47+e*math.copysign(abs(math.cos(t))**.5,math.cos(t))+.006*math.sin(a*9))*.9,.13+h*math.copysign(abs(math.sin(t))**.45,math.sin(t))+.008*math.sin(a*3)) for t in np.linspace(0,2*pi,26,endpoint=False)] for a in np.linspace(0,2*pi,150,endpoint=False)]
        v,f,uv=rejilla(P,True,True); objeto('vincha',v,f,ma,uv,padre=g)
def botiquin(g):
    b=mat('plastico',0xf3f0e8,.34,coat=.5,coatr=.15); r=mat('cruz',0xd4281f,.34,coat=.5); me=mat('metal',0xb9c0c6,.28,1); caja('cuerpo',b,0,0,.21,1,.42,.42,.06,6,padre=g); caja('tapa',b,0,0,.56,1.012,.432,.24,.06,6,padre=g); caja('junta',mat('junta',0x9d9a92,.6),0,0,.435,1.0,.42,.02,.004,padre=g)
    caja('c1',r,0,-.212,.235,.27,.012,.09,.008,padre=g); caja('c2',r,0,-.212,.235,.09,.0125,.27,.008,padre=g)
    for x in (-.31,.31): caja('traba',me,x,-.225,.44,.11,.02,.15,.012,padre=g); caja('traba2',me,x,-.238,.475,.075,.012,.045,.006,padre=g); cil('rem',me,(x,-.237,.405),.012,.006,'y',padre=g)
    tubo('manija',[(-.2,0,.66),(-.2,0,.76),(-.17,0,.82),(-.1,0,.83),(.1,0,.83),(.17,0,.82),(.2,0,.76),(.2,0,.66)],.026,mat('manija',0x7e868d,.45),padre=g)
    for x in (-.2,.2): caja('base-m',me,x,0,.683,.1,.09,.02,.008,padre=g)
def bolso(g):
    """Bolso de entrenamiento: rollo con costados redondos, cierre, bolsillo con el escudo y correas cosidas."""
    t=tela_m('lona',0x1b3150,170); t2=tela_m('lona2',0x7a1235,170); co=mat('correa',0xd98a2b,.7,bump=('onda',200,.4,.002)); cr=mat('cierre',0xc9cfd4,.25,1); R=.265
    def sup(x,a,e=0): 
        k=abs(x)/.68; f=max(0,1-k**7)**.35; r=(R+e)*(f if k>.6 else 1); r*=1+.012*math.sin(x*14+a*3)+.01*math.sin(x*6-a*5); y=-math.cos(a)*r*1.02; z=math.sin(a)*r*.98; z=max(z,-R*.88) ; return (x,y,z+R*.88)
    X=.68*np.sin(np.linspace(-pi/2,pi/2,110)); v,f,uv=rejilla([[sup(x,a) for a in np.linspace(0,2*pi,80,endpoint=False)] for x in X],cierra_v=True); objeto('bolso',v,f,t,uv,padre=g)
    def cinta(x0,x1,a0,a1,m,e=.006,n=40): v,f,uv=rejilla([[sup(x,a,e) for a in np.linspace(a0,a1,n)] for x in np.linspace(x0,x1,max(2,int(abs(x1-x0)*50)))]); o=objeto('cinta',v,f,m,uv,padre=g); mod(o,'SOLIDIFY',thickness=.008,offset=0); return o
    cinta(-.24,.24,-.55,.62,t2,.02); 
    for x in (-.33,.33): cinta(x-.035,x+.035,-.85,1.9,co,.012,60)
    for s in (-1,1): cinta(s*.6-.02,s*.6+.02,-.9,3.9,co,.008,70)
    ci=lambda a,x0,x1,e:tubo('zip',[sup(x,a,e) for x in np.linspace(x0,x1,16)],.0065,cr,padre=g); ci(1.32,-.56,.56,.004); ci(.5,-.21,.21,.027)
    for x,a,e in ((.45,1.32,.012),(-.17,.5,.034)): q=sup(x,a,e); caja('tirador',co,q[0],q[1]-.01,q[2]-.03,.016,.008,.055,.004,padre=g)
    for z in (1,-1): tubo('manija',[(-.33,-z*.09,.44),(-.31,-z*.11,.56),(-.2,-z*.1,.655),(0,-z*.09,.68),(.2,-z*.1,.655),(.31,-z*.11,.56),(.33,-z*.09,.44)],.02,co,padre=g)
    caja('agarre',t2,0,-.092,.68,.18,.055,.055,.02,padre=g)
    cairosvg.svg2png(url=f's-{CLUB}.svg',write_to='t-escudo.png',output_width=600); e=mat('parche',img='t-escudo.png',rug=.7); n=e.node_tree.nodes; im=[x for x in n if x.type=='TEX_IMAGE'][0]; e.node_tree.links.new(im.outputs['Alpha'],[x for x in n if x.type=='BSDF_PRINCIPLED'][0].inputs['Alpha'])
    L=.105; v,f,_=rejilla([[sup(x,a,.027) for a in np.linspace(-.42,.42,16)] for x in np.linspace(-L,L,12)]); uv=np.stack(np.meshgrid(np.linspace(0,1,12),np.linspace(0,1,16),indexing='ij'),-1).reshape(-1,2); objeto('parche',v,f,e,uv,padre=g)
def botella(g):
    a=mat('alum',0x178a83,.3,.55,coat=.6,coatr=.12); ne=mat('tapa-b',0x1a1e25,.45); am=mat('silic',0xffb83c,.6); P=[(0,0),(.095,0),(.108,.006),(.113,.02),(.113,.335),(.108,.37),(.085,.405),(.062,.425),(.058,.45)]
    v,f,uv=rejilla([[(r*math.cos(t),r*math.sin(t),z) for t in np.linspace(0,2*pi,72,endpoint=False)] for r,z in P],cierra_v=True); o=objeto('botella',v,[q[::-1] for q in f],a,uv,padre=g); mod(o,'SUBSURF',levels=2,render_levels=2)
    cil('rosca',mat('ac',0xcfd5da,.2,1),(0,0,.452),.061,.018,padre=g); cil('tapa',ne,(0,0,.5),.068,.085,bisel=.012,padre=g); 
    for i in range(24): t=i/24*2*pi; caja('es',ne,.068*math.cos(t),.068*math.sin(t),.495,.007,.007,.06,.002,2,padre=g)
    tubo('asa',[(-.05,0,.54),(-.04,0,.585),(0,0,.6),(.04,0,.585),(.05,0,.54)],.012,am,padre=g); cil('aro-s',am,(0,0,.055),.1165,.05,bisel=.006,padre=g)
    s=C.ImageSurface(C.FORMAT_RGB24,1600,400); c=C.Context(s); c.set_source_rgb(*rgb('#178a83')); c.paint(); c.set_source_rgb(*rgb('#fff3dc'))
    from paleta import guardar_s
    for i in range(9): c.rectangle(0,60+i*4,1600,1.4) if i%2 else None
    c.fill(); fuente(c,'¡DALE!',400,250,150,'#fff3dc'); fuente(c,'¡DALE!',1200,250,150,'#fff3dc'); guardar_s(s,'t-botella.png')
    v,f,uv=rejilla([[(.1136*math.cos(t),.1136*math.sin(t),z) for z in (.13,.30)] for t in np.linspace(0,2*pi,73)]); objeto('rotulo',v,f,mat('rot',img='t-botella.png',rug=.3,metal=.3,coat=.6),np.c_[(uv[:,0]+.0)*1,uv[:,1]],padre=g)
def soporte(g,h):
    te=mat('gamuza',0x2a2f39,.9,sheen=.6,bump=('ruido',300,.3,.004)); ba=nodo_madera('base-r',OSCURO,'x',.3,.6,3); caja('almohada',te,0,.52,h,.56,.9,2.1,.42,10,padre=g); caja('pie',ba,0,.5,h-1.13,.95,1.0,.11,.03,5,padre=g)
def tubo_pelotas(g,r=.05):
    v=mat('tubo-p',0xffffff,.05,Transmission_Weight=1,IOR=1.2); ta=mat('tapa-p',0xec4833,.4); 
    for i in range(3): pelota((0,0,.012+r+i*2*r),r*.98,padre=g,rot=(.2*i,.3,.9*i))
    cil('tapa',ta,(0,0,.006),r*1.12,.014,bisel=.003,padre=g); cil('tapa',ta,(0,0,6*r+.022),r*1.12,.022,bisel=.004,padre=g); o=cil('tubo',v,(0,0,3*r+.012),r*1.08,6*r,padre=g); o.data.polygons.foreach_get
def hijos(g):
    r=[]; 
    for c in g.children: r+=[c]+hijos(c)
    return r
