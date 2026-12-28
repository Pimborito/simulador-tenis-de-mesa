// Los casos para probar el celular. `archivo` es una carrera ya jugada, de la prueba del álbum o de `comun/prueba/`; sin él, es una carrera nueva.

const DEL_ALBUM = '../../album-01/prueba/partidas/'; const LAS_DE_TODOS = '../../comun/prueba/partidas/';

/** Un contrato como los que arma el motor al aceptar una oferta. */
const contrato = (id, marca, escalon, pagoSemanal, publicaciones, semanasRestantes, hechas, semanaDelCiclo) => ({ id, marca, escalon, pagoSemanal, publicaciones, semanas: 104, fama: 30, semanasRestantes, desde: { anio: 2029, semana: 4 }, hechas, semanaDelCiclo, faltas: 0, cobradoReal: 0 });
/** Los seguidores de las últimas 70 semanas, subiendo a los saltos. */
const subiendo = ({ mundo, usuario }) => Array.from({ length: 70 }, (_, i) => { const s = mundo.anio * 52 + mundo.semana - 70 + i; return { anio: Math.floor((s - 1) / 52), semana: ((s - 1) % 52) + 1, seguidores: Math.round(usuario.seguidores * (0.24 + 0.76 * (i / 69) ** 1.6 + 0.02 * Math.sin(i))) }; });
function conMarcas({ mundo, usuario, redes }) {
  redes.historialDeSeguidores = subiendo({ mundo, usuario });
  redes.contratos = [contrato('c1', 'Vórtice Performance', 'marcaGlobal', 390000, 3, 57, 1, 3), contrato('c2', 'Quebracho Tenis de Mesa', 'marcaNacional', 160000, 2, 31, 1, 1), contrato('c3', 'Casa de Deportes Ríos', 'comercio', 50000, 1, 6, 1, 2)];
  redes.firmados = 4; redes.communityManager = { desde: { anio: 2029, semana: 10 } };
}
/** Las mismas marcas sin nadie que publique: a la primera le falta y ya le falló una vez. */
function conApuro(partida) { conMarcas(partida); partida.redes.communityManager = null; partida.redes.contratos[0].faltas = 1; }
/** Con los tres contratos ocupados y sin una marca global, lo busca una: entraría en lugar de la que menos paga. */
function conUnaGlobal(partida) {
  conMarcas(partida); const { redes } = partida; Object.assign(redes.contratos[0], { marca: 'Tablero Norte', escalon: 'marcaNacional', pagoSemanal: 180000 });
  redes.ofertas = [{ id: 'o1', marca: 'Vórtice Performance', escalon: 'marcaGlobal', pagoSemanal: 390000, publicaciones: 3, semanas: 104, fama: 30, esperaRestante: 3 }];
}
/** La semana en que se dicta un módulo del nivel 1, con uno ya hecho. */
function conCurso({ mundo, usuario }) { mundo.semana = 15; usuario.formacion.modulos = { ...usuario.formacion.modulos, 1: [1] }; }

export const CASOS = [
  { clave: 'fama', nombre: 'Una promesa conocida', texto: 'A los 17, con 143.000 seguidores, tres marcas y community manager.', archivo: `${DEL_ALBUM}cumple`, saldo: 900000, preparar: conMarcas },
  { clave: 'apuro', nombre: 'Una marca por fallar', texto: 'Última semana para cumplir, sin publicaciones planeadas y con una falta.', archivo: `${DEL_ALBUM}cumple`, saldo: 900000, preparar: conApuro },
  { clave: 'global', nombre: 'La busca una marca global', texto: 'Con los tres contratos ocupados: la oferta dice cuál dejaría.', archivo: `${DEL_ALBUM}cumple`, saldo: 900000, preparar: conUnaGlobal },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Recién empezás: sin seguidores ni marcas.' },
  { clave: 'chico', nombre: 'A los 10 años', texto: 'Todavía no puede tener redes.', preparar: ({ usuario }) => { usuario.edad = 10; } },
  { clave: 'comun', nombre: 'A los 21', texto: 'Seis años de carrera, 161 seguidores y ninguna marca.', archivo: `${LAS_DE_TODOS}adulto` },
  { clave: 'curso', nombre: 'Semana de curso', texto: 'Esta semana hay un módulo para anotarse.', archivo: `${LAS_DE_TODOS}adulto`, saldo: 900000, preparar: conCurso },
];
