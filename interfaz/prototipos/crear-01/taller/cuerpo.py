"""El cuerpo parado, con la paleta en la mano. Sale de Contextura 10 (GPT): dos cuerpos hechos a mano, el normal y el robusto, y los otros dos entre ellos o hacia el otro lado."""
from formas import *

CADERA = 1.083
# Cuánto va de normal (0) a robusto (1); con menos que 0 se afina. `hombro`: del centro al hombro.
CUERPOS = dict(
    delgado=dict(cintura=-.42, pecho=-.42, piernas=-.42, brazos=-.45, hombro=.275), normal=dict(cintura=0, pecho=0, piernas=0, brazos=0, hombro=.295),
    atletico=dict(cintura=-.25, pecho=1.75, piernas=.5, brazos=1, hombro=.345), robusto=dict(cintura=1, pecho=1, piernas=1, brazos=1, hombro=.305),
)
TORSO = [(.081, .318, .234), (.118, .354, .25), (.168, .355, .253), (.208, .332, .218), (.246, .347, .223), (.319, .312, .205), (.447, .317, .216), (.625, .378, .246), (.743, .375, .204), (.79, .305, .181), (.843, .16, .137), (.859, .136, .116)]
TORSO_ROBUSTO = [(.056, .42, .309), (.094, .458, .346), (.16, .473, .374), (.24, .475, .383), (.335, .462, .365), (.457, .445, .333), (.61, .453, .302), (.737, .421, .225), (.79, .34, .198), (.843, .177, .148), (.859, .151, .122)]


