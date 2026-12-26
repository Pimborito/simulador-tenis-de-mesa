"""Las caras de los dos y el cuaderno vacío, sacados de las pantallas aprobadas. Uso: python3 preparar/fotos.py (desde esta carpeta)."""
import base64, http.server, io, os, threading
from PIL import Image
from playwright.sync_api import sync_playwright
RAIZ = os.path.abspath('../..'); CHROME = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
class Quieto(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a): super().__init__(*a, directory=RAIZ)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quieto); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/interfaz/prototipos/'
QUIENES = {'nico': (dict(cuerpo='atletico', cara='media', piel='tono2', pelo='rulosDegrade', colorDePelo='castanio'), 'tmr'), 'medina': (dict(cuerpo='atletico', cara='fina', piel='tono3', pelo='copete', colorDePelo='negro'), 'gtm')}
CARA = """async ([aspecto, club, gesto]) => { const { pintarPersona, ropaDe } = await import('/interfaz/prototipos/comun/persona/persona.js'); const l = document.createElement('canvas');
  await pintarPersona(l, { aspecto, sexo: 'm', ropa: await ropaDe({ id: club }), gesto }, { encuadre: 'cara' }); return l.toDataURL('image/png'); }"""
VACIO = """() => { document.querySelectorAll('.pagina > *, .senalador, .engranaje, .mensaje').forEach((e) => { e.style.visibility = 'hidden'; }); document.querySelectorAll('button').forEach((e) => { e.style.visibility = 'hidden'; }); }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); g = b.new_page(); g.goto(U + 'cuaderno-02/')
    for quien, (aspecto, club) in QUIENES.items():
        for gesto in ('neutral', 'concentrado', 'sonriente'):
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(CARA, [aspecto, club, gesto]).split(',')[1]))); im.thumbnail((300, 420)); im.save(f'imagenes/{quien}-{gesto}.webp', quality=88)
    for vista, w, h, k in (('pc', 1280, 720, 1.5),):
        g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=k); g.goto(U + 'cuaderno-02/'); g.wait_for_timeout(6000); g.evaluate(VACIO); g.wait_for_timeout(300)
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(f'imagenes/cuaderno-{vista}.webp', quality=88)
    b.close()
# En el celular entra una sola hoja: la de la derecha, sin los anillos.
im = Image.open('imagenes/cuaderno-pc.webp'); k = im.width / 1280; im.crop([round(v * k) for v in (686, 20, 1122, 702)]).resize((1290, 2400), Image.LANCZOS).save('imagenes/cuaderno-celular.webp', quality=86)
