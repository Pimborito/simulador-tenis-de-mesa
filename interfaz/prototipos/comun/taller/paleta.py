# La paleta: madera de cinco láminas, gomas con su esponja, cinta de canto y mango con moldura. Alto total 1.
from taller import *
import cairocffi as C
from PIL import Image
rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
R=.29; CZ=.70  # radio y centro de la hoja
def fuente(c,t,x,y,tam,col,neg=True,esp=0,cen=True):
    c.select_font_face('DejaVu Sans',C.FONT_SLANT_OBLIQUE,C.FONT_WEIGHT_BOLD if neg else C.FONT_WEIGHT_NORMAL); c.set_font_size(tam); e=c.text_extents(t); c.move_to(x-(e[2]/2 if cen else 0),y); c.set_source_rgba(*rgb(col),1); c.show_text(t)
def guardar_s(s,n): h,w=s.get_height(),s.get_width(); Image.fromarray(np.frombuffer(s.get_data(),np.uint8).reshape(h,s.get_stride()//4,4)[:,:w,2::-1].copy()).save(n)
def vetas(n,base,osc,cla,W=700,H=1400,sem=1):
    rs=np.random.RandomState(sem); s=C.ImageSurface(C.FORMAT_RGB24,W,H); c=C.Context(s); c.set_source_rgb(*rgb(base)); c.paint()
    for i in range(420):
        x=rs.rand()*W; a=rs.uniform(-18,18); c.set_source_rgba(*rgb(osc if rs.rand()<.6 else cla),rs.uniform(.06,.28)); c.set_line_width(rs.uniform(.6,3)); c.move_to(x,0); c.curve_to(x+a,H*.3,x-a,H*.6,x+a*.5,H); c.stroke()
    guardar_s(s,n)
def goma_img():
    s=C.ImageSurface(C.FORMAT_RGB24,1600,1600); c=C.Context(s); c.set_source_rgb(*rgb('#c4161c')); c.paint()
    # marcas de juego: roces suaves de la pelota
    rs=np.random.RandomState(4)
    for i in range(46):
        x,y=rs.normal(800,260),rs.normal(700,240); g=C.RadialGradient(x,y,0,x,y,rs.uniform(26,70)); g.add_color_stop_rgba(0,1,.75,.7,.07); g.add_color_stop_rgba(1,1,.75,.7,0); c.set_source(g); c.paint()
    # franja del nombre, abajo contra el mango (marca inventada)
    c.set_source_rgba(*rgb('#8f0d13'),1); c.rectangle(0,1318,1600,5); c.fill(); fuente(c,'LLAMARADA',800,1378,56,'#ffd9a0'); fuente(c,'spin · control',800,1415,26,'#f3a58c',False)
    guardar_s(s,'t-goma.png')
from scipy.interpolate import PchipInterpolator as Pc
an=Pc([0,.03,.12,.25,.36,.43],[.071,.0705,.058,.0485,.0505,.0545]); gr=Pc([0,.03,.12,.25,.36,.43],[.047,.047,.043,.041,.0415,.043])
def contorno(r,ry,n=240,corte=None,ancho=.052):
    """Hoja: casi un círculo que abajo entra al mango. Si `corte`, la goma termina recta a esa altura."""
    P=[]
    for a in np.linspace(-pi/2,1.5*pi,n,endpoint=False):
        x=r*math.copysign(abs(math.cos(a))**.97,math.cos(a)); z=CZ+ry*math.sin(a); P.append((x,z))
    P=np.array(P)
    if corte is not None: P[:,1]=np.maximum(P[:,1],corte); return P
    h=[(-ancho,.36),(ancho,.36)]; d=P[(P[:,1]>CZ-ry*.93)]; i=np.argmax(np.linalg.norm(np.diff(np.vstack([d,d[:1]]),axis=0),axis=1)); d=np.roll(d,-(i+1),0); cu=lambda a,b,c:[tuple((1-t)**2*np.array(a)+2*t*(1-t)*np.array(b)+t*t*np.array(c)) for t in np.linspace(0,1,12)[1:-1]]
    a,b=d[-1],d[0]; s=np.sign(a[0]); return np.vstack([d,cu(a,(s*ancho*1.02,.405),(s*ancho,.37)),[(s*(an(z)-.0006),z) for z in np.linspace(.36,.001,30)],[(-s*(an(z)-.0006),z) for z in np.linspace(.001,.36,30)],cu((-s*ancho,.37),(-s*ancho*1.02,.405),b)])
def lamina(nombre,P,y0,y1,m,g,b=.0015,uvf=None):
    bm=bmesh.new(); vs=[bm.verts.new((x,y0,z)) for x,z in P]; fa=bm.faces.new(vs); r=bmesh.ops.extrude_face_region(bm,geom=[fa]); bmesh.ops.translate(bm,verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,y1-y0,0)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if b: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.y-e.verts[1].co.y)<1e-7],offset=b,segments=3,profile=.5,affect='EDGES')
    u=bm.loops.layers.uv.new('uv')
    for q in bm.faces:
        for l in q.loops: l[u].uv=uvf(l.vert.co) if uvf else (l.vert.co.x*2+.5,l.vert.co.z)
    me=bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(nombre,me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.parent=g; return o
def paleta(padre=None):
    if not os.path.exists('t-goma.png') or os.path.getmtime('t-goma.png')<os.path.getmtime('paleta.py'): goma_img(); vetas('t-hoja.png','#d9ab6c','#9a6430','#f3d5a0'); vetas('t-mango.png','#8a4a24','#4d230d','#c07a42',sem=3); vetas('t-mango2.png','#e3bd84','#b5803f','#fbe4b8',sem=5)
    g=vacio('paleta',padre=padre); hoja=mat('hoja',img='t-hoja.png',rug=.45,coat=.25,coatr=.3); osc=mat('lamina',0x4a2410,.6); cla=mat('lamina2',0xe8c48c,.6)
    P=contorno(R,R*1.03); y=-.0135
    for k,(e,m) in enumerate(((.0045,hoja),(.0025,osc),(.013,cla),(.0025,osc),(.0045,hoja))): lamina('lam%d'%k,P,y,y+e,m,g,.0004); y+=e
    PG=contorno(R*.985,R*1.03*.985,corte=.463); ug=lambda c:(c.x/.62+.5,(c.z-.4)/.62)
    go=mat('goma',img='t-goma.png',rug=.36,coat=.22,coatr=.3,bump=('ruido',9,.12,.004)); ne=mat('negra',0x15161a,.36,coat=.22,coatr=.3); es=mat('esponja',0xf2a53a,.95,bump=('ruido',900,.5,.001)); es2=mat('esponja2',0x2d6fb0,.95)
    lamina('esponja',PG,-.0245,-.0135,es,g,.0006); lamina('pupos',contorno(R*.981,R*1.03*.981,corte=.465),-.0275,-.0245,mat('pupos',0x9c1218,.7,bump=('onda',420,1,.004)),g,.0002); lamina('goma',PG,-.0335,-.0275,go,g,.0012,ug)
    lamina('esponja2',PG,.0135,.0245,es2,g,.0006); lamina('goma2',PG,.0245,.0315,ne,g,.0012)
    # cinta de canto
    Q=contorno(R*1.0,R*1.03); Q=Q[Q[:,1]>.445]; i=np.argmax(np.linalg.norm(np.diff(np.vstack([Q,Q[:1]]),axis=0),axis=1)); Q=np.roll(Q,-(i+1),0); c_=np.array([0,CZ]); D=(Q-c_)/np.linalg.norm(Q-c_,axis=1)[:,None]
    v,f,uv=rejilla([[(q[0]+d[0]*e,yy,q[1]+d[1]*e) for yy,e in ((-.0125,.0002),(-.011,.0016),(.011,.0016),(.0125,.0002))] for q,d in zip(Q,D)]); objeto('canto',v,f,mat('canto',0x17181d,.45),uv,padre=g)
    # mango: dos cachas con sección ovalada, que se abren hacia abajo, con una moldura al medio
    ma=mat('mango',img='t-mango.png',rug=.38,coat=.45,coatr=.2); m2=mat('mango2',img='t-mango2.png',rug=.38,coat=.45,coatr=.2); m3=mat('mango3',0x7a1235,.35,coat=.5)
    zz=np.r_[np.linspace(0,.008,8),np.linspace(.01,.40,80),.405+.022*np.sin(np.linspace(0,pi/2,16))]
    for s in (-1,1):
        def seccion(z):
            e=min(1,(1-((.008-z)/.008)**2)**.5*.06+.94) if z<.008 else 1; k=0 if z<=.405 else (z-.405)/.022; w=an(z)*e; h=(gr(z)-.0135)*e*math.sqrt(max(.0,1-k*k)); return [(w*math.copysign(abs(math.cos(a))**.62,math.cos(a)),s*(.0135+h*abs(math.sin(a))**.62),z) for a in np.linspace(0,pi,57)]
        A=np.array([seccion(z) for z in zz]); v,f,uv=rejilla(A); uv=np.c_[v[:,0]*3+.5,v[:,2]*1.6]; o=objeto('cacha',v,f if s<0 else [q[::-1] for q in f],ma,uv,padre=g)
        o.data.materials.append(m2); o.data.materials.append(m3); 
        for q in o.data.polygons:
            c=q.center; r=abs(c.x)/float(an(min(.43,max(0,c.z)))); q.material_index=2 if r<.17 else 1 if r<.27 else 0
    v,f,_=rejilla([[(float(an(0))*.94*r*math.copysign(abs(math.cos(a))**.62,math.cos(a)),float(gr(0))*.94*r*math.copysign(abs(math.sin(a))**.62,math.sin(a)),.0002) for a in np.linspace(0,2*pi,60)] for r in (0,.5,1)]); objeto('base',v,f,ma,np.c_[v[:,0]*3+.5,v[:,1]*3],padre=g)
    # medalla del mango
    la=mat('laton2',0xe2a63d,.22,1); cil('medalla',la,(0,-.0463,.085),.0125,.004,'y',bisel=.0012,padre=g); cil('medalla2',mat('esm',0x7a1235,.2,coat=1),(0,-.0479,.085),.0095,.002,'y',padre=g)
    return g
def pelota(p,r,padre=None,rot=(0,0,0)):
    s=C.ImageSurface(C.FORMAT_RGB24,2048,1024); c=C.Context(s); c.set_source_rgb(*rgb('#fbf8ef')); c.paint(); c.set_source_rgba(.4,.4,.42,.25); c.set_line_width(3); c.move_to(0,512); c.line_to(2048,512); c.stroke()
    for x in (512,1536): fuente(c,'★ ★ ★',x,400,60,'#1c4f9c'); fuente(c,'40+',x,462,46,'#1c4f9c')
    guardar_s(s,'t-pelota.png'); bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=r,location=p,rotation=rot); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(mat('pelota',img='t-pelota.png',rug=.42,Subsurface_Weight=.12)); o.parent=padre; return o
if __name__=='__main__':
    import sys; limpiar(); estudio(.7,.7); q=vacio('q',(-.03,0,-.0),(-.12,.42,.2)); a=paleta(q); a.location=(0,0,-.5); pelota((.27,-.12,-.2),.078,rot=(.35,.1,.35)); camara((0,-3.6,.0),(.04,0,.0),17.5); n=int(sys.argv[1]); sacar('r-pal.png',n,n,int(sys.argv[2]))
