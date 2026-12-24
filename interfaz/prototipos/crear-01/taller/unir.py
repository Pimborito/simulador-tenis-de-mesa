import numpy as np
from PIL import Image
P='/tmp/per/k/'; L=lambda n:np.asarray(Image.open(P+n+'.png').convert('RGBA')).astype(np.float32)/255
def sobre(a,b): # b arriba de a
    al=b[...,3:]; o=np.empty_like(a); A=al+a[...,3:]*(1-al); o[...,:3]=(b[...,:3]*al+a[...,:3]*a[...,3:]*(1-al))/np.maximum(A,1e-6); o[...,3:]=A; return o
luma=lambda x:x[...,0]*.3+x[...,1]*.59+x[...,2]*.11
con,sin=L('con'),L('sin'); S=np.where((con[...,3]>.5)&(sin[...,3]>.5),luma(con)/np.maximum(luma(sin),.02),1); S=np.clip(S,0,1.15)[...,None]
def fondo(x):
    b=np.array([111,159,154],np.float32)/255; return x[...,:3]*x[...,3:]+b*(1-x[...,3:])
def armar(cu,tin=None):
    c={n:L(n) for n in('atras',cu,'cabeza','adelante')}
    if tin:
        for n in c: m=np.asarray(Image.open(P+n+'-m.png').convert('RGBA')).astype(np.float32)/255; c[n]=tin(c[n],m,'pelo' if n in('atras','adelante') else 'cuerpo' if n==cu else 'cabeza')
    per=sobre(c[cu],c['cabeza']); per=per.copy(); per[...,:3]=np.clip(per[...,:3]*S,0,1); return sobre(sobre(c['atras'],per),c['adelante'])
r=[]
for cu,ref in(('cuerpo','ref'),('cuerpo-r','ref-r')):
    a,b=fondo(armar(cu)),fondo(L(ref)); d=np.abs(a-b).mean(-1); print(cu,'dif media',d.mean()*255,'p99',np.percentile(d,99)*255,(d>.12).mean()); r+=[b,a,np.clip(d[...,None]*4,0,1).repeat(3,-1)]
# colores: una curva por color, sacada de la misma persona con los dos colores
R0,R1=L('ref-r'),L('ref-c'); M={n:np.asarray(Image.open(P+n+'-m.png').convert('RGBA')).astype(np.float32)/255 for n in('adelante','cabeza','cuerpo-r')}
libre=M['adelante'][...,3]<.02
zonas=dict(pelo=(M['adelante'][...,0]>.95),piel=libre&((M['cabeza'][...,0]>.97)|((M['cuerpo-r'][...,0]>.97)&(M['cabeza'][...,3]<.02))),remera=libre&(M['cuerpo-r'][...,1]>.97),vivo=libre&(M['cuerpo-r'][...,2]>.97)&(M['cabeza'][...,3]<.02))
def curva(z):
    t=(luma(R0)[z]*255).astype(int); C=np.zeros((256,3)); W=np.zeros(256)
    for k in range(3): C[:,k]=np.bincount(t,R1[...,k][z],256)
    W=np.bincount(t,minlength=256); ok=W>15; x=np.arange(256); g=np.stack([np.interp(x,x[ok],C[ok,k]/W[ok]) for k in range(3)],-1); q=np.ones(9)/9
    return np.stack([np.convolve(np.pad(g[:,k],4,'edge'),q,'valid') for k in range(3)],-1)
CU={k:curva(z) for k,z in zonas.items()}
def tin(c,m,q):
    t=np.clip(luma(c)*255,0,255); i=t.astype(int); o=c[...,:3].copy(); s=m[...,0:1]*0
    par=[('pelo',0)] if q=='pelo' else [('piel',0),('pelo',1)] if q=='cabeza' else [('piel',0),('remera',1),('vivo',2)]
    out=np.zeros_like(o); tot=np.zeros(o.shape[:2]+(1,))
    for k,ch in par: w=m[...,ch:ch+1]*1.0; out+=CU[k][i]*w; tot+=w
    tot=np.clip(tot,0,1); return np.concatenate([np.clip(out+o*(1-tot),0,1),c[...,3:]],-1)
a,b=fondo(armar('cuerpo-r',tin)),fondo(R1); d=np.abs(a-b).mean(-1); print('color',d.mean()*255,np.percentile(d,99)*255); r+=[b,a,np.clip(d[...,None]*4,0,1).repeat(3,-1)]
W=np.concatenate([np.concatenate(r[i:i+3],1) for i in(0,3,6)],1); Image.fromarray((W*255).astype('uint8')).resize((2700,450)).save('/tmp/q.png')
z=np.concatenate([r[6][150:800,150:850],r[7][150:800,150:850]],1); Image.fromarray((z*255).astype('uint8')).save('/tmp/q1.png')
