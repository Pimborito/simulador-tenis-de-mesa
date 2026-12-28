"""La gente sentada a cada edad, en la cama de la habitación o atrás del escritorio de la oficina. Lo que ya está hecho no se repite.

    python3 personas.py cuarto|oficina <vista> <ancho> <muestras>

En la habitación, los peinados son los de `partes.py`; en la oficina, que se mira de otro lado, salen acá. En las dos, la página los achica y los corre con la cabeza (`cabeza` de lugares.json).
- cuerpo-<edad>-<cuerpo>, con el celular; celular-<edad>-<cuerpo>: el celular solo, para su borde.
- cabeza-<edad>-<sexo>-<cara>, cerrados-… (con los ojos cerrados) y barba-<edad>-<cara>-<barba>.
- adelante-<edad>-<pelo>[-<cuerpo>]: qué parte del pelo queda por delante de la cabeza y el cuerpo. En la habitación, solo de los largos.
- de la oficina, además: pelo-<pelo>-atras, anteojos y sombra-… (el cuerpo y la cabeza con y sin la sombra del pelo).
"""
import json, sys
import cuarto as Q
import escena; escena.CLUB = Q.CLUB = 'neutra'
from fotos import *
import fotos, pelos, cabeza as Cb, cuerpo as K

LUGAR, VISTA, ANCHO, MUESTRAS = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); OFICINA = LUGAR == 'oficina'
import pieza as Z
if OFICINA: import oficina as O
EDADES_ = ('joven', 'adulto', 'mayor') if OFICINA else ('chico', 'adulto', 'mayor')
GRIS = dict(remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', piel='dc9562', oreja='b86e40', short='1b2f52'); BASE = dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto', silbato=OFICINA)
P_ = lambda *n: [o for k in n for o in Q.PARTES.get(k, [])]; sentada = None


def hay(**k):
    """Sienta a otra persona, si no es la que ya está."""
    global sentada
    if sentada != k: Z.sentar(VISTA, {**BASE, **k}, GRIS); sentada = k
def esconder(partes, si): [setattr(o, 'hide_render', si) for o in P_(*partes)]


def cabeza_en(edad):
    """Dónde caen unos puntos de la cabeza, para saber cuánto se achica y se corre con la edad."""
    hay(edad=edad); bpy.context.view_layer.update(); c = next(o for o in s.objects if o.name.split('.')[0] == 'Cabeza'); q = [pantalla(s, s.camera, c.matrix_world @ Vector((x, y, z))) for x in (-.4, 0, .4) for y in (-.35, 0, .3) for z in (-.3, .1, .45)]; return np.array([(k.x * fotos.W_, (1 - k.y) * fotos.H_) for k in q])
def lugares():
    de = cabeza_en('joven'); sal = {}
    for e in EDADES_:
        if e == 'joven': continue
        a = cabeza_en(e); m, n = de.mean(0), a.mean(0); k = float(((de - m) * (a - n)).sum() / ((de - m) ** 2).sum()); sal[e] = [round(k, 5), *(round(float(v), 2) for v in n - k * m)]; print(e, sal[e], 'se aparta', np.abs(de * k + sal[e][1:] - a).max().round(2), 'puntos')
    (fotos.D_ / 'lugares.json').write_text(json.dumps(dict(foto=[fotos.W_, fotos.H_], cabeza=sal)))


def cuerpos(e):
    for c in K.CUERPOS:
        if not falta(f'celular-{e}-{c}'): continue
        hay(edad=e, cuerpo=c, sexo='f'); esconder(['pelo'], True); parte(f'cuerpo-{e}-{c}', P_('cuerpo')); esconder(['pelo'], False); t = familia(FICHA['celular']); ver(t, [o for o in P_('cuerpo') if o not in t]); recuadro(t); foto(f'celular-{e}-{c}', 16)
