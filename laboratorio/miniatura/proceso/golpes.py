"""Qué golpes hay y cómo se arman. Un golpe nuevo es un lazo capturado y una entrada en GESTOS; una secuencia es una entrada en SECUENCIAS.

Los largos van en metros de la miniatura y los ángulos en grados.
"""

# Los pies de los golpes de cerca de la mesa quedan parecidos, para poder pasar de uno a otro sin acomodarse.
ANCHO = 0.55

# lazo: el archivo de laboratorio/trabajo/. cara: con qué lado de la hoja pega (1 el de derecha, -1 el de revés).
# antes: muestras entre el toque y el evento que marca el lazo. alto: a qué altura toca como mínimo, si copiar las direcciones del brazo lo deja mal: los
# brazos de la miniatura son más largos que los de una persona. lugar: dónde queda el toque (x desde el medio de la mesa, z desde el borde).
# suelta: en qué parte del camino al toque siguiente se deja este gesto (de cuándo a cuándo, 0 es la mitad).
# espera: hasta qué fase avanza mientras se lo deja, para no arrancar con lo que sigue en la captura (0,5 es la mitad).
# postura: cómo se corrigen las piernas de la captura. giro: cuánto se gira la base, pies y cadera, hacia la izquierda. ancho: separación entre
# los tobillos. atras: cuánto queda el pie derecho detrás del izquierdo.
GESTOS = {
    # el evento es cuando la mano sube más rápido; con brazos cortos, si toca antes queda bajo la mesa
    "derecha": dict(
        lazo="lazo.npz",
        cara=1,
        antes=0.6,
        lugar=(0.25, 0.42),
        alto=0.90,
        postura=dict(ancho=ANCHO),
        # la captura es de drives seguidos: apenas termina uno, la mano se tira abajo para armar otro
        suelta=(-0.36, 0.10),
        espera=0.33,
    ),
    # el evento ya es el toque. En el video tenía la pierna derecha 24 cm atrás: se alinea (Román, 26/12/2026)
    "reves": dict(
        lazo="lazo-reves.npz",
        cara=-1,
        antes=0.0,
        lugar=(-0.30, 0.20),
        alto=0.92,
        postura=dict(giro=16, ancho=ANCHO, atras=0.02),
    ),
}

# Cómo se transforma un gesto sin capturarlo de nuevo. Todo aparece y desaparece alrededor del toque.
# baja: cuánto se hunde el cuerpo antes de pegar. sube: cuánto más abajo arranca y más arriba termina la mano. inclina: cuánto más hacia arriba va
# todo el recorrido. avanza: cuánto se va el cuerpo hacia adelante al pegar. abre: la cara de la paleta (negativo, cierra). torso: por cuánto se multiplica el giro del pecho. brazo: por cuánto, el recorrido del brazo. apuro: por cuánto, la
# velocidad al pegar. toca: cuánto más arriba o más abajo pasa la mano al pegar. alto: la altura mínima del toque; con justo, la exacta: eso
# además aplana el golpe, que sale más hacia adelante.
VARIANTES = {
    # sale de muy abajo y termina arriba de la cabeza: las piernas empujan hacia arriba y la paleta va abierta
    "efecto": {
        "derecha": dict(baja=0.13, sube=0.125, toca=-0.10, inclina=16, abre=30, apuro=0.80, alto=0.85),
        "reves": dict(baja=0.11, sube=0.15, toca=-0.08, inclina=26, abre=32, apuro=0.85, alto=0.85),
    },
    # sale de la cintura y termina adelante: gira el torso, el cuerpo se va encima de la pelota y la paleta va cerrada
    "potencia": {
        "derecha": dict(sube=-0.13, inclina=-6, torso=1.12, brazo=1.05, avanza=0.13, abre=-2, apuro=1.12, alto=0.98),
        "reves": dict(sube=-0.05, inclina=-10, torso=1.9, brazo=1.15, avanza=0.12, abre=-8, apuro=1.40, alto=0.97),
    },
}

