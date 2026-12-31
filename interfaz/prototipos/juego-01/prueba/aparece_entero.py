"""Que nada aparezca por partes: abre cada pantalla y sección por primera vez, con la red y el procesador de un celular, y graba todos los cuadros.

Con "reducir movimiento" no hay fundidos, así que entre lo que había y lo que queda no puede verse nada en el medio (salvo el botón apretado).
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 aparece_entero.py [pc|celular] [dirección del juego] [carpeta para los cuadros que fallan] [--solo=cuaderno,celular]
Sin --solo recorre todo el juego. Con --solo, además de la carga, solo las partes que tocan esas pantallas (habitacion, crear, menu, laptop, perfil, club, lata, album, celular,
cuaderno, oficina, pizarra, planilla, resumen, tipo, pruebas, figuras): para un cambio chico, las tocadas y las que usen la misma pieza.
Sale con error si algo aparece a medias o si, después de la carga, se baja algo que no estaba en la lista."""
import base64, io, sys, time
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ARGUMENTOS = [a for a in sys.argv[1:] if not a.startswith('--')]
SOLO = {p for a in sys.argv[1:] if a.startswith('--solo=') for p in a[len('--solo='):].split(',')} # las pantallas a mirar; vacío: todo el juego
forma = ARGUMENTOS[0] if ARGUMENTOS else 'celular'
JUEGO = ARGUMENTOS[1] if len(ARGUMENTOS) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'
capturas = ARGUMENTOS[2] if len(ARGUMENTOS) > 2 else None
ANCHO, ALTO = {'pc': (1366, 768), 'celular': (393, 735)}[forma]
DISTINTO = 45      # cuánto tiene que cambiar un punto para contarlo
IGUAL = 0.012      # hasta esta parte de la pantalla distinta, dos cuadros son el mismo
APRETADO = 0.06    # lo que cambia lo de antes con el botón apretado
fallas = []

