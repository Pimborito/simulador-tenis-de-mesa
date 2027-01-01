"""El paso a entrenador, jugado entero en el juego: retirarse, el resumen, elegir el tipo de entrenador (con el botón de volver), las propuestas, la oficina con su menú, la pizarra y una semana desde la planilla.
Antes, crear una vida empezando de ayudante, que pide el tipo y recién ahí se guarda.
También que una partida de entrenador sin tipo lo pida antes de seguir, que la dirección y el botón de volver del celular lleven siempre a la casa de la etapa, que se pueda guardar y que el panel de pruebas abra las situaciones de entrenador.
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 entrenador.py [dirección del juego] [carpeta para capturas]. Sale con error si algo no da."""
import sys
from playwright.sync_api import sync_playwright

JUEGO = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'; RAIZ = JUEGO.split('interfaz/')[0]; CAPTURAS = sys.argv[2] if len(sys.argv) > 2 else None; fallas = []
CARGAR = '''async ([raiz, archivo, ranura]) => { const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const s = crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') });
  const x = await s.importar(new Uint8Array(await (await fetch(raiz + archivo)).arrayBuffer())); await s.guardarEn(ranura, x.partida ?? x); }'''
SIN_TIPO = '''async ([raiz, ranura]) => { const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const { crearPartida } = await import(raiz + 'engine/carrera/partida.js');
  await crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') }).guardarEn(ranura, crearPartida({ semilla: 3, arranque: 'deAyudante', pasado: 'club', edad: 30, sexo: 'f', nombre: 'Dana' })); }'''
ACTIVAR = "async () => localStorage.setItem('una-vida-de-mesa:pruebas', (await (await fetch('../comun/situaciones/llave.js')).text()).match(/HUELLA = '([0-9a-f]+)'/)[1])"

