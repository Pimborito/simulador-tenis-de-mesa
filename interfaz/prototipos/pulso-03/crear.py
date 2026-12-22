from pathlib import Path
import base64

base = Path(__file__).resolve().parent
def data(path):
    return base64.b64encode((base / "assets" / path).read_bytes()).decode()
h = (base / "plantilla.html").read_text().replace("__IMG__", data("gestos.webp")).replace("__N__", data("nunito.woff")).replace("__B__", data("barlow-condensed.woff"))
(base / "Pulso-03.html").write_text(h)
