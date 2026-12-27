"""Saca lo que cambia con la edad y de entrenador. Los peinados, los anteojos y sus sombras son los de `piezas.py`: la página los achica y los corre con la cabeza (`cabeza` de lugares.json).
Uso: python3 edades.py <carpeta> [--rapida nombre,nombre…]. Lo que ya está hecho no se repite.

- cuerpo-<edad>-<cuerpo>, y con `-entrenador` después de la edad: de pantalón largo, con el silbato y la planilla.
- cabeza-<edad>-<sexo>-<cara>-sonriente; barba-<edad>-<cara>-<barba>.
- sombra-entrenador-<pelo largo>, y `-sin`: el cuerpo con y sin la sombra del pelo.
- adelante-<edad>[-entrenador]-<pelo>-<cuerpo>: de los pelos largos, qué parte queda por delante del cuerpo y la cabeza (blanco)."""
import json, sys
from pathlib import Path
from escena import *
from cabeza import BARBAS, CARAS
from cuerpo import CUERPOS
from pelos import LARGOS

DE_ENTRENADOR = dict(largo=True, manos='planilla'); GRANDES = ('joven', 'adulto', 'mayor')   # un chico no entrena a nadie ni tiene barba


def lista():
    """Cada pieza: cómo es la persona, qué se ve, qué la tapa y qué le hace sombra."""
    P = {}
    for e in EDADES:
        for rol in ('', '-entrenador'):
            if (e == 'joven' and not rol) or (e == 'chico' and rol): continue
            como = dict(edad=e, **(DE_ENTRENADOR if rol else {}))
            for c in CUERPOS: P[f'cuerpo-{e}{rol}-{c}'] = (dict(como, cuerpo=c, sexo='f'), 'cuerpo', '', 'cabeza')   # con el mentón más corto: lo que queda adentro de la cabeza sale negro
            for p in LARGOS:
                for c in CUERPOS: P[f'adelante-{e}{rol}-{p}-{c}'] = (dict(como, pelo=p, cuerpo=c), 'pelo', 'cuerpo cabeza', '')
        if e != 'joven': P |= {f'cabeza-{e}-{s}-{c}-sonriente': (dict(edad=e, sexo=s, cara=c, gesto='sonriente'), 'cabeza', '', 'cuerpo') for s in 'mf' for c in CARAS}
        if e in GRANDES: P |= {f'barba-{e}-{c}-{b}': (dict(edad=e, cara=c, gesto='sonriente', con_barba=b), 'barba', 'cabeza', 'cuerpo') for c in CARAS for b in BARBAS}
    # la sombra del pelo largo sobre el que tiene la planilla: sirve para todos los cuerpos y edades
    P['sombra-entrenador-sin'] = (dict(DE_ENTRENADOR), 'cuerpo', '', 'cabeza'); P |= {f'sombra-entrenador-{p}': (dict(DE_ENTRENADOR, pelo=p), 'cuerpo', '', 'cabeza pelo') for p in LARGOS}
    return P


def en_la_foto(q):
    """Dónde cae un punto, de 0 a 1000 de ancho."""
    m = ESCENA.camera.matrix_world.inverted() @ V(q); k = ALTO / UNIDADES; return m.x * k + ANCHO / 2, ALTO / 2 - m.y * k


def lugares(carpeta):
    """Cuánto se achica la cabeza de cada edad y cuánto se corre: x' = achica * x + corre."""
    sal = {}
    for e in EDADES: persona(edad=e); bpy.context.view_layer.update(); c = next(o for o in ESCENA.objects if o.name.startswith('Cabeza')); sal[e] = (EDADES[e]['cabeza'], *en_la_foto(c.matrix_world.translation))
    _, x0, y0 = sal['joven']; (carpeta / 'lugares.json').write_text(json.dumps({e: [k, round(x - k * x0, 3), round(y - k * y0, 3)] for e, (k, x, y) in sal.items() if e != 'joven'}))


if __name__ == '__main__':
    carpeta = Path(sys.argv[1]); carpeta.mkdir(parents=True, exist_ok=True); P = lista(); rapida = '--rapida' in sys.argv; antes = None
    nombres = sys.argv[sys.argv.index('--rapida') + 1].split(',') if rapida else P
    if not (carpeta / 'lugares.json').exists(): lugares(carpeta)
    for n in nombres:
        como, ver, tapan, sombra = P[n]; mascara, oscura = n.startswith('adelante'), n.startswith('sombra'); ultima = carpeta / (f'{n}.png' if mascara or oscura else f'{n}-clases.png')
        if ultima.exists(): continue
        if como != antes: partes = persona(**como); antes = como
        juntar = lambda cuales: [o for c in cuales.split() for o in partes[c]]
        if mascara: silueta(carpeta / n, juntar(ver), juntar(tapan))
        else: pieza(carpeta / n, juntar(ver), juntar(tapan), juntar(sombra), **(dict(muestras=8, escala=.4) if rapida else dict(clases=False, escala=.5, muestras=48) if oscura else {}))
        print('lista', n, flush=True)
