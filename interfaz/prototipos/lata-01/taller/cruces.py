# Comprueba que ninguna pieza atraviese a otra ni a la lata: mira las mallas de verdad, ya apoyadas.
import sys
from lata import *
from mathutils.bvhtree import BVHTree
for n in range(1,6):
    D=caer(n); limpiar(); g=vacio('g'); contenido(n,g,D); v=vacio('v'); tarro(v); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); T=[]
    for q in [*g.children,v]:
        V=[];F=[]
        for o in hijos(q):
            if o.type!='MESH': continue
            me=o.data; b=len(V); V+=[o.matrix_world@x.co for x in me.vertices]; F+=[[b+i for i in p.vertices] for p in me.polygons]
        T.append(BVHTree.FromPolygons(V,F))
    c=[(D[i][0],D[j][0] if j<len(D) else 'lata',len(T[i].overlap(T[j]))) for i in range(len(D)) for j in range(i+1,len(T)) if T[i].overlap(T[j])]
    print('NIVEL',n,'piezas',len(D),'cruces',len(c),c[:12])
