# El dibujo de cada figurita: una función por meta o logro, con su mismo id. Sale con fondo transparente en f-<id>.png.
# Uso, en una carpeta con las piezas de placard-01/taller: python3 figuritas.py <lado> <muestras> [id…]
import sys, time
from piezas import *

G = lambda **k: vacio('g', **k)
AR = [CELESTE, BLANCO, CELESTE]
P90 = pi / 2

def escalera(g, puesto, remate):
    """La subida de divisiones: cinco escalones y la pelota en el que se llegó."""
    w, col = .40, (0x14615C, 0x1B7A73, 0xF0A830, 0xD9542C, 0x7A1235)
    for i, c in enumerate(col): h = .28 + i * .27; caja('esc', liso(c, .35, .6), (i - 2) * w, .1, -1 + h / 2, w - .012, .8, h, .02, padre=g); caja('piso', liso(0xF3E6C4, .5, .3), (i - 2) * w, .1, -1 + h, w - .012, .81, .03, .012, padre=g)
    z = -1 + .28 + puesto * .27 + .015; remate(g, ((puesto - 2) * w, -.02, z))
def terceraDivision(g): escalera(g, 2, lambda g, p: pelota((p[0], p[1], p[2] + .2), .2, g, rot=(.3, .1, .5)))
def primeraDivision(g): escalera(g, 4, lambda g, p: (pelota((p[0], p[1], p[2] + .2), .2, g, rot=(.3, .1, .5)), estrella(.2, metal('plata'), g, (.02, 0, .72), .06), estrella(.13, metal('plata'), g, (-.36, 0, .5), .05)))
def honor(g): corona(g, 'oro', .66, .74, (0, 0, -.42)); laureles(g, metal('oro', .3), .98, (0, .25, -.02), -1.4, .55, 9, .30)

def tituloDeSuperSerie(g): tapa_de_copa(g, 'bronce', copa(g, 'bronce', alto=1.55, ancho=.58))
def interescuelas(g):
    libro(g, (0, .05, -1), 1.35, .95, .27, 0x7A1235, .06); libro(g, (-.04, .02, -.73), 1.2, .9, .22, 0x14615C, -.08); libro(g, (.03, .03, -.51), 1.08, .84, .24, 0xD98A2B, .1)
    q = G(loc=(0, 0, .37), padre=g); tapa_de_copa(q, 'bronce', copa(q, 'bronce', z0=-.64, alto=.98, ancho=.42)); 
def ligaDeEquipos(g):
    for i, (a, x, c) in enumerate(((-.62, -.40, 0x14615C), (.62, .40, 0xF0A830), (0, 0, None))): mini_paleta(g, (x, .16 - i * .11, .06 - .05 * (i < 2)), 1.75, (0, a, 0), goma=liso(c, .4, .3) if c else None)
    pelota((.62, -.3, -.72), .2, g, rot=(.4, .2, .7))
def escudo_de_club(g, p, k, c1, c2, borde):
    forma = lambda e: [(k * e * x, k * e * z) for x, z in ([(-.8, .86), (0, 1.0), (.8, .86)] + [(.8 * math.cos(t) ** .75, -.1 - .95 * math.sin(t) ** 1.3 + .3 * (1 - t / P90)) for t in np.linspace(.02, P90 - .02, 18)] + [(-.8 * math.cos(t) ** .75, -.1 - .95 * math.sin(t) ** 1.3 + .3 * (1 - t / P90)) for t in np.linspace(P90 - .06, .02, 18)])]
    h = G(loc=p, padre=g); placa(forma(1), .14 * k, borde, h, bisel=.03 * k); placa(forma(.86), .06 * k, c1, h, (0, -.07 * k, 0), bisel=.015 * k)
    placa([(-.62 * k, -.0), (.0, .42 * k), (.62 * k, 0), (.62 * k, -.22 * k), (0, .2 * k), (-.62 * k, -.22 * k)], .03 * k, c2, h, (0, -.105 * k, .06 * k), bisel=.008 * k); bola((0, -.11 * k, -.42 * k), .16 * k, liso(BLANCO, .35, .4), h, (1, .5, 1)); return h
def copaDeClubes(g): escudo_de_club(g, (0, .42, .18), .86, liso(0x14615C, .3, .8), metal('oro'), metal('bronce')); tapa_de_copa(g, 'bronce', copa(g, 'bronce', alto=1.42, ancho=.56, forma='honda'), 'estrella')
def tituloTmt(g):
    m = madera(); forma = [(-.72, .98), (.72, .98), (.80, .80), (.80, -.62), (.52, -.86), (0, -1), (-.52, -.86), (-.80, -.62), (-.80, .80)]; placa(forma, .16, m, g, (0, .12, 0), bisel=.04); placa([(x * .88, z * .88) for x, z in forma], .03, liso(0x3A1B0C, .3, 1), g, (0, .02, 0), bisel=.01)
    paletas_cruzadas(g, metal('bronce'), 1.08, (0, -.03, .08), .05); bola((0, -.05, .66), .11, metal('bronce'), g); caja('chapa', metal('oro', .3), 0, -.02, -.70, .78, .04, .17, .02, padre=g)
