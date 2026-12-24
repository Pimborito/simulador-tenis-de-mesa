import json,subprocess,sys
B=dict(color='castanio'); H=['rapado','degrade','corto','lacio','copete','puntas','flequillo','rulos','rodete','melena','largo','cola','trenzas','rulos_largos']
T=dict(cuerpo=[(f'c-{n}','entero',dict(cuerpo=n,pelo_='corto',**B)) for n in('delgado','normal','atletico','robusto')],
 pelo=[(f'p-{n}','busto',dict(pelo_=n,mujer=i>7,**B)) for i,n in enumerate(H)],
 color=[(f'o-{n}','busto',dict(pelo_='lacio',color=n)) for n in('negro','castanio','claro','rubio','pelirrojo','canas')],
 gesto=[(f'g-{n}','busto',dict(pelo_='corto',gesto_=n,**B)) for n in('concentrado','neutral','sonriente')]+[(f'f-{i}','busto',dict(pelo_='corto',cara=k,**B)) for i,k in enumerate((.80,1,1.2))],
 gente=[(f'e-{i}','busto',k) for i,k in enumerate([dict(pelo_='trenzas',color='pelirrojo',piel='f4b48a',mujer=True,gesto_='sonriente',cara=.92),dict(pelo_='degrade',color='negro',piel='9a5533',cuerpo='atletico',gesto_='concentrado'),dict(pelo_='largo',color='negro',piel='dc9562',mujer=True,lentes=True),dict(pelo_='corto',color='canas',piel='eba878',cuerpo='robusto',cara=1.12,gesto_='sonriente'),dict(pelo_='rulos_largos',color='castanio',piel='7d4429',mujer=True,gesto_='sonriente'),dict(pelo_='copete',color='rubio',piel='f2b087',cuerpo='delgado',cara=.92)])])
T['arriba']=[(f'a-{n}','arriba',dict(pelo_=n,mujer=True,**B)) for n in('melena','trenzas','rulos_largos')]
T['edad']=[(f'd-{i}','entero',dict(cuerpo=c,pelo_='melena',mujer=True,color='claro',talla=t)) for i,(c,t) in enumerate((('normal',.83),('normal',1),('normal',1.1)))]
PIEL=['f4b48a','eba474','dc9562','bf7443','9a5533','6b3a24']; T['piel']=[(f't-{i}','busto',dict(pelo_='corto',color='negro',piel=k)) for i,k in enumerate(PIEL)]
R=[('8a1c40','4a0c20'),('1f3f8f','122350'),('1d7a4c','0f4029'),('d9701e','7c3509'),('6b3fa0','37205a'),('c49a1e','4a3a12')]
for j,(a,t) in zip(T['gente'],R): j[2].update(ropa=a,trim=t)
J=[j for k in sys.argv[1].split(',') for j in T[k] if len(sys.argv)<3 or j[0] in sys.argv[2].split(',')]
def corre(J): return subprocess.Popen(['python3','cuerpos.py',json.dumps(J)],stdout=subprocess.DEVNULL,stderr=open('/tmp/per/err.log','a'))
[p.wait() for p in(corre(J[::2]),corre(J[1::2]))]
