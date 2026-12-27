// Lo escribe preparar/preparar.py: cada opción, su archivo y dónde está cada pedazo adentro ([desde, dura], en segundos).
export const GRUPOS = {
 "pelota": {
  "titulo": "La pelota",
  "opciones": [
   {
    "clave": "limpia",
    "nombre": "Limpia",
    "dice": "Bien de cerca, sin nada alrededor.",
    "archivo": "pelota-limpia.mp3",
    "pedazos": {
     "mesa": [
      [
       0.06,
       0.15
      ],
      [
       0.27,
       0.15
      ],
      [
       0.48,
       0.15
      ],
      [
       0.69,
       0.15
      ],
      [
       0.9,
       0.15
      ],
      [
       1.11,
       0.15
      ]
     ],
     "paleta": [
      [
       1.32,
       0.15
      ],
      [
       1.53,
       0.15
      ],
      [
       1.74,
       0.15
      ],
      [
       1.95,
       0.15
      ],
      [
       2.16,
       0.15
      ],
      [
       2.37,
       0.15
      ]
     ]
    }
   },
   {
    "clave": "seca",
    "nombre": "Seca y oscura",
    "dice": "Más grave, en un cuarto chico.",
    "archivo": "pelota-seca.mp3",
    "pedazos": {
     "mesa": [
      [
       0.06,
       0.15
      ],
      [
       0.27,
       0.15
      ],
      [
       0.48,
       0.15
      ],
      [
       0.69,
       0.15
      ],
      [
       0.9,
       0.15
      ],
      [
       1.11,
       0.15
      ]
     ],
     "paleta": [
      [
       1.32,
       0.15
      ]
     ]
    }
   },
   {
    "clave": "hueca",
    "nombre": "Hueca",
    "dice": "Se oye más la mesa que la paleta.",
    "archivo": "pelota-hueca.mp3",
    "pedazos": {
     "mesa": [
      [
       0.06,
       0.15
      ],
      [
       0.27,
       0.15
      ],
      [
       0.48,
       0.15
      ],
      [
       0.69,
       0.15
      ],
      [
       0.9,
       0.15
      ],
      [
       1.11,
       0.15
      ]
     ],
     "paleta": [
      [
       1.32,
       0.15
      ],
      [
       1.53,
       0.15
      ],
      [
       1.74,
       0.15
      ],
      [
       1.95,
       0.15
      ],
      [
       2.16,
       0.15
      ],
      [
       2.37,
       0.15
      ]
     ]
    }
   }
  ]
 },
 "lapiz": {
  "titulo": "El lápiz",
  "opciones": [
   {
    "clave": "suave",
    "nombre": "Suave",
    "dice": "Líneas largas, tranquilo.",
    "archivo": "lapiz-suave.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.35
      ],
      [
       1.47,
       1.22
      ],
      [
       2.75,
       1.56
      ],
      [
       4.37,
       1.7
      ],
      [
       6.13,
       1.25
      ]
     ]
    }
   }
  ]
 },
 "fondo": {
  "titulo": "La gente, de fondo",
  "opciones": [
   {
    "clave": "club",
    "nombre": "Club con chicos",
    "dice": "Un gimnasio con chicos entrenando.",
    "archivo": "fondo-club.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       14.0
      ]
     ]
    }
   }
  ]
 },
 "gano": {
  "titulo": "Cuando ganás el punto",
  "opciones": [
   {
    "clave": "chicos",
    "nombre": "Los chicos festejan",
    "dice": "Un grito corto de todos.",
    "archivo": "gano-chicos.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       2.6
      ]
     ]
    }
   },
   {
    "clave": "palmas",
    "nombre": "Unas palmas",
    "dice": "Tres o cuatro personas, grabadas en la calle Florida.",
    "archivo": "gano-palmas.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       2.7
      ]
     ]
    }
   },
   {
    "clave": "companeros",
    "nombre": "Los compañeros",
    "dice": "Un grupo que aplaude y festeja.",
    "archivo": "gano-companeros.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       3.0
      ]
     ]
    }
   }
  ]
 },
 "pierdo": {
  "titulo": "Cuando lo perdés",
  "opciones": [
   {
    "clave": "chicos",
    "nombre": "Los chicos se lamentan",
    "dice": "Un grupo chico que venía alentando.",
    "archivo": "pierdo-chicos.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.8
      ]
     ]
    }
   },
   {
    "clave": "corto",
    "nombre": "\"Ohh\" corto",
    "dice": "Un grupo de grandes.",
    "archivo": "pierdo-corto.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.4
      ]
     ]
    }
   },
   {
    "clave": "protesta",
    "nombre": "Protesta",
    "dice": "No les gustó.",
    "archivo": "pierdo-protesta.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.6
      ]
     ]
    }
   }
  ]
 },
 "corazon": {
  "titulo": "El corazón",
  "opciones": [
   {
    "clave": "sordo",
    "nombre": "Sordo",
    "dice": "Apagado, como de adentro.",
    "archivo": "corazon-sordo.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.66
      ]
     ]
    }
   }
  ]
 },
 "hoja": {
  "titulo": "Dar vuelta la hoja",
  "opciones": [
   {
    "clave": "lenta",
    "nombre": "Libro, más lenta",
    "dice": "Suave.",
    "archivo": "hoja-lenta.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.85
      ]
     ]
    }
   }
  ]
 },
 "papel": {
  "titulo": "El papel del minuto",
  "opciones": [
   {
    "clave": "nota",
    "nombre": "Abrir una nota",
    "dice": "Un papel que se desdobla.",
    "archivo": "papel-nota.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.75
      ]
     ]
    }
   }
  ]
 }
};
