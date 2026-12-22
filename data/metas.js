// Metas y logros (v0.32). Todo se edita acá sin tocar la lógica (engine/metas.js).
//
// Meta: un objetivo de cada vida; se revisa al cerrar cada año y al retirarse, y las cumplidas suman al puntaje del legado.
// Logro: un hito permanente que se junta entre vidas; se revisa al retirarse (con todas las vidas terminadas) y no suma puntos.
// Condición: una lista de cláusulas { campo, min?, max? } que se cumplen todas; el campo es un camino dentro de la foto de la
// vida (ver fotoDeLaVida en engine/metas.js) o, en los logros, de lo acumulado de todas las vidas (ver fotoDeLasVidas).
// Un campo vacío (por ejemplo, un ranking que nunca tuvo) no cumple.
//
// Campos de la foto de una vida: titulos.{superSeries, grandSlam (la Elite A), cualquierGrandSlam (sus seis llaves juntas), tmt, interescuelas, ligaEquipos, copaClubes, nacionales,
//   abiertos, europa}, medallas.{oro, plata, bronce, total}, mejores.{divisionNro (0 es Honor, 8 es 8va), puestoFetemba,
//   puestoNacional, puestoMundial, nivel}, entrenador.{alumnosFormados, titulosDeAlumnos, prestigio, nivelDeCurso, clubPropio
//   (1 si tuvo), }, eventos, marcas.{hijo, becadoTriunfo, pruebaEnElExterior} (1 si la vida tiene esa marca de un evento), edad, retiro.{edad, quiebra (1 si terminó por quiebra)}, puntaje (el del legado sin las metas)
// Campos de lo acumulado: vidas, mejorPuntaje, titulos.* (suma de todas las vidas), alumnosFormados, titulosDeAlumnos

export const DIFICULTAD = { bronce: 1, plata: 3, oro: 8 }; // puntos de legado de una meta según su dificultad

