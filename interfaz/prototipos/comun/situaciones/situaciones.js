// Las situaciones listas para probar: partidas ya jugadas, las mismas de las pruebas de cada pantalla. Para sumar una: la partida en su carpeta y una fila acá.
const COMUN = '../prueba/partidas'; const LAPTOP = '../../torneos-01/prueba/partidas';

export const SITUACIONES = [
  { clave: 'temporada', carpeta: LAPTOP, nombre: 'Semana cargada de torneos', texto: '15 años. Súper Serie, Regional, dos TMT y la Liga con el equipo.' },
  { clave: 'dobles', carpeta: LAPTOP, nombre: 'Con pareja de dobles', texto: '15 años. Un Challenger para jugar también el dobles.' },
  { clave: 'afuera', carpeta: LAPTOP, nombre: 'Un WTT en Buenos Aires', texto: '15 años. Un torneo de afuera esta semana.' },
  { clave: 'equipo-sin-vos', carpeta: LAPTOP, nombre: 'Lesión y fecha del equipo', texto: '15 años. Juegan sin él, salvo que elija ir.' },
  { clave: 'equipos', carpeta: LAPTOP, nombre: 'La Liga y la Copa en juego', texto: '18 años. En semifinales de la Liga y con la edición anterior de las dos.' },
  { clave: 'semana-del-argentino', carpeta: LAPTOP, nombre: 'Semana del Campeonato Argentino', texto: '15 años. Al jugarla quedan las series de su equipo.' },
  { clave: 'lesionado', carpeta: COMUN, nombre: 'Con una lesión', texto: '18 años. Lesión leve en el codo, dos semanas.' },
  { clave: 'volviendo', carpeta: COMUN, nombre: 'Volviendo de una lesión', texto: '16 años. Ya se curó y vuelve de a poco.' },
  { clave: 'pases', carpeta: COMUN, nombre: 'Libro de pases abierto', texto: '16 años. Se puede pedir el pase a otro club.' },
  { clave: 'carrera', carpeta: COMUN, nombre: 'Dos años de carrera', texto: '17 años. Con torneos jugados, rivales y álbum.' },
  { clave: 'adulto', carpeta: COMUN, nombre: 'Adulto y debiendo plata', texto: '21 años. Empieza el año con la cuenta en rojo.' },
  { clave: 'europa', carpeta: COMUN, nombre: 'Viviendo en Europa', texto: '20 años. Juega en Portugal y la semana que viene tiene un selectivo.' },
].map(({ carpeta, ...s }) => ({ ...s, archivo: new URL(`${carpeta}/${s.clave}.gz`, import.meta.url) }));
