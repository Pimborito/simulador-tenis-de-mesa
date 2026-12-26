"""Boceto: la misma persona a distintas edades. Uso: python3 edades.py <carpeta> <escala> <muestras> [nombre…]"""
import sys
from pathlib import Path
from escena import *

LAURA = dict(sexo='f', cara='media', pelo='melena', gesto='sonriente'); NICO = dict(sexo='m', cara='media', pelo='costado', gesto='sonriente'); CLUB = dict(remera='7a1532', vivo='d9a441')
CASOS = dict(
    nico_chico=(dict(NICO, edad='chico'), 'castanio', 'tono2'), nico_joven=(NICO, 'castanio', 'tono2'), nico_adulto=(dict(NICO, edad='adulto', con_barba='corta'), 'castanio', 'tono2'), nico_mayor=(dict(NICO, edad='mayor', con_barba='completa'), 'canas', 'tono2'),
    bruno_adulto=(dict(sexo='m', cuerpo='robusto', cara='ancha', pelo='corto', gesto='sonriente', edad='adulto', con_barba='candado', largo=True), 'negro', 'tono5'), oscar_mayor=(dict(sexo='m', pelo='rapado', gesto='sonriente', edad='mayor', con_barba='bigote', largo=True), 'canas', 'tono3'), nora_mayor=(dict(sexo='f', pelo='rodete', gesto='sonriente', edad='mayor', largo=True), 'canas', 'tono1'), sofia_adulto=(dict(sexo='f', cuerpo='delgado', cara='fina', pelo='colaDeCaballo', gesto='sonriente', edad='adulto', largo=True), 'claro', 'tono3'),
    nico_libre=(dict(NICO, edad='adulto', con_barba='corta', largo=True, manos='libres'), 'castanio', 'tono2'), nico_silbato=(dict(NICO, edad='adulto', con_barba='corta', largo=True, manos='silbato'), 'castanio', 'tono2'), nico_planilla=(dict(NICO, edad='adulto', con_barba='corta', largo=True, manos='planilla'), 'castanio', 'tono2'),
    laura_chico=(dict(LAURA, edad='chico', pelo='trenzas'), 'negro', 'tono4'), laura_joven=(LAURA, 'negro', 'tono4'), laura_adulto=(dict(LAURA, edad='adulto'), 'negro', 'tono4'), laura_mayor=(dict(LAURA, edad='mayor', anteojos=True), 'canas', 'tono4'),
)
if __name__ == '__main__':
    from curvas import PIELES
    donde, escala, muestras = Path(sys.argv[1]), float(sys.argv[2]), int(sys.argv[3])
    for n in sys.argv[4:] or CASOS:
        como, cabello, piel = CASOS[n]; persona(**como); poner = lambda m, c: setattr(material(m).node_tree.nodes['Principled BSDF'].inputs['Base Color'], 'default_value', rgb(c) + (1,))
        for m, c in CLUB.items(): poner(m, c)
        c = PIELES[piel]; poner('piel', c); poner('oreja', '%02x%02x%02x' % tuple(int(int(c[j:j + 2], 16) * f) for j, f in ((0, .84), (2, .74), (4, .65)))); pelos.pintar_pelo(pelos.COLORES[cabello])
        ESCENA.render.use_border = False; foto(donde / f'{n}.png', muestras, escala)
