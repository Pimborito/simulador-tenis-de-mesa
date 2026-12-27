// Lo escribe preparar/preparar.py: cada opción, su archivo y dónde está cada pedazo adentro ([desde, dura], en segundos).
export const GRUPOS = {
 "pelota": {
  "titulo": "La pelota",
  "opciones": [
   {
    "clave": "seca",
    "nombre": "Seca y cerca",
    "dice": "Un sótano alfombrado, sin eco.",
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
    "clave": "cuarto",
    "nombre": "Fuerte, con cuarto",
    "dice": "Más cuerpo y algo de eco propio.",
    "archivo": "pelota-cuarto.mp3",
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
       0.1422
      ],
      [
       0.6822,
       0.15
      ],
      [
       0.8922,
       0.15
      ],
      [
       1.1022,
       0.15
      ]
     ],
     "paleta": [
      [
       1.3122,
       0.15
      ],
      [
       1.5222,
       0.15
      ],
      [
       1.7322,
       0.15
      ],
      [
       1.9422,
       0.15
      ],
      [
       2.1522,
       0.15
      ],
      [
       2.3622,
       0.15
      ]
     ]
    }
   },
   {
    "clave": "galpon",
    "nombre": "Galpón",
    "dice": "Un partido en un garaje, con eco.",
    "archivo": "pelota-galpon.mp3",
    "pedazos": {
     "mesa": [
      [
       0.06,
       0.2744
      ],
      [
       0.3944,
       0.2968
      ],
      [
       0.7511,
       0.1546
      ],
      [
       0.9658,
       0.3093
      ],
      [
       1.335,
       0.1895
      ],
      [
       1.5845,
       0.3167
      ]
     ],
     "paleta": [
      [
       1.9613,
       0.34
      ],
      [
       2.3613,
       0.34
      ],
      [
       2.7613,
       0.34
      ],
      [
       3.1613,
       0.34
      ],
      [
       3.5613,
       0.34
      ],
      [
       3.9613,
       0.34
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
   },
   {
    "clave": "rapido",
    "nombre": "Rápido",
    "dice": "Rayas cortas, de apuro.",
    "archivo": "lapiz-rapido.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.44
      ],
      [
       0.56,
       0.57
      ],
      [
       1.19,
       0.4
      ],
      [
       1.65,
       0.57
      ],
      [
       2.28,
       0.53
      ]
     ]
    }
   },
   {
    "clave": "fuerte",
    "nombre": "Apretado",
    "dice": "Marca fuerte el papel.",
    "archivo": "lapiz-fuerte.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.09
      ],
      [
       1.21,
       0.97
      ],
      [
       2.24,
       1.3
      ],
      [
       3.6,
       1.8
      ],
      [
       5.46,
       1.8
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
    "clave": "salon",
    "nombre": "Salón grande",
    "dice": "Mucha gente hablando lejos.",
    "archivo": "fondo-salon.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       14.0
      ]
     ]
    }
   },
   {
    "clave": "pocos",
    "nombre": "Pocos y cerca",
    "dice": "Un grupo chico al lado de la mesa.",
    "archivo": "fondo-pocos.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       14.0
      ]
     ]
    }
   },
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
    "clave": "treinta",
    "nombre": "Unas treinta personas",
    "dice": "Aplauso corto.",
    "archivo": "gano-treinta.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       3.4
      ]
     ]
    }
   },
   {
    "clave": "gritos",
    "nombre": "Con gritos",
    "dice": "Aplauso y festejo.",
    "archivo": "gano-gritos.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       4.2
      ]
     ]
    }
   },
   {
    "clave": "parejo",
    "nombre": "Aplauso parejo",
    "dice": "Más formal.",
    "archivo": "gano-parejo.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       3.8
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
    "clave": "lamento",
    "nombre": "Lamento",
    "dice": "La gente se lamenta.",
    "archivo": "pierdo-lamento.mp3",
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
    "clave": "suspiro",
    "nombre": "Suspiro",
    "dice": "Más corto y cerca.",
    "archivo": "pierdo-suspiro.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.5
      ]
     ]
    }
   },
   {
    "clave": "sorpresa",
    "nombre": "Sorpresa",
    "dice": "Un \"uh\" y murmullo.",
    "archivo": "pierdo-sorpresa.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       2.4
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
    "clave": "real",
    "nombre": "De verdad",
    "dice": "Un corazón grabado.",
    "archivo": "corazon-real.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.52
      ]
     ]
    }
   },
   {
    "clave": "hondo",
    "nombre": "Hondo",
    "dice": "Grave, de película.",
    "archivo": "corazon-hondo.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.62
      ]
     ]
    }
   },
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
    "clave": "libro",
    "nombre": "Libro",
    "dice": "Rápida y limpia.",
    "archivo": "hoja-libro.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.85
      ]
     ]
    }
   },
   {
    "clave": "lenta",
    "nombre": "Libro, más lenta",
    "dice": "La misma, más suave.",
    "archivo": "hoja-lenta.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.85
      ]
     ]
    }
   },
   {
    "clave": "aspera",
    "nombre": "Áspera",
    "dice": "Se escucha el papel.",
    "archivo": "hoja-aspera.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       1.5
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
   },
   {
    "clave": "corta",
    "nombre": "Hoja suelta",
    "dice": "Más corto.",
    "archivo": "papel-corta.mp3",
    "pedazos": {
     "todo": [
      [
       0.06,
       0.95
      ]
     ]
    }
   }
  ]
 }
};
