// El plan del álbum: qué páginas tiene, en qué orden y qué figurita va en cada lugar. Los ids son los de las metas y los logros de la API.

/** `grilla`: cuántas figuritas entran por página (`seis`, `cuatro` más grandes, `cinco` con la última al doble de ancho, `siete` para los logros). */
export const PAGINAS = [
  { clave: 'portada', solapa: 'jugador', titulo: 'Mi álbum', color: '#7a1235' },
  { clave: 'pasos', solapa: 'jugador', titulo: 'Primeros pasos', color: '#14705f', grilla: 'seis', figuritas: { terceraDivision: 'Tercera', tituloDeSuperSerie: 'Súper Serie', interescuelas: 'Interescuelas', tituloTmt: 'Torneo TMT', ligaDeEquipos: 'Liga de Equipos', copaDeClubes: 'Copa de Clubes' } },
  { clave: 'mejores', solapa: 'jugador', titulo: 'Entre los mejores', color: '#b8590f', grilla: 'seis', figuritas: { primeraDivision: 'Primera', honor: 'División de Honor', topNacional: 'Top 10 nacional', numeroUno: 'Número uno', nivel80: 'Nivel 80', nivel90: 'Nivel 90' } },
  { clave: 'campeon', solapa: 'jugador', titulo: 'Campeón', color: '#8f1636', grilla: 'cuatro', figuritas: { llaveDeGrandSlam: 'Llave del Grand Slam', grandSlam: 'Grand Slam', tituloAbierto: 'Torneo abierto', campeonNacional: 'Campeón nacional' } },
  { clave: 'afuera', solapa: 'jugador', titulo: 'Por el mundo', color: '#1c5f8e', grilla: 'seis', figuritas: { probarSuerteAfuera: 'Prueba en el exterior', tituloEuropeo: 'Título en Europa', medallaInternacional: 'Medalla internacional', oroInternacional: 'Oro internacional', top100Mundial: 'Top 100 del mundo', top50Mundial: 'Top 50 del mundo' } },
  { clave: 'profe', solapa: 'profe', titulo: 'El profe', color: '#2c6b3c', grilla: 'seis', figuritas: { cursoNivel3: 'Curso nivel 3', prestigio50: 'Prestigio 50', prestigio90: 'Prestigio 90', cincoFormados: '5 alumnos formados', diezFormados: '10 alumnos formados', treintaFormados: '30 alumnos formados' } },
  { clave: 'alumnos', solapa: 'profe', titulo: 'Mis alumnos y mi club', color: '#a3421a', grilla: 'cuatro', figuritas: { alumnoCampeon: 'Alumno campeón', diezTitulosDeAlumnos: '10 títulos de alumnos', elTalentoBecado: 'El talento becado', clubPropio: 'Club propio' } },
  { clave: 'seleccion', solapa: 'profe', titulo: 'La Selección', color: '#2f7fb8', grilla: 'cinco', figuritas: { tecnicoDeSeleccion: 'Técnico de la Selección', tecnicoDeMayores: 'Selección Mayor', medallaConLaSeleccion: 'Medalla con la Selección', orosConLaSeleccion: 'Tres oros', medallaOlimpicaConLaSeleccion: 'Medalla olímpica' } },
  { clave: 'vida', solapa: 'vida', titulo: 'Toda la vida', color: '#9a3350', grilla: 'cuatro', figuritas: { unaVidaConHistorias: 'Diez historias', formarUnaFamilia: 'Una familia', retiroSinQuiebra: 'Cuentas claras', vidaDeLeyenda: 'Vida de leyenda' } },
  { clave: 'vidas', solapa: 'vida', titulo: 'Todas mis vidas', color: '#4a3a7c', grilla: 'siete', figuritas: { primeraVida: 'Una vida', tresVidas: 'Tres vidas', cincoVidas: 'Cinco vidas', legado500: '500 de legado', legado1000: '1000 de legado', dinastiaDeCampeones: 'Dinastía', escuelaDeCampeones: 'Escuela de campeones' } },
  { clave: 'titulos', solapa: 'titulos', titulo: 'Títulos y medallas', color: '#8a5a0c' },
  { clave: 'anios', solapa: 'titulos', titulo: 'Año por año', color: '#14615c' },
  { clave: 'clubes', solapa: 'clubes', titulo: 'Mis clubes', color: '#1d4f5e' },
  { clave: 'rivales', solapa: 'rivales', titulo: 'Mis rivales', color: '#a02318' },
];

export const SOLAPAS = [['jugador', 'Jugador'], ['profe', 'Profe'], ['vida', 'Vida'], ['titulos', 'Títulos'], ['clubes', 'Clubes'], ['rivales', 'Rivales']];
export const primeraPaginaDe = (solapa) => PAGINAS.findIndex((p) => p.solapa === solapa);

/** Cada figurita con su número, su nombre corto y la página donde se pega. */
export const FIGURITAS = new Map(PAGINAS.flatMap((p, pagina) => Object.entries(p.figuritas ?? {}).map(([id, nombre]) => ({ id, nombre, pagina }))).map((f, i) => [f.id, { ...f, numero: i + 1 }]));

/** El dibujo de cada título: el mismo de la meta que se cumple al ganarlo. Las demás llaves del Grand Slam usan el de la llave. */
const DIBUJO_DEL_TITULO = { superSeries: 'tituloDeSuperSerie', tmt: 'tituloTmt', interescuelas: 'interescuelas', ligaEquipos: 'ligaDeEquipos', copaClubes: 'copaDeClubes', nacionales: 'campeonNacional', abiertos: 'tituloAbierto', europa: 'tituloEuropeo', grandSlam: 'grandSlam' };
export const dibujoDelTitulo = (clave) => DIBUJO_DEL_TITULO[clave] ?? 'llaveDeGrandSlam';
