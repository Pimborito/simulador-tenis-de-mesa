# Dibujos de las camisetas en coordenadas del molde: x -0.44..0.44, y 0.02..-0.80 (m). 3 px por mm.
import cairocffi as C, numpy as np, io, cairosvg
from PIL import Image, ImageFilter
K=3000; X0,X1,Y1,Y0=-.44,.44,.02,-.8; W,H=int((X1-X0)*K),int((Y1-Y0)*K)
rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
def hacer(nombre,f):
    s=C.ImageSurface(C.FORMAT_RGB24,W,H); c=C.Context(s); c.scale(K,-K); c.translate(-X0,-Y1); f(c)
    a=np.frombuffer(s.get_data(),np.uint8).reshape(H,s.get_stride()//4,4)[:,:W,2::-1]; return Image.fromarray(a.copy())
def costura(c,pts,color=(0,0,0,.35),doble=True):
    for d in ([0,.004] if doble else [0]):
        c.set_line_width(.0009); c.set_dash([.0028,.0014]); c.set_source_rgba(*color); c.move_to(pts[0][0],pts[0][1]+d)
        for p in pts[1:]: c.line_to(p[0],p[1]+d)
        c.stroke()
    c.set_dash([])
def berazategui(frente=True):
    def f(c):
        c.set_source_rgb(*rgb('#7a1235')); c.paint()
        # trama sublimada: rayas diagonales tono sobre tono que se abren hacia abajo
        for i in range(90):
            y=.1-i*.018; c.set_source_rgba(*(rgb('#4d0a22') if i%2 else rgb('#94183f')),.5 if i%2 else .35); c.set_line_width(.0025+.0045*min(1,i/70)); c.move_to(-.5,y-.21); c.line_to(.5,y+.21); c.stroke()
        # paños laterales
        for s in (-1,1):
            c.set_source_rgb(*rgb('#560b26')); c.move_to(s*.30,-.2); c.line_to(s*.213,-.24); c.curve_to(s*.2,-.4,s*.21,-.6,s*.196,-.82); c.line_to(s*.32,-.82); c.close_path(); c.fill()
            c.set_source_rgb(*rgb('#ffb83c')); c.set_line_width(.0035); c.move_to(s*.225,-.225); c.curve_to(s*.2,-.4,s*.21,-.6,s*.196,-.82); c.stroke()
        if frente:
            # banda de fuego con bordes ámbar
            c.save(); c.translate(0,-.43); c.rotate(.43); g=C.LinearGradient(-.36,0,.36,0); g.add_color_stop_rgb(0,*rgb('#c92a22')); g.add_color_stop_rgb(.55,*rgb('#ec4833')); g.add_color_stop_rgb(1,*rgb('#ff8330'))
            c.set_source(g); c.rectangle(-.6,-.055,1.2,.11); c.fill(); c.set_source_rgb(*rgb('#ffb83c')); c.rectangle(-.6,-.071,1.2,.0095); c.fill(); c.rectangle(-.6,.0615,1.2,.0095); c.fill()
            c.set_source_rgba(1,1,1,.10)
            for i in range(60): c.move_to(-.6+i*.022,-.055); c.line_to(-.6+i*.022+.03,.055); c.line_to(-.6+i*.022+.035,.055); c.line_to(-.6+i*.022+.005,-.055); c.fill()
            c.restore()
        # mangas: la banda es solo del cuerpo
        for s in (-1,1):
            c.set_source_rgb(*rgb('#6a0f2e')); c.move_to(s*.225,.03); c.curve_to(s*.215,-.1,s*.23,-.17,s*.262,-.27); c.line_to(s*.36,-.36); c.line_to(s*.5,-.2); c.line_to(s*.4,.03); c.close_path(); c.fill()
        # remate de mangas
        for s in (-1,1):
            c.set_source_rgb(*rgb('#ec4833')); c.move_to(s*.44,-.135); c.line_to(s*.372,-.105); c.line_to(s*.3,-.3); c.line_to(s*.36,-.33); c.close_path(); c.fill()
            c.set_source_rgb(*rgb('#ffb83c')); c.set_line_width(.007); c.move_to(s*.369,-.1); c.line_to(s*.297,-.3); c.stroke()
        for s in (-1,1): costura(c,[(s*.225,-.03),(s*.232,-.14),(s*.255,-.26)],(0,0,0,.4))
        costura(c,[(-.3,-.722),(.3,-.722)],(1,.8,.5,.45))
    im=hacer('b',f)
    if frente:
        e=Image.open(io.BytesIO(cairosvg.svg2png(url='escudo.svg',output_width=int(.1*K)))).convert('RGBA'); p=(int((.1-.05-X0)*K),int((Y1+.175)*K))
        so=Image.new('RGBA',im.size,(0,0,0,0)); so.paste((20,0,8,190),(p[0]+4,p[1]+7),e.getchannel('A')); so=so.filter(ImageFilter.GaussianBlur(5)); im=im.convert('RGBA'); im.alpha_composite(so); im.alpha_composite(e,p); im=im.convert('RGB')
    return im
def lisa(base,oscuro,claro,estilo=0):
    def f(c):
        c.set_source_rgb(*rgb(base)); c.paint()
        for i in range(200):
            c.set_source_rgba(*rgb(oscuro),.22); c.set_line_width(.0018); c.move_to(-.5,.1-i*.005); c.line_to(.5,.1-i*.005); c.stroke()
        if estilo==0:
            c.set_source_rgb(*rgb(oscuro)); c.rectangle(-.5,-.2,1,.4); c.fill(); c.set_source_rgb(*rgb(claro)); c.rectangle(-.5,-.212,1,.008); c.fill()
        if estilo==1:
            for y,g in ((-.27,.03),(-.315,.008)): c.set_source_rgb(*rgb(claro)); c.set_line_width(g); c.move_to(-.5,y+.17); c.line_to(0,y-.05); c.line_to(.5,y+.17); c.stroke()
        if estilo==2:
            c.set_source_rgb(*rgb(claro)); c.move_to(-.5,-.62); c.line_to(.5,-.3); c.line_to(.5,-.36); c.line_to(-.5,-.68); c.fill()
        for s in (-1,1):
            costura(c,[(s*.225,-.03),(s*.232,-.14),(s*.255,-.26)]); c.set_source_rgb(*rgb(claro)); c.set_line_width(.008); c.move_to(s*.385,-.1); c.line_to(s*.32,-.3); c.stroke()
        costura(c,[(-.3,-.722),(.3,-.722)])
    return hacer('l',f)
if __name__=='__main__':
    berazategui(True).save('t-b-frente.png'); berazategui(False).save('t-b-espalda.png')
    for n,a in {'azul':('#23344f','#17233a','#ec8a3c',0),'verde':('#176a66','#0f4c4d','#ffc45a',1),'gris':('#4a4f5a','#343841','#5fd0c0',2)}.items(): lisa(*a).save(f't-{n}.png')
