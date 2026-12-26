# Lo que comparten las piezas: materiales, mallas, luces y la forma de sacar la imagen.
import bpy, bmesh, math, numpy as np, os
from mathutils import Vector, Matrix, Euler
pi=math.pi
def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.diffuse_bounces=4; c.glossy_bounces=4; c.transparent_max_bounces=8; c.sample_clamp_indirect=6
    s.view_settings.view_transform='Khronos PBR Neutral'; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; return s
def lin(h):
    if isinstance(h,str): h=int(h.lstrip('#'),16)
    f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(((h>>k)&255)/255) for k in (16,8,0))+(1,)
def mat(nombre,color=0xffffff,rug=.5,metal=0,coat=0,coatr=.1,sheen=0,img=None,bump=None,**k):
    """bump: (tipo, escala, fuerza, distancia)"""
    m=bpy.data.materials.new(nombre); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF'] if 'Principled BSDF' in n else [x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value=lin(color); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=coatr
    if sheen: b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.4
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    if img:
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True) if isinstance(img,str) else img; t.interpolation='Cubic'; l.new(t.outputs['Color'],b.inputs['Base Color'])
    if bump:
        tipo,esc,fu,dist=bump; co=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); l.new(co.outputs['UV' if tipo.startswith('uv') else 'Object'],mp.inputs[0]); mp.inputs['Scale'].default_value=esc if isinstance(esc,tuple) else (esc,)*3
        tp=tipo.replace('uv','')
        if tp=='ruido': t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=4; o=t.outputs[0]
        elif tp=='malla': t=n.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value=1; t.inputs['Randomness'].default_value=.12; o=t.outputs[0]
        elif tp=='onda': t=n.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value=1; o=t.outputs[1]
        l.new(mp.outputs[0],t.inputs[0]); bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=fu; bu.inputs['Distance'].default_value=dist; l.new(o,bu.inputs['Height']); l.new(bu.outputs[0],b.inputs['Normal'])
    return m
def objeto(nombre,v,f,m=None,uv=None,suave=True,padre=None):
    me=bpy.data.meshes.new(nombre); me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]); me.update()
    if uv is not None:
        u=me.uv_layers.new(name='uv'); ix=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',ix); u.data.foreach_set('uv',np.asarray(uv,float)[ix].ravel())
    if suave: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(nombre,me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if padre: o.parent=padre
    return o
def rejilla(P,cierra_u=False,cierra_v=False):
    """P[i][j] -> vértices, caras y uv"""
    P=np.asarray(P,float); a,b=P.shape[:2]; f=[]
    for i in range(a if cierra_u else a-1):
        for j in range(b if cierra_v else b-1): f.append((i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+(j+1)%b,i*b+(j+1)%b))
    uv=np.stack(np.meshgrid(np.linspace(0,1,a),np.linspace(0,1,b),indexing='ij'),-1).reshape(-1,2); return P.reshape(-1,3),f,uv
def tubo(nombre,pts,r,m,cierra=False,n=12,aplana=1,padre=None,suaviza=8,radios=None):
    cu=bpy.data.curves.new(nombre,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=n//4+1; cu.resolution_u=suaviza; cu.use_fill_caps=True
    s=cu.splines.new('NURBS' if not cierra else 'NURBS'); s.points.add(len(pts)-1)
    for i,(p,q) in enumerate(zip(s.points,pts)): p.co=(*q,1); p.radius=radios[i] if radios is not None else 1
    s.use_cyclic_u=cierra; s.use_endpoint_u=not cierra; s.order_u=4
    o=bpy.data.objects.new(nombre,cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    if padre: o.parent=padre
    return o
def mod(o,tipo,**k):
    m=o.modifiers.new(tipo,tipo)
    for a,v in k.items(): setattr(m,a,v)
    return m
def caja(nombre,m,x,y,z,w,d,h,r=.01,seg=4,padre=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,verts=bm.verts,vec=(w,d,h))
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,.49*min(w,d,h)),segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new(nombre,me); o.location=(x,y,z); bpy.context.scene.collection.objects.link(o); me.materials.append(m); mod(o,'WEIGHTED_NORMAL') if False else None
    if padre: o.parent=padre
    return o
def cil(nombre,m,p,r,h,eje='z',r2=None,seg=64,bisel=0,padre=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bisel: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bisel,segments=3,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(nombre,me); o.location=p; o.rotation_euler={'z':(0,0,0),'x':(0,pi/2,0),'y':(pi/2,0,0)}[eje]; bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    for q in me.polygons: q.use_smooth=len(q.vertices)<=4
    if padre: o.parent=padre
    return o
def vacio(nombre,loc=(0,0,0),rot=(0,0,0),esc=1,padre=None):
    o=bpy.data.objects.new(nombre,None); o.location=loc; o.rotation_euler=rot; o.scale=(esc,)*3; bpy.context.scene.collection.objects.link(o)
    if padre: o.parent=padre
    return o
def area(p,hacia,tam,fuerza,color=0xffffff):
    l=bpy.data.lights.new('l','AREA'); l.energy=fuerza; l.size=tam; l.color=lin(color)[:3]; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector(hacia)-Vector(p)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def camara(p,hacia,fov,orto=None):
    c=bpy.data.cameras.new('c'); c.angle=math.radians(fov); o=bpy.data.objects.new('c',c); o.location=p; o.rotation_euler=(Vector(hacia)-Vector(p)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; return o
def mundo(fuerza=.5,arriba=0xfff2e0,abajo=0x8a7a70):
    n=bpy.context.scene.world.node_tree.nodes; l=bpy.context.scene.world.node_tree.links; bg=[x for x in n if x.type=='BACKGROUND'][0]; bg.inputs[1].default_value=fuerza
    co=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); mp=n.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; l.new(co.outputs['Generated'],s.inputs[0]); l.new(s.outputs[2],mp.inputs[0]); l.new(mp.outputs[0],r.inputs[0]); r.color_ramp.elements[0].color=lin(abajo); r.color_ramp.elements[1].color=lin(arriba); l.new(r.outputs[0],bg.inputs[0])
def estudio(esc=1,k=1):
    """Tres luces para una pieza de tamaño `esc` centrada en el origen; la cámara mira desde -y."""
    mundo(.35*k); e=esc; area((-2.2*e,-2.6*e,2.6*e),(0,0,0),1.8*e,260*k*e*e,0xffe6c8); area((2.6*e,-1.6*e,.6*e),(0,0,0),1.6*e,60*k*e*e,0xcfe6ff); area((1.2*e,2.4*e,2.2*e),(0,0,0),1.6*e,220*k*e*e,0xffd9b0); area((-2.4*e,1.8*e,.4*e),(0,0,0),1.2*e,90*k*e*e,0xffb98a)
def sacar(archivo,w,h,muestras):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=muestras; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02; s.render.filepath=os.path.abspath(archivo); bpy.ops.render.render(write_still=True)
def guardar(nombre): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(nombre+'.blend'),compress=False)