def entre(a, b, k): return tuple(entre(x, y, k) for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a + k * (b - a)


def torso(c):
    Z, X, Y = zip(*TORSO_ROBUSTO); filas = []
    for z, x, y in TORSO: k = entre(c['cintura'], c['pecho'], min(1, max(0, (z - .38) / .3))); filas.append((z, entre(x, float(np.interp(z, Z, X)), k), entre(y, float(np.interp(z, Z, Y)), k)))
    return filas


def zapatilla(s):
    def horma(p, _):
        p.x *= 1 - .23 * p.y
        if p.y < -.265: p.z += (-p.y - .265) * .27
        return p
    torno('Suela', [(.006, .131, .262, -.073), (.018, .159, .289, -.072), (.05, .172, .304, -.079), (.086, .173, .302, -.078), (.103, .162, .293, -.076)], 'suela', .67, 2, 24, horma)
    torno('Calzado', [(.08, .165, .283, -.083), (.114, .167, .299, -.075), (.181, .161, .277, -.057), (.207, .149, .21, -.009), (.27, .139, .146, .037), (.294, .121, .119, .045)], 'calzado', .73, 2, 24, horma)
    torno('Talón', [(.108, .142, .112, .106), (.158, .148, .105, .118), (.239, .14, .093, .114), (.272, .112, .101, .093)], 'vivo', .8, 1, 20); bola((0, -.109, .211), (.095, .159, .041), 'remera', (.32, 0, 0), 'Lengüeta', 20)
    for j in range(3): y = -.197 + j * .045; linea([(-.085, y, .219 + j * .014), (0, y - .021, .248 + j * .014), (.085, y, .219 + j * .014)], .012, 'marfil', 'Cordones')
    for q in (-1, 1): tubo('Franja', [(q * .153, -.261, .128), (q * .174, -.185, .149), (q * .17, -.073, .153), (q * .151, .062, .219), (q * .139, .102, .237)], [.006, .016, .024, .023, .009], 'remera', n=8, pasos=1)


def ejes_de_la_paleta():
    z = V((-.18, -.38, .91)).normalized(); y = V((.77, .55, .41)).normalized(); x = y.cross(z).normalized(); return x, z.cross(x).normalized(), z


def paleta(punio):
    def goma(nombre, bajo, alto, r, tinte, base):
        t = pi - math.acos((.305 - base) / r); borde = [(r * sin(q), .305 + r * cos(q)) for q in (t * (2 * j / 84 - 1) for j in range(85))]; n = len(borde)
        d = malla(nombre, [(x, y, z) for y in (bajo, alto) for x, z in borde], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], tinte, False)
        for c in list(d.polygons)[2:-1]: c.use_smooth = True
        objeto(nombre, d)
    with dentro_de(objeto('Agarre', None, punio, Matrix(ejes_de_la_paleta()).transposed().to_quaternion())):
        torno('Mango', [(-.168, .043, .033), (-.165, .052, .044), (-.151, .052, .045), (-.085, .047, .048), (-.002, .045, .043), (.062, .043, .038), (.095, .052, .033), (.103, .044, .025)], 'mango', .75, 1, 28)
        torno('Taco', [(-.173, .043, .031), (-.17, .053, .044), (-.161, .053, .044), (-.158, .051, .042)], 'taco', .75, 1, 24)
        goma('Madera', -.012, .012, .224, 'madera', .083); goma('Revés', -.023, -.0118, .222, 'goma_roja', .116); goma('Derecha', .0118, .023, .222, 'goma_negra', .116)
        torno('Cuello de madera', [(.033, .038, .019), (.07, .047, .018), (.087, .064, .015), (.099, .095, .012), (.115, .111, .011)], 'cuello_de_madera', .68, 1, 28)
        mano = [bola((-.083, -.017, -.012), (.077, .076, .132), 'piel', (.19, .32, .04), n=32), bola((-.036, -.063, .008), (.084, .046, .113), 'piel', (.11, .38, 0), n=28), bola((-.077, .034, .005), (.058, .053, .102), 'piel', (0, .28, 0), n=28)]
        for i, (h, r) in enumerate([(.045, .033), (-.018, .0315), (-.076, .028)]):  # los tres dedos alrededor del mango
            mano.append(tubo('Dedo', [(-.061, -.058, h - .021), (-.012, -.074, h - .009), (.039, -.067, h + .002), (.068, -.046, h + .008), (.076, -.008, h + .01), (.066, .038, h + .004), (.041, .063, h), (.009 + .008 * i, .07, h - .005), (-.017 + .011 * i, .064, h - .009), (-.027 + .011 * i, .058, h - .012)], [r * q for q in (1.34, 1.22, 1.12, 1.06, 1, 1, .99, .94, .75, .32)], 'piel', (0, 0, 1), 14, 2))
        mano.append(tubo('Índice', [(-.094, -.039, .03), (-.069, -.067, .065), (-.03, -.078, .095), (.011, -.069, .112), (.058, -.055, .126), (.105, -.053, .14), (.146, -.052, .154), (.179, -.051, .164), (.198, -.049, .17), (.207, -.048, .173)], [.056, .048, .043, .04, .036, .033, .031, .029, .022, .009], 'piel', n=16))
        mano.append(tubo('Pulgar', [(-.109, .012, -.041), (-.095, .043, .005), (-.077, .061, .061), (-.049, .066, .092), (-.007, .059, .102), (.02, .055, .107), (.044, .05, .112), (.058, .048, .113)], [.052, .058, .052, .046, .041, .039, .031, .013], 'piel', n=16))
        fundir('Mano de la paleta', mano, .0041)


