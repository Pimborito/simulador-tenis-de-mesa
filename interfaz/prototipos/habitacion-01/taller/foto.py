"""La foto quieta de la habitación, sacada del cuarto 3D de Inicio 04 con los tres objetos que le faltaban (objetos.js).

    python3 foto.py <copia de inicio-04 con three y esbuild instalados> <ancho PC> <ancho celular>

Escribe ../imagenes/cuarto-{pc,celular}.webp y ../medidas.js. La forma de instalar three y esbuild está en inicio-04/LEEME.md.
"""
import base64, io, json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
CUARTO = Path(sys.argv[1]) / 'interfaz/inicio'
VISTAS = {  # tamaño, giro y altura de la cámara, medio ancho que entra y corrimiento
    'pc': (2560, 1440, dict(giro=.5, altura=.46, mitad=4.75, dx=-.55, dy=-.05)),
    'celular': (1290, 2400, dict(giro=.36, altura=.68, mitad=3.95, dx=.02, dy=-.1)),
}


def armar():
    js = (AQUI.parent.parent / 'inicio-04/interfaz/inicio/escena.js').read_text()
    marca = 'let fx=0,fy=0;let angle'
    assert js.count(marca) == 1
    js = js.replace(marca, (AQUI / 'objetos.js').read_text() + marca) + (AQUI / 'foto.js').read_text()
    (CUARTO / 'habitacion.js').write_text(js)
    subprocess.run(['../../node_modules/.bin/esbuild', 'habitacion.js', '--bundle', '--format=iife', '--outfile=habitacion.min.js', '--log-level=error'], check=True, cwd=CUARTO)
    persona = base64.b64encode((CUARTO / 'jugador.gz').read_bytes()).decode()
    pagina = CUARTO / 'habitacion.html'
    pagina.write_text(f'<meta charset="utf-8"><div><canvas></canvas></div><span id="fps"></span><dialog></dialog><script type="application/octet-stream" id="person">{persona}</script><script>{(CUARTO / "habitacion.min.js").read_text()}</script>')
    return pagina


def fondo(w, h):
    """El fondo de la foto: la luz cálida de la pantalla principal, que se apaga hacia los bordes."""
    chico = Image.new('RGB', (w // 8, h // 8), '#1c0a05')
    ImageDraw.Draw(chico).ellipse([-w // 40, h // 8 * .12, w // 8 + w // 40, h // 8 * .92], fill='#6a3218')
    return chico.filter(ImageFilter.GaussianBlur(w // 60)).resize((w, h), Image.BICUBIC)


def main():
    anchos = {'pc': int(sys.argv[2]), 'celular': int(sys.argv[3])}
    pagina = armar(); donde = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for vista, (w0, h0, camara) in VISTAS.items():
            w = anchos[vista]; h = round(w * h0 / w0)
            g = b.new_page(viewport={'width': 400, 'height': 300}, reduced_motion='reduce'); g.on('pageerror', lambda e: print('error', e))
            g.goto(pagina.as_uri()); r = g.evaluate('async (o) => { await lista; return sacarFoto(o) }', dict(ancho=w, alto=h, **camara)); g.close()
            cuarto = Image.open(io.BytesIO(base64.b64decode(r['foto'].split(',')[1]))); foto = fondo(w, h); foto.paste(cuarto, (0, 0), cuarto)
            (AQUI.parent / 'imagenes').mkdir(exist_ok=True); foto.save(AQUI.parent / f'imagenes/cuarto-{vista}.webp', quality=88, method=5); donde[vista] = r['donde']
    (AQUI.parent / 'medidas.js').write_text('// Dónde cae cada objeto en las fotos, de 0 a 1: izquierda, arriba, derecha y abajo. Lo escribe taller/foto.py.\nexport const OBJETOS = ' + json.dumps(donde, indent=2, ensure_ascii=False) + ';\n')


main()
