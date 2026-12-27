"""De qué grabación sale cada opción y qué pedazos se usan. Todas son de freesound.org con licencia CC0 (de uso libre, sin condiciones). `id/usuario` es la dirección de la grabación."""

# Cada opción: nombre, qué es, de dónde sale (número de freesound, número de usuario, autor) y los pedazos [desde, dura] en segundos. En la pelota se buscan solos (pares.py).
GRUPOS = {
    'pelota': {'titulo': 'La pelota', 'opciones': [
        {'clave': 'seca', 'nombre': 'Seca y cerca', 'dice': 'Un sótano alfombrado, sin eco.', 'de': (265041, 4838185, 'fattirewhitey'), 'pares': {'piso': -34}},
        {'clave': 'cuarto', 'nombre': 'Fuerte, con cuarto', 'dice': 'Más cuerpo y algo de eco propio.', 'de': (610681, 12800136, 'Chilsville'), 'pares': {'piso': -34}},
        {'clave': 'galpon', 'nombre': 'Galpón', 'dice': 'Un partido en un garaje, con eco.', 'de': (594450, 12596088, 'GH0STY_XD'), 'pares': {'piso': -40, 'umbral': 30}, 'cola': 0.34},
    ]},
    'lapiz': {'titulo': 'El lápiz', 'opciones': [
        {'clave': 'suave', 'nombre': 'Suave', 'dice': 'Líneas largas, tranquilo.', 'de': (650994, 1920058, 'GeorgeHopkins'), 'pedazos': [[0.13, 1.35], [3.03, 1.22], [14.07, 1.56], [18.98, 1.7], [27.27, 1.25]]},
        {'clave': 'rapido', 'nombre': 'Rápido', 'dice': 'Rayas cortas, de apuro.', 'de': (46624, 326544, '123jorre456'), 'pedazos': [[0.46, 0.44], [2.4, 0.57], [12.58, 0.4], [13.65, 0.57], [15.16, 0.53]]},
        {'clave': 'fuerte', 'nombre': 'Apretado', 'dice': 'Marca fuerte el papel.', 'de': (802603, 3501916, 'JelloApocalypse'), 'pedazos': [[3.23, 1.09], [6.88, 0.97], [12.37, 1.3], [17.2, 1.8], [21.8, 1.8]]},
    ]},
    'fondo': {'titulo': 'La gente, de fondo', 'opciones': [
        {'clave': 'salon', 'nombre': 'Salón grande', 'dice': 'Mucha gente hablando lejos.', 'de': (506454, 2247456, 'Kinoton'), 'vuelta': [4, 14]},
        {'clave': 'pocos', 'nombre': 'Pocos y cerca', 'dice': 'Un grupo chico al lado de la mesa.', 'de': (653920, 9616576, 'IENBA'), 'vuelta': [3, 14]},
        {'clave': 'club', 'nombre': 'Club con chicos', 'dice': 'Un gimnasio con chicos entrenando.', 'de': (449054, 2061858, 'Garuda1982'), 'vuelta': [37, 14]},
    ]},
    'gano': {'titulo': 'Cuando ganás el punto', 'opciones': [
        {'clave': 'treinta', 'nombre': 'Unas treinta personas', 'dice': 'Aplauso corto.', 'de': (462362, 9159316, 'Breviceps'), 'pedazos': [[0.3, 3.4]]},
        {'clave': 'gritos', 'nombre': 'Con gritos', 'dice': 'Aplauso y festejo.', 'de': (858309, 770193, 'miuziqa'), 'pedazos': [[0.05, 4.2]]},
        {'clave': 'parejo', 'nombre': 'Aplauso parejo', 'dice': 'Más formal.', 'de': (481646, 485650, 'bowlingballout'), 'pedazos': [[0.3, 3.8]]},
    ]},
    'pierdo': {'titulo': 'Cuando lo perdés', 'opciones': [
        {'clave': 'lamento', 'nombre': 'Lamento', 'dice': 'La gente se lamenta.', 'de': (764324, 11744683, 'ShangusBurger'), 'pedazos': [[0.9, 1.8]]},
        {'clave': 'suspiro', 'nombre': 'Suspiro', 'dice': 'Más corto y cerca.', 'de': (870634, 18412227, 'CHallSmith'), 'pedazos': [[0.3, 1.5]]},
        {'clave': 'sorpresa', 'nombre': 'Sorpresa', 'dice': 'Un "uh" y murmullo.', 'de': (480773, 2524442, 'craigsmith'), 'pedazos': [[5.55, 2.4]]},
    ]},
    'corazon': {'titulo': 'El corazón', 'opciones': [
        {'clave': 'real', 'nombre': 'De verdad', 'dice': 'Un corazón grabado.', 'de': (675720, 2524442, 'craigsmith'), 'pedazos': [[0.5, 0.52]]},
        {'clave': 'hondo', 'nombre': 'Hondo', 'dice': 'Grave, de película.', 'de': (688735, 10403690, 'Cloud-10'), 'pedazos': [[0.0, 0.62]]},
        {'clave': 'sordo', 'nombre': 'Sordo', 'dice': 'Apagado, como de adentro.', 'de': (332821, 5859881, 'loudernoises'), 'pedazos': [[0.0, 0.66]]},
    ]},
    'hoja': {'titulo': 'Dar vuelta la hoja', 'opciones': [
        {'clave': 'libro', 'nombre': 'Libro', 'dice': 'Rápida y limpia.', 'de': (119126, 1990695, 'esperri'), 'pedazos': [[0.1, 0.85]]},
        {'clave': 'lenta', 'nombre': 'Libro, más lenta', 'dice': 'La misma, más suave.', 'de': (119127, 1990695, 'esperri'), 'pedazos': [[0.1, 0.85]]},
        {'clave': 'aspera', 'nombre': 'Áspera', 'dice': 'Se escucha el papel.', 'de': (397552, 6142149, 'LilMati'), 'pedazos': [[0.0, 1.5]]},
    ]},
    'papel': {'titulo': 'El papel del minuto', 'opciones': [
        {'clave': 'nota', 'nombre': 'Abrir una nota', 'dice': 'Un papel que se desdobla.', 'de': (711853, 365075, 'dalexgray'), 'pedazos': [[0.25, 1.75]]},
        {'clave': 'corta', 'nombre': 'Hoja suelta', 'dice': 'Más corto.', 'de': (397550, 6142149, 'LilMati'), 'pedazos': [[0.0, 0.95]]},
    ]},
}
