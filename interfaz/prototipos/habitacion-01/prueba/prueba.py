"""La pieza con partidas de verdad, en varios tamaños: que entre todo, que las zonas que se tocan no se pisen y midan lo de un dedo, y que cada una abra lo suyo.
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [dirección del juego] [carpeta para las capturas]"""
import sys
from playwright.sync_api import sync_playwright

JUEGO = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'; CAPTURAS = sys.argv[2] if len(sys.argv) > 2 else None
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (412, 915), (768, 1024), (844, 390), (1280, 800), (1366, 650), (1366, 768), (1920, 1080), (2560, 1080)]
OBJETOS = ('jugador', 'bandera', 'lata', 'laptop', 'cuaderno', 'album', 'celular'); ABRE = {'jugador': 'perfil', 'bandera': 'placard'}; ENCIMA = ({'album', 'celular'}, {'jugador', 'celular'}, {'jugador', 'album'}) # el de adelante se toca primero
DEDO = 40; fallas = []

with sync_playwright() as p:
    n = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in TAMANOS:
        g = n.new_page(viewport={'width': ancho, 'height': alto}); quien = f'{ancho}x{alto}'; g.on('pageerror', lambda e: fallas.append(f'{quien}: {e}'))
        quieta = lambda: (g.wait_for_function("!document.body.matches('.ocupado, .cargando')", timeout=60000, polling=80), g.wait_for_timeout(500)); tocar = lambda q: g.locator(q).first.dispatch_event('click')
        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=90000); quieta(); tocar('.vida.nueva .papel'); g.wait_for_selector('.copias'); quieta(); tocar('[data-a=seguir]'); quieta(); tocar('[data-a=azar]'); g.wait_for_function("document.querySelector('[name=nombre]').value"); quieta(); tocar('[data-a=seguir]'); g.wait_for_selector('.cosa.cuaderno', timeout=60000); quieta()
        g.evaluate("document.querySelector('.persona h1').textContent = 'Valentina Fernández'; document.querySelector('.persona p + p').textContent = 'Club Deportivo Berazategui'; document.querySelector('#saldo').textContent = '$ 2.500.000'; document.querySelector('body > footer').style.setProperty('--al-lado-de', `${document.querySelector('.hoy').offsetWidth + 14}px`)")   # con nombre, club y plata largos
        cajas = g.evaluate("Object.fromEntries([...document.querySelectorAll('.cosa, body > footer button, .persona, .hoy')].map((e) => { const c = e.getBoundingClientRect(); return [e.dataset.a ?? e.className, [c.left, c.top, c.right, c.bottom]]; }))"); foto = g.evaluate("(() => { const c = document.querySelector('.pieza').getBoundingClientRect(); return [c.left, c.top, c.right, c.bottom]; })()")
        if foto[1] > 1 or foto[3] < alto - 1: fallas.append(f'{quien}: la foto no llena el alto {foto}')
        if foto[0] > 1: print(f'     {quien}: a los costados se ve el fondo, {foto[0]:.0f} px')
        for a in OBJETOS:
            x, y, x2, y2 = cajas[a]
            if x < -1 or y < -1 or x2 > ancho + 1 or y2 > alto + 1: fallas.append(f'{quien}: {a} se sale {[round(v) for v in cajas[a]]}')
            if min(x2 - x, y2 - y) < DEDO and alto > 500: fallas.append(f'{quien}: {a} mide {x2 - x:.0f} x {y2 - y:.0f}')
            for b in [*OBJETOS, 'salir', 'persona', 'hoy']:
                if b == a or (b in OBJETOS and b < a) or {a, b} in ENCIMA: continue
                X, Y, X2, Y2 = cajas[b]; ex, ey = min(x2, X2) - max(x, X), min(y2, Y2) - max(y, Y)
                if ex > 1 and ey > 1: fallas.append(f'{quien}: {a} y {b} se pisan {ex:.0f} x {ey:.0f}')
        if CAPTURAS: g.screenshot(path=f'{CAPTURAS}/pieza-{quien}.png')
        if (ancho, alto) in ((393, 735), (1366, 768)):
            for a in OBJETOS:
                x, y, x2, y2 = cajas[a]; g.mouse.click((x + x2) / 2, y + (y2 - y) * (.2 if a == 'jugador' else .5)); g.wait_for_function(f"new URLSearchParams(location.search).get('pantalla') === '{ABRE.get(a, a)}'", timeout=20000); quieta(); g.go_back(); quieta(); (g.go_back() if a == 'bandera' else None); g.wait_for_selector('.cosa.cuaderno', timeout=20000); quieta()
        print('visto', quien); g.context.close() if False else g.close()
    n.close()
print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
