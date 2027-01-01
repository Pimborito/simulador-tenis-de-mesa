"""Las figuritas del menú: los mismos objetos de la habitación y de la oficina, recortados de sus fotos, y el celular de su pantalla.
Uso, con un servidor en la raíz del repo (python3 -m http.server 8766): python3 recortes.py"""
import io, json, re, subprocess
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent; PROTOTIPOS = AQUI.parents[2]; SALIDA = AQUI.parent / 'imagenes'; LADO = 176

def guardar(nombre, imagen):
    imagen.thumbnail((LADO, LADO), Image.LANCZOS); imagen.save(SALIDA / f'{nombre}.webp', quality=88, method=6); print(nombre, imagen.size)

def medidas_de(carpeta):
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ MEDIDAS }} from './{carpeta}/medidas.js'; console.log(JSON.stringify(MEDIDAS.pc))"], cwd=PROTOTIPOS, capture_output=True, text=True, check=True).stdout)

def recortar(nombre, foto, contorno):
    n = [float(v) * 4 for v in re.findall(r'-?\d+\.?\d*', contorno)]; mascara = Image.new('L', (foto.width * 4, foto.height * 4), 0)
    ImageDraw.Draw(mascara).polygon(list(zip(n[::2], n[1::2])), fill=255); mascara = mascara.resize(foto.size, Image.BOX); foto = foto.copy(); foto.putalpha(mascara); guardar(nombre, foto.crop(mascara.getbbox()))

def abrir(ruta):
    return Image.open(PROTOTIPOS / ruta).convert('RGBA')

habitacion = medidas_de('habitacion-01'); cuarto = abrir('habitacion-01/imagenes/pc/cuarto.webp')
for nombre in ('laptop', 'cuaderno', 'album', 'retrato'):
    recortar(nombre, cuarto, habitacion['contornos'][nombre])
x, y = habitacion['parches']['lata-3'][:2]; llena = cuarto.copy(); llena.alpha_composite(abrir('habitacion-01/imagenes/pc/lata-3.webp'), (x, y)) # llena de rollos de billetes
contorno = habitacion['contornos']['lata']; recortar('lata', llena, contorno[3] if isinstance(contorno, list) else contorno['3'])
oficina = medidas_de('oficina-01'); cuarto = abrir('oficina-01/imagenes/pc/cuarto.webp')
for nombre in ('pizarra', 'tablilla'):
    recortar(nombre, cuarto, oficina['contornos'][nombre])

with sync_playwright() as p:
    g = p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(viewport={'width': 393, 'height': 800}, reduced_motion='reduce')
    g.goto('http://localhost:8766/interfaz/prototipos/celular-01/'); g.wait_for_selector('#mesa > *', timeout=90000); g.wait_for_timeout(800)
    g.add_style_tag(content='html, body { background: none !important; } #cuarto, footer, .botones-prueba, .nota-prueba, #aviso { display: none !important; }')
    guardar('celular', Image.open(io.BytesIO(g.locator('#mesa > *').first.screenshot(omit_background=True))).convert('RGBA'))