# De cada golpe de una secuencia: el gesto, qué repetición de la captura usa, la variante, cuántos segundos vuela la pelota hasta el rival
# y con cuánto efecto sale (giros, en vueltas por segundo). vuelta: segundos que tarda en volver. adelante: cuánto más cerca de
# la mesa se para que en los otros golpes.
# El salto con que un jugador se corre de costado, medido en el video del drive (cuadros 118 a 132): se despega el pie que empuja, enseguida el del
# lado al que va, hay un momento con los dos en el aire y caen casi juntos, con la base abierta. No son pasos (Román, 26/12/2026).
# dura: segundos. empuja y va: en qué parte del salto está en el aire cada pie. pie y cadera: cuántos metros suben. hunde: cuánto baja la cadera
# antes y al caer. largo: lo más que se corre de un salto; más lejos, da dos. cae: segundos antes del toque en que ya está plantado.
SALTO = dict(dura=0.28, empuja=(0.0, 0.68), va=(0.30, 1.0), pie=0.06, cadera=0.09, hunde=0.03, largo=0.62, cae=0.27)
# corrido: cuántos metros hacia la derecha del centro está la pelota. Es la prueba de un mismo golpe con la pelota en los cinco lugares del motor
# (ZONAS_FINAS de engine/partido/pelota.js): el gesto no cambia, y para llegar salta de costado.
LUGARES = {"Muy abierta al revés": -0.85, "Al revés": -0.45, "Al medio": 0.05, "A la derecha": 0.50, "Muy abierta a la derecha": 0.90}
_n = dict(vuelo=0.40, vuelta=0.40)
_l = dict(gesto="derecha", toma=3, vuelo=0.50, vuelta=0.50)
SECUENCIAS = {
    "drive-lugares": dict(
        lugar=(0.17, 0.60),
        golpes=[
            _l | dict(nombre=n, corrido=LUGARES[n])
            for n in ("Al medio", "Muy abierta a la derecha", "A la derecha", "Al revés", "Muy abierta al revés")
        ],
    ),
    "intercalados": dict(
        lugar=(0.08, 0.36),
        golpes=[
            dict(gesto="derecha", toma=3, adelante=0.18, nombre="Drive") | _n,
            dict(gesto="reves", toma=1, nombre="Revés") | _n,
            dict(gesto="derecha", toma=2, nombre="Drive") | _n,
            dict(gesto="reves", toma=4, nombre="Revés") | _n,
        ],
    ),
    "variados": dict(
        lugar=(0.08, 0.36),
        golpes=[
            dict(
                gesto="derecha",
                toma=3,
                adelante=0.18,
                variante="efecto",
                nombre="Drive con efecto",
                vuelo=0.54,
                vuelta=0.44,
                giros=[145, 160],
            ),
            dict(
                gesto="reves", toma=1, variante="efecto", nombre="Revés con efecto", vuelo=0.48, vuelta=0.42, giros=[145, 160]
            ),
            dict(
                gesto="derecha",
                toma=3,
                adelante=0.18,
                variante="potencia",
                nombre="Drive de potencia",
                vuelo=0.33,
                vuelta=0.45,
                giros=[70, 95],
            ),
            dict(
                gesto="reves", toma=4, variante="potencia", nombre="Revés de potencia", vuelo=0.33, vuelta=0.45, giros=[70, 95]
            ),
        ],
    ),
}

# Un saque no se repite solo: es un gesto suelto. Para verlo en continuado se le suma la espera y la vuelta al lugar, que no están en el video.
# lugar: dónde toca la pelota (x desde el medio de la mesa, z desde el borde). quieto: segundos con la pelota en la palma antes de empezar.
# aleja: metros de más que se aparta de la mesa después de sacar; con los brazos y la paleta de la miniatura, el lugar que deja una persona no
# alcanza y tendría que tirar el codo para atrás. listo: segundos que espera en posición. vuelve: segundos que tarda en volver a armar. giro: vueltas por segundo de la pelota (x es corte; y,
# efecto lateral). propio y lejos: dónde pica primero de cada lado de la mesa (x, z). agarra: segundos después del toque en que vuelve a cerrar la
# mano sobre el mango. en_juego: hacia dónde quedan la punta de la hoja y la cara de derecha en la posición de juego (x derecha, y arriba, z hacia
# atrás), nivelada y casi en línea con el antebrazo; alto: a cuántos metros del piso queda su centro.
SAQUES = {
    "saque": dict(
        lazo="lazo-saque.npz",
        cara=1,
        lugar=(-0.60, 0.43),
        alto=0.95,
        aleja=0.30,
        quieto=0.35,
        listo=0.75,
        vuelve=1.5,
        giro=(38, 26, 0),
        propio=(-0.45, -0.34),
        lejos=(-0.12, -1.80),
        agarra=0.44,
        en_juego=dict(hoja=(-0.10, 0.12, -1.0), cara=(-1.0, 0.10, 0.12), alto=0.85),
        nombre="Saque péndulo",
    ),
}

# Un saque y el ataque a la devolución. El saque es el de SAQUES, tal cual; mientras está en posición entra un gesto capturado y después vuelve.
# Se ve como en un partido: al terminar el punto hay un corte y arranca el saque siguiente, sin la caminata.
# pega: segundos entre los dos toques. llega y sale: de cuándo a cuándo el cuerpo pasa al golpe y vuelve, en segundos desde que pega. pasos_antes
# y pasos_despues: cuándo se mueve cada pie. rebote: cuándo se estira y cuándo cae flexionado, mientras pega el rival. adelante: metros que avanza para pegar. queda: segundos en posición hasta el corte.
# lejos, giro_saque: a dónde va el saque y con qué giro; tiene que salir de la mesa para que el rival pueda atacarlo. El rival hace el mismo golpe:
# es un relleno hasta que haya una recepción. rival: en qué momento lo espera, en segundos desde su propio saque, y a qué distancia pega (z). devuelve y remata: hacia dónde va cada tiro del final, con su giro y los segundos que tarda.
PUNTOS = {
    "saque-y-drive": dict(
        saque="saque",
        gesto="derecha",
        toma=3,
        pega=1.32,
        llega=(-0.56, -0.22),
        sale=(0.20, 0.66),
        pasos_antes=dict(D=(-0.60, -0.34), I=(-0.42, -0.18)),
        pasos_despues=dict(D=(0.42, 0.72), I=(0.26, 0.54)),
        adelante=0.25,
        rebote=(-0.62, -0.45),
        queda=0.75,
        lejos=(-0.36, -2.25),
        giro_saque=(20, 20, 0),
        rival=dict(espera=0.80, z=-3.05, giro=(85, 0, 0)),
        remata=dict(donde=(0.45, -2.35), giro=(-110, 0, 0), tarda=0.34),
        nombre="Drive",
    ),
}