def piernas(raiz, c, largo=False):
    k, H = c['piernas'], CADERA; short = [torno('Cintura', entre([(H - .163, .167, .134), (H - .082, .31, .217), (H + .034, .336, .248), (H + .183, .317, .226)], [(H - .175, .235, .174), (H - .082, .403, .296), (H + .034, .444, .326), (H + .183, .42, .315)], c['cintura']), 'short', .84)]
    for s in (-1, 1):
        cadera, pie, rodilla = V((s * .169, .008, H)), V((s * .298, -s * .065, 0)), V((s * .233, -.103 - s * .039, .639)); tobillo = pie + V((0, 0, .222)); baja = lambda t: tobillo.lerp(rodilla, t); sube = lambda t: rodilla.lerp(cadera, t)
        tubo('Pierna', [baja(t) for t in (-.07, .026, .24, .43, .62, .79, .978)] + [sube(t) for t in (.092, .285, .49, .773)] + [cadera], list(entre((.074, .081, .085, (.114, .093), (.114, .101), .099, .102, .115, .131, .143, .155, .141), (.087, .104, .12, (.165, .139), (.168, .149), .15, .151, .184, .212, .223, .23, .20), k)), 'piel', n=16)
        for a, z, tinte in ((-.17, .345, 'marfil'), (.225, .285, 'remera'), (.322, .379, 'marfil')): tubo('Media', [baja(t) for t in (a, a + .012, z - .012, z)], entre((.106, .111, .114, .111), (.132, .139, .153, .152), k), tinte, pasos=1)
        with dentro_de(objeto('Zapatilla', None, pie, (0, 0, s * .19))): zapatilla(s)
        if largo:   # el pantalón largo del equipo de entrenar
            short.append(tubo('Pernera', [baja(t) for t in (.10, .13, .35, .65, .92)] + [sube(t) for t in (.10, .40, .70)] + [cadera, cadera + V((0, 0, .081))], entre((.128, .150, .152, .160, .166, .170, .182, .192, .188, .15), (.165, .19, .198, .212, .224, .232, .25, .262, .262, .212), k), 'short', n=18, pasos=1)); tubo('Puño del pantalón', [baja(t) for t in (.02, .03, .11, .13)], entre((.112, .120, .124, .12), (.148, .158, .162, .158), k), 'short', n=18, pasos=1)
            linea([baja(t) + V((s * entre(a, b, k), 0, 0)) for t, a, b in ((.14, .152, .192), (.4, .154, .20), (.7, .162, .214), (.95, .167, .225))] + [sube(t) + V((s * entre(a, b, k), 0, 0)) for t, a, b in ((.15, .172, .236), (.45, .184, .252), (.8, .187, .258), (.99, .184, .258))], .014, 'marfil', 'Vivo del pantalón'); continue
        short.append(tubo('Pernera', [sube(t) for t in (.298, .332, .592, .817)] + [cadera, cadera + V((0, 0, .081))], entre((.179, .198, .184, .192, .188, .15), (.242, .261, .259, .265, .264, .212), k), 'short', n=18, pasos=1))
        tubo('Ribete', [sube(t) for t in (.293, .303, .333, .346)], entre((.18, .184, .188, .188), (.244, .249, .253, .251), k), 'vivo', n=18, pasos=1)
        linea([sube(t) + V((s * entre(a, b, k), 0, 0)) for t, a, b in ((.33, .187, .252), (.45, .183, .25), (.68, .176, .252), (.80, .183, .255), (.99, .181, .257))], .014, 'marfil', 'Vivo del short')
    fundir('Short', short, .011, 7)


# Los brazos del entrenador, sin la paleta: codo y puño del derecho.
MANOS = dict(libres=((-.560, .03, 1.412), (-.385, -.150, 1.020)), silbato=((-.560, .03, 1.412), (-.385, -.150, 1.020)), planilla=((-.585, .02, 1.400), (-.330, -.400, 1.330)))


def silbato(en, pecho):
    """El silbato, colgado del cuello."""
    y = -.262 - .05 * pecho
    for s in (-1, 1): linea([en(s * .150, -.05, .885), en(s * .125, -.165, .79), en(s * .070, y + .01, .60), en(s * .012, y - .012, .475)], .011, 'cordon', 'Cordón')
    bola(en(0, y - .030, .425), (.050, .036, .046), 'silbato', nombre='Silbato', n=24); tubo('Boquilla', [en(-.01, y - .032, .452), en(.05, y - .034, .456), en(.098, y - .034, .458)], [.022, .021, .018], 'silbato', n=10, pasos=1); bola(en(-.004, y - .064, .425), (.020, .008, .020), 'cordon', n=12); bola(en(0, y - .016, .472), .013, 'metal', n=12)


