"""La cabeza sin pelo: rostro, orejas, ojos, cejas y boca."""
from formas import *

ROSTRO = [(-.414, .065, .105, -.08), (-.398, .197, .206, -.072), (-.351, .331, .305, -.05), (-.235, .419, .375, -.034), (-.102, .455, .407, -.017), (.092, .463, .426, .002), (.224, .438, .394, .016), (.365, .355, .339, .03), (.455, .21, .219, .03), (.48, .06, .06, .03)]
CARAS = dict(fina=.80, media=1, ancha=1.2)  # el ancho de la mandíbula
GESTOS = dict(
    neutral=dict(ceja=[(.085, -.427, .080), (.115, -.422, .087), (.18, -.405, .092), (.255, -.376, .082), (.305, -.350, .056)], boca=[(-.088, -.395, -.232), (-.046, -.4, -.235), (0, -.402, -.236), (.046, -.4, -.235), (.088, -.395, -.232)]),
    sonriente=dict(ceja=[(.085, -.427, .116), (.115, -.422, .13), (.18, -.405, .142), (.255, -.376, .122), (.305, -.350, .08)], boca=[(-.128, -.388, -.196), (-.078, -.397, -.236), (0, -.401, -.254), (.078, -.397, -.236), (.128, -.388, -.196)]),
    concentrado=dict(ceja=[(.067, -.427, .036), (.103, -.422, .027), (.175, -.406, .064), (.257, -.374, .095), (.304, -.352, .063)], boca=[(-.098, -.393, -.243), (-.06, -.397, -.236), (0, -.401, -.234), (.06, -.397, -.237), (.098, -.393, -.245)]),
)
BARBAS = dict(completa=.030, corta=.013, candado=.022, bigote=.026)  # cuánto sobresale
GROSOR_DE_CEJA = dict(concentrado=[.011, .03, .037, .031, .005], f=[.012, .018, .02, .017, .005], m=[.014, .023, .027, .022, .006])


def perfil(cara, edad, sexo='m'):
    """Los aros del rostro. Con los años la mandíbula baja y se marca."""
    ancho, m = CARAS[cara], EDADES[edad]['mandibula'] * (1 if sexo == 'm' or edad == 'chico' else .3); filas = []
    for z, x, y, c in ROSTRO:
        abajo = min(1, max(0, (.05 - z) / .25)); filas.append((z - m * abajo * .9, x * (1 + (ancho - 1) * abajo) * (1 + m * .9 * abajo * (z < -.3)), y * (1 + m * .7 * abajo * (z < -.3)), c))
    return filas


def frente(filas, x, z):
    """Hasta dónde llega la cara, de frente, en ese lugar."""
    Z, X, Y, O = zip(*filas); rx, ry, o = (float(np.interp(z, Z, q)) for q in (X, Y, O)); return o - ry * max(0, 1 - (abs(x) / rx) ** (2 / .83)) ** (.83 / 2)


def barba(filas, cual):
    """La barba o el bigote: una capa de pelo corto pegada a la cara, con el borde esfumado del casquete."""
    import pelos
    pelos.material_del_casquete(); Z, X, Y, O = (np.array(q) for q in zip(*filas)); fino = np.linspace(Z[0], -.02, 70); n = 140; R = []
    XX, YY, OO = (np.array([p.x for p in curva([(v, 0, 0) for v in Q], 240)]) for Q in (X, Y, O)); ZZ = np.array([p.x for p in curva([(v, 0, 0) for v in Z], 240)]); alto = BARBAS[cual]
    for z in fino:
        x, y, o = (float(np.interp(z, ZZ, q)) for q in (XX, YY, OO)); R.append([V(((x + alto) * potencia(cos(2 * pi * j / n), .83), o + (y + alto) * potencia(sin(2 * pi * j / n), .83), z - alto * .6 * max(0, min(1, (-.33 - z) / .08)))) for j in range(n)])
    o = aros('Barba', R, 'casquete', 0); at = o.data.color_attributes.new('pinta', 'FLOAT_COLOR', 'POINT')
    def cuanto(a, x, z):
        """Mayor que .5, adentro."""
        borde = float(np.interp(a, [0, 14, 26, 42, 60, 78, 90, 100, 180], [-.185, -.180, -.215, -.265, -.235, -.10, .02, -.30, -.60])); d = (borde - z) / .05   # hasta dónde sube
        boca = 1 - math.hypot(x / .150, (z + .243) / (.040 if cual != 'bigote' else .046)); d = min(d, -boca * 3.2 + .5)
        if cual in ('candado', 'bigote'): d = min(d, (1 - (abs(x) / .182) ** 2.6 - (abs(z + .335) / .160) ** 2.6) * 2.4)
        if cual == 'bigote': d = min(d, (z + .245 + .28 * abs(x) ** 1.3) / .02)
        return .5 + d
    for i, v in enumerate(o.data.vertices):
        p = v.co; k = cuanto(abs(math.degrees(math.atan2(p.x, -p.y))), p.x, p.z); at.data[i].color = (max(0, min(1, k)), .94 if cual != 'corta' else .50, 0, 1); h = min(1, max(0, (.3 - k) / 2)); v.co = V((p.x * (1 - .07 * h), p.y * (1 - .07 * h), p.z))
    return o


