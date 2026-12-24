import json,sys
L=sys.argv[1].split(','); Y=[int(x) for x in sys.argv[2].split(',')]; sys.argv=['x','[]']; exec(open('/tmp/per/cuerpos.py').read())
for p in L:
    persona(pelo_=p,color='castanio',mujer=p in('rodete','cola','melena','largo','trenzas','rulos_largos'))
    for y in Y:
        for o in list(S.objects):
            if o.type in('LIGHT','CAMERA'): b.data.objects.remove(o,do_unlink=True)
        escena(420,470,(0,-.0,2.36),2.05,y)
        for o in S.objects:
            if o.type=='LIGHT': o.matrix_world=Matrix.Rotation(rad(y+16),4,'Z')@o.matrix_basis
        foto(f'/tmp/per/v-{p}-{y}.png',14)