export const METAS = [
  // Como jugador
  { id: 'terceraDivision', titulo: 'Llegar a Tercera', dificultad: 'bronce', cuando: [{ campo: 'mejores.divisionNro', max: 3 }] },
  { id: 'primeraDivision', titulo: 'Llegar a Primera', dificultad: 'plata', cuando: [{ campo: 'mejores.divisionNro', max: 1 }] },
  { id: 'honor', titulo: 'Llegar a la división de Honor', dificultad: 'oro', cuando: [{ campo: 'mejores.divisionNro', max: 0 }] },
  { id: 'tituloDeSuperSerie', titulo: 'Ganar una Súper Serie', dificultad: 'bronce', cuando: [{ campo: 'titulos.superSeries', min: 1 }] },
  { id: 'interescuelas', titulo: 'Ganar el Interescuelas', dificultad: 'bronce', cuando: [{ campo: 'titulos.interescuelas', min: 1 }] },
  { id: 'ligaDeEquipos', titulo: 'Ganar la Liga de Equipos', dificultad: 'bronce', cuando: [{ campo: 'titulos.ligaEquipos', min: 1 }] },
  { id: 'copaDeClubes', titulo: 'Ganar la Copa de Clubes', dificultad: 'bronce', cuando: [{ campo: 'titulos.copaClubes', min: 1 }] },
  { id: 'tituloTmt', titulo: 'Ganar un torneo TMT', dificultad: 'bronce', cuando: [{ campo: 'titulos.tmt', min: 1 }] },
  { id: 'llaveDeGrandSlam', titulo: 'Ganar una llave del Grand Slam', dificultad: 'bronce', cuando: [{ campo: 'titulos.cualquierGrandSlam', min: 1 }] },
  { id: 'grandSlam', titulo: 'Ganar un Grand Slam', dificultad: 'plata', cuando: [{ campo: 'titulos.grandSlam', min: 1 }] },
  { id: 'campeonNacional', titulo: 'Ser campeón nacional', dificultad: 'plata', cuando: [{ campo: 'titulos.nacionales', min: 1 }] },
  { id: 'tituloAbierto', titulo: 'Ganar un torneo abierto', dificultad: 'plata', cuando: [{ campo: 'titulos.abiertos', min: 1 }] },
  { id: 'tituloEuropeo', titulo: 'Ganar un título en Europa', dificultad: 'plata', cuando: [{ campo: 'titulos.europa', min: 1 }] },
  { id: 'medallaInternacional', titulo: 'Ganar una medalla internacional', dificultad: 'plata', cuando: [{ campo: 'medallas.total', min: 1 }] },
  { id: 'oroInternacional', titulo: 'Ganar un oro internacional', dificultad: 'oro', cuando: [{ campo: 'medallas.oro', min: 1 }] },
  { id: 'topNacional', titulo: 'Entrar al top 10 nacional', dificultad: 'plata', cuando: [{ campo: 'mejores.puestoNacional', max: 10 }] },
  { id: 'numeroUno', titulo: 'Ser número uno del ranking nacional', dificultad: 'oro', cuando: [{ campo: 'mejores.puestoNacional', max: 1 }] },
  { id: 'top100Mundial', titulo: 'Entrar al top 100 del mundo', dificultad: 'plata', cuando: [{ campo: 'mejores.puestoMundial', max: 100 }] },
  { id: 'top50Mundial', titulo: 'Entrar al top 50 del mundo', dificultad: 'oro', cuando: [{ campo: 'mejores.puestoMundial', max: 50 }] },
  { id: 'nivel80', titulo: 'Llegar a nivel 80', dificultad: 'plata', cuando: [{ campo: 'mejores.nivel', min: 80 }] },
  { id: 'nivel90', titulo: 'Llegar a nivel 90', dificultad: 'oro', cuando: [{ campo: 'mejores.nivel', min: 90 }] },
  // Como entrenador
  { id: 'cincoFormados', titulo: 'Formar a 5 alumnos', dificultad: 'bronce', cuando: [{ campo: 'entrenador.alumnosFormados', min: 5 }] },
  { id: 'diezFormados', titulo: 'Formar a 10 alumnos', dificultad: 'plata', cuando: [{ campo: 'entrenador.alumnosFormados', min: 10 }] },
  { id: 'treintaFormados', titulo: 'Formar a 30 alumnos', dificultad: 'oro', cuando: [{ campo: 'entrenador.alumnosFormados', min: 30 }] },
  { id: 'alumnoCampeon', titulo: 'Que un alumno gane un título', dificultad: 'bronce', cuando: [{ campo: 'entrenador.titulosDeAlumnos', min: 1 }] },
  { id: 'diezTitulosDeAlumnos', titulo: 'Diez títulos de tus alumnos', dificultad: 'plata', cuando: [{ campo: 'entrenador.titulosDeAlumnos', min: 10 }] },
  { id: 'tecnicoDeSeleccion', titulo: 'Dirigir una categoría de la Selección', dificultad: 'bronce', cuando: [{ campo: 'entrenador.seleccion.cargos', min: 1 }] },
  { id: 'medallaConLaSeleccion', titulo: 'Ganar una medalla como técnico de la Selección', dificultad: 'plata', cuando: [{ campo: 'entrenador.seleccion.totalDeMedallas', min: 1 }] },
  { id: 'orosConLaSeleccion', titulo: 'Ganar 3 oros como técnico de la Selección', dificultad: 'oro', cuando: [{ campo: 'entrenador.seleccion.medallas.oro', min: 3 }] },
  { id: 'medallaOlimpicaConLaSeleccion', titulo: 'Ganar una medalla olímpica como técnico de la Selección', dificultad: 'oro', cuando: [{ campo: 'entrenador.seleccion.olimpicas', min: 1 }] },
  { id: 'tecnicoDeMayores', titulo: 'Dirigir a la Selección Mayor', dificultad: 'plata', cuando: [{ campo: 'entrenador.seleccion.mayores', min: 1 }] },
  { id: 'cursoNivel3', titulo: 'Completar el curso de entrenador nivel 3', dificultad: 'plata', cuando: [{ campo: 'entrenador.nivelDeCurso', min: 3 }] },
  { id: 'clubPropio', titulo: 'Tener un club propio', dificultad: 'plata', cuando: [{ campo: 'entrenador.clubPropio', min: 1 }] },
  { id: 'prestigio50', titulo: 'Llegar a prestigio 50', dificultad: 'plata', cuando: [{ campo: 'entrenador.prestigio', min: 50 }] },
  { id: 'prestigio90', titulo: 'Llegar a prestigio 90', dificultad: 'oro', cuando: [{ campo: 'entrenador.prestigio', min: 90 }] },
  // De toda la vida (se evalúan al retirarse algunas)
  { id: 'unaVidaConHistorias', titulo: 'Vivir diez eventos de vida', dificultad: 'bronce', cuando: [{ campo: 'eventos', min: 10 }] },
  { id: 'formarUnaFamilia', titulo: 'Formar una familia sin dejar el tenis de mesa', dificultad: 'bronce', cuando: [{ campo: 'marcas.hijo', min: 1 }] },
  { id: 'elTalentoBecado', titulo: 'Becar a un alumno y verlo triunfar', dificultad: 'bronce', cuando: [{ campo: 'marcas.becadoTriunfo', min: 1 }] },
  { id: 'probarSuerteAfuera', titulo: 'Probarte en un club del exterior', dificultad: 'bronce', cuando: [{ campo: 'marcas.pruebaEnElExterior', min: 1 }] },
  { id: 'retiroSinQuiebra', titulo: 'Llegar a los 65 sin quebrar', dificultad: 'plata', cuando: [{ campo: 'retiro.edad', min: 65 }, { campo: 'retiro.quiebra', max: 0 }] },
  { id: 'vidaDeLeyenda', titulo: 'Cerrar una vida con 500 puntos de legado', dificultad: 'oro', cuando: [{ campo: 'puntaje', min: 500 }] },
];

export const LOGROS = [
  { id: 'primeraVida', titulo: 'Una vida completa', dificultad: 'bronce', cuando: [{ campo: 'vidas', min: 1 }] },
  { id: 'tresVidas', titulo: 'Tres vidas completas', dificultad: 'plata', cuando: [{ campo: 'vidas', min: 3 }] },
  { id: 'cincoVidas', titulo: 'Cinco vidas completas', dificultad: 'oro', cuando: [{ campo: 'vidas', min: 5 }] },
  { id: 'legado500', titulo: 'Una vida de 500 puntos de legado', dificultad: 'plata', cuando: [{ campo: 'mejorPuntaje', min: 500 }] },
  { id: 'legado1000', titulo: 'Una vida de 1000 puntos de legado', dificultad: 'oro', cuando: [{ campo: 'mejorPuntaje', min: 1000 }] },
  { id: 'dinastiaDeCampeones', titulo: 'Tres títulos nacionales entre todas las vidas', dificultad: 'plata', cuando: [{ campo: 'titulos.nacionales', min: 3 }] },
  { id: 'escuelaDeCampeones', titulo: '100 alumnos formados entre todas las vidas', dificultad: 'oro', cuando: [{ campo: 'alumnosFormados', min: 100 }] },
];
