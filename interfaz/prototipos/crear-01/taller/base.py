# Prueba: junta el modelo de contextura-10 (club.py + rolo.py) con cuerpo, cara y pelo variables.
import re,sys,os,json,math
from math import exp,sqrt
C='/tmp/c10/'; src=open(C+'club.py').read(); exec(src.split("main=cam((0,-23.7")[0]); 
r=open(C+'rolo.py').read(); r=r[r.index("cream=\"fff4df\""):r.index("if mode=='club':\n rolo(")].replace("if mode=='club':root.scale=(.965,)*3","")
r=r.replace(" b.data.objects.remove(arm,do_unlink=True)\n","")
cu=open(C+'cuerpo.py').read(); pares=eval('['+cu[cu.index("for a,b in [")+12:cu.index("]:s=s.replace(a,b)")]+']')
sueltos=re.findall(r"replace\('([^']+)','([^']+)'\)",cu)
NUM=re.compile(r'(?<![\w.])-?\.?\d+\.?\d*')
def mezcla(a,b,k):
    nb=NUM.findall(b); assert len(NUM.findall(a))==len(nb),(a,b); it=iter(nb)
    return NUM.sub(lambda m:(lambda x,y:('%.4f'%(x+k*(y-x))) if x!=y else m.group())(float(m.group()),float(next(it))),a)
TN=[(.081,.318,.234),(.118,.354,.25),(.168,.355,.253),(.208,.332,.218),(.246,.347,.223),(.319,.312,.205),(.447,.317,.216),(.625,.378,.246),(.743,.375,.204),(.79,.305,.181),(.843,.16,.137),(.859,.136,.116)]
TR=[(.056,.42,.309),(.094,.458,.346),(.16,.473,.374),(.24,.475,.383),(.335,.462,.365),(.457,.445,.333),(.61,.453,.302),(.737,.421,.225),(.79,.34,.198),(.843,.177,.148),(.859,.151,.122)]
import numpy as np
def torso_de(cintura,pecho):
    z=np.array([t[0] for t in TN]); o=[]
    for zz,x,y in TN:
        k=cintura+(pecho-cintura)*min(1,max(0,(zz-.38)/.3)); X=np.interp(zz,[t[0] for t in TR],[t[1] for t in TR]); Y=np.interp(zz,[t[0] for t in TR],[t[2] for t in TR]); o.append((zz,round(x+k*(X-x),4),round(y+k*(Y-y),4)))
    return str(o).replace(' ','')
# cuánto hacia el robusto (1) o para el otro lado (menos que 0): cintura, pecho, piernas, brazos
CUERPOS=dict(delgado=(-.42,-.42,-.42,-.45),normal=(0,0,0,0),atletico=(-.25,1.75,.5,1.0),robusto=(1,1,1,1))
def armar(nombre):
    ci,pe,pi_,br=CUERPOS[nombre]; s=r
    ks=[0,ci,pi_,pi_,pi_,pi_,pi_,pe*.4,br,br,br]; assert len(ks)==len(pares),len(pares)
    for (a,b_),k in zip(pares,ks):
        if a==b_: continue
        assert a in s,a; s=s.replace(a,mezcla(a,b_,k))
    a='.113,.117,.119,.105,.099,.101,.11,.105,.086,.075,.073,.074,.071,.046'; s=s.replace(a,mezcla(a,'.162,.175,.168,.159,.149,.147,.156,.15,.12,.095,.088,.08,.071,.046',br))
    for a,b_ in sueltos:
        if a in s: s=s.replace(a,mezcla(a,b_,pe if '.693' in a or '.74' in a else (ci+pe)/2))
    i=s.index(" jersey=lathe("); j=s.index(",blue",i); s=s[:i]+" jersey=lathe('Polo',"+torso_de(ci,pe)+s[j:]
    # la cabeza: cara, gesto y pelo aparte
    s=s.replace(" lathe('Rostro',sections,"," lathe('Rostro',[(z,x*(1+(CARA-1)*min(1,max(0,(.05-z)/.25))),y,o) for z,x,y,o in sections],")
    i=s.index("  brow=["); j=s.index(" ball((0,-.418,-.142)"); s=s[:i]+"  gesto(s)\n"+s[j:]
    i=s.index(" pts=[(-.102,-.393,-.233)"); j=s.index("def shoe(s):"); s=s[:i]+" boca();pelo()\n"+s[j:]
    s=s.replace("(0,-s*.106,s*.29),'Mirada'","(0,-s*.106,s*(.29 if GESTO=='concentrado' else .06)),'Mirada'")
    assert 'torso(s*.295,0,.701)' in s; s=s.replace('torso(s*.295,0,.701)','torso(s*%.3f,0,.701)'%dict(delgado=.275,normal=.295,atletico=.345,robusto=.305)[nombre])
    # la franja de la remera, solo adelante: en la espalda terminaba cortada
    x_='if x<-.092 and z>.462 and'; assert x_ in s; s=s.replace(x_,'if y<.03 and x<-.092 and z>.462 and'); x_='elif abs(x)>.26 and'; assert x_ in s; s=s.replace(x_,'elif False and')
    return s
