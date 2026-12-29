"""Juega la prueba en el navegador, en PC y en celular, y saca fotos. Uso: python3 -I probar.py <carpeta armada> <carpeta de fotos> [pc|celular] [quinto|principio] [todo|importantes] [floja|normal|buena|elite] [contenedor|equilibrado|exigente] [bueno|flojo] [lento]
Tiene que terminar cada partido sin errores y sin nada que se salga de la hoja. En cada vista abre una vez la página de dibujos; en el celular, también el señalador."""
import http.server, sys, threading, time
from playwright.sync_api import sync_playwright
carpeta, fotos, *cual = sys.argv[1:]; elegir = lambda ops, si_no: next((o for o in ops if o in cual), si_no)
class Quieto(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a): super().__init__(*a, directory=carpeta)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quieto); threading.Thread(target=srv.serve_forever, daemon=True).start()
MEDIDAS = {'pc': (1280, 720, 1), 'celular': (393, 780, 2)}
# Los botones de los golpes que no entran en la hoja o se pisan con el pie de la página.
SE_SALE = """() => { const k = document.querySelector('.libro').getBoundingClientRect(); const pc = k.width > k.height; const tope = k.top + k.height * (pc ? 682 / 720 : 762 / 800);
  return [...document.querySelectorAll('.abajo button, .resto button, .golpes b')].filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > tope || (b.matches('.golpes b') && b.scrollWidth > b.parentElement.offsetWidth + 2); }).map((b) => b.textContent.trim()); }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for vista in [v for v in MEDIDAS if v in cual or not set(MEDIDAS) & set(cual)]:
        w, h, k = MEDIDAS[vista]; g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=k); errores = []; salidos = set()
        g.on('pageerror', lambda e: errores.append(str(e))); g.on('response', lambda r: errores.append(r.url) if r.status >= 400 and 'favicon' not in r.url else None)
        vistas = {}
        def foto(que, max=3):
            vistas[que] = vistas.get(que, 0) + 1
            if vistas[que] <= max: g.screenshot(path=f'{fotos}/{vista}-{que}{vistas[que]}.png')
        g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_timeout(400); foto('menu')
        for que, valor in {'desde': elegir(('quinto', 'principio'), 'quinto'), 'cuanto': elegir(('todo', 'importantes'), 'todo'), 'lectura': elegir(('floja', 'normal', 'buena', 'elite'), 'normal'), 'profe': elegir(('contenedor', 'equilibrado', 'exigente'), 'contenedor'), 'cualProfe': elegir(('bueno', 'flojo'), 'bueno')}.items(): g.click(f'[data-que={que}][data-valor={valor}]')
        g.click('.jugar'); fin = time.time() + 540; n = 0; listo = False; lento = 'lento' in cual
        while time.time() < fin and not errores:
            g.wait_for_timeout(60)
            if g.locator('.hoja-que-gira').count(): foto('gira', 8); continue
            if g.locator('.encima').count():
                foto('minuto', 6); g.wait_for_timeout(300)
                if g.locator('.encima [data-sigue]').count(): g.locator('.encima [data-sigue]').first.click(); g.wait_for_timeout(300); foto('sale', 2)
                continue
            if g.locator('[data-frenado]').count(): g.wait_for_timeout(500); foto('frenado', 5)
            if g.locator('[data-sigue]').count():
                g.wait_for_timeout(200); salidos |= set(g.evaluate(SE_SALE))
                if g.locator('[data-sigue=menu]').count(): foto('fin'); listo = True; break
                foto('set', 6); g.locator('[data-sigue]').nth(n % g.locator('[data-sigue]').count()).click(); n += 1; continue
            if g.locator('.final.se').count(): foto(f"final-tension{g.locator('.escenario').get_attribute('data-tension')}", 3)
            if g.locator('.abajo:not(.hecho) [data-golpe]').count():
                g.wait_for_timeout(120); salidos |= set(g.evaluate(SE_SALE)); fase = g.locator('.golpes').get_attribute('class').replace(' ', '-'); tension = g.locator('.escenario').get_attribute('data-tension'); foto(f'elegir-{fase}', 2); g.wait_for_timeout(500); foto(f'tension{tension}', 2)
                if n > 1 and not vistas.get('ayuda'): g.click('.que-es'); g.wait_for_timeout(300); foto('ayuda'); g.locator('.ayuda').evaluate('(e) => e.scrollTo(0, 620)'); foto('ayuda-medio'); g.locator('.ayuda').evaluate('(e) => e.scrollTo(0, e.scrollHeight)'); foto('ayuda-fin'); g.click('.ayuda header button')
                if g.locator('.golpes .del-profe').count() or g.locator('[data-zona] ellipse + ellipse').count(): foto('profe', 3)
                if g.locator('.animo').count(): foto('animo', 3)
                if vista == 'celular' and n > 3 and not vistas.get('senalador'): g.click('.senalador'); g.wait_for_timeout(80); foto('senalador'); g.click('.visto')
                caja = g.locator('[data-golpe]'); caja.nth(n % caja.count()).click(); g.wait_for_timeout(60); foto('amague', 2); g.locator('[data-zona]').nth(n % 3).click(force=True); n += 1; g.wait_for_timeout(330); foto('vuela', 3); foto(f'vuela-tension{tension}', 3)
            elif g.locator('[data-solo=saltear]').count():
                if lento: g.locator('[data-ritmo=lento]').click(); g.wait_for_timeout(900); foto('lento', 5)
                if not lento or vistas.get('lento', 0) > 8: foto('solo', 2); g.locator('[data-solo=saltear]').click()
        print(vista, 'terminó' if listo else 'NO TERMINÓ', vistas, 'se salen:', salidos or 'ninguno', errores[:3]); g.close()
    b.close()
