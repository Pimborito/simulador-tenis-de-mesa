# Prueba de piezas: cuerpo, cabeza, pelo de atrás, pelo de adelante y sombra del pelo, cada una con su máscara de colores.
import json,sys,time
sys.argv=['x','[]']; exec(open('/tmp/per/cuerpos.py').read())
W_,H_=1000,1500; ALTO=3.62
def vista(): escena(W_,H_,(0,0,1.66),ALTO,-15); S.camera.data.ortho_scale=ALTO
def clase(o,m):
    n=o.name.split('.')[0]; c=m.name
    if n in('Pelo','Base de pelo','Casquete'): return (1,0,0)
    if n=='Ceja': return (0,1,0)
    if c.split('.')[0]==skin or c in('c77346','783322'): return (1,0,0)
    if c.split('.')[0]==blue: return (0,1,0)
    if c.split('.')[0]==petrol: return (0,0,1)
    return (0,0,0)
def grupos():
    G=dict(cabeza=[],pelo=[],cuerpo=[],luz=[])
    for o in S.objects:
        if o.type=='LIGHT': continue
        if o.type!='MESH': continue
        q=o.parent; n=o.name.split('.')[0]
        G['pelo' if n in('Pelo','Base de pelo','Casquete','Accesorio') else 'cabeza' if q and q.name.startswith('Cabeza') else 'cuerpo'].append(o)
    return G
def sacar(f,ver,tapa=(),sombra=(),n=32,mascara=True):
    for o in S.objects:
        if o.type!='MESH': continue
        o.hide_render=False; o.visible_camera=o in ver or o in tapa; o.is_holdout=o in tapa; o.hide_render=not(o in ver or o in tapa or o in sombra)
    t=time.time(); foto(f+'.png',n); t1=time.time()
    if mascara:
        vuelta=[]; vt=S.view_settings.view_transform,S.view_settings.look,S.view_settings.exposure; S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; ms={}
        for o in ver:
            for i,sl in enumerate(o.material_slots):
                k=clase(o,sl.material); key=(sl.material.name,k)
                if key not in ms:
                    q=sl.material.copy(); nt=q.node_tree; pr=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=k+(1,)
                    for l in list(pr.outputs[0].links): nt.links.new(em.outputs[0],l.to_socket)
                    ms[key]=q
                vuelta.append((sl,sl.link,sl.material)); sl.link='OBJECT'; sl.material=ms[key]
        S.cycles.max_bounces=0; foto(f+'-m.png',12); S.cycles.max_bounces=5
        for sl,l,m in vuelta: sl.link=l; sl.material=m
        S.view_settings.view_transform,S.view_settings.look,S.view_settings.exposure=vt
    print('T',f.split('/')[-1],round(t1-t,1),round(time.time()-t1,1),flush=True)
P='/tmp/per/k/'; import os; os.makedirs(P,exist_ok=True)
base_=dict(gesto_='sonriente',mujer=True,color='castanio',piel='dc9562')
persona(cuerpo='normal',pelo_='largo',**base_); vista(); G=grupos(); T=G['cabeza']+G['cuerpo']
sacar(P+'cuerpo',G['cuerpo'],sombra=G['cabeza'])
sacar(P+'cabeza',G['cabeza'],sombra=G['cuerpo'])
sacar(P+'atras',G['pelo'],sombra=T)
sacar(P+'adelante',G['pelo'],tapa=T)
sacar(P+'con',T,sombra=G['pelo'],mascara=False,n=20); sacar(P+'sin',T,mascara=False,n=20)
sacar(P+'ref',T+G['pelo'],mascara=False)
persona(cuerpo='robusto',pelo_='largo',**base_); vista(); G=grupos(); sacar(P+'cuerpo-r',G['cuerpo'],sombra=G['cabeza']); sacar(P+'ref-r',G['cabeza']+G['cuerpo']+G['pelo'],mascara=False)
persona(cuerpo='robusto',pelo_='largo',gesto_='sonriente',mujer=True,color='pelirrojo',piel='6b3a24',ropa='1f3f8f',trim='122350'); vista(); G=grupos(); sacar(P+'ref-c',G['cabeza']+G['cuerpo']+G['pelo'],mascara=False)
