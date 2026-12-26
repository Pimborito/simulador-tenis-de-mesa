"""Pasa a textura las camisetas aprobadas de Deportivo Berazategui y de Remanso, con sus escudos, y el banderín del club.

Los dibujos son los de `placard-01/taller` y `comun/escudos.js`: acá solo se recortan a la medida de la miniatura.
"""

import importlib.util, os, subprocess, sys
import cairosvg, io
from PIL import Image
from rutas import JUEGO, SITIO, TRABAJO

PLACARD = JUEGO / "interfaz/prototipos/placard-01/taller"
ESCUDOS = JUEGO / "interfaz/prototipos/comun/escudos.js"
guion = f"import {{ESCUDOS}} from '{ESCUDOS}';import fs from 'fs';for(const k of ['tmr','gtm'])fs.writeFileSync(`s-${{k}}.svg`,ESCUDOS[k].replace('<svg ','<svg xmlns=\"http://www.w3.org/2000/svg\" '));"
os.chdir(TRABAJO)
subprocess.run(["node", "--input-type=module", "-e", guion], check=True)


def modulo(n):
    e = importlib.util.spec_from_file_location(f"placard_{n}", PLACARD / f"{n}.py")
    m = importlib.util.module_from_spec(e)
    e.loader.exec_module(m)
    return m


sys.path.insert(1, str(PLACARD))
T = modulo("telas")
C = modulo("clubes")


def recorte(im, nombre):
    """El cuerpo de la camiseta: medio ancho 0,235 y del cuello al ruedo."""
    K = T.K
    x0, x1 = int((-0.235 - T.X0) * K), int((0.235 - T.X0) * K)
    im.crop((x0, 0, x1, im.height)).resize((620, 1080), Image.LANCZOS).save(SITIO / f"datos/{nombre}.webp", quality=88)


# el escudo va aparte: la miniatura es más ancha que una persona y se estiraría
os.replace("s-tmr.svg", "tmr.svg")
open("s-tmr.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"></svg>')
recorte(T.berazategui(True), "berazategui-frente")
recorte(T.berazategui(False), "berazategui-espalda")
C.CLUBES["gtm"]["sin_escudo"] = True
C.estampar("gtm")
os.replace("s-gtm.svg", "gtm.svg")
for lado in ("frente", "espalda"):
    recorte(Image.open(f"t-gtm-{lado}.png"), f"remanso-{lado}")
for k in ("tmr", "gtm"):
    Image.open(io.BytesIO(cairosvg.svg2png(url=f"{k}.svg", output_width=420))).save(SITIO / f"datos/escudo-{k}.webp", quality=90)
