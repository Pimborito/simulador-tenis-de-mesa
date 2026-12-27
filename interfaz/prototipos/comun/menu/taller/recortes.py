"""Las figuritas del menú: los mismos objetos de la habitación, recortados de su foto, y el celular de su pantalla.
Uso, con un servidor en la raíz del repo (python3 -m http.server 8766): python3 recortes.py"""
import io, json, re, subprocess
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent; PROTOTIPOS = AQUI.parents[2]; SALIDA = AQUI.parent / 'imagenes'; LADO = 176

def guardar(nombre, imagen):
    imagen.thumbnail((LADO, LADO), Image.LANCZOS); imagen.save(SALIDA / f'{nombre}.webp', quality=88, method=6); print(nombre, imagen.size)

medidas = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { MEDIDAS } from './habitacion-01/medidas.js'; console.log(JSON.stringify(MEDIDAS.pc))"], cwd=PROTOTIPOS, capture_output=True, text=True, check=True).stdout)
cuarto = Image.open(PROTOTIPOS / 'habitacion-01/imagenes/pc/cuarto.webp').convert('RGBA')
for nombre in ('laptop', 'cuaderno', 'album', 'lata'):
    foto = cuarto.copy(); contorno = medidas['contornos'][nombre]
    if nombre == 'lata': # llena de rollos de billetes
        x, y = medidas['parches']['lata-3'][:2]; parche = Image.open(PROTOTIPOS / 'habitacion-01/imagenes/pc/lata-3.webp').convert('RGBA'); foto.alpha_composite(parche, (x, y)); contorno = contorno[3] if isinstance(contorno, list) else contorno['3']
    n = [float(v) * 4 for v in re.findall(r'-?\d+\.?\d*', contorno)]; mascara = Image.new('L', (cuarto.width * 4, cuarto.height * 4), 0)
    ImageDraw.Draw(mascara).polygon(list(zip(n[::2], n[1::2])), fill=255); mascara = mascara.resize(cuarto.size, Image.BOX); foto.putalpha(mascara); guardar(nombre, foto.crop(mascara.getbbox()))

with sync_playwright() as p:
    g = p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(viewport={'width': 393, 'height': 800}, reduced_motion='reduce')
    g.goto('http://localhost:8766/interfaz/prototipos/celular-01/'); g.wait_for_selector('#mesa > *', timeout=90000); g.wait_for_timeout(800)
    g.add_style_tag(content='html, body { background: none !important; } #cuarto, footer, .botones-prueba, .nota-prueba, #aviso { display: none !important; }')
    guardar('celular', Image.open(io.BytesIO(g.locator('#mesa > *').first.screenshot(omit_background=True))).convert('RGBA'))