# Un punto en que cada golpe es una captura entera: el saque de SAQUES, la recepción de RECEPCIONES, que la hace el rival, y la respuesta del que saca.
# despues: segundos entre los dos toques. toca: dónde le pega el que saca, de costado (x) y desde el borde (z), y a qué altura.
# alcanza: cuánto más lejos que en el video llega la paleta al tocar, porque el brazo de la miniatura es más largo. llega y vuelve: lo
# mismo que en PUNTOS, en segundos desde ese toque. pasos: los de cada pie, contados mirando el video: cuándo se levanta y cuándo pisa, cuántos metros
# sube y en qué momento de la captura está el lugar donde pisa (None: la posición de juego). rebote: el saltito para acomodarse, arriba y abajo. la_deja: dónde pica la que devuelve el rival, y remata, la última.
PUNTOS_CORTOS = {
    "saque-corta-y-larga": dict(
        saque="saque",
        recibe="toque-corto",
        lazo="lazo-largo.npz",
        cara=1,
        despues=0.48,
        toca=(0.50, 0.90, -0.60),
        alcanza=(0.05, -0.43),
        llega=(-0.95, -0.55),
        vuelve=(0.34, 0.95),
        pasos=dict(
            D=[(-1.04, -0.80, 0, -0.74), (-0.62, -0.47, 0.05, -0.42), (-0.36, -0.07, 0.10, 0.10), (0.26, 0.44, 0.07, 0.48), (0.58, 0.80, 0.06, None)],
            I=[(-1.04, -0.88, 0.07, -0.76), (-0.65, -0.46, 0.06, -0.36), (-0.19, -0.03, 0.05, 0.08), (0.34, 0.50, 0.06, 0.50), (0.70, 0.92, 0.05, None)],
        ),
        rebote=(-0.56, -0.40),
        queda=0.55,
        la_deja=dict(donde=(0.40, -0.83), giro=(-30, 0, 0), tarda=0.39),
        remata=dict(donde=(0.35, -2.42), giro=(25, 0, 0), tarda=0.36),
        nombre="Toque largo",
    ),
}

# Una recepción: el gesto capturado, de la espera a la vuelta, contra uno de los SAQUES, que lo hace el rival. Termina en la posición de juego y se
# corta ahí, como un punto.
# lugar: dónde toca la pelota desde el borde (z); de costado va adonde pica el saque. vuelve: de cuándo a cuándo el cuerpo pasa a la posición de
# juego, en segundos desde el toque, y pasos, cuándo se mueve cada pie. parado: dónde queda (x desde el medio, z desde el borde). queda: segundos
# en posición hasta el corte. toque: hacia dónde va la pelota (x, z), con qué giro y cuánto tarda en picar.
RECEPCIONES = {
    "toque-corto": dict(
        lazo="lazo-corto.npz",
        saque="saque",
        cara=1,
        lugar=-0.38,
        vuelve=(0.40, 1.00),
        pasos=dict(D=(0.42, 0.74), I=(0.66, 0.98)),
        parado=(-0.15, 0.95),
        queda=0.55,
        toque=dict(donde=(0.12, -1.86), giro=(30, 0, 0), tarda=0.37),
        nombre="Toque corto",
    ),
}
# El mismo toque con el saque cayendo en los cinco lugares. El que recibe espera siempre donde lo hace en el aprobado; salta de costado y entra con
# el derecho. salta: cuándo, en segundos desde el toque (el saque sale a los -0,80). El saque del rival es el mismo movimiento: cambia a dónde sale la pelota.
# cae: dónde pica el saque de cada lado (x), visto por el que saca.
for _i, (_nombre, _propio, _lejos, _va) in enumerate([
    ("Muy abierta al revés", -0.36, 0.42, -0.45),
    ("Al revés", -0.42, 0.15, -0.15),
    ("Al medio", -0.45, -0.05, 0.0),
    ("A la derecha", -0.50, -0.27, 0.12),
    ("Muy abierta a la derecha", -0.54, -0.46, 0.25),
]):  # fmt: skip
    _r = RECEPCIONES["toque-corto"]
    RECEPCIONES[f"toque-lugar-{_i + 1}"] = _r | dict(
        cae=(_propio, _lejos), salta=-0.74, toque=_r["toque"] | dict(donde=(_va, -1.86)), nombre=_nombre
    )
