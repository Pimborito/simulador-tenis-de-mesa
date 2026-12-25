"""Carpetas del laboratorio."""

from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PROCESO = RAIZ / "proceso"
DATOS = RAIZ / "datos"  # lo medido en los videos: es la entrada del proceso
SITIO = RAIZ / "sitio"  # la página
TRABAJO = RAIZ / "trabajo"  # lo que el proceso va generando y lo que se baja aparte: no se sube
TRABAJO.mkdir(exist_ok=True)
