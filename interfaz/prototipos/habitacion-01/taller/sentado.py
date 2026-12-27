"""El personaje sentado, con el celular en las manos. Usa el cuerpo, la cabeza y los pelos de crear-01/taller: cambia solo la pose."""
from formas import *
import cuerpo as K, cabeza as Cb, pelos

CADERA, TOBILLO = .74, .222
INCLINA = rad(9)


def piernas(c):
    k, H = c['piernas'], CADERA
    short = [torno('Cintura', entre_([(H - .13, .20, .17), (H - .06, .31, .23), (H + .05, .336, .248), (H + .183, .317, .226)], [(H - .14, .29, .23), (H - .06, .403, .30), (H + .05, .444, .326), (H + .183, .42, .315)], c['cintura']), 'short', .84)]
    for s in (-1, 1):
        cadera, rodilla, pie = V((s * .172, -.02, H)), V((s * .235, -.53, H - .005)), V((s * .262, -.60, 0)); tobillo = pie + V((0, .02, TOBILLO)); baja = lambda t: tobillo.lerp(rodilla, t); sube = lambda t: rodilla.lerp(cadera, t)
        tubo('Pierna', [baja(t) for t in (-.07, .026, .24, .43, .62, .80, .94)] + [rodilla + V((0, .02, .012))] + [sube(t) for t in (.12, .30, .49, .773)] + [cadera], list(entre_((.074, .081, .085, (.114, .093), (.114, .101), .099, .104, .112, .119, .132, .143, .155, .141), (.087, .104, .12, (.165, .139), (.168, .149), .15, .153, .165, .188, .212, .223, .23, .20), k)), 'piel', n=16)
        for a, z, tinte in ((-.17, .345, 'marfil'), (.225, .285, 'remera'), (.322, .379, 'marfil')): tubo('Media', [baja(t) for t in (a, a + .012, z - .012, z)], entre_((.106, .111, .114, .111), (.132, .139, .153, .152), k), tinte, pasos=1)
        with dentro_de(objeto('Zapatilla', None, pie, (0, 0, s * .16))): K.zapatilla(s)
        short.append(tubo('Pernera', [sube(t) for t in (.20, .24, .55, .80)] + [cadera, cadera + V((0, .08, .03))], entre_((.176, .194, .186, .192, .188, .15), (.24, .259, .259, .265, .264, .212), k), 'short', n=18, pasos=1))
        tubo('Ribete', [sube(t) for t in (.195, .205, .235, .248)], entre_((.177, .181, .186, .186), (.242, .247, .251, .25), k), 'vivo', n=18, pasos=1)
        linea([sube(t) + V((s * entre_(a, b, k), 0, .02)) for t, a, b in ((.24, .187, .25), (.45, .183, .25), (.68, .180, .252), (.9, .187, .257))], .014, 'marfil', 'Vivo del short')
    fundir('Short', short, .011, 7)


entre_ = K.entre


