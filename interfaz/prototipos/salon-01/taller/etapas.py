"""Las etapas de muestra: el mismo club a los pocos meses, a mitad de camino y casi completo. Solo dicen qué piezas se ven.

En el juego esto lo arma la pantalla con lo que trae el motor: las mesas, las mejoras y sus obras, la condición y los socios.
"""
ZONAS = ('vestuario', 'video', 'cantina', 'visitantes', 'kine', 'gimnasio', 'lanzabolas')


def _etapa(mesas, listas=(), obra=None, piso=True, estacionamiento=False, gente=(), letreros=()):
    """`mesas`: cómo es cada una, en el orden en que se van sumando. `obra`: la zona en construcción ('piso' es piso y luces).
    `piso`: si piso y luces ya está hecho. `letreros`: (pieza sobre la que va, texto)."""
    piezas = ['base-nueva' if piso else 'base-vieja', 'calle-asfalto' if estacionamiento else 'calle-tierra', 'perro']
    if not piso: piezas += ['afiches', 'bombita', 'gotera', 'secretaria', 'banco']
    piezas += [f'mesa-{k}-{como}' for k, como in enumerate(mesas)]
    ocupadas = set(listas) | ({obra} if obra else set()) | ({'visitantes', 'kine'} if obra == 'piso' else set())
    piezas += list(listas) + ([f'obra-{obra}'] if obra else []) + [f'vacio-{z}' for z in ZONAS if z not in ocupadas]
    return dict(piezas=piezas + list(gente), letreros=list(letreros), viejo=not piso)


ETAPAS = {
    'unos-meses': _etapa(
        ['gastada'] * 4 + ['comun'] * 2, listas=['vestuario'], obra='piso', piso=False,
        gente=['gente-mesa-0', 'gente-mesa-4', 'clase-3', 'gente-secretaria', 'gente-banco', 'gente-obra-piso'],
        letreros=[('obra-piso', 'Piso y luces · faltan 2 semanas')]),
    'a-mitad': _etapa(
        ['gastada'] * 2 + ['comun'] * 6 + ['torneo'] * 2, listas=['vestuario', 'cantina'], obra='gimnasio', estacionamiento=True,
        gente=['gente-mesa-0', 'gente-mesa-3', 'gente-mesa-6', 'gente-mesa-9', 'clase-5', 'gente-cantina', 'gente-vestuario', 'gente-obra-gimnasio', 'gente-entrada'],
        letreros=[('obra-gimnasio', 'En obra · faltan 4 semanas'), ('vestuario', 'Hay que renovar')]),
    'casi-completo': _etapa(
        ['comun'] * 8 + ['torneo'] * 4 + ['comun'] * 2, listas=['vestuario', 'cantina', 'gimnasio', 'lanzabolas', 'video'], estacionamiento=True,
        gente=[f'gente-mesa-{k}' for k in (0, 3, 5, 6, 9, 12, 13)] + ['clase-10', 'clase-2', 'gente-cantina', 'gente-vestuario', 'gente-video', 'gente-gimnasio', 'gente-lanzabolas', 'gente-entrada']),
}
