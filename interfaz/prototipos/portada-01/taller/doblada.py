# La camiseta doblada de un club, con la tela aprobada de la camiseta grande: va al lado del carnet de cada vida en PC.
from taller import *
from clubes import CLUBES
from vestir import tela_del_club

ESC = 2.9  # del molde de la camiseta (medio ancho .2) a la mesa


def doblada(club, x, y, giro, esc=1, tela=None):
    """La camiseta doblada en rectángulo, con el pecho y el escudo a la vista: la tela del club sobre un almohadón bajo, el cuello y una vuelta de tela abajo."""
    g = vacio('doblada', (x, y, 0), (0, 0, giro), esc); d = CLUBES.get(club, {}); frente_img, remate = tela or tela_del_club(club)[::2]
    pano = mat('tela-' + club, img=frente_img, rug=.78, sheen=.25, bump=('uvmalla', (330, 308, 1), .35, .0006))
    W, y1, y0 = .2, .0, -.41
    def capa(h, alto, crece, corre, sem):
        rs = np.random.RandomState(sem); f1, f2 = rs.uniform(0, 6, 2); n = 90; P, UV = [], []
        for i in np.linspace(-1, 1, n):
            fila = []
            for j in np.linspace(-1, 1, n):
                a, b = (math.copysign(1 - (1 - abs(t)) ** 1.6, t) for t in (i, j)); r = max(abs(a), abs(b)); borde = max(0, 1 - r ** 16) ** .5
                px = a * W * (1 + crece); py = (y0 + y1) / 2 + b * (y1 - y0) / 2 * (1 + crece) - corre; k = min(1, 3 * (1 - r))
                arruga = .020 * k * (math.sin(px * 26 + 5 * math.sin(py * 9 + f1)) * .5 + math.sin(py * 21 + px * 13 + f2) * .5)
                esq = 1 - .035 * (abs(a) * abs(b)) ** 6
                fila.append((px * ESC * esq, (py - (y0 + y1) / 2) * ESC * esq, h + alto * borde + arruga)); UV.append(((px + .44) / .88, (py + .8) / .82))
            P.append(fila)
        v, f, _ = rejilla(P); objeto('capa', v, f, pano, np.array(UV), padre=g)
    capa(0, .07, .025, .012, 3); capa(.06, .085, 0, 0, 5)
    # el cuello: por dentro se ve la espalda en sombra; el ribete da toda la vuelta
    zc = .158; q = lambda a, b, z=zc: (a * ESC, (b - (y0 + y1) / 2) * ESC, z)
    frente = [(-.088, -.004), (-.078, -.045), (-.052, -.082), (0, -.118), (.052, -.082), (.078, -.045), (.088, -.004)]; atras = [(.05, .012), (0, .016), (-.05, .012)]
    dentro = mat('dentro-' + club, '#6a6a6a' if tela else d.get('oscuro', '#4d0d22'), .9, sheen=.2); vuelta = frente + atras
    objeto('dentro', [q(0, -.03, zc - .001)] + [q(a, b, zc) for a, b in vuelta], [(0, 1 + (i + 1) % len(vuelta), 1 + i) for i in range(len(vuelta))], dentro, padre=g)
    rib = mat('remate-' + club, remate, .8, sheen=.3); tubo('ribete', [q(a, b, zc + .006) for a, b in frente], .021, rib, padre=g); tubo('ribete', [q(a, b, zc + .004) for a, b in [frente[-1]] + atras + [frente[0]]], .024, rib, padre=g)
    g['escudo'] = [c for a, b in ((.064, -.084), (.174, -.084), (.064, -.202), (.174, -.202)) for c in q(a, b, .152)]  # dónde va el escudo de un club nuevo, que lo pone la página
    return g
