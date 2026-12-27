"""De qué grabación sale cada sonido y qué pedazos se usan. Todas son de freesound.org con licencia CC0 (de uso libre, sin condiciones)."""

# Un grupo con una sola opción está elegido; con más, falta que Román elija. Cada opción: nombre, qué es, de dónde sale (número de freesound, número de usuario, autor) y los pedazos [desde, dura] en segundos.
# La pelota sale de golpes sueltos: el pique en la mesa y la paleta, cada uno de su grabación, con los momentos en que suena.
PALETA = (414458, 1738686, 'giddster')
GRUPOS = {
    'pelota': {'titulo': 'La pelota', 'opciones': [
        {'clave': 'limpia', 'nombre': 'Limpia', 'dice': 'Bien de cerca, sin nada alrededor.', 'mesa': [(859918, 7414526, 'DigPro120'), [0.53, 1.158, 1.688, 2.137, 2.529, 3.178]], 'paleta': [PALETA, [1.662, 3.567, 4.006, 6.122, 8.114, 8.52]]},
        {'clave': 'seca', 'nombre': 'Seca y oscura', 'dice': 'Más grave, en un cuarto chico.', 'mesa': [(418555, 8333239, '14FPanskaBubik_Lukas'), [2.045, 2.361, 2.651, 2.921, 3.824, 4.011]], 'paleta': [(418556, 8333239, '14FPanskaBubik_Lukas'), [0.746]]},
        {'clave': 'hueca', 'nombre': 'Hueca', 'dice': 'Se oye más la mesa que la paleta.', 'mesa': [(628637, 9129912, 'el_boss'), [1.347, 1.618, 1.873, 2.11, 2.333, 2.541]], 'paleta': [PALETA, [1.207, 3.116, 4.422, 5.693, 6.919, 7.299]], 'fuerza': {'paleta': 0.7}},
    ]},
    'lapiz': {'titulo': 'El lápiz', 'opciones': [
        {'clave': 'suave', 'nombre': 'Suave', 'dice': 'Líneas largas, tranquilo.', 'de': (650994, 1920058, 'GeorgeHopkins'), 'pedazos': [[0.13, 1.35], [3.03, 1.22], [14.07, 1.56], [18.98, 1.7], [27.27, 1.25]]},
    ]},
    'fondo': {'titulo': 'La gente, de fondo', 'opciones': [
        {'clave': 'club', 'nombre': 'Club con chicos', 'dice': 'Un gimnasio con chicos entrenando.', 'de': (449054, 2061858, 'Garuda1982'), 'vuelta': [37, 14]},
    ]},
    'gano': {'titulo': 'Cuando ganás el punto', 'opciones': [
        {'clave': 'chicos', 'nombre': 'Los chicos festejan', 'dice': 'Un grito corto de todos.', 'de': (640855, 10196790, 'Moulaythami'), 'pedazos': [[0.7, 2.6]]},
        {'clave': 'palmas', 'nombre': 'Unas palmas', 'dice': 'Tres o cuatro personas, grabadas en la calle Florida.', 'de': (417554, 7399650, 'Wakerone'), 'pedazos': [[0.15, 2.7]]},
        {'clave': 'companeros', 'nombre': 'Los compañeros', 'dice': 'Un grupo que aplaude y festeja.', 'de': (488472, 9616576, 'IENBA'), 'pedazos': [[33.4, 3.0]]},
    ]},
    'pierdo': {'titulo': 'Cuando lo perdés', 'opciones': [
        {'clave': 'chicos', 'nombre': 'Los chicos se lamentan', 'dice': 'Un grupo chico que venía alentando.', 'de': (627218, 3784464, 'golovlev.sound'), 'pedazos': [[6.92, 1.8]]},
        {'clave': 'corto', 'nombre': '"Ohh" corto', 'dice': 'Un grupo de grandes.', 'de': (619007, 781461, 'mrrap4food'), 'pedazos': [[0.28, 1.4]]},
        {'clave': 'protesta', 'nombre': 'Protesta', 'dice': 'No les gustó.', 'de': (488472, 9616576, 'IENBA'), 'pedazos': [[6.55, 1.6]]},
    ]},
    'corazon': {'titulo': 'El corazón', 'opciones': [
        {'clave': 'sordo', 'nombre': 'Sordo', 'dice': 'Apagado, como de adentro.', 'de': (332821, 5859881, 'loudernoises'), 'pedazos': [[0.0, 0.66]]},
    ]},
    'hoja': {'titulo': 'Dar vuelta la hoja', 'opciones': [
        {'clave': 'lenta', 'nombre': 'Libro, más lenta', 'dice': 'Suave.', 'de': (119127, 1990695, 'esperri'), 'pedazos': [[0.1, 0.85]]},
    ]},
    'papel': {'titulo': 'El papel del minuto', 'opciones': [
        {'clave': 'nota', 'nombre': 'Abrir una nota', 'dice': 'Un papel que se desdobla.', 'de': (711853, 365075, 'dalexgray'), 'pedazos': [[0.25, 1.75]]},
    ]},
}
