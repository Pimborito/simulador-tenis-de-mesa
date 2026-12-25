"""Abre la página en Chrome sin ventana, prueba los controles y saca una foto de cada cámara y cada estilo en trabajo/fotos/.

Uso: python3 pagina.py [carpeta_de_three]   (la carpeta, por si no hay internet: node_modules/three de la versión 0.180.0)
"""

import functools, http.server, sys, threading
import acceso
from playwright.sync_api import sync_playwright
from rutas import SITIO, TRABAJO


class Servidor(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *a):
        pass


FOTOS = TRABAJO / "fotos"
FOTOS.mkdir(exist_ok=True)
CHROME = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]
servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Servidor, directory=str(SITIO)))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
fallas = []

with sync_playwright() as p:
    pagina = p.chromium.launch(channel="chrome", args=CHROME).new_page(viewport=dict(width=960, height=860))
    pagina.on("pageerror", lambda e: fallas.append(str(e)))
    if len(sys.argv) > 1:
        propia = lambda r: r.fulfill(path=sys.argv[1] + "/" + r.request.url.split("0.180.0/")[1], content_type="text/javascript")
        pagina.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**", propia)
        pagina.route("https://fonts.g*/**", lambda r: r.abort())
    pagina.goto(f"http://127.0.0.1:{servidor.server_port}/index.html")
    pagina.wait_for_function("window.lab && window.lab.listo", timeout=180000)

    def tocar(grupo, valor=None):
        pagina.click(f'#{grupo} [data-v="{valor}"]' if valor else f"#{grupo}")
        pagina.wait_for_timeout(1500)

    for camara in ("tv", "lateral", "frente", "espalda", "impacto", "agarre", "video"):
        tocar("camaras", camara)
        pagina.screenshot(path=FOTOS / f"camara-{camara}.png", timeout=180000)
    tocar("camaras", "lateral")
    for estilo in ("anime", "pixel", "realista"):
        tocar("estiloA", estilo)
        pagina.screenshot(path=FOTOS / f"estilo-{estilo}.png", timeout=180000)
    for boton in ("comparar", "rampa", "esqueleto", "recorrido", "estelas", "rival", "irImpacto"):
        tocar(boton)
    pagina.screenshot(path=FOTOS / "controles.png", timeout=180000)

print("fallas:", fallas or "ninguna")
sys.exit(bool(fallas))