def cabezas(e):
    for x in 'mf':
        for c in Cb.CARAS:
            n = f'{e}-{x}-{c}'
            if not falta(f'cerrados-{n}-clases'): continue
            hay(edad=e, sexo=x, cara=c); esconder(['pelo'], True); parte(f'cabeza-{n}', P_('cabeza'))
            for o in P_('cabeza'):   # los ojos cerrados, para el parpadeo
                a = o.name.split('.')[0]
                if a == 'Ojo': o.scale = (o.scale.x * 1.19, o.scale.y, .0105); o.location.z -= .022
                if a in ('Párpado', 'Pestaña') or (o.active_material and o.active_material.name == 'brillo'): o.hide_render = True
            parte(f'cerrados-{n}', [o for o in P_('cabeza') if not o.hide_render]); globals().update(sentada=None)
def barbas(e):
    if e == 'chico': return
    for c in Cb.CARAS:
        for b in Cb.BARBAS:
            if falta(f'barba-{e}-{c}-{b}-clases'): hay(edad=e, cara=c, con_barba=b); esconder(['pelo'], True); parte(f'barba-{e}-{c}-{b}', P_('barba'), P_('cabeza')); esconder(['pelo'], False)
def adelante(e):
    for q in pelos.PELOS:
        largo = q in pelos.LARGOS
        if not largo and not (OFICINA and e == 'joven'): continue
        for c in K.CUERPOS if largo else ['normal']:
            n = f'adelante-{e}-{q}' + (f'-{c}' if largo else '')
            if falta(n): hay(edad=e, pelo=q, cuerpo=c); forma(n, P_('pelo'), P_('cuerpo', 'cabeza')); globals().update(sentada=None)


def peinados():
    """De la oficina: los pelos enteros, los anteojos y las sombras del pelo, sobre la figura joven."""
    def sombra(n, de, con):
        if not falta(n): return
        esconder(['pelo'], not con); ver(P_(de)); recuadro(P_(de)); foto(n, None, .5); esconder(['pelo'], False)
    for q in pelos.PELOS:
        for c in K.CUERPOS if q in pelos.LARGOS else ['normal']:
            fin = f'-{c}' if q in pelos.LARGOS else ''
            if not falta(f'sombra-cuerpo-{q}{fin}'): continue
            hay(edad='joven', pelo=q, cuerpo=c)
            if c == 'normal': parte(f'pelo-{q}-atras', P_('pelo')); sombra(f'sombra-cabeza-{q}', 'cabeza', True)
            sombra(f'sombra-cuerpo-{q}{fin}', 'cuerpo', True)
    for c in K.CUERPOS:
        if falta(f'sombra-cuerpo-sin-{c}'): hay(edad='joven', cuerpo=c); sombra(f'sombra-cuerpo-sin-{c}', 'cuerpo', False)
    if falta('sombra-cabeza-sin'): hay(edad='joven'); sombra('sombra-cabeza-sin', 'cabeza', False)
    if falta('anteojos'): hay(edad='joven', anteojos=True); ver(P_('anteojos'), P_('cabeza')); recuadro(P_('anteojos')); foto('anteojos')


def delante_de_la_persona():
    """En la oficina, todo lo que no es la persona: lo que está delante (el escritorio, la laptop) la recorta y lo demás no cambia nada."""
    suyas = {o for mallas_ in Q.PARTES.values() for o in mallas_}; return [o for o in mallas() if o not in suyas and o.name.split('.')[0] != 'tapasol']
if OFICINA: fotos.muebles = delante_de_la_persona


preparar(); fotos.donde(f'personas/{LUGAR}-{VISTA}', *Z.tamano(VISTA, ANCHO)[:2], MUESTRAS); s.render.film_transparent = True; s.camera = (O if OFICINA else Z).armar(VISTA)
if falta('lugares') and not (fotos.D_ / 'lugares.json').exists(): lugares()
if OFICINA: peinados()
if not OFICINA: barbas('joven')   # lo demás del joven sale de partes.py
for e in EDADES_: cuerpos(e); cabezas(e); barbas(e); adelante(e)
print('FIN', round(time.time() - T0))
