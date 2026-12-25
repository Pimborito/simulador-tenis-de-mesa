# Que los carnets queden siempre en su lugar de la mesa, aunque la mesa cambie de tamaño sin que cambie la ventana (estilos que llegan tarde, la barra del navegador).
# Uso: con el repo servido en 8766, `python3 acomodo.py [url de juego-01]`. Tiene que dar 0 fallas.
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'
LUGARES = """() => { const e = document.querySelector('#escena'); return [...document.querySelectorAll('.vida')].map((v) => { const m = new DOMMatrix(getComputedStyle(v).transform); return [m.m41 / e.clientWidth, m.m42 / e.clientHeight].map((n) => Math.round(n * 1000) / 1000); }); }"""
SIN_ESTILOS = """(si) => { for (const h of document.styleSheets) if (/portada-01\\/estilos|objetos\\/base/.test(h.href)) h.disabled = si; }"""

fallas = 0
with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for nombre, ancho, alto in (('celular', 393, 735), ('celular bajo', 360, 640), ('PC', 1366, 768), ('PC grande', 1920, 1080)):
        pagina = navegador.new_page(viewport=dict(width=ancho, height=alto)); pagina.goto(BASE); pagina.wait_for_selector('.vida', timeout=100000); pagina.wait_for_timeout(500)
        bien = pagina.evaluate(LUGARES)
        # Como si la pantalla se armara antes de tener sus estilos: se acomoda sin ellos y después llegan.
        pagina.evaluate(SIN_ESTILOS, True); pagina.evaluate("dispatchEvent(new Event('resize'))"); pagina.wait_for_timeout(200); pagina.evaluate(SIN_ESTILOS, False); pagina.wait_for_timeout(300)
        ahora = pagina.evaluate(LUGARES); corridos = any(abs(a - b) > .004 for x, y in zip(bien, ahora) for a, b in zip(x, y)); fallas += corridos
        print(f'{nombre} {ancho}x{alto}:', f'corridos: {bien} -> {ahora}' if corridos else 'bien'); pagina.close()
print(f'{fallas} fallas'); sys.exit(fallas > 0)