def torso_y_brazos(c, recostado):
    L = Euler((INCLINA, 0, 0)).to_matrix(); en = lambda x, y, z: V((0, 0, CADERA)) + L @ V((x, y, z)); medio = (c['cintura'] + c['pecho']) / 2; f = K.entre
    r = f(.128, .163, c['pecho'] * .4); cilindro(en(0, 0, .705), en(0, 0, .995), r, f(.121, .154, c['pecho'] * .4), 'piel')
    def pliegues(p, a):
        d = (.008 * sin(6 * a + 3 * p.z) + .008 * cos(9 * a - 2 * p.z)) * exp(-((p.z - .24) / .32) ** 2); p.y += sin(a) * d; p.x += cos(a) * d; p.z += .014 * sin(3 * a + .13) * max(0, 1 - p.z * 2); return p
    with dentro_de(objeto('Torso', None, (0, 0, CADERA), (INCLINA, 0, 0))):
        tela = [torno('Remera', K.torso(c), 'remera', .84, 1, 32, pliegues)]; torno('Cuello', [(.782, .183, .175), (.836, .167, .162), (.89, .155, .137), (.91, .149, .136)], 'vivo', .90)
        for s in (-1, 1):
            tubo('Solapa', [(s * .159, -.022, .865), (s * .145, -.129, .846), (s * .12, -.187, .791), (s * .094, f(-.233, -.272, c['pecho']), .693)], [(.014, .042), (.023, .077), (.018, .073), (.009, .01)], 'vivo', (0, -.8, .6), 10)
        linea([(0, f(-.224, -.239, c['pecho']), .744), (0, f(-.251, -.29, medio), .652), (0, f(-.244, -.32, medio), .564)], .02, 'vivo')
        for z in (.671, .606): bola((0, f(-.261, -.312, medio), z), .012, 'marfil')
    k = c['brazos']; tel = V((0, -.53, CADERA + .35)); g = Euler((rad(recostado), 0, 0)).to_matrix()  # con la punta de arriba lejos del cuerpo, así la pantalla mira a la cara
    for s in (-1, 1):
        hombro = en(s * c['hombro'], 0, .701); codo = V((s * (c['hombro'] + .165), -.09, CADERA + .20)); punio = tel + g @ V((s * .175, .02, -.03)); arriba = lambda t: hombro.lerp(codo, t); abajo = lambda t: codo.lerp(punio, t)
        mano = [tubo('Brazo', [arriba(t) for t in (.233, .48, .685, .824, .97)] + [abajo(t) for t in (.079, .27, .426, .68, .863, .97)], entre_((.113, .117, .119, .105, .099, .102, .109, .105, .086, .078, .074), (.162, .175, .168, .159, .149, .147, .156, .154, .12, .098, .09), k), 'piel', n=16), bola(punio, (.078, .085, .108), 'piel', g.to_euler()[:], n=20)]
        for j in range(4):  # los dedos abrazan la espalda del celular
            z = .055 - .05 * j; mano.append(tubo('Dedo', [tel + g @ V((s * x, y, z)) for x, y in ((.20, -.01), (.175, -.055), (.13, -.068), (.085 + .008 * j, -.062))], [.034, .033, .030, .022], 'piel', n=12))
        mano.append(tubo('Pulgar', [tel + g @ V((s * x, y, z)) for x, y, z in ((.2, .05, -.02), (.16, .062, .03), (.11, .055, .06))], [.044, .038, .026], 'piel', n=12)); fundir('Mano', mano, .0065)
        tela.append(tubo('Manga', [arriba(t) for t in (-.268, -.092, .055, .33, .523, .578)], entre_((.092, .166, .18, .17, .163, .163), (.13, .208, .227, .219, .201, .196), k), 'remera', n=18))
        for a, z, tinte in ((.534, .596, 'marfil'), (.594, .631, 'vivo')): tubo('Puño', [arriba(t) for t in (a, a + .006, z - .006, z)], entre_((.159, .165, .164, .16), (.197, .203, .202, .199), k), tinte, n=18, pasos=1)
    fundir('Remera continua', tela, .009, 8)
    return tel, g


def sentado(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='costado', anteojos=False, giro=rad(16), recostado=46, mirada=6, edad='joven', con_barba=None, silbato=False):
    """`recostado`: cuánto se acuesta el celular, en grados. `mirada`: cuánto baja la cabeza."""
    # devuelve la raíz, dónde va el celular (de qué cuelga, lugar y giro) y sus partes: cuerpo, cabeza, barba, pelo y anteojos
    raiz = objeto('Persona', None); e = EDADES[edad]; c = {**K.CUERPOS[cuerpo], 'cintura': K.CUERPOS[cuerpo]['cintura'] + e['panza']}; partes = {}; vistos = set(ESCENA.objects)
    def anotar(nombre): nuevos = [o for o in ESCENA.objects if o.type == 'MESH' and o not in vistos]; vistos.update(ESCENA.objects); partes[nombre] = nuevos
    with dentro_de(raiz):
        tronco = objeto('Tronco', None); tronco.scale = (e['ancho'], e['ancho'], e['alto'])
        with dentro_de(tronco):
            piernas(c); tel, g = torso_y_brazos(c, recostado); L = Euler((INCLINA, 0, 0)).to_matrix()
            if silbato: K.silbato(lambda x, y, z: V((0, 0, CADERA)) + L @ V((x, y, z)), c['pecho'])
        anotar('cuerpo'); cuello = V((0, 0, CADERA)) + L @ V((0, 0, .922)); lugar = V((cuello.x * e['ancho'], cuello.y * e['ancho'], cuello.z * e['alto'])) + V((0, -.045, .37 - .414 * (1 - e['cabeza']) + max(0, e['mandibula']) * .30))
        o, filas = Cb.cabeza(lugar, (rad(mirada), .02, giro), cara, gesto, sexo, edad)
        with dentro_de(o):
            anotar('cabeza')
            if con_barba: Cb.barba(filas, con_barba); anotar('barba')
            pelos.pelo(pelo); anotar('pelo')
            if anteojos: pelos.anteojos(); anotar('anteojos')
    return raiz, (tronco, tel, g), partes