def arrugas(edad, en):
    """Las marcas de los años: de la nariz a la boca, al costado de los ojos y en la frente."""
    if edad not in ('adulto', 'mayor'): return
    k = 1 if edad == 'mayor' else .62
    for s in (-1, 1):
        tubo('Arruga', [en(s * .070, -.418, -.150), en(s * .118, -.407, -.176), en(s * .150, -.396, -.212)], [.002 * k, .0075 * k, .002 * k], 'oreja', n=8)
        if edad == 'mayor':
            for a, b in ((.010, .030), (-.034, -.034), (-.076, -.096)): tubo('Arruga', [(s * .258, -.378, a - .01), (s * .285, -.366, (a + b) / 2 - .01), (s * .308, -.352, b - .01)], [.002, .006, .002], 'oreja', n=8)
            tubo('Arruga', [(s * .118, -.421, -.118), (s * .172, -.411, -.136), (s * .226, -.393, -.120)], [.002, .0065, .002], 'oreja', n=8)
    if edad == 'mayor':
        for z, w in ((.192, .15), (.232, .11)): tubo('Arruga', [(-w, -.414 + .02 * w, z), (0, -.424, z + .008), (w, -.414 + .02 * w, z)], [.002, .006, .002], 'oreja', n=8)


def cabeza(lugar, giro, cara='media', gesto='neutral', sexo='m', edad='joven'):
    """Devuelve la cabeza y los aros del rostro, para la barba."""
    e, g = EDADES[edad], GESTOS[gesto]; o = objeto('Cabeza', None, lugar, giro); o.scale = (e['cabeza'],) * 3; filas = perfil(cara, edad, sexo); antes = perfil(cara, 'joven'); q = e['ojos']; ceja = e['cejas'] if sexo == 'm' else 1 + (e['cejas'] - 1) * .4
    en = lambda x, y, z: (x, y + frente(filas, x, z) - frente(antes, x, z), z)   # lo de la cara sigue a la cara
    with dentro_de(o):
        torno('Rostro', filas, 'piel', .83, 2, 32)
        for s in (-1, 1):
            bola((s * .444, -.013, -.096), (.096, .062, .113), 'piel', nombre='Oreja', n=28); bola((s * .462, -.057, -.096), (.048, .021, .066), 'oreja', n=20); bola((s * .438, -.069, -.116), (.027, .016, .039), 'piel')
            bola((s * .173, -.407, -.047), (.047 * q, .017, .081 * q), 'ojo', (0, -s * .106, s * (.29 if gesto == 'concentrado' else .06)), 'Ojo', 32); bola((s * .173 - .015 * q, -.421, -.047 + .036 * q), .0075, 'brillo', n=12)
            tubo('Ceja', [(x * s, y, z) for x, y, z in g['ceja']], [r * ceja for r in GROSOR_DE_CEJA['concentrado' if gesto == 'concentrado' else sexo]], 'ceja', pasos=2); baja = -.08 * (1 - q)
            if gesto == 'concentrado': tubo('Párpado', [(s * .124, -.427, .011), (s * .194, -.402, .031), (s * .252, -.381, .008)], [.005, .012, .002], 'pestania')
            else: tubo('Párpado', [(s * x, y, z + baja) for x, y, z in ((.122, -.424, .012), (.148, -.417, .03), (.185, -.408, .036), (.222, -.394, .026), (.246, -.383, .002))], [.003, .009, .011, .009, .002], 'pestania')
            if sexo == 'f':
                tubo('Pestaña', [(s * x, y, z + baja) for x, y, z in ((.120, -.424, .004), (.147, -.419, .030), (.186, -.410, .040), (.226, -.396, .030), (.256, -.386, .018), (.284, -.374, .034))], [.004, .011, .014, .014, .010, .002], 'pestania')
                tubo('Pestaña', [(s * x, y, z + baja) for x, y, z in ((.232, -.396, .026), (.258, -.388, .040), (.274, -.380, .060))], [.009, .007, .002], 'pestania', n=8)
        k = e['nariz']; bola(en(0, -.418, -.142), (.034 * k, .026 * k, .032 * k), 'piel', nombre='Nariz', n=28); tubo('Boca', [en(*p) for p in g['boca']], [.003, .009, .011, .009, .003], 'boca', n=8)
        if k > 1.2: tubo('Nariz', [en(0, -.405, -.04), en(0, -.418, -.09), en(0, -.426, -.135)], [.010, .018 * k, .024 * k], 'piel', n=14)
        arrugas(edad, en)
    return o, filas
