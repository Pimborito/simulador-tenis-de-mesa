// Cómo es el personaje del usuario (v0.111.0) y cada profe (v0.144.0); lo usa engine/carrera/aspecto.js. Solo se dibuja: no cambia nada del juego. Las claves son las que dibuja la interfaz
// (`interfaz/prototipos/crear-01/`). `alAzar` es el peso con que sale lo que no se elige (1 si falta), por sexo cuando es distinto; con 0 solo se puede elegir.

export const ASPECTO = {
  cuerpo: {
    texto: 'Cuerpo',
    opciones: { delgado: { nombre: 'Delgado' }, normal: { nombre: 'Normal' }, atletico: { nombre: 'Atlético' }, robusto: { nombre: 'Robusto' } },
  },
  cara: { texto: 'Cara', opciones: { fina: { nombre: 'Fina' }, media: { nombre: 'Media' }, ancha: { nombre: 'Ancha' } } },
  piel: {
    texto: 'Piel',
    opciones: { tono1: { nombre: 'Tono 1' }, tono2: { nombre: 'Tono 2' }, tono3: { nombre: 'Tono 3' }, tono4: { nombre: 'Tono 4' }, tono5: { nombre: 'Tono 5' }, tono6: { nombre: 'Tono 6' } },
  },
  pelo: {
    texto: 'Pelo',
    opciones: {
      rapado: { nombre: 'Rapado', alAzar: { m: 1, f: 0 } },
      rulosDegrade: { nombre: 'Rulos con degradé', alAzar: { m: 1, f: 0 } },
      corto: { nombre: 'Corto', alAzar: { m: 1, f: 0 } },
      costado: { nombre: 'Al costado', alAzar: { m: 1, f: 0 } },
      copete: { nombre: 'Copete', alAzar: { m: 1, f: 0 } },
      puntas: { nombre: 'En puntas', alAzar: { m: 1, f: 0 } },
      flequillo: { nombre: 'Flequillo', alAzar: { m: 1, f: 0 } },
      rulos: { nombre: 'Rulos', alAzar: { m: 1, f: 0 } },
      rodete: { nombre: 'Rodete', alAzar: { m: 0, f: 1 } },
      colaDeCaballo: { nombre: 'Cola de caballo', alAzar: { m: 0, f: 1 } },
      melena: { nombre: 'Melena', alAzar: { m: 0, f: 1 } },
      largo: { nombre: 'Largo', alAzar: { m: 0, f: 1 } },
      trenzas: { nombre: 'Trenzas', alAzar: { m: 0, f: 1 } },
      rulosLargos: { nombre: 'Rulos largos', alAzar: { m: 0, f: 1 } },
    },
  },
  colorDePelo: {
    texto: 'Color de pelo',
    opciones: {
      negro: { nombre: 'Negro', alAzar: 3 }, castanio: { nombre: 'Castaño', alAzar: 4 }, claro: { nombre: 'Castaño claro', alAzar: 2 }, rubio: { nombre: 'Rubio', alAzar: 1 },
      pelirrojo: { nombre: 'Pelirrojo', alAzar: 0.4 }, canas: { nombre: 'Canas', alAzar: 0 },
    },
  },
};

/** Los anteojos van aparte: sí o no. `alAzar`, la chance de que le toquen. */
export const ANTEOJOS = { texto: 'Anteojos', si: 'Con anteojos', no: 'Sin anteojos', alAzar: 0.2 };

/** La barba también va aparte: el usuario la cambia durante la vida, no al crearla, y empieza con `alEmpezar`. `alAzar` es el peso con que le toca a un profe. */
export const BARBA = {
  texto: 'Barba', sexo: 'm', desdeEdad: 18, alEmpezar: 'ninguna',
  opciones: { ninguna: { nombre: 'Sin barba', alAzar: 5 }, corta: { nombre: 'De pocos días', alAzar: 2 }, completa: { nombre: 'Completa', alAzar: 1.4 }, candado: { nombre: 'Candado', alAzar: 1 }, bigote: { nombre: 'Bigote', alAzar: 0.6 } },
};

/** La pareja tiene su edad, hasta estos años más o menos, y nunca menos que la mínima. */
export const PAREJA_VISTA = { diferenciaDeEdad: 4, edadMinima: 18 };

/** Lo que el heredero saca del que se retiró si no se elige otra cosa (las canas no se heredan). */
export const SE_HEREDA = ['piel', 'colorDePelo'];
