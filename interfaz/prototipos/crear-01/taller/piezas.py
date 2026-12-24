"""Saca las piezas con que la página arma a la persona. Uso: python3 piezas.py <carpeta> [turno de cuántos] [--rapida nombre,nombre…]. Lo que ya está hecho no se repite.

- cuerpo-<cuerpo>, cabeza-<sexo>-<cara>-<gesto>, anteojos.
- pelo-<pelo>-atras: entero, va detrás de todo. pelo-<pelo>-adelante: solo lo que queda por delante, va arriba. Los largos llevan uno por cuerpo (pelo-<pelo>-adelante-<cuerpo>).
- sombra-…: la cabeza y el cuerpo con y sin la sombra de cada pelo; `a_la_pagina.py` guarda la diferencia."""
import sys
from pathlib import Path
from escena import *
from cabeza import CARAS, GESTOS
from cuerpo import CUERPOS
from pelos import LARGOS, PELOS


def lista():
    P = {f'cuerpo-{c}': (dict(cuerpo=c), 'cuerpo', '', 'cabeza', {}) for c in CUERPOS}
    P |= {f'cabeza-{s}-{c}-{g}': (dict(sexo=s, cara=c, gesto=g), 'cabeza', '', 'cuerpo', {}) for s in 'mf' for c in CARAS for g in GESTOS}
    P['anteojos'] = (dict(anteojos=True), 'anteojos', 'cabeza', 'cuerpo', dict(clases=False))
    sombra = dict(clases=False, escala=.5, muestras=48)
    P['sombra-cabeza-sin'] = ({}, 'cabeza', '', 'cuerpo', sombra); P |= {f'sombra-cuerpo-sin-{c}': (dict(cuerpo=c), 'cuerpo', '', 'cabeza', sombra) for c in CUERPOS}
    for p in PELOS:
        P[f'pelo-{p}-atras'] = (dict(pelo=p), 'pelo', '', 'cuerpo cabeza', {}); P[f'sombra-cabeza-{p}'] = (dict(pelo=p), 'cabeza', '', 'cuerpo pelo', sombra)
        for c in CUERPOS if p in LARGOS else ['normal']:
            fin = f'-{c}' if p in LARGOS else ''; P[f'pelo-{p}-adelante{fin}'] = (dict(pelo=p, cuerpo=c), 'pelo', 'cuerpo cabeza', '', {}); P[f'sombra-cuerpo-{p}{fin}'] = (dict(pelo=p, cuerpo=c), 'cuerpo', '', 'cabeza pelo', sombra)
    return P


if __name__ == '__main__':
    carpeta = Path(sys.argv[1]); carpeta.mkdir(parents=True, exist_ok=True); P = lista(); rapida = '--rapida' in sys.argv; antes = None
    nombres = sys.argv[sys.argv.index('--rapida') + 1].split(',') if rapida else sorted(P, key=lambda n: str(P[n][0]))
    if not rapida and len(sys.argv) > 3: nombres = nombres[int(sys.argv[2])::int(sys.argv[3])]
    for n in nombres:
        como, ver, tapan, sombra, ajustes = P[n]; ruta = carpeta / n; ultima = carpeta / (f'{n}-clases.png' if ajustes.get('clases', True) else f'{n}.png')
        if ultima.exists(): continue
        if como != antes: partes = persona(**como); antes = como
        juntar = lambda cuales: [o for c in cuales.split() for o in partes[c]]
        pieza(ruta, juntar(ver), juntar(tapan), juntar(sombra), **{**ajustes, **(dict(muestras=8, escala=.4) if rapida else {})}); print('lista', n, flush=True)