def cambio(a, b):
    """Qué parte de la pantalla es distinta entre dos cuadros."""
    d = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > DISTINTO else 0)
    return d.histogram()[255] / (d.width * d.height)

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    contexto = navegador.new_context(viewport={'width': ANCHO, 'height': ALTO}, reduced_motion='reduce')
    g = contexto.new_page(); c = contexto.new_cdp_session(g)
    g.on('pageerror', lambda e: fallas.append(f'error: {e}')); g.on('dialog', lambda d: d.accept()) # irse con algo sin guardar pide confirmación
    c.send('Network.enable'); c.send('Network.emulateNetworkConditions', dict(offline=False, latency=80, downloadThroughput=1.2e6, uploadThroughput=4e5)); c.send('Emulation.setCPUThrottlingRate', dict(rate=3))
    cuadros, bajadas = [], set()
    def cuadro(e):
        cuadros.append((e['metadata']['timestamp'], Image.open(io.BytesIO(base64.b64decode(e['data']))).convert('RGB'))); c.send('Page.screencastFrameAck', dict(sessionId=e['sessionId']))
    c.on('Page.screencastFrame', cuadro)
    cargada = [False]
    def pedido(q): # las camisetas y las figuras de otras edades se bajan con cada vida: solo las suyas, y antes de mostrar la pantalla
        if q.url.startswith('blob:') or q.url.startswith('data:'): return
        if cargada[0] and q.url not in bajadas and '/camisetas/' not in q.url and not any(d in q.url for d in ('/persona/edades/', '/sentado/cuarto-')) and '/comun/identidad/' not in q.url and q.url.split('?')[0].endswith(('.webp', '.woff', '.woff2', '.json')): fallas.append(f'no estaba en la carga: {q.url.split("/prototipos/")[-1]}')
        bajadas.add(q.url)
    g.on('request', pedido)

    def quieta():
        g.wait_for_function("!document.body.matches('.ocupado, .cargando')", timeout=60000, polling=60); g.wait_for_timeout(250)

    def mirar(nombre, tocar, segundos=2.6):
        cuadros.clear(); c.send('Page.startScreencast', dict(format='png', everyNthFrame=1)); g.wait_for_timeout(250); desde = time.time()
        tocar(); g.wait_for_timeout(int(segundos * 1000)); quieta(); g.wait_for_timeout(150); c.send('Page.stopScreencast')
        cuadros.sort(key=lambda c: c[0]) # pueden llegar desordenados
        todos = [x for _, x in cuadros]; antes, final = todos[0], todos[-1]
        medio = [(round(t - desde, 2), x) for t, x in cuadros if cambio(x, antes) > APRETADO and cambio(x, final) > IGUAL]
        llego = next((round(t - desde, 2) for t, x in cuadros if t > desde and cambio(x, final) <= IGUAL), None)
        print(f'{"MAL " if medio else "bien"} {nombre}: completa a los {llego} s' + (f', con {len(medio)} cuadros a medias (desde {medio[0][0]} s)' if medio else ''))
        if g.locator('#aviso.error').count() and (error := g.locator('#aviso').inner_text()): print(f'MAL  {nombre}: {error}'); fallas.append(f'{nombre}: {error}')
        if medio:
            fallas.append(f'{nombre} aparece por partes')
            if capturas:
                lado = [antes, medio[0][1], medio[-1][1], final]; m = Image.new('RGB', (sum(x.width + 6 for x in lado), final.height), 'white'); x0 = 0
                for x in lado: m.paste(x, (x0, 0)); x0 += x.width + 6
                m.save(f'{capturas}/{nombre.replace(" ", "-")}.png')

    tocar = lambda que: g.locator(que).first.dispatch_event('click') # sin cursor, como con el dedo

    # las partidas guardadas que usan algunas secciones
    contexto.route('**/europa-de-prueba.gz', lambda r: r.fulfill(path=str(Path(__file__).parents[2] / 'comun/prueba/partidas/europa.gz')))
    contexto.route('**/afuera-de-prueba.gz', lambda r: r.fulfill(path=str(Path(__file__).parents[2] / 'torneos-01/prueba/partidas/afuera.gz')))
    contexto.route('**/examenes-de-prueba.gz', lambda r: r.fulfill(path=str(Path(__file__).parents[2] / 'comun/prueba/partidas/pases.gz')))
    contexto.route('**/adulto-de-prueba.gz', lambda r: r.fulfill(path=str(Path(__file__).parents[2] / 'comun/prueba/partidas/adulto.gz')))
    raiz = JUEGO.split('interfaz/')[0]
    cargar_partida = '''async ([raiz, archivo, ranura, edad]) => { const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const s = crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') });
        const x = await s.importar(new Uint8Array(await (await fetch(raiz + archivo)).arrayBuffer())); const partida = x.partida ?? x; if (edad) partida.usuario.edad = edad; await s.guardarEn(ranura, partida); }'''
    def abrir_con(archivo, lugar, pantalla='habitacion'):
        """Guarda una de las partidas de prueba en un lugar de la mesa y la abre."""
        g.evaluate(cargar_partida, [raiz, archivo, f'manual{lugar}']); cargada[0] = False; g.goto(f'{JUEGO}?pantalla={pantalla}&vida={lugar}'); g.wait_for_selector('.cosa.cuaderno', timeout=110000); quieta(); g.wait_for_timeout(1500); cargada[0] = True
    def a_la_pieza(): tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()


    SECCIONES = []
    def seccion(*pantallas):
        """Suma una parte del recorrido. Cada una empieza en la pieza de la vida nueva (o abre su partida) y corre si se pidió alguna de sus pantallas."""
        return lambda f: SECCIONES.append((pantallas, f)) or f

    # La carga y una vida nueva van siempre: es la que usan las secciones que siguen.
    def vida_nueva():
        t = time.time(); g.goto(JUEGO, wait_until='commit'); g.wait_for_selector('.vida', timeout=110000); print(f'     carga: {time.time() - t:.1f} s'); cargada[0] = True; quieta()
        mirar('crear', lambda: tocar('.vida.nueva .papel'))
        if forma == 'celular':
            for grupo in ('cuerpo', 'cara', 'anteojos'): mirar(f'crear, {grupo}', lambda: tocar(f'[data-a="grupo:{grupo}"]'), 1.6)
        mirar('crear, quién es', lambda: tocar('[data-a=seguir]'))
        mirar('crear, los clubes', lambda: tocar('[data-a=clubes]'), 1.2); tocar('[data-a=cerrar]'); g.fill('[name=nombre]', 'Dana Prueba'); tocar('[data-a="arranque:deAdolescente"]'); quieta() # antes de los 13 no hay redes
        mirar('habitación', lambda: tocar('[data-a=seguir]'), 3.5)

    @seccion('menu')
    def menu():
        mirar('menú', lambda: tocar('[data-menu=abrir]'), 1.5); mirar('menú, ajustes', lambda: tocar('[data-menu=ajustes]'), 1); mirar('menú, volver', lambda: tocar('.del-menu-atras'), 1)
        g.evaluate("async () => localStorage.setItem('una-vida-de-mesa:pruebas', (await (await fetch('../comun/situaciones/llave.js')).text()).match(/HUELLA = '([0-9a-f]+)'/)[1])"); tocar('[data-menu=ajustes]'); quieta(); mirar('panel de pruebas', lambda: tocar('[data-llave]'), 1); tocar('[data-prueba=cerrar]'); tocar('[data-menu=abrir]'); quieta()
        mirar('menú, a los torneos', lambda: tocar('[data-menu="ir:laptop"]'))
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('laptop')
    def laptop():
        mirar('laptop', lambda: tocar('[data-a=laptop]'))
        for seccion in ('juego', 'jugados', 'afuera', 'semana'): mirar(f'laptop, {seccion}', lambda: tocar(f'[data-a="pestana:{seccion}"]'), 1.2)
        mirar('laptop, un torneo', lambda: tocar('.afiches .afiche'), 1.2)
        mirar('laptop, rankings', lambda: tocar('[data-a="pestana:rankings"]'), 1.2); mirar('laptop, el Nacional', lambda: tocar('[data-a="ranking:cual:nacional"]'), 1); mirar('laptop, el TMT', lambda: tocar('[data-a="ranking:cual:tmt"]'), 1)
        mirar('laptop, equipos', lambda: tocar('[data-a="pestana:equipos"]'), 1.2)
        for seccion in ('resultados', 'proximos', 'competencias', 'equipo'): mirar(f'equipos, {seccion}', lambda: tocar(f'[data-a="equipos:seccion:{seccion}"]'), 1)
        mirar('equipos, al escritorio', lambda: tocar('[data-a=salirDeEquipos]'), 1.2)
        mirar('laptop, clubes', lambda: tocar('[data-a="pestana:clubes"]'), 1.2); mirar('laptop, un club', lambda: tocar('.banderin >> nth=3'), 1.2)
        mirar('volver a la habitación', lambda: tocar('[data-a=salir]'))

    @seccion('perfil')
    def perfil():
        mirar('perfil', lambda: tocar('[data-a=jugador]'))
        for pestana in ('juego', 'estoy', 'estudio', 'quien'): mirar(f'perfil, {pestana}', lambda: tocar(f'[data-a="abrir:{pestana}"]'), 1)
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('club')
    def club():
        mirar('club', lambda: tocar('[data-a=bandera]'))
        for pestana in ('profe', 'equipo', 'pase', 'club'): mirar(f'club, {pestana}', lambda: tocar(f'[data-a="abrir:{pestana}"]'), 1)
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('lata')
    def lata():
        mirar('lata', lambda: tocar('[data-a=lata]'))
        for objeto in ('lata', 'libreta', 'pagares'): mirar(f'lata, {objeto}', lambda: tocar(f'[data-a="abrir:{objeto}"]'), 1); tocar('[data-a=volver]'); quieta()
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('album')
    def album():
        mirar('álbum', lambda: tocar('[data-a=album]'))
        for pagina in (5, 8, 10, 12): mirar(f'álbum, página {pagina + 1}', lambda: tocar(f'[data-a="ir:{pagina}"]'), 1.2)
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('celular')
    def celular():
        mirar('celular', lambda: tocar('[data-a=celular]'))
        for app in ('redes', 'marcas', 'cursos', 'seleccion'): mirar(f'celular, {app}', lambda: tocar(f'[data-a="abrir:{app}"]'), 1); tocar('[data-a=atras]'); quieta()
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('cuaderno')
    def cuaderno():
        mirar('cuaderno', lambda: tocar('[data-a=cuaderno]'))
        if forma == 'celular': mirar('cuaderno, mi profe', lambda: tocar('[data-a=profe]'), 1.2)
        mirar('cuaderno, pedir un ejercicio', lambda: tocar('[data-a=ejercicios]'), 1.2); tocar('[data-a=sacarPapel]'); quieta()
        if forma == 'celular': tocar('[data-a=profe]'); quieta()
        mirar('cuaderno, plan del profe', lambda: tocar('[data-a=plan]'), 1.2); tocar('[data-a=aceptar]'); quieta(); g.wait_for_timeout(9500)
        if forma == 'celular': # con la semana del profe ya hay turnos del club: tocar uno y abrir lo que va a dar
            tocar('[aria-label*="Entrenar en el club"][aria-pressed=false] >> nth=0'); quieta(); mirar('cuaderno, lo del turno', lambda: tocar('[data-a=turno]'), 1.2); tocar('[data-a=sacarPapel]'); quieta()
        tocar('.casilla >> nth=5'); quieta()
        mirar('cuaderno, una actividad', lambda: tocar('[data-a=editar], [data-a=catalogo]' if forma == 'pc' else '.casilla >> nth=5'), 1.2)
        if not g.locator('.ir-de-campamento').count(): tocar('[data-a=catalogo]'); quieta()
        mirar('cuaderno, los campamentos', lambda: tocar('.ir-de-campamento'), 1.2)
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('laptop', 'club')
    def europa():
        abrir_con('europa-de-prueba.gz', 2)
        mirar('Europa, laptop', lambda: tocar('[data-a=laptop]')); mirar('Europa, la fecha', lambda: tocar('[data-a^="elegir:equipo"]'), 1.2); mirar('Europa, la tabla', lambda: tocar('[data-a=miLiga]'), 1.2)
        mirar('Europa, volver a la habitación', lambda: tocar('[data-a=salir]')); mirar('Europa, el contrato', lambda: tocar('[data-a=bandera]')); mirar('Europa, en Argentina', lambda: tocar('[data-a="abrir:pase"]'), 1); tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()

    @seccion('cuaderno')
    def europa_cuaderno():
        abrir_con('europa-de-prueba.gz', 2)
        mirar('Europa, cuaderno', lambda: tocar('[data-a=cuaderno]'))
        if forma == 'celular': tocar('[data-a=profe]'); quieta()
        mirar('Europa, plan del centro', lambda: tocar('[data-a=plan]'), 1.2)

    @seccion('laptop')
    def wtt():
        abrir_con('afuera-de-prueba.gz', 3)
        mirar('WTT, laptop', lambda: tocar('[data-a=laptop]')); mirar('WTT, el pasaje', lambda: tocar('.afiche.mundial'), 1.2); mirar('WTT, anotado', lambda: tocar('[data-a="afuera:si"]'), 1.5); mirar('WTT, todos los afiches', lambda: tocar('[data-a=volver]'), 1.2)

    @seccion('cuaderno')
    def examenes():
        abrir_con('examenes-de-prueba.gz', 2)
        mirar('exámenes, cuaderno', lambda: tocar('[data-a=cuaderno]')); mirar('exámenes, elegir horario', lambda: tocar('button.de-la-escuela'), 1.2); mirar('exámenes, uno elegido', lambda: tocar('[data-a="casilla:2"]'), 1.5)

    @seccion('lata', 'club', 'perfil', 'menu')
    def adulto():
        abrir_con('adulto-de-prueba.gz', 3)
        mirar('adulto, lata', lambda: tocar('[data-a=lata]')); mirar('adulto, lo que tengo', lambda: tocar('[data-a="abrir:lata"]'), 1); mirar('adulto, el auto', lambda: tocar('[data-a="bien:auto"]'), 1); mirar('adulto, la casa', lambda: tocar('[data-a="bien:casa"]'), 1); tocar('[data-a=volver]'); quieta(); tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta()
        mirar('adulto, club', lambda: tocar('[data-a=bandera]')); mirar('adulto, equipo personal', lambda: tocar('[data-a="abrir:equipo"]'), 1); mirar('adulto, un equipo', lambda: tocar('[data-a="equipo:elite"]'), 1)
        tocar('[data-a="abrir:profe"]'); quieta(); mirar('adulto, poner una clase', lambda: tocar('[data-a=ponerClase]')); mirar('adulto, los ejercicios', lambda: tocar('.para-poner'), 1.2); g.locator('.ejercicios input').first.check(); tocar('[data-a=guardar]'); quieta(); mirar('adulto, menú con algo sin guardar', lambda: tocar('[data-menu=abrir]'), 1.5); mirar('adulto, salir sin guardar', lambda: tocar('[data-menu=salir]'), 1.2); tocar('[data-menu=cerrar]'); quieta()
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); mirar('adulto, perfil', lambda: tocar('[data-a=jugador]')); mirar('adulto, otra barba', lambda: tocar('[data-a="barba:candado"]'), 1.6)

    @seccion('club')
    def pases():
        abrir_con('examenes-de-prueba.gz', 2)
        mirar('pases, club', lambda: tocar('[data-a=bandera]')); mirar('pases, la lista', lambda: tocar('[data-a="abrir:pase"]'), 1); mirar('pases, otro club', lambda: tocar('.club-del-pase >> nth=1'), 1.6)

    @seccion('clubDeEntrenador')
    def club_del_entrenador():
        for situacion, pestanas in (('principal', ('puesto', 'mio', 'club')), ('clubPropio', ('caja', 'socios', 'club'))):
            abrir_con('examenes-de-prueba.gz', 2)
            g.evaluate("async () => localStorage.setItem('una-vida-de-mesa:pruebas', (await (await fetch('../comun/situaciones/llave.js')).text()).match(/HUELLA = '([0-9a-f]+)'/)[1])")
            tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); g.wait_for_selector(f'[data-prueba="situacionNueva:{situacion}"]', timeout=110000); quieta(); tocar(f'[data-prueba="situacionNueva:{situacion}"]'); g.wait_for_selector('.cosa.tablilla', timeout=110000); quieta(); g.wait_for_timeout(1500)
            mirar(f'entrenador de {situacion}, mi club', lambda: tocar('[data-a=bandera]'))
            for pestana in pestanas: mirar(f'entrenador de {situacion}, mi club, {pestana}', lambda: tocar(f'[data-a="abrir:{pestana}"]'), 1)
            tocar('[data-a=salir]'); g.wait_for_selector('.cosa.tablilla'); quieta()

    @seccion('menu', 'pruebas')
    def pruebas():
        abrir_con('examenes-de-prueba.gz', 2)
        g.evaluate("async () => localStorage.setItem('una-vida-de-mesa:pruebas', (await (await fetch('../comun/situaciones/llave.js')).text()).match(/HUELLA = '([0-9a-f]+)'/)[1])")
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); g.wait_for_selector('[data-prueba="copia:2"]'); quieta(); g.wait_for_timeout(600); mirar('la copia de prueba', lambda: tocar('[data-prueba="copia:2"]'), 3.5)
        mirar('de prueba, menú', lambda: tocar('[data-menu=abrir]'), 1.5); mirar('pruebas, cambiar', lambda: tocar('dialog[open] [data-llave]'), 1); mirar('pruebas, la plata', lambda: tocar('[data-prueba="abrir:plata"]'), 1)
        for solapa in ('adelantar', 'provocar', 'empezar'): mirar(f'pruebas, {solapa}', lambda: tocar(f'[data-prueba="solapa:{solapa}"]'), 1)
        tocar('[data-prueba=cerrar]')

    @seccion('perfil', 'figuras')
    def edades():
        for edad in (10, 30, 55):
            g.evaluate(cargar_partida, [raiz, 'adulto-de-prueba.gz', 'manual3', edad]); cargada[0] = False; g.goto(JUEGO, wait_until='commit'); g.wait_for_selector('.vida', timeout=110000); quieta(); cargada[0] = True
            mirar(f'{edad} años, habitación', lambda: tocar('.papel[data-a="abrir:3"]'), 3.5); mirar(f'{edad} años, perfil', lambda: tocar('[data-a=jugador]')); mirar(f'{edad} años, cómo estoy', lambda: tocar('[data-a="abrir:estoy"]'), 1)

    @seccion('oficina', 'pizarra', 'planilla', 'resumen', 'tipo', 'perfil')
    def entrenador():
        g.evaluate(cargar_partida, [raiz, 'adulto-de-prueba.gz', 'manual3']); cargada[0] = False; g.goto(JUEGO, wait_until='commit'); g.wait_for_selector('.vida', timeout=110000); quieta(); cargada[0] = True
        tocar('.papel[data-a="abrir:3"]')
        if g.locator('[data-a^="retomar:"]').count(): tocar('[data-a^="retomar:"]')
        g.wait_for_selector('[data-a=jugador]', timeout=110000); quieta(); g.wait_for_timeout(1500); mirar('entrenador, perfil', lambda: tocar('[data-a=jugador]'))
        mirar('entrenador, retirarse', lambda: tocar('[data-a="confirmar:retirarse"]'), 1); mirar('entrenador, resumen', lambda: tocar('[data-a=retirarse]'), 3.5); mirar('entrenador, el tipo', lambda: tocar('[data-a=seguir]'), 1.5); mirar('tipo, comparar', lambda: tocar('[data-a="ver:comparar"]'), 1); tocar('[data-a="ver:lista"]'); quieta(); mirar('tipo, detalle', lambda: tocar('[data-a="ver:estratega"]'), 1); mirar('entrenador, las propuestas', lambda: tocar('[data-a="elegir:estratega"]'), 3.5); mirar('entrenador, la oficina', lambda: tocar('.las-propuestas button'), 3.5)
        mirar('entrenador, menú', lambda: tocar('[data-menu=abrir]'), 1.5); mirar('entrenador, a la pizarra', lambda: tocar('[data-menu="ir:pizarra"]')); mirar('pizarra, un alumno', lambda: tocar('[data-a^="abrir:alumno"]'), 1.2)
        for pestana in g.locator('#de-cerca [data-a^="pestana:"]').evaluate_all('x => x.map((e) => e.dataset.a)')[1:]: mirar(f'pizarra, {pestana}', lambda: tocar(f'[data-a="{pestana}"]'), 1)
        tocar('[data-a=volver]'); quieta(); mirar('entrenador, volver a la oficina', lambda: tocar('[data-a=salir]')); mirar('entrenador, mi perfil', lambda: tocar('[data-a=jugador]'))
        for pestana in ('atributos', 'estudio', 'quien'): mirar(f'entrenador, perfil, {pestana}', lambda: tocar(f'[data-a="abrir:{pestana}"]'), 1)
        tocar('[data-a=salir]'); g.wait_for_selector('.cosa.tablilla'); quieta(); mirar('entrenador, la planilla', lambda: tocar('[data-a=tablilla]')); mirar('planilla, torneos', lambda: tocar('[data-a="hoja:torneos"]'), 1.2); tocar('[data-a="hoja:semana"]'); quieta()
        mirar('planilla, qué frena', lambda: tocar('[data-a=frenos]'), 1.2); tocar('[data-a=sacarPapel]'); quieta()
        tocar('[data-a=avanzar]'); g.wait_for_selector('[data-a=seguirSemana]', timeout=110000); quieta(); mirar('planilla, seguir', lambda: tocar('[data-a=seguirSemana]'), 1.5)

    pedidas_sueltas = SOLO - {x for pantallas, _ in SECCIONES for x in pantallas} - {'crear', 'habitacion'}
    if pedidas_sueltas: sys.exit(f'No hay pruebas de: {", ".join(sorted(pedidas_sueltas))}')
    vida_nueva()
    for pantallas, correr in SECCIONES:
        if not SOLO or SOLO & set(pantallas): correr()
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
