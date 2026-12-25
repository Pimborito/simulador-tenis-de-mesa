// Los límites de atributos que se le informan al usuario (v0.76): cuándo un atributo ya no sube con el entrenamiento y por qué.
// Solo etiquetas: el techo de cada atributo (`jugador.techos`) sigue oculto.

export const LIMITES = {
  margenDelLimite: 0.0005, // a menos de esto del techo alcanzable, el atributo está en su límite
  gananciaMinima: 0.0005, // una sesión típica que suba menos que esto se ve como 0,000 (la API redondea a 3 decimales)
  estados: ['conMargen', 'gananciaMinima', 'limiteTemporal', 'limiteDefinitivo'],
  textos: {
    conMargen: 'Todavía puede subir',
    gananciaMinima: 'Casi sin margen: sube muy poco',
    limiteTemporal: 'En su límite de hoy: sube de nuevo cuando madure',
    limiteDefinitivo: 'En su límite con el entrenamiento de hoy',
  },
};