def llaveDeGrandSlam(g):
    """El tablero con el cuadro de ocho y el camino del campeón en dorado."""
    caja('marco', madera(), 0, .08, 0, 1.9, .12, 1.9, .05, padre=g); caja('pano', liso(0x14615C, .8, 0), 0, .01, 0, 1.7, .04, 1.7, .02, padre=g)
    blanco, oro = liso(BLANCO, .6, .2), metal('oro', .35); X = (-.72, -.30, .10, .46)
    def linea(P, m, r):
        for (x0, z0), (x1, z1) in zip(P, P[1:]): cil('linea', m, ((x0 + x1) / 2, -.05, (z0 + z1) / 2), r, abs(x0 - x1) + abs(z0 - z1) + r, 'x' if z0 == z1 else 'z', padre=g)
    Z = [.70 - .20 * i for i in range(8)]; suyo = Z[2]
    for n in range(3):
        medios = [(a + b) / 2 for a, b in zip(Z[::2], Z[1::2])]
        for i, z in enumerate(Z): linea([(X[n], z), (X[n + 1], z), (X[n + 1], medios[i // 2])], blanco, .02)
        Z = medios
    linea([(X[0], suyo), (X[1], suyo), (X[1], .20), (X[2], .20), (X[2], .40), (X[3], .40), (X[3], 0), (.58, 0)], oro, .036)
    bola((X[0], -.07, suyo), .06, oro, g); estrella(.21, oro, g, (.66, -.08, 0), .07)
def grandSlam(g):
    tapa_de_copa(g, 'plata', copa(g, 'plata', alto=1.52, ancho=.68, forma='honda'), 'estrella')
def campeonNacional(g): medalla(g, 'plata', AR, (0, 0, -.42), .56, largo=.98)
def tituloAbierto(g):
    v = m_('cristal', 0xD8F1F5, .02, Transmission_Weight=1, IOR=1.45); z = pedestal(g, -1, .5, .34, chapa='plata')
    F = [(-.34, z), (.34, z), (.60, .62), (.0, 1.02), (-.60, .62)]; placa(F, .24, v, g, bisel=.05); estrella(.27, metal('plata'), g, (0, 0, .34), .08); laureles(g, metal('plata'), .44, (0, 0, .32), -1.4, .9, 7, .17)
def tituloEuropeo(g):
    m, o = metal('plata'), metal('oro'); r = .80; q = G(loc=(0, .1, .12), rot=(-.12, 0, 0), padre=g)
    p = torno(curva([(.02, .02), (.30, .02), (.50, .03), (.56, .07), (.60, .10), (.74, .12), (.79, .10), (.80, .06)], 10) + [(.78, .03), (.001, -.04)], m, q); p.rotation_euler = (P90, 0, 0)
    for i in range(12): a = i / 12 * 2 * pi; estrella(.075, o, q, (.68 * math.sin(a), -.13, .68 * math.cos(a)), .03)
    paletas_cruzadas(q, o, .86, (0, -.07, -.05), .04)
    ma = madera(); caja('atril', ma, 0, .05, -.93, 1.05, .62, .11, .03, padre=g)
    for s in (-1, 1): tubo('pata', [(s * .36, -.24, -.9), (s * .36, -.2, -.72), (s * .36, .1, -.72), (s * .3, .3, .1)], .045, ma, padre=g)
def medallaInternacional(g): globo(g, .66, (-.26, .75, .02)); medalla(g, 'plata', [0x7A1235, BLANCO, 0x7A1235], (.34, -.2, -.42), .46, 'paletas', largo=1.02, abre=.30)
def oroInternacional(g): laureles(g, metal('oro', .3), .82, (0, .2, -.22), -1.35, 1.0, 10, .25); medalla(g, 'oro', [0xC4161C, AMBAR, 0xC4161C], (0, 0, -.28), .52, 'paletas', largo=.86)
def topNacional(g):
    P = podio(g); pelota((P[1][0], -.05, P[1][1] + .19), .19, g, rot=(.3, .1, .5)); laureles(g, metal('plata'), .46, (0, .1, P[1][1] + .42), -1.2, 1.1, 8, .19)
    for q, c in ((P[0], 'bronce'), (P[2], 'bronce')): estrella(.17, metal(c), g, (q[0], 0, q[1] + .17), .06)
def numeroUno(g):
    P = podio(g, (.42, .78, .28)); q = G(loc=(0, 0, P[1][1] + .02), padre=g); corona(q, 'oro', .34, .40, (0, 0, .04), 6); 
    for s in (P[0], P[2]): estrella(.2, metal('oro'), g, (s[0], 0, s[1] + .2), .07)
    estrella(.17, metal('oro'), g, (0, 0, .80), .06)
def top100Mundial(g): globo(g, .72, (0, 0, .2), pie='plata')
def top50Mundial(g): globo(g, .62, (0, 0, .28), 0x7A1235, '#f0c45a', pie='oro'); laureles(g, metal('oro', .3), .92, (0, .12, .12), -1.3, .75, 9, .24)
def paleta_de(g, cual):
    mini_paleta(g, (-.02, 0, .0), 1.95, (.0, .42, .18), goma=metal(cual, .3), mango=liso(NEGRO, .3, 1) if cual == 'plata' else liso(BORDO, .3, 1))
    for x, z, r in ((-.72, .62, .17), (.80, -.30, .13), (-.80, -.62, .10)): estrella(r, metal(cual), g, (x, -.2, z), .05)
def nivel80(g): paleta_de(g, 'plata')
def nivel90(g): paleta_de(g, 'oro')

def cono(g, p, c, k=1):
    q = G(loc=p, esc=k, padre=g); m = liso(c, .45, .3); caja('base', m, 0, 0, .03, .62, .62, .06, .03, padre=q); torno([(.24, .05), (.225, .08), (.05, .80), (.035, .82), (.001, .82)], m, q); torno([(.166, .325), (.176, .325), (.121, .555), (.111, .555)], liso(BLANCO, .5, .2), q)
def cincoFormados(g):
    cono(g, (-.42, .35, -1), 0xD93A08, 1.45); cono(g, (.50, .2, -1), 0xD93A08, 1.15); cono(g, (.02, -.42, -1), 0xE88A08, .95); pelota((-.62, -.5, -.82), .18, g, rot=(.3, .4, .2)); pelota((.62, -.55, -.85), .15, g, rot=(.6, .1, 1.2))
def diezFormados(g):
    m = liso(0x1C5F8E, .35, .5); torno([(.001, -.96), (.52, -.96), (.55, -.92), (.72, -.12), (.77, -.10), (.77, -.05), (.70, -.05), (.52, -.88), (.001, -.90)], m, g); rs = np.random.RandomState(4); c = [m_('pb', BLANCO, .4, coat=.2), m_('pn', 0xF4902C, .4, coat=.2)]
    for h, n, r in ((-.20, 7, .44), (-.14, 1, 0), (.12, 5, .325), (.41, 3, .215), (.71, 1, 0)):
        for i in range(n): a = i / n * 2 * pi + h * 7; bola((r * math.cos(a), r * math.sin(a), h + rs.uniform(-.02, .02)), .185, c[int(rs.rand() < .4)], g)
def silbato(g, cual, p=(0, 0, 0), k=1, rot=(0, 0, 0), cordon=BORDO):
    q = G(loc=p, esc=k, rot=rot, padre=g); m = metal(cual); B = [(.46 * math.cos(a), .46 * math.sin(a)) for a in np.linspace(.62, 2 * pi - .02, 60)] + [(.46, .02), (1.22, .16), (1.22, .43), (.40, .43)]; placa(B, .52, m, q, bisel=.05); caja('ventana', liso(0x120C08, .8, 0), .40, 0, .402, .15, .40, .07, .008, padre=q); caja('labio', m, .54, 0, .45, .08, .44, .05, .01, padre=q)
    caja('boca', liso(0x120C08, .8, 0), 1.215, 0, .30, .03, .36, .10, .008, padre=q); bola((0, -.255, 0), .20, metal(cual, .35), q, (1, .12, 1)); estrella(.13, liso(BORDO, .3, .8), q, (0, -.285, 0), .02)
    tubo('argolla', [(-.52 + .11 * math.cos(a), 0, .16 + .11 * math.sin(a)) for a in np.linspace(0, 2 * pi, 16, endpoint=False)], .025, m, cierra=True, padre=q)
    if cordon: tubo('cordon', [(-.60, 0, .20), (-.86, .05, .42), (-.70, .1, .86), (-.1, .14, 1.10), (.55, .1, 1.02), (.86, .02, .78), (.55, -.05, .70), (.0, -.02, .86), (-.52, .02, .66), (-.62, 0, .24)], .035, tela(cordon), padre=q)
def treintaFormados(g): silbato(g, 'oro', (-.26, 0, -.38), .92, (0, .10, .22))
def alumnoCampeon(g):
    q = G(loc=(-.30, .05, 0), padre=g); tapa_de_copa(q, 'bronce', copa(q, 'bronce', alto=1.35, ancho=.46, forma='fina', asas=False), 'estrella'); mini_paleta(g, (.46, -.28, -.38), 1.22, (0, .28, -.1), goma=liso(0x178A83, .4, .3)); pelota((-.62, -.5, -.86), .14, g, rot=(.3, .4, .2))
def diezTitulosDeAlumnos(g):
    ma = madera()
    for z in (-1.0, .02): caja('estante', ma, 0, .1, z + .03, 1.9, .66, .08, .02, padre=g)
    for s in (-1, 1): caja('lado', ma, s * .93, .1, -.02, .07, .66, 2.0, .02, padre=g)
    caja('fondo', liso(0x4A1C10, .5, .3), 0, .42, 0, 1.86, .03, 1.98, .005, padre=g); caja('techo', ma, 0, .1, .98, 1.93, .68, .07, .02, padre=g)
    for i, (x, z, c, f, h, w) in enumerate(((-.58, -.94, 'plata', 'clasica', .80, .19), (0, -.94, 'oro', 'honda', .86, .19), (.58, -.94, 'bronce', 'fina', .82, .24), (-.58, .09, 'bronce', 'honda', .74, .18), (0, .09, 'plata', 'fina', .82, .24), (.58, .09, 'oro', 'clasica', .78, .19))): q = G(loc=(x, 0, 0), padre=g); copa(q, c, z, h, w, f != 'fina', True, f)
def tecnicoDeSeleccion(g):
    q = G(rot=(0, .10, 0), padre=g); caja('tabla', madera(), 0, .05, -.06, 1.36, .07, 1.84, .05, padre=q); caja('hoja', liso(0xFBF7EA, .9, 0), 0, .005, -.12, 1.18, .02, 1.56, .008, padre=q)
    for i, c in enumerate(AR): caja('franja', liso(c, .7, 0), 0, -.007, .50 - i * .085, 1.18, .01, .085, 0, padre=q)
    li, ro = liso(0x14615C, .8, 0), liso(0xC4161C, .8, 0); caja('cancha', li, 0, -.007, -.36, .78, .01, .82, .01, padre=q); caja('red', liso(BLANCO, .8, 0), 0, -.013, -.36, .84, .01, .02, 0, padre=q); caja('medio', liso(BLANCO, .8, 0), 0, -.013, -.36, .012, .01, .80, 0, padre=q)
    tubo('flecha', [(-.22, -.02, -.66), (-.10, -.02, -.40), (.05, -.02, -.24), (.22, -.02, -.10)], .016, ro, padre=q); placa([(0, .09), (.07, -.05), (-.07, -.05)], .02, ro, q, (.25, -.02, -.07), (0, .85, 0), .003)
    caja('pinza', metal('plata'), 0, -.03, .84, .56, .12, .20, .04, padre=q); caja('pinza2', metal('plata'), 0, -.05, .94, .26, .08, .16, .04, padre=q); silbato(g, 'bronce', (.52, -.35, -.72), .34, (0, .1, .3), None)
def medallaConLaSeleccion(g): medalla(g, 'plata', AR, (-.16, 0, -.36), .54, 'paletas', largo=.95); silbato(g, 'plata', (.42, -.32, -.72), .40, (0, .08, .25), None)
def orosConLaSeleccion(g):
    for x, z, y, a in ((-.46, -.22, .12, .16), (.46, -.22, .06, -.16), (0, -.52, -.14, 0)): medalla(g, 'oro', AR, (x, y, z), .42, largo=.98 if a else 1.34, abre=.20, rot=(0, a, 0))
def medallaOlimpicaConLaSeleccion(g):
    q = G(rot=(0, .30, 0), loc=(.28, .28, -.34), esc=.86, padre=g); m, o = metal('plata'), metal('oro'); torno(curva([(.05, -1.05), (.07, -1.0), (.10, -.4), (.16, .10), (.24, .34), (.26, .40)]) + [(.22, .40), (.10, .30), (.001, .30)], m, q)
    for z, r in ((-.45, .105), (.05, .165), (.36, .262)): tubo('aro', [(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * pi, 24, endpoint=False)], .022, o, cierra=True, padre=q)
    for k, c, e, y in ((1, 0xD9280F, .5, 0), (.70, 0xF58A0A, .9, -.10), (.42, 0xFFD34A, 1.6, -.17)): placa([(x * .42 * k, z * .52 * k) for x, z in LLAMA], .16 * k, m_(f'fuego{c:x}', c, .4, Emission_Color=lin(c), Emission_Strength=e * .35), q, (0, y, .40 + .42 * k), bisel=.05 * k)
    medalla(g, 'oro', AR, (-.34, -.2, -.42), .48, 'llama', largo=1.12, abre=.32)
def tecnicoDeMayores(g):
    # escarapela: tres coronas de cinta plegada y dos puntas
    for r0, r1, c, y in ((.46, .78, CELESTE, .06), (.24, .52, BLANCO, -.02), (.001, .28, CELESTE, -.10)):
        N = 240; v, f, uv = rejilla([[((r0 + (r1 - r0) * u) * math.sin(a), y - .05 * math.cos(a * 26) * (.3 + .7 * u) * (r0 > .1), .22 + (r0 + (r1 - r0) * u) * math.cos(a)) for u in np.linspace(0, 1, 8)] for a in np.linspace(0, 2 * pi, N + 1)]); o = objeto('plisado', v, f, tela(c), uv, padre=g); mod(o, 'SOLIDIFY', thickness=.016)
    for s in (-1, 1):
        for i, c in enumerate(AR): P = [[(s * (.06 + t * .30) + (i - 1 + u) * .125, .14 + .03 * math.sin(t * 5), .0 - t * (1.0 + (.12 * abs(i - 1 + u)) - .1)) for u in (-.5, .5)] for t in np.linspace(0, 1, 16)]; v, f, uv = rejilla(P); o = objeto('punta', v, f, tela(c), uv, padre=g); mod(o, 'SOLIDIFY', thickness=.014)
    bola((0, -.15, .22), .10, metal('oro'), g, (1, .6, 1))
def diploma(g, p=(0, 0, 0), rot=(0, 0, 0), k=1):
    q = G(loc=p, rot=rot, esc=k, padre=g); pa = m_('perga', 0xF3E2BC, .8); T = np.linspace(0, 4.2 * 2 * pi, 200); P = [[((.10 + .14 * t / T[-1]) * math.cos(t), (.10 + .14 * t / T[-1]) * math.sin(t), z) for z in np.linspace(-.92, .92, 5)] for t in T]
    v, f, uv = rejilla(P); o = objeto('rollo', v, f, pa, uv, padre=q); mod(o, 'SOLIDIFY', thickness=.006); r = tela(0xC4161C); torno([(.246, -.07), (.258, -.07), (.258, .07), (.246, .07)], r, q)
    for s in (-1, 1): tubo('mono', [(0, -.26, 0), (s * .20, -.32, .13), (s * .30, -.30, .02), (s * .18, -.32, -.08), (0, -.27, 0)], .032, r, padre=q); tubo('cola', [(0, -.27, 0), (s * .10, -.31, -.22), (s * .18, -.27, -.42)], .032, r, padre=q)
    bola((0, -.30, 0), .055, r, q)
def birrete(g, p=(0, 0, 0), k=1, rot=(0, 0, 0)):
    q = G(loc=p, esc=k, rot=rot, padre=g); n = tela(0x1D2433); torno([(.50, -.30), (.52, -.28), (.50, .02), (.001, .02)], n, q); t = caja('tabla', n, 0, 0, .06, 1.35, 1.35, .05, .015, padre=q); t.rotation_euler = (0, 0, pi / 4); o = tela(AMBAR); bola((0, 0, .095), .05, o, q, (1, 1, .6))
    tubo('borla', [(0, 0, .11), (.35, -.35, .10), (.52, -.52, .06), (.54, -.545, -.12), (.54, -.55, -.30)], .018, o, padre=q); torno([(.001, -.30), (.04, -.32), (.03, -.36), (.075, -.62), (.001, -.62)], o, q, (.54, -.55, 0))
def cursoNivel3(g): diploma(g, (0, -.25, -.55), (0, P90 - .22, .12), .92); birrete(g, (0, .2, .22), .86, (.18, .06, .1))
def edificio(g, largo=1.7, techo=0x7A1235, pisos=1, bandera=False):
    pared = m_('revoque', 0xF1E3C4, .85, bump=('ruido', 40, .25, .004)); h = .78 * pisos; t = liso(techo, .5, .3); caja('vereda', liso(0x9A938A, .8, 0), 0, 0, -.98, largo + .26, 1.3, .05, .015, padre=g); caja('cuerpo', pared, 0, .1, -.96 + h / 2, largo, .9, h, .01, padre=g); z = -.96 + h
    placa([(-largo / 2 - .1, 0), (largo / 2 + .1, 0), (0, .52)], 1.06, t, g, (0, .1, z), bisel=.02); placa([(-largo * .36, .05), (largo * .36, .05), (0, .40)], .02, pared, g, (0, -.445, z), bisel=.003)
    vi, ma = m_('vidrio', 0xFFD98A, .15, coat=1, Emission_Color=lin(0xFFC25A), Emission_Strength=.8), madera(); caja('marco', ma, 0, -.36, -.96 + .28, .42, .04, .56, .012, padre=g); caja('puerta', liso(0x14615C, .35, .6), 0, -.385, -.96 + .27, .35, .03, .51, .01, padre=g); bola((.12, -.41, -.70), .022, metal('oro'), g)
    for k in range(pisos):
        for x in ((-.56, .56) if k == 0 else (-.56, 0, .56)): x *= largo / 1.7; caja('marco', ma, x, -.355, -.96 + .44 + k * .74, .40, .04, .36, .012, padre=g); caja('vidrio', vi, x, -.375, -.96 + .44 + k * .74, .33, .02, .29, .004, padre=g); caja('cruz', ma, x, -.385, -.96 + .44 + k * .74, .02, .02, .29, .002, padre=g)
    if bandera:
        cil('mastil', metal('plata'), (0, .1, z + .72), .022, .62, padre=g); bola((0, .1, z + 1.05), .04, metal('oro'), g)
        for i, c in enumerate(AR): v, f, uv = rejilla([[(.02 + u * .46, .1 + .04 * math.sin(u * 7), z + .98 - (i + w) * .10 - .03 * u) for w in (0, 1)] for u in np.linspace(0, 1, 20)]); o = objeto('bandera', v, f, tela(c), uv, padre=g); mod(o, 'SOLIDIFY', thickness=.01)
    return z
def clubPropio(g):
    z = edificio(g); 
    [silueta_paleta(g, liso(c, .4, .3), .42, (s * .075, -.47 - .02 * (s > 0), z + .19), s * .62, .025) for s, c in ((-1, 0x178A83), (1, 0xC4161C))]
def prestigio50(g): estrella(.98, metal('plata', .16), g, (0, 0, -.02), .26)
def prestigio90(g): estrella(.72, metal('oro', .16), g, (0, -.1, .10), .22); laureles(g, metal('oro', .3), .94, (0, .1, -.02), -1.35, .85, 11, .27)

def medalla_oro(g): medalla(g, 'oro', [0xC4161C, AMBAR, 0xC4161C], (0, 0, -.38), .56, largo=.94)
def medalla_plata(g): medalla(g, 'plata', [0x1C5F8E, BLANCO, 0x1C5F8E], (0, 0, -.38), .56, largo=.94)
def medalla_bronce(g): medalla(g, 'bronce', [VERDE, AMBAR, VERDE], (0, 0, -.38), .56, largo=.94)

def corazon(g, k, p):
    """Inflado: cada anillo del contorno se achica y sale hacia adelante."""
    T = np.linspace(0, 2 * pi, 121); C = [(math.sin(t) ** 3, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in T]
    v, f, uv = rejilla([[(k * x * math.cos(a), -k * .5 * math.sin(a), k * (z * math.cos(a) + .1 * (1 - math.cos(a)))) for a in np.linspace(-pi / 2, pi / 2, 25)] for x, z in C]); o = objeto('corazon', v, f, liso(0xC4161C, .25, 1), uv, padre=g); o.location = p; mod(o, 'WELD', merge_threshold=1e-4)
def unaVidaConHistorias(g):
    q = G(loc=(0, 0, -.5), rot=(.72, 0, .0), padre=g); t = liso(BORDO, .5, .3); hoja = m_('hoja-c', 0xFBF3DF, .9)
    for s in (-1, 1):
        caja('tapa', t, s * .52, 0, 0, 1.02, 1.42, .04, .015, padre=q); P = [[(s * (.01 + .96 * u), 1.32 * (v - .5), .05 + .17 * math.sin(u * pi) ** .8 * (1 - .35 * u) + .05 * (1 - u)) for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 24)]; v, f, uv = rejilla(P); o = objeto('hojas', v, f, hoja, uv, padre=q); mod(o, 'SOLIDIFY', thickness=.05, offset=-1 * s)
        for k in range(6): tubo('renglon', [(s * x, .46 - k * .17, .055 + .17 * math.sin((x - .01) / .96 * pi) ** .8 * (1 - .35 * (x - .01) / .96) + .05 * (1 - (x - .01) / .96) + .012) for x in np.linspace(.16, (.86, .80, .87, .74, .85, .5)[k], 8)], .009, liso(0x5E86A8, .8, 0), padre=q)
    v, f, uv = rejilla([[(.05 + u * .07, .66 - t * 1.62, .15 + .06 * math.sin(t * 4)) for u in (0, 1)] for t in np.linspace(0, 1, 14)]); o = objeto('senalador', v, f, tela(AMBAR), uv, padre=q); mod(o, 'SOLIDIFY', thickness=.012)
    estrella(.20, metal('bronce'), g, (-.42, -.1, .56), .06); pelota((.05, -.1, .78), .15, g, rot=(.3, .4, .2)); 
    corazon(g, .20, (.50, -.1, .60))
def formarUnaFamilia(g):
    for p, k, a, c in (((-.42, .12, .04), 1.62, -.20, None), ((.44, .06, .0), 1.52, .22, 0x178A83), ((.02, -.32, -.46), .98, 0, 0xF0A830)): mini_paleta(g, p, k, (0, a, 0), goma=liso(c, .4, .3) if c else None)
def elTalentoBecado(g): birrete(g, (0, -.5, .60), .84, (.18, .05, .12)); medalla(g, 'bronce', [VERDE, AMBAR, VERDE], (0, .35, -.50), .44, largo=.60, abre=.16)
def probarSuerteAfuera(g):
    c = m_('cuero', 0xB5652B, .5, coat=.3, bump=('ruido', 30, .25, .004)); o = metal('oro'); caja('valija', c, 0, 0, -.36, 1.62, .52, 1.12, .10, 6, padre=g); osc = liso(0x5A2A12, .5, .3)
    for x in (-.50, .50): caja('correa', osc, x, -.005, -.36, .13, .55, 1.14, .03, padre=g); caja('hebilla', o, x, -.29, .02, .18, .03, .14, .02, padre=g); caja('hebilla2', osc, x, -.305, .02, .09, .02, .07, .01, padre=g)
    for sx in (-1, 1):
        for sz in (0, 1): bola((sx * .74, -.2, -.84 + sz * .96), .11, osc, g, (1, .9, 1))
    tubo('manija', [(-.24, 0, .18), (-.23, 0, .34), (-.12, 0, .40), (.12, 0, .40), (.23, 0, .34), (.24, 0, .18)], .042, osc, padre=g)
    globo(g, .20, (-.02, -.26, -.40)); 
    # avioncito de papel
    b = liso(0xFBF8EF, .7, 0); q = G(loc=(.40, -.1, .74), rot=(.25, -.32, .35), esc=.66, padre=g); objeto('avion', [(-.75, 0, 0), (.55, -.46, .10), (.55, .46, .10), (.48, 0, -.02), (.45, 0, -.24)], [(0, 1, 3), (0, 3, 2), (0, 3, 4)], b, suave=False, padre=q); mod(bpy.context.scene.collection.objects[-1], 'SOLIDIFY', thickness=.014)
def retiroSinQuiebra(g):
    r = m_('chancho', 0xF0909C, .25, coat=1, coatr=.08); osc = liso(0x8F3F50, .4, .5); bola((0, .1, -.22), .70, r, g, (1.06, 1, .88)); q = G(loc=(-.28, -.52, -.12), padre=g); cil('hocico', r, (0, -.10, 0), .23, .22, 'y', bisel=.05, padre=q)
    for s in (-1, 1):
        cil('nariz', osc, (s * .08, -.215, .0), .04, .02, 'y', padre=q); bola((s * .26, -.02, .24), .06, liso(NEGRO, .1, 1), q); bola((s * .26 - .015, -.045, .262), .015, liso(BLANCO, .2, 1), q)
    for s in (-1, 1): placa([(-.17, -.20), (.17, -.20), (.15, .02), (s * .06, .22), (-.15, .02)], .09, r, g, (-.12 + s * .36, -.10, .33), (-.22, s * .42, 0), .035)
    for x, y in ((-.42, -.25), (.42, -.25), (-.42, .45), (.42, .45)): cil('pata', r, (x, y, -.74), .16, .50, bisel=.05, padre=g)
    caja('ranura', osc, .02, .02, .394, .36, .06, .02, .01, padre=g); m = metal('oro'); d = torno([(.001, .03), (.21, .03), (.22, .045), (.25, .045), (.25, -.045), (.001, -.045)], m, g, (.02, .02, .60)); d.rotation_euler = (P90, 0, .12); estrella(.13, m, g, (.02, -.02, .60), .035)
    tubo('cola', [(.72, .2, -.1), (.84, .2, .02), (.80, .1, .12), (.72, .2, .10), (.80, .3, .02), (.92, .2, .12)], .03, r, padre=g)
def vidaDeLeyenda(g):
    ma = m_('marmol', 0xEDE8E0, .25, coat=.6, bump=('ruido', 3, .1, .01)); o = metal('oro', .24)
    for z, w, h in ((-.94, 1.10, .12), (-.82, .92, .12), (-.52, .72, .50), (-.24, .86, .09)): caja('marmol', ma, 0, 0, z, w, w * .78, h, .02, padre=g)
    caja('placa', o, 0, -.29, -.52, .46, .03, .24, .015, padre=g); mini_paleta(g, (0, 0, .36), 1.18, (0, .0, .0), goma=o, mango=metal('oro', .35)); laureles(g, metal('oro', .3), .56, (0, .12, .52), -1.5, .7, 9, .19)

def reloj_de_arena(g, cual):
    m = metal(cual); vi = m_('vidrio-r', 0xF2FAFA, .02, Transmission_Weight=1, IOR=1.12); ar = m_(f'arena-{cual}', dict(bronce=0xE2B36A, plata=0x8CC4D6, oro=0xE8623A)[cual], .9, bump=('ruido', 160, .5, .004))
    for z in (-.93, .93): torno([(.001, z - .07), (.62, z - .07), (.65, z - .04), (.65, z + .04), (.62, z + .07), (.001, z + .07)], m, g)
    torno(curva([(.42, -.85), (.50, -.62), (.44, -.34), (.10, -.06), (.055, 0), (.10, .06), (.44, .34), (.50, .62), (.42, .85)]), vi, g); torno(curva([(.40, -.84), (.46, -.64), (.36, -.52), (.12, -.38), (.01, -.34)]) , ar, g); torno([(.001, -.84), (.40, -.84)], ar, g); torno([(.001, .05), (.05, .055), (.20, .17), (.37, .33), (.40, .40), (.001, .36)], ar, g); cil('hilo', ar, (0, 0, -.16), .012, .42, padre=g)
    for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3): a -= P90 * 1.33; x, y = .55 * math.cos(a), .55 * math.sin(a); torno(curva([(.04, -.86), (.06, -.7), (.03, -.5), (.035, -.1), (.065, 0), (.035, .1), (.03, .5), (.06, .7), (.04, .86)]), m, g, (x, y, 0))
def primeraVida(g): reloj_de_arena(g, 'bronce')
def tresVidas(g): reloj_de_arena(g, 'plata')
def cincoVidas(g): reloj_de_arena(g, 'oro')
def columna(g, cual, h):
    ma = m_('marmol', 0xEDE8E0, .25, coat=.6, bump=('ruido', 3, .1, .01)); m = metal(cual); caja('base', ma, 0, 0, -.93, .92, .8, .13, .02, padre=g); caja('base2', ma, 0, 0, -.82, .76, .66, .10, .02, padre=g); N = 160; z0, z1 = -.77, h
    v, f, uv = rejilla([[((.27 - .03 * t) * (1 - .06 * abs(math.sin(a * 10)) ** .6) * math.cos(a), (.27 - .03 * t) * (1 - .06 * abs(math.sin(a * 10)) ** .6) * math.sin(a), z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 6)] for a in np.linspace(0, 2 * pi, N)]); objeto('fuste', v, f, ma, uv, padre=g)
    for z in (z0 + .03, z1 - .03): tubo('aro', [(.27 * math.cos(a), .27 * math.sin(a), z) for a in np.linspace(0, 2 * pi, 30, endpoint=False)], .035, m, cierra=True, padre=g)
    caja('capitel', ma, 0, 0, h + .06, .74, .62, .11, .02, padre=g)
    for s in (-1, 1): cil('voluta', ma, (s * .31, 0, h - .01), .10, .60, 'y', bisel=.02, padre=g)
    return h + .115
def legado500(g): z = columna(g, 'plata', .10); estrella(.34, metal('plata'), g, (0, 0, z + .26), .11)
def legado1000(g): z = columna(g, 'oro', -.02); q = G(loc=(0, 0, z), padre=g); corona(q, 'oro', .30, .34, (0, 0, .04), 6); laureles(g, metal('oro', .3), .60, (0, .1, z + .32), -1.1, 1.05, 10, .20)
def dinastiaDeCampeones(g):
    corona(g, 'plata', .44, .46, (0, -.3, .34), 6)
    for x, z, y, a in ((-.52, -.34, .1, .30), (.52, -.34, .05, -.30), (0, -.56, -.14, 0)): medalla(g, 'plata', AR, (x, y, z), .38, largo=.40, abre=.08, rot=(0, a, 0))
def escuelaDeCampeones(g): q = G(loc=(0, 0, 0), padre=g); q.scale = (.92, .92, .92); edificio(q, 2.0, 0x14615C, 1, True)

TODAS = [n for n, f in list(globals().items()) if callable(f) and getattr(f, '__module__', '') == '__main__' and f.__code__.co_varnames[:f.__code__.co_argcount] == ('g',)]
MIRADA = dict(unaVidaConHistorias=(-7.2, 3.2), diezFormados=(-7.0, 3.4), cincoFormados=(-7.3, 2.6), clubPropio=(-7.4, 1.9), escuelaDeCampeones=(-7.4, 1.9))  # desde dónde se mira: (y, z)
DE_FRENTE = dict(prestigio50=1, prestigio90=1, tituloTmt=.22)  # mucho metal plano: cuánta luz de más para que no quede oscuro
GIRO = dict(llaveDeGrandSlam=.22, clubPropio=.42, escuelaDeCampeones=.36, probarSuerteAfuera=.30, vidaDeLeyenda=.38, tituloTmt=.22, legado500=.35, legado1000=.35, diezTitulosDeAlumnos=.16, topNacional=.2, numeroUno=.2, terceraDivision=.3, primeraDivision=.3)
def sacar_figurita(nombre, lado, muestras):
    limpiar(); mundo(.55, 0xFFF6E6, 0x7A6A60); area((-3, -4, 4.2), (0, 0, 0), 2.6, 520, 0xFFE9CC); area((4, -3, 1.2), (0, 0, 0), 2.2, 170, 0xDCEBFF); area((1.8, 3.4, 3.2), (0, 0, 0), 2.2, 380, 0xFFE0B8); area((-3.6, 1.4, -.2), (0, 0, 0), 1.6, 110, 0xFFC890)
    area((-1.7, -9.5, 2.9), (0, 0, 0), 4.2, 520, 0xFFF4E2)  # la que se refleja en las caras planas de metal
    g = vacio('g', rot=(0, 0, GIRO.get(nombre, 0))); globals()[nombre](g); y, z = MIRADA.get(nombre, (-7.6, 1.35)); 
    if nombre in DE_FRENTE: area((3.4, -8, -2.6), (0, 0, 0), 5, 620 * DE_FRENTE[nombre], 0xFFF6E8); area((-5, -6, 4.5), (0, 0, 0), 4, 520 * DE_FRENTE[nombre], 0xFFFFFF)
    bpy.context.scene.cycles.film_transparent_glass = True; camara((0, y, z), (0, 0, 0), 21); sacar(f'f-{nombre}.png', lado, lado, muestras)
if __name__ == '__main__':
    t = time.time()
    for n in sys.argv[3:] or TODAS: sacar_figurita(n, int(sys.argv[1]), int(sys.argv[2])); print(n, round(time.time() - t), flush=True)
