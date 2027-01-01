"""La oficina de ayudante y de principal en varios tamaños: que entre todo, que las zonas que se tocan no se pisen y midan lo de un dedo, y que cada una abra lo suyo o avise.
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para las capturas]"""
import sys
from playwright.sync_api import sync_playwright

PAGINA = 'http://localhost:8766/interfaz/prototipos/oficina-01/'; CAPTURAS = sys.argv[1] if len(sys.argv) > 1 else None
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (412, 915), (768, 1024), (844, 390), (1280, 800), (1366, 650), (1366, 768), (1920, 1080), (2560, 1080)]
CASOS = ('ayudante', 'principalConProblemas', 'principalConFamilia'); OBJETOS = ('jugador', 'bandera', 'pizarra', 'lata', 'laptop', 'tablilla', 'album', 'celular', 'retrato'); ABRE = {'retrato': 'repisaDeEntrenador', 'jugador': 'perfilDeEntrenador', 'pizarra': 'pizarra', 'lata': 'lataDeEntrenador', 'tablilla': 'planilla', 'album': 'albumDeEntrenador', 'laptop': 'laptopDeEntrenador', 'celular': 'celularDeEntrenador', 'bandera': 'clubDeEntrenador'}
ENCIMA = ({'jugador', 'celular'}, {'jugador', 'laptop'}, {'jugador', 'tablilla'}, {'jugador', 'pizarra'}, {'jugador', 'bandera'}, {'celular', 'laptop'}, {'celular', 'tablilla'}, {'retrato', 'tablilla'}) # el de adelante se toca primero
DEDO = 40; fallas = []

with sync_playwright() as p:
    n = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for caso in CASOS:
        objetos = [a for a in OBJETOS if a != 'retrato' or caso == 'principalConFamilia']   # el portarretratos aparece solo con familia
        for ancho, alto in TAMANOS:
            g = n.new_page(viewport={'width': ancho, 'height': alto}); quien = f'{caso} {ancho}x{alto}'; g.on('pageerror', lambda e: fallas.append(f'{quien}: {e}'))
            g.goto(f'{PAGINA}?caso={caso}'); g.wait_for_selector('.cosa.tablilla', timeout=120000); g.wait_for_timeout(500)
            g.evaluate("document.querySelector('.persona h1').textContent = 'Valentina Fernández'; document.querySelector('.persona p + p').textContent = 'Club Deportivo Berazategui'; document.querySelector('#saldo').textContent = '$ 2.500.000'")   # con nombre, club y plata largos
            cajas = g.evaluate("Object.fromEntries([...document.querySelectorAll('.cosa, .del-menu, .persona, .hoy')].map((e) => { const c = e.getBoundingClientRect(); return [e.dataset.a ?? (e.dataset.menu ? 'menu' : e.className), [c.left, c.top, c.right, c.bottom]]; }))"); foto = g.evaluate("(() => { const c = document.querySelector('.pieza').getBoundingClientRect(); return [c.left, c.top, c.right, c.bottom]; })()")
            if foto[1] > 1 or foto[3] < alto - 1: fallas.append(f'{quien}: la foto no llena el alto {[round(v) for v in foto]}')
            if foto[0] > 1: print(f'     {quien}: a los costados se ve el fondo, {foto[0]:.0f} px')
            if ('retrato' in cajas) != ('retrato' in objetos): fallas.append(f'{quien}: el portarretratos {"sobra" if "retrato" in cajas else "falta"}')
            for a in objetos:
                x, y, x2, y2 = cajas[a]
                if x < -1 or y < -1 or x2 > ancho + 1 or y2 > alto + 1: fallas.append(f'{quien}: {a} se sale {[round(v) for v in cajas[a]]}')
                if min(x2 - x, y2 - y) < DEDO and alto > 500: fallas.append(f'{quien}: {a} mide {x2 - x:.0f} x {y2 - y:.0f}')
                for b in [*objetos, 'menu', 'persona', 'hoy']:
                    if b == a or (b in objetos and b < a) or {a, b} in ENCIMA: continue
                    X, Y, X2, Y2 = cajas[b]; ex, ey = min(x2, X2) - max(x, X), min(y2, Y2) - max(y, Y)
                    if ex > 1 and ey > 1: fallas.append(f'{quien}: {a} y {b} se pisan {ex:.0f} x {ey:.0f}')
            if CAPTURAS: g.screenshot(path=f'{CAPTURAS}/oficina-{caso}-{ancho}x{alto}.png')
            if (ancho, alto) in ((393, 873), (1366, 768)):
                for a in objetos:
                    g.wait_for_selector('.cosa.tablilla', timeout=60000); x, y, x2, y2 = cajas[a]; g.mouse.click((x + x2) / 2, y + (y2 - y) * (.2 if a == 'jugador' else .5)); g.wait_for_timeout(900)
                    if a in ABRE:
                        if ABRE[a] not in (g.locator('.nota-prueba').text_content() or ''): fallas.append(f'{quien}: {a} no abre {ABRE[a]}')
                    elif 'todavía no está' not in (g.locator('#aviso').text_content() or ''): fallas.append(f'{quien}: {a} no avisa')
            print('visto', quien); g.close()
    n.close()
print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
