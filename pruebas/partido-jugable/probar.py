"""Juega la prueba en el navegador, en PC y en celular, y saca fotos. Uso: python3 -I probar.py <carpeta armada> <carpeta de fotos> [mesa|cuaderno] [pc|celular] [final|principio]
Tiene que terminar cada partido sin errores; los saques se leen por turno, así que casi siempre mal. Con 9 golpes o más saca una foto con cada lectura (`once`)."""
import http.server, sys, threading, time
from playwright.sync_api import sync_playwright
carpeta, fotos, *cual = sys.argv[1:]; desde = 'principio' if 'principio' in cual else 'final'
class Quieto(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a): super().__init__(*a, directory=carpeta)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quieto); threading.Thread(target=srv.serve_forever, daemon=True).start()
MEDIDAS = {'pc': (1280, 720, 1), 'celular': (393, 780, 2)}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for juego in [j for j in ('mesa', 'cuaderno') if j in cual or not {'mesa', 'cuaderno'} & set(cual)]:
        for vista in [v for v in MEDIDAS if v in cual or not set(MEDIDAS) & set(cual)]:
            w, h, k = MEDIDAS[vista]; g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=k); errores = []
            g.on('pageerror', lambda e: errores.append(str(e))); g.on('response', lambda r: errores.append(r.url) if r.status >= 400 and 'favicon' not in r.url else None)
            vistas = {}
            def foto(que, max=3):
                vistas[que] = vistas.get(que, 0) + 1
                if vistas[que] <= max: g.screenshot(path=f'{fotos}/{juego}-{vista}-{que}{vistas[que]}.png')
            g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_timeout(400); foto('menu')
            if desde == 'principio': g.click('[data-valor=principio]'); g.click('[data-valor=importantes]')
            g.click(f'[data-juego={juego}]'); fin = time.time() + 400; leidos = 0; listo = False
            while time.time() < fin and not errores:
                g.wait_for_timeout(60)
                if g.locator('[data-sale]').count(): g.wait_for_timeout(300); foto('fin'); listo = True; break
                if g.locator('[data-plan]').count(): foto('plan', 1); g.locator('[data-plan]').first.click(); continue
                if g.locator('.leer:not(.seVa)').count():
                    g.wait_for_timeout(560); foto('leer'); g.wait_for_timeout(500); foto('leer'); g.locator('[data-efecto]').nth(leidos % 4).click(force=True); leidos += 1; continue
                if g.locator('.final.se').count(): foto('final', 2)
                if g.locator('.abajo:not(.hecho) [data-golpe]').count() and g.locator('.abajo').is_visible():
                    g.wait_for_timeout(120); foto('elegir', 5)
                    if g.locator('.nota.mal, .nota.bien').count(): foto('leido', 3)
                    once = g.locator('.de11, .de10, .de9').count()
                    if once and vistas.get('once', 0) < 4:
                        for _ in range(4): g.locator('.lectura').click(); g.wait_for_timeout(60); foto('once', 4)
                    caja = g.locator('[data-golpe]'); caja.nth(leidos % caja.count()).click(); 
                    if juego == 'cuaderno': g.locator('[data-zona]').first.click(force=True)
                    else:
                        r = g.locator('.escenario').bounding_box(); x, y = ((.31, .285) if vista == 'pc' else (.31, .33)); foto('golpe', 1); g.mouse.click(r['x'] + r['width'] * x, r['y'] + r['height'] * y)
                    leidos += 1; g.wait_for_timeout(330); foto('vuela', 3)
                elif g.locator('[data-solo=saltear]').is_visible() if g.locator('[data-solo=saltear]').count() else False: foto('solo', 2); g.locator('[data-solo=saltear]').click()
            print(juego, vista, 'terminó' if listo else 'NO TERMINÓ', vistas, errores[:3]); g.close()
    b.close()