CARA=1; MUJER=False; GESTO='neutral'; PELO='puntas'; COLOR=None
CEJAS=dict(concentrado=[(.067,-.427,.036),(.103,-.422,.027),(.175,-.406,.064),(.257,-.374,.095),(.304,-.352,.063)],neutral=[(.085,-.427,.080),(.115,-.422,.087),(.18,-.405,.092),(.255,-.376,.082),(.305,-.350,.056)],sonriente=[(.085,-.427,.116),(.115,-.422,.13),(.18,-.405,.142),(.255,-.376,.122),(.305,-.350,.08)])
def gesto(s):
    sweep('Ceja',[(x*s,y,z) for x,y,z in CEJAS[GESTO]],[.011,.03,.037,.031,.005] if GESTO=='concentrado' else [.012,.018,.02,.017,.005] if MUJER else [.014,.023,.027,.022,.006],'3b2021',steps=2)
    if GESTO=='concentrado':sweep('Párpado',[(s*.124,-.427,.011),(s*.194,-.402,.031),(s*.252,-.381,.008)],[.005,.012,.002],chocolate)
    else:sweep('Párpado',[(s*.122,-.424,.012),(s*.148,-.417,.03),(s*.185,-.408,.036),(s*.222,-.394,.026),(s*.246,-.383,.002)],[.003,.009,.011,.009,.002],chocolate)
    if MUJER:
        sweep('Pestaña',[(s*.120,-.424,.004),(s*.147,-.419,.030),(s*.186,-.410,.040),(s*.226,-.396,.030),(s*.256,-.386,.018),(s*.284,-.374,.034)],[.004,.011,.014,.014,.010,.002],chocolate)
        sweep('Pestaña',[(s*.232,-.396,.026),(s*.258,-.388,.040),(s*.274,-.380,.060)],[.009,.007,.002],chocolate,n=8)
def cara_y(x,z,fuera=.006):
    S_=[(-.414,.065,.105,-.08),(-.398,.197,.206,-.072),(-.351,.331,.305,-.05),(-.235,.419,.375,-.034),(-.102,.455,.407,-.017),(.092,.463,.426,.002)]; rx,ry,o=[np.interp(z,[q[0] for q in S_],[q[k] for q in S_]) for k in(1,2,3)]
    return o-ry*(1-min(.99,abs(x)/rx)**(2/.83))**(.83/2)-fuera
def boca():
    p=dict(concentrado=[(-.098,-.393,-.243),(-.06,-.397,-.236),(0,-.401,-.234),(.06,-.397,-.237),(.098,-.393,-.245)],neutral=[(-.088,-.395,-.232),(-.046,-.4,-.235),(0,-.402,-.236),(.046,-.4,-.235),(.088,-.395,-.232)],sonriente=[(-.128,-.388,-.196),(-.078,-.397,-.236),(0,-.401,-.254),(.078,-.397,-.236),(.128,-.388,-.196)])[GESTO]
    sweep('Sonrisa',p,[.003,.009,.011,.009,.003],'783322',n=8)
