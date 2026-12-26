"""Carpetas de la prueba 2 y las del resto del laboratorio y del juego que se leen."""

import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITIO = RAIZ / "sitio"
TRABAJO = RAIZ / "trabajo"  # lo que el proceso va generando: no se sube
CAPTURA = RAIZ.parent / "trabajo"  # el lazo que hace ../../proceso/armado_1_lazo.py
JUEGO = RAIZ.parent.parent
FISICA = RAIZ.parent / "proceso" / "peloteo.mjs"  # el mismo peloteo de la prueba 1
TALLER = JUEGO / "interfaz/prototipos/crear-01/taller"  # el personaje aprobado: solo se lee
TRABAJO.mkdir(exist_ok=True)
(SITIO / "datos").mkdir(parents=True, exist_ok=True)
sys.dont_write_bytecode = True  # no deja archivos en las carpetas de la interfaz
sys.path.insert(1, str(TALLER))