def bien(nombre, da, tiene=True):
    print(f'{"bien" if da == tiene else "MAL "} {nombre}' + ('' if da == tiene else f': da {da!r} y tiene que dar {tiene!r}'), flush=True)
    if da != tiene: fallas.append(nombre)

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in ((393, 873), (1366, 768), (1920, 1080)):
        print(f'== {ancho}x{alto}'); g = navegador.new_context(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce').new_page()
        g.on('pageerror', lambda e: fallas.append(f'error: {e}') or print('MAL ', e)); g.on('dialog', lambda d: d.accept())
        def quieta(): g.wait_for_function("!document.body.matches('.ocupado, .cargando') && !document.querySelector('.tocado, .trabajando')", timeout=120000); g.wait_for_timeout(300)
        def tocar(que): g.locator(que).first.dispatch_event('click'); g.wait_for_timeout(60); quieta()
        def foto(nombre): CAPTURAS and g.screenshot(path=f'{CAPTURAS}/{ancho}-{nombre}.png')
        pantalla = lambda: g.evaluate("new URLSearchParams(location.search).get('pantalla') ?? 'portada'")
        def llegar(clave, selector):
            try: g.wait_for_selector(selector, timeout=60000)
            except Exception: foto("trabada"); print("TRABADA", clave, g.url, g.inner_text("body")[:300]); raise
            quieta(); bien(f"se ve {clave}", pantalla(), clave); foto(clave)
        def lugares(): return g.locator('dialog.del-juego .menu-lugar span').evaluate_all("x => x.map((e) => e.firstChild.textContent)")
        def elegir_tipo(cual):
            llegar('tipo', '.tipos .tipo'); bien('son tres fichas', g.locator('.tipos .tipo').count(), 3)
            tocar('[data-a="ver:comparar"]'); foto('tipo-comparar'); bien('el comparador tiene los 9', g.locator('.comparador tbody th[scope=row]').count(), 9)
            g.go_back(); g.wait_for_timeout(600); quieta(); bien('volver, desde el comparador, deja las fichas', g.locator('.tipos .tipo').count(), 3)
            tocar(f'[data-a="ver:{cual}"]'); foto('tipo-detalle'); bien('el detalle tiene los 9', g.locator('.detalle-del-tipo .atributos li').count(), 9)
            bien('tres de ellos llegan más alto', g.locator('.detalle-del-tipo .suyo li').count(), 3)
            g.go_back(); g.wait_for_timeout(600); quieta(); bien('volver, desde el detalle, deja las fichas', g.locator('.tipos .tipo').count(), 3)
            tocar(f'[data-a="ver:{cual}"]'); tocar(f'[data-a="elegir:{cual}"]')
        def sin_error(donde): bien(f'sin error en {donde}', g.locator('#aviso.error').count() and g.locator('#aviso.error').inner_text() or '', '')

        # una vida nueva empezando de ayudante: sin familia, con su pasado, y se guarda recién al elegir el tipo
        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); quieta()
        tocar('.vida.nueva .papel'); g.wait_for_selector('[data-a=seguir]', timeout=120000); tocar('[data-a=seguir]'); g.wait_for_selector('.planilla [name=nombre]')
        g.fill('[name=nombre]', 'Dana Ayudante'); tocar('[data-a="arranque:deAyudante"]'); tocar('[data-a="pasado:granTorneo"]'); foto('crear-ayudante')
        bien('sin familia y con los tres pasados', [g.locator('.planilla .familia').count(), g.locator('.pasado .opcion').count()], [0, 3])
        bien('el carnet es de entrenador', 'entrenador' in g.locator('.carnet small').inner_text().lower(), True)
        tocar('[data-a=azar]'); bien('al azar sigue de ayudante', g.locator('[data-a="arranque:deAyudante"][aria-pressed=true]').count(), 1)
        g.fill('[name=nombre]', 'Dana Ayudante'); tocar('[data-a=clubes]'); bien('los clubes, sin cuota', 'Cuota' in g.locator('#lista .zonas').inner_text(), False); tocar('[data-a=cerrar]')
        tocar('[data-a=seguir]'); g.wait_for_selector('.tipos .tipo', timeout=120000); quieta(); bien('lo suyo sale de su pasado', 'Por tu pasado' in g.locator('.pregunta p').inner_text(), True)
        elegir_tipo('conductor'); llegar('oficina', '[data-a=pizarra]')
        g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); tocar('.papel[data-a="abrir:1"]'); bien('quedó guardada: no pide retomar nada', g.locator('[data-a^="retomar:"]').count(), 0); llegar('oficina', '[data-a=pizarra]')

        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); g.evaluate(CARGAR, [RAIZ, 'interfaz/prototipos/comun/prueba/partidas/adulto.gz', 'manual1'])
        g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta()
        tocar('.papel[data-a="abrir:1"]'); llegar('habitacion', '.cosa.jugador, [data-a=jugador]')
        tocar('[data-a=jugador]'); llegar('perfil', '[data-a="confirmar:retirarse"]')
        tocar('[data-a="confirmar:retirarse"]'); foto('confirmar'); tocar('[data-a=retirarse]'); llegar('resumen', '#escena .libro')
        tocar('[data-a=seguir]'); elegir_tipo('estratega'); g.wait_for_selector('.las-propuestas button'); quieta(); foto('cartas')
        bien('las cartas salen sobre el resumen', pantalla(), 'resumen')
        tocar('.las-propuestas button'); llegar('oficina', '.cosa.pizarra, [data-a=pizarra]')
        tocar('[data-menu=abrir]'); foto('menu'); bien('el menú del entrenador', lugares(), ['Oficina', 'Mi perfil', 'Mis alumnos', 'Mi club', 'Torneos', 'La semana', 'Mis ahorros', 'Mi álbum', 'Mi celular']); bien('queda sin guardar', g.locator('dialog .oro').is_disabled(), False); tocar('[data-menu=guardar]'); bien('se puede guardar', g.locator('dialog .oro').is_disabled(), True)
        tocar('[data-menu="ir:pizarra"]'); llegar('pizarra', '#escena > *'); sin_error('la pizarra')
        tocar('[data-a="hoja:escuelita"]'); g.wait_for_selector('canvas.el-patio', timeout=60000); quieta(); foto('escuelita'); bien('el patio de la escuelita se dibuja', g.locator('canvas.el-patio').evaluate('c => c.width > 300'), True); sin_error('la escuelita')
        tocar('[data-a="hoja:chicos"]'); g.wait_for_function('[...document.querySelectorAll("img[data-chico]")].length && [...document.querySelectorAll("img[data-chico]")].every((i) => i.naturalWidth)', timeout=60000); quieta(); foto('chicos'); tocar('.chico'); quieta(); foto('chico'); tocar('.volver'); sin_error('ver chicos')
        tocar('[data-a=salir]'); llegar('oficina', '[data-a=pizarra]')
        tocar('[data-a=tablilla]'); llegar('planilla', '[data-a=avanzar]'); sin_error('la planilla')
        tocar('button.acciones'); g.wait_for_timeout(500); foto('en-que-se-gastan'); tocar('#de-cerca [data-a=reventa]'); sin_error('vender material'); tocar('#de-cerca [data-a=reventa]')
        tocar('#de-cerca [data-a="aDonde:chicos"]'); llegar('pizarra', '.chico'); bien('llega a «Ver chicos»', g.locator('[data-a="hoja:chicos"][aria-pressed=true]').count(), 1); tocar('[data-a=salir]'); llegar('oficina', '[data-a=pizarra]'); tocar('[data-a=tablilla]'); llegar('planilla', '[data-a=avanzar]')
        tocar('[data-a=avanzar]'); g.wait_for_selector('[data-a=seguirSemana]', timeout=120000); quieta(); foto('balance'); tocar('[data-a=seguirSemana]')
        for _ in range(12):
            if not g.locator('#papeles button').count(): break
            foto('aviso'); tocar('#papeles [data-a^=contestar]')
        g.wait_for_selector('[data-a=avanzar]', timeout=60000); quieta(); sin_error('después de la semana')
        tocar('[data-menu=abrir]'); tocar('[data-menu="ir:oficina"]'); llegar('oficina', '[data-a=pizarra]')

        # la dirección y el botón de volver llevan a la casa de la etapa
        g.go_back(); g.wait_for_timeout(1500); quieta(); bien('volver atrás no muestra pantallas de jugador', pantalla() in ('oficina', 'portada') or g.locator('dialog.del-juego[open]').count() > 0, True)
        def abrir_en(direccion):
            g.goto(direccion); g.wait_for_selector('[data-a^="retomar:"], .lugar, #escena > *, .vida', timeout=120000); quieta()
            if g.locator('[data-a^="retomar:"]').count(): tocar('[data-a^="retomar:"]') # con algo sin guardar, primero pregunta
        abrir_en(f'{JUEGO}?pantalla=habitacion&vida=1'); llegar('oficina', '[data-a=pizarra]')
        abrir_en(f'{JUEGO}?pantalla=cuaderno&vida=1'); llegar('oficina', '[data-a=pizarra]')
        abrir_en(JUEGO); foto('mesa'); tocar('.papel[data-a="abrir:1"]')
        if g.locator('[data-a^="retomar:"]').count(): tocar('[data-a^="retomar:"]')
        llegar('oficina', '[data-a=pizarra]')

        # una partida de entrenador empezada antes de que hubiera tipos: lo pide antes de seguir, aunque se entre por otra pantalla
        g.evaluate(SIN_TIPO, [RAIZ, 'manual3']); g.goto(f'{JUEGO}?pantalla=planilla&vida=3'); g.wait_for_selector('.tipos', timeout=120000); quieta(); bien('entrando por otra pantalla, igual lo pide', pantalla(), 'tipo')
        g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); tocar('.papel[data-a="abrir:3"]')
        if g.locator('[data-a^="retomar:"]').count(): tocar('[data-a^="retomar:"]')
        elegir_tipo('conductor'); llegar('oficina', '[data-a=pizarra]'); tocar('[data-a=tablilla]'); llegar('planilla', '[data-a=avanzar]')
        tocar('[data-a=avanzar]'); g.wait_for_selector('[data-a=seguirSemana]', timeout=120000); quieta(); bien('con el tipo elegido, la semana pasa', g.locator('[data-a=seguirSemana]').count(), 1); tocar('[data-a=seguirSemana]')
        g.goto(f'{JUEGO}?pantalla=tipo&vida=3'); g.wait_for_selector('[data-a^="retomar:"], .lugar, #escena > *, .vida', timeout=120000); quieta()
        if g.locator('[data-a^="retomar:"]').count(): tocar('[data-a^="retomar:"]')
        llegar('oficina', '[data-a=pizarra]')

        # las situaciones de entrenador del panel de pruebas
        g.evaluate(ACTIVAR); tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); g.wait_for_selector('[data-prueba="situacionNueva:principal"]'); quieta(); foto('panel')
        bien('a punto de retirarse sigue apagada', g.locator('.caso[disabled]', has_text='A punto de retirarse').count(), 1)
        tocar('[data-prueba="situacionNueva:principal"]'); llegar('oficina', '.lugar .principal'); bien('es la oficina de principal', g.locator('.principal').count() > 0, True)

        # con club propio, de «En qué se gastan» se llega a Mi club
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]') if g.locator('[data-menu=ajustes]').count() else None; tocar('[data-llave]'); g.wait_for_selector('[data-prueba=apagar], [data-prueba="solapa:empezar"]'); quieta()
        if g.locator('[data-prueba="solapa:empezar"]').count(): tocar('[data-prueba="solapa:empezar"]')
        tocar('[data-prueba="situacionNueva:clubPropio"]'); llegar('oficina', '[data-a=pizarra]'); tocar('[data-a=tablilla]'); llegar('planilla', '[data-a=avanzar]')
        tocar('button.acciones'); g.wait_for_timeout(500); foto('en-que-se-gastan-con-club'); tocar('#de-cerca [data-a="aDonde:club"]'); llegar('clubDeEntrenador', '#de-cerca .papel'); sin_error('Mi club')

        # una carrera que se termina en medio de una semana
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]') if g.locator('[data-menu=ajustes]').count() else None; tocar('[data-llave]'); g.wait_for_selector('[data-prueba=apagar], [data-prueba="solapa:empezar"]'); quieta()
        if g.locator('[data-prueba="solapa:empezar"]').count(): tocar('[data-prueba="solapa:empezar"]')
        tocar('[data-prueba="copia:1"]'); llegar('oficina', '[data-a=pizarra]')
        g.evaluate(CARGAR, [RAIZ, 'interfaz/prototipos/comun/prueba/partidas/adulto.gz', 'manual2']); g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); tocar('.papel[data-a="abrir:2"]'); llegar('habitacion', '[data-a=jugador]')
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); g.wait_for_selector('[data-prueba="copia:2"]'); quieta(); tocar('[data-prueba="copia:2"]'); llegar('habitacion', '[data-a=jugador]')
        tocar('[data-menu=abrir]'); tocar('dialog[open] [data-llave]'); tocar('[data-prueba="solapa:provocar"]'); tocar('[data-prueba="sale:carreraTerminada"]'); tocar('[data-prueba=jugarla]'); g.wait_for_selector('[data-a=avanzar]', timeout=120000); quieta(); sin_error('el cuaderno')
        if g.locator('[data-a=plan]').count(): tocar('[data-a=plan]'); tocar('[data-a=aceptar]') if g.locator('[data-a=aceptar]').count() else None
        tocar('[data-a=avanzar]'); g.wait_for_selector('#papeles button, #aviso.error', timeout=120000); quieta(); sin_error('la semana en que se termina'); foto('lesion')
        for _ in range(12):
            if pantalla() == 'resumen': break
            tocar('#papeles button >> nth=-1')
        llegar('resumen', '#escena .libro'); tocar('[data-a=seguir]'); elegir_tipo('formador'); g.wait_for_selector('.las-propuestas button'); quieta(); foto('cartas-por-lesion'); tocar('.las-propuestas button'); llegar('oficina', '[data-a=pizarra]')
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
