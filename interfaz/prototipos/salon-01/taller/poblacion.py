"""Quién está en el salón y dónde: los chicos jugando, el profe con su balde y los socios en cada ambiente. Cuantos más socios, más gente."""
import math, random
from taller import *
from base import *
from cancha import balde_de_pelotas
from detalles import casco
from ambientes import lugares_de_cantina
import gente

ADELANTE, DERECHA, ATRAS, IZQUIERDA = 0, math.pi / 2, math.pi, -math.pi / 2   # hacia dónde mira cada uno
ROPA = (('7a1f3d', 'f4b52e'), ('f5ecd7', '7a1f3d'), ('e0a43c', '7a1f3d'), ('2b5a6b', 'f4b52e'))
PROFE = dict(remera='0f4c57', vivo='f4b52e', short='1b2f52', edad='adulto', manos='silbato', largo=True)
OFICINA = dict(remera='52606d', vivo='f5ecd7')


def _jugador(x, y, giro, i, edad=None, **mas):
    r = random.Random(100 + i); remera, vivo = ROPA[i % len(ROPA)]
    pedido = dict(remera=remera, vivo=vivo, edad=edad or r.choice(('chico', 'chico', 'joven', 'joven', 'adulto')), sexo='f' if i % 3 == 1 else 'm'); pedido.update(mas)
    return gente.parado(x, y, giro, semilla=100 + i, **pedido)


def _sentado(x, y, giro, i, **mas):
    remera, vivo = ROPA[(i + 1) % len(ROPA)]
    pedido = dict(remera=remera, vivo=vivo, edad='chico' if i % 4 == 0 else 'joven', sexo='f' if i % 2 else 'm'); pedido.update(mas)
    return gente.sentado_en(x, y, giro, semilla=200 + i, **pedido)


def en_la_mesa(x, y, vertical, punta, i, **mas):
    """Un jugador en una punta de la mesa que está en (x, y), mirando a la mesa. `punta`: -1 o 1."""
    d = 1.58 if vertical else 1.80
    if vertical: return _jugador(x + (.15 if punta > 0 else -.15), y + punta * d, ADELANTE if punta > 0 else ATRAS, i, **mas)
    return _jugador(x + punta * d, y + (.12 if punta > 0 else -.12), IZQUIERDA if punta > 0 else DERECHA, i, **mas)


def clase_con_balde(x, y, vertical, i):
    """El profe tira pelotas del balde y un chico las devuelve del otro lado."""
    if vertical:
        gente.parado(x - .35, y - 1.68, ATRAS, semilla=7, **PROFE); balde_de_pelotas(x + .38, y - 1.55); en_la_mesa(x, y, True, 1, i, edad='chico')
    else:
        gente.parado(x - 1.80, y + .2, DERECHA, semilla=7, **PROFE); balde_de_pelotas(x - 1.62, y - .55); en_la_mesa(x, y, False, 1, i, edad='chico')


def gente_del_comienzo(v, mesas, secretaria, banco):
    """Pocos: dos chicos peloteando, el profe con el balde, uno esperando en el banco y quien cobra las cuotas."""
    gente.preparar(); vertical = v['mesas'].get('vertical', False)
    x, y = mesas[0]; en_la_mesa(x, y, vertical, -1, 1, edad='chico'); en_la_mesa(x, y, vertical, 1, 2, edad='joven')
    clase_con_balde(*mesas[3], vertical, 5)
    bx, by = banco; _sentado(bx, by - .35, IZQUIERDA, 8, edad='chico', remera='f5ecd7', vivo='7a1f3d')
    ex, ey = secretaria; gente.sentado_en(ex - .1, ey + .72, ADELANTE, semilla=31, edad='mayor', sexo='f', **OFICINA)


def gente_del_club_grande(v, mesas, entrada_en):
    """`mesas`: las que están libres para jugar, como (x, y); `entrada_en`: dónde está la vereda junto a la puerta."""
    gente.preparar(); vertical = v['mesas'].get('vertical', False); n = len(v['mesas']['columnas'])
    jugando = [(0, 0), (2, 0), (1, 1), (3, 1), (0, 2), (3, 3)]
    for k, (i, j) in enumerate(jugando):
        x, y = mesas[j * n + i]; en_la_mesa(x, y, vertical, -1, 2 * k + 10); en_la_mesa(x, y, vertical, 1, 2 * k + 11)
    clase_con_balde(*mesas[2 * n + 2], vertical, 40)
    # la cantina: dos en la mesa tomando mate, uno en el mostrador y quien atiende
    a, b, c, d = v['cantina']; L = lugares_de_cantina(a + .08, b - .08, c, d - .06)
    for k, (x, y) in enumerate(L['mesas']):
        for s in (-1, 1): _sentado(x + s * .78, y, IZQUIERDA if s > 0 else DERECHA, 2 * k + s + 3, edad='adulto' if (k + s) % 2 else 'joven')
    _sentado(L['cx'] + L['an'] / 3, L['mostrador'] - .80, ATRAS, 9, asiento=.80, edad='adulto')
    gente.parado(L['cx'] + .1, L['mostrador'] + .62, ADELANTE, semilla=52, edad='adulto', sexo='m', manos='libres', remera='f5ecd7', vivo='7a1f3d')
    # el vestuario
    a, b, c, d = v['vestuario']; _sentado((a + b) / 2 - .55, c + 1.25, ADELANTE, 14, asiento=.48, edad='joven', remera='7a1f3d')
    # la sala de video: dos mirando la jugada
    a, b, c, d = v['video']; cx = (a + b) / 2
    for i, j in ((0, 0), (2, 0), (1, 1)): _sentado(cx - .8 + i * .8 + j * .18, c + (1.45, .65)[j], ATRAS, 16 + i)
    # kinesiología: el paciente en la camilla y quien lo atiende
    a, b, c, d = v['kine']; cx = (a + b) / 2
    _sentado(cx - .75, c + 1.55, ADELANTE, 21, asiento=.80, edad='joven')
    gente.parado(cx + .15, c + 2.25, ADELANTE, semilla=61, edad='adulto', sexo='f', manos='libres', largo=True, remera='f5ecd7', vivo='2b5a6b', short='2b5a6b')
    # el gimnasio: uno en la bicicleta
    a, b, c, d = v['gimnasio']; cx = (a + b) / 2; hondo, ancho = d - c, b - a
    ex, ey = (cx + .1, c + 1.3) if hondo > ancho else (b - 1.4, c + 1.4)
    _sentado(ex, ey - .12, ATRAS, 24, asiento=.80, edad='adulto', sexo='m')
    # el lanzabolas: uno entrenando contra la máquina
    a, b, c, d = v['lanzabolas']; cx, cy = (a + b) / 2, (c + d) / 2
    if d - c > b - a: _jugador(cx, cy - .3 - 1.75, ATRAS, 45, edad='joven')
    else: _jugador(cx - 1.75, cy, DERECHA, 45, edad='joven')
    # la obra: el albañil con su casco
    a, b, c, d = v['visitantes']; ox, oy = a + (b - a) * .56, c + 1.05
    gente.parado(ox, oy, ADELANTE, semilla=77, edad='adulto', sexo='m', manos='libres', largo=True, remera='d9801f', vivo='f4c51b', short='3b4652', peinado='rapado'); casco(ox, oy - .03, 1.97)
    # alguien llegando por la vereda
    ex, ey = entrada_en; _jugador(ex + .2, ey, ATRAS, 70, edad='chico', manos='libres')
    _jugador(ex - .55, ey - .05, ATRAS, 71, edad='adulto', sexo='f', manos='libres', largo=True)
