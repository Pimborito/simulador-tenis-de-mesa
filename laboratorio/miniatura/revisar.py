"""Abre la miniatura en Chrome sin ventana, toca todos los controles en PC y en celular y saca una foto de cada cámara en trabajo/fotos/.

Uso: python3 revisar.py [carpeta_de_three]   (la carpeta, por si no hay internet: node_modules/three de la versión 0.180.0)
"""

import functools, http.server, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent
FOTOS = RAIZ / "trabajo/fotos"
FOTOS.mkdir(parents=True, exist_ok=True)
CHROME = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]


class Servidor(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *a):
        pass


servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Servidor, directory=str(RAIZ / "sitio")))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
fallas = []


def anotar(m):
    if m.type == "error" and "ERR_FAILED" not in m.text:
        fallas.append(m.text[:300])


with sync_playwright() as p:
    for equipo, (ancho, alto) in dict(pc=(1280, 800), celular=(390, 844)).items():
        navegador = p.chromium.launch(channel="chrome", args=CHROME)
        pagina = navegador.new_page(viewport=dict(width=ancho, height=alto))
        pagina.on("pageerror", lambda e: fallas.append(str(e)))
        pagina.on("console", anotar)
        if len(sys.argv) > 1:
            propia = lambda r: r.fulfill(
                path=sys.argv[1] + "/" + r.request.url.split("0.180.0/")[1], content_type="text/javascript"
            )
            pagina.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**", propia)
            pagina.route("https://fonts.g*/**", lambda r: r.abort())
        pagina.goto(f"http://127.0.0.1:{servidor.server_port}/index.html#prueba")  # con #prueba dibuja solo cuando se le pide
        pagina.wait_for_function("window.lab && window.lab.listo", timeout=180000)
        for golpe, toca in dict(reves=2, derecha=0, intercalados=2, variados=0, saque=0, **{"saque-y-drive": 1, "toque-corto": 0, "saque-corta-y-larga": 1, "drive-lugares": 1, "toque-lugares": 0}).items():
            pagina.click(f'#golpes [data-v="{golpe}"]')
            for camara, corre in dict(tv=0.02, lateral=0.03, frente=0.01, lamina=-0.04, impacto=0.0, espalda=0.04).items():
                pagina.click(f'#camaras [data-v="{camara}"]')
                fase = pagina.evaluate("([n, c]) => lab.toques()[n] + c / lab.toques().length", [toca, corre])
                pagina.evaluate("([f, c]) => lab.foto(f, c)", [fase, camara])
                pagina.screenshot(path=FOTOS / f"{equipo}-{golpe}-{camara}.png", timeout=180000)
        pagina.click('#golpes [data-v="reves"]')
        for boton in (
            "antes",
            "antes",
            "referencia",
            "rival",
            "estelas",
            "esqueleto",
            "rampa",
            "irImpacto",
            "atras",
            "adelante",
            "jugar",
        ):
            pagina.click(f"#{boton}")
        for v in ("1", "0.5", "0.25", "0.1"):
            pagina.click(f'#velocidad [data-v="{v}"]')
        pagina.evaluate("lab.foto(0.21, 'lamina')")
        pagina.screenshot(path=FOTOS / f"{equipo}-al-lado-de-la-lamina.png", timeout=180000)
        if pagina.evaluate("document.documentElement.scrollWidth > innerWidth"):
            fallas.append(f"{equipo}: la página se pasa de ancho")
        navegador.close()
print("fallas:", fallas or "ninguna")
sys.exit(bool(fallas))
