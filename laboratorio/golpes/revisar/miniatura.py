"""Lee un golpe de la miniatura tal como lo usa la página, para poder medirlo. Lo comparten distancias.py y velocidad.py."""

import json, sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as Ro

LABORATORIO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(LABORATORIO / "miniatura/proceso"))
from medidas import ESCALA, HUESOS, NUMERO

HOJA, RADIO = 0.305, 0.222  # del puño al centro de la hoja y radio de la hoja, en unidades de la miniatura


class Golpe:
    """Los huesos y la pelota en metros, en ejes de mesa, y los toques en muestras."""

    def __init__(self, nombre, carpeta=LABORATORIO / "miniatura/sitio/datos"):
        d = json.load(open(Path(carpeta) / f"{nombre}.json"))
        b = open(Path(carpeta) / f"{nombre}.bin", "rb").read()
        self.nombre, self.K, self.FPS, n = nombre, d["K"], d["FPS"], d["K"] * d["huesos"]
        lo, hi = np.array(d["lo"]), np.array(d["hi"])
        self.P = np.frombuffer(b, np.uint16, n * 3).reshape(self.K, -1, 3) / 65535 * (hi - lo) + lo
        q = np.frombuffer(b, np.int16, n * 4, offset=-(-n * 6 // 4) * 4).reshape(-1, 4) / 32767
        self.R = Ro.from_quat(q).as_matrix().reshape(self.K, -1, 3, 3)
        self.toques = np.array(d["impactos"]) / d["total"] * self.K
        self.periodo = np.median(np.diff(self.toques)) if len(self.toques) > 1 else self.K  # un saque es un solo toque
        p = np.array(d["pelota"]["pts"])
        self.pelota = p[(np.arange(self.K) * len(p) / self.K).astype(int)]
        self.radio_pelota = d["radio"]
        self.corta = d.get("corta", False)  # un punto: el final no sigue con el principio
        en_el_aire = d["pelota"].get("en_el_aire", [0, 0])  # un saque: de cuándo a cuándo no la lleva en la palma
        k = np.arange(self.K) / self.K
        self.vuela = (k > en_el_aire[0]) & (k < en_el_aire[1]) if en_el_aire[1] else np.ones(self.K, bool)
        x = (np.arange(self.K)[:, None] - self.toques + self.K / 2) % self.K - self.K / 2
        self.fase = x[np.arange(self.K), abs(x).argmin(1)] / self.periodo  # 0 en el toque

    def en(self, hueso, x=0, y=0, z=0):
        """Un punto pegado a un hueso, en unidades de la miniatura."""
        i = NUMERO[hueso]
        return self.P[:, i] + self.R[:, i] @ np.array([x, y, z], float) * ESCALA

    def hoja(self):
        """Puntos del borde de la hoja y su centro."""
        g = np.arange(0, 2 * np.pi, 0.4)
        return [self.en("manoD", RADIO * np.sin(a), 0, HOJA + RADIO * np.cos(a)) for a in g] + [self.en("manoD", 0, 0, HOJA)]
