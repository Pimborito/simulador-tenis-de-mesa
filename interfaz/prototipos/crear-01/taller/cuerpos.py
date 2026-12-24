exec(open('/tmp/per/base.py').read()); exec(armar('normal')); exec(open('/tmp/per/pelos.py').read())
def escena(w,h,at,alto,yaw,dist=11,elev=5):
    S.render.resolution_x=w;S.render.resolution_y=h;a=rad(yaw);e=rad(elev)
    c=cam((at[0]+dist*sin(a)*cos(e),at[1]-dist*cos(a)*cos(e),at[2]+dist*sin(e)),at,50); c.data.type='ORTHO';c.data.ortho_scale=alto*max(1,w/h)
    light((-3.5,-4,5.8),(0,0,1.3),(1,.80,.62),540,3.1);light((3.8,-3.5,3.3),(0,0,1.3),(.70,.88,1),255,3.7);light((-.7,2.5,4.1),(0,0,1.5),(1,.605,.316),635,2.6);light((2,2,2.2),(0,0,1),(.425,.85,1),159,2)
    W.inputs[1].default_value=.33;S.view_settings.exposure=-.05;S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA'
def foto(f,n=40):
    S.cycles.samples=n;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.render.filepath=f;b.ops.render.render(write_still=True)
def persona(cuerpo='normal',piel=None,cara=1,gesto_='neutral',pelo_='puntas',color=None,ropa=None,trim=None,mujer=False,lentes=False,talla=1):
    global MUJER,CARA,GESTO,PELO,COLOR,skin,blue,petrol
    MUJER=mujer; CARA,GESTO,PELO,COLOR=cara,gesto_,pelo_,color; exec(armar(cuerpo),globals())
    if piel: globals()['skin']=piel
    if ropa: globals()['blue']=ropa+'f'; globals()['petrol']=trim+'f'
    for o in list(S.objects): b.data.objects.remove(o,do_unlink=True)
    cache.clear(); raiz=rolo((0,0,0),0,False)
    if lentes: globals()['parent']=b.data.objects['Cabeza']; malla('pelo',4); globals()['parent']=None
    raiz.scale=(talla,)*3
    if color: tenir()
if __name__=='__main__':
    for job in json.loads(sys.argv[1]):
        f,vista,k=job; persona(**k); escena(*({'entero':(420,640,(0,0,1.6),3.45,-14),'busto':(420,500,(0,-.05,2.38),2.12,-16)}[vista] if vista!='arriba' else (420,420,(0,-.05,2.6),1.5,-16,11,38))); foto(f'/tmp/per/{f}.png')