def planilla(punio):
    """La carpeta con la hoja de anotar, apoyada en el antebrazo y mirando a él."""
    def tabla(nombre, w, h, d, tinte, lugar): v = [(x * w / 2, y * d / 2, z * h / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; o = objeto(nombre, malla(nombre, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], tinte, False), lugar); b = o.modifiers.new('Canto', 'BEVEL'); b.width = min(d * .45, .012); b.segments = 3
    with dentro_de(objeto('Carpeta', None, V(punio) + V((.120, -.125, .130)), (rad(-24), rad(-7), rad(10)))):
        fundir('Pulgar', [tubo('Pulgar', [(-.235, .06, -.165), (-.215, -.015, -.150), (-.165, -.042, -.128), (-.115, -.040, -.110)], [.050, .050, .044, .026], 'piel', n=14), bola((-.225, .05, -.17), (.062, .060, .072), 'piel')], .006)
        tabla('Tabla', .40, .52, .022, 'carpeta', (0, 0, 0)); tabla('Hoja', .36, .46, .008, 'hoja', (0, .015, -.015)); tabla('Broche', .15, .05, .045, 'metal', (0, .004, .255)); tabla('Broche', .15, .028, .012, 'metal', (0, -.016, .245))


def remera(raiz, c, manos='paleta'):
    """La remera con cuello y mangas, y los dos brazos."""
    L = Euler((rad(3), 0, 0)).to_matrix(); en = lambda x, y, z: V((0, 0, CADERA)) + L @ V((x, y, z)); medio = (c['cintura'] + c['pecho']) / 2
    r = entre(.128, .163, c['pecho'] * .4); cilindro(en(0, 0, .705), en(0, 0, .995), r, entre(.121, .154, c['pecho'] * .4), 'piel')
    def pliegues(p, a):
        d = (.008 * sin(6 * a + 3 * p.z) + .008 * cos(9 * a - 2 * p.z)) * exp(-((p.z - .24) / .32) ** 2); p.y += sin(a) * d; p.x += cos(a) * d; p.z += .014 * sin(3 * a + .13) * max(0, 1 - p.z * 2); return p
    f = lambda a, b, k: entre(a, b, k)
    with dentro_de(objeto('Torso', None, (0, 0, CADERA), (rad(3), 0, 0))):
        tela = [torno('Remera', torso(c), 'remera', .84, 1, 32, pliegues)]; torno('Cuello', [(.782, .183, .175), (.836, .167, .162), (.89, .155, .137), (.91, .149, .136)], 'vivo', .90)
        for s in (-1, 1):
            tubo('Solapa', [(s * .159, -.022, .865), (s * .145, -.129, .846), (s * .12, -.187, .791), (s * .094, f(-.233, -.272, c['pecho']), .693)], [(.014, .042), (.023, .077), (.018, .073), (.009, .01)], 'vivo', (0, -.8, .6), 10)
            linea([(s * .099, -.126, .877), (s * .042, -.19, .812), (s * .009, f(-.219, -.235, c['pecho']), .745)], .010, 'marfil')
        linea([(0, f(-.224, -.239, c['pecho']), .744), (0, f(-.251, -.29, medio), .652), (0, f(-.244, -.32, medio), .564)], .02, 'vivo')
        for z in (.671, .606): bola((0, f(-.261, -.312, medio), z), .012, 'marfil')
        for j in range(3): x = .159 + .026 * j; linea([(x, f(-.225, -.291, medio), .552), (x + .018, f(-.22, -.268, medio), .591 + .012 * j)], .009, 'marfil', 'Escudo')
    k = c['brazos']
    for s in (-1, 1):
        hombro = en(s * c['hombro'], 0, .701); codo, punio = (V((-.611, -.037, 1.376)), V((-.371, -.503, 1.55))) if s < 0 and manos == 'paleta' else tuple(map(V, MANOS[manos])) if s < 0 else (V((.554, .03, 1.412)), V((.372, -.138, 1.018))); arriba = lambda t: hombro.lerp(codo, t)
        if s < 0 and manos == 'paleta':
            x, y, z = ejes_de_la_paleta(); munieca = punio - .151 * x - .085 * z - .011 * y; palma = punio - .073 * x - .023 * z - .016 * y; abajo = lambda t: codo.lerp(munieca, min(1, t / .74)) if t < .74 else munieca.lerp(palma, (t - .74) / .29)
            tubo('Brazo de la paleta', [arriba(t) for t in (.233, .48, .685, .824, .96)] + [abajo(t) for t in (.074, .21, .33, .5, .655, .741, .83, .939, 1.034)], entre((.113, .117, .119, .105, .099, .101, .11, .105, .086, .075, .073, .074, .071, .046), (.162, .175, .168, .159, .149, .147, .156, .15, .12, .095, .088, .08, .071, .046), k), 'piel', n=16); paleta(punio)
        else:
            abajo = lambda t: codo.lerp(punio, t); mano = [tubo('Brazo', [arriba(t) for t in (.233, .48, .685, .824, .97)] + [abajo(t) for t in (.079, .27, .426, .68, .863, .929, 1.034)], entre((.113, .117, .119, .105, .099, .102, .109, .105, .086, .078, .079, .081), (.162, .175, .168, .159, .149, .147, .156, .154, .12, .098, .094, .087), k), 'piel', n=16), bola(punio, (.099, .096, .114), 'piel', n=20)]
            mano += [bola(punio + V((s * (-.035 + .031 * j), -.036 - .019 * sin(j * .96), .048 - .031 * j)), (.065, .065, .062), 'piel') for j in range(4)] + [bola(punio + V((s * -.06, -.047, .036)), (.06, .069, .076), 'piel')]; fundir('Brazo libre', mano, .0075)
        tela.append(tubo('Manga', [arriba(t) for t in (-.268, -.092, .055, .33, .523, .578)], entre((.092, .166, .18, .17, .163, .163), (.13, .208, .227, .219, .201, .196), k), 'remera', n=18))
        for a, z, tinte in ((.534, .596, 'marfil'), (.594, .631, 'vivo')): tubo('Puño', [arriba(t) for t in (a, a + .006, z - .006, z)], entre((.159, .165, .164, .16), (.197, .203, .202, .199), k), tinte, n=18, pasos=1)
    if manos == 'silbato' or manos == 'planilla': silbato(en, c['pecho'])
    if manos == 'planilla': planilla(MANOS['planilla'][1])
    o = fundir('Remera continua', tela, .009, 8)
    if manos != 'paleta': return
    o.data.materials.append(material('marfil')); bm = bmesh.new(); bm.from_mesh(o.data)  # la franja del hombro, solo adelante
    for a in (.141, .229): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=.00002, plane_co=en(-a, 0, .785), plane_no=L @ V((-1, .08, .42)))
    bm.to_mesh(o.data); bm.free(); o.data.update()
    for q in o.data.polygons:
        x, y, z = L.transposed() @ (q.center - V((0, 0, CADERA)))
        if y < .03 and x < -.092 and z > .462 and .14095 < -x + .08 * y - .42 * (.785 - z) < .22901: q.material_index = 1


def cuerpo(cual, edad='joven', largo=False, manos='paleta'):
    """Modela el cuerpo y devuelve dónde va la cabeza (lugar, giro). `largo`: con pantalón largo. `manos`: la paleta o, de entrenador, `libres`, `silbato` o `planilla`."""
    raiz = objeto('Cuerpo', None); e = EDADES[edad]; c = {**CUERPOS[cual], 'cintura': CUERPOS[cual]['cintura'] + e['panza']}
    with dentro_de(raiz): piernas(raiz, c, largo); remera(raiz, c, manos)
    raiz.scale = (e['ancho'], e['ancho'], e['alto']); cuello = V((0, 0, CADERA)) + Euler((rad(3), 0, 0)).to_matrix() @ V((0, 0, .922))
    return V((cuello.x * e['ancho'], cuello.y * e['ancho'], cuello.z * e['alto'])) + V((0, -.021, .394 - .414 * (1 - e['cabeza']) + max(0, e['mandibula']) * .30)), (-.055, .013, rad(-6))
