// Los casos para probar el celular. `archivo` es una carrera ya jugada, de la prueba del álbum o del placard; sin él, es una carrera nueva.

const DEL_ALBUM = '../../album-01/prueba/partidas/'; const DEL_PLACARD = '../../placard-01/prueba/partidas/';

/** Un contrato como los que arma el motor al aceptar una oferta. */
const contrato = (id, marca, escalon, pagoSemanal, publicaciones, semanasRestantes) => ({ id, marca, escalon, pagoSemanal, publicaciones, semanas: 104, fama: 30, semanasRestantes, desde: { anio: 2029, semana: 4 }, hechas: 0, semanaDelCiclo: 0, faltas: 0, cobradoReal: 0 });
function conMarcas({ redes }) {
  redes.contratos = [contrato('c1', 'Vórtice Performance', 'marcaGlobal', 390000, 3, 57), contrato('c2', 'Quebracho Tenis de Mesa', 'marcaNacional', 160000, 2, 31), contrato('c3', 'Casa de Deportes Ríos', 'comercio', 50000, 1, 6)];
  redes.firmados = 4; redes.communityManager = { desde: { anio: 2029, semana: 10 } };
}
/** La semana en que se dicta un módulo del nivel 1, con uno ya hecho. */
function conCurso({ mundo, usuario }) { mundo.semana = 15; usuario.formacion.modulos = { ...usuario.formacion.modulos, 1: [1] }; }

export const CASOS = [
  { clave: 'fama', nombre: 'Una promesa conocida', texto: 'A los 17, con 143.000 seguidores, tres marcas y community manager.', archivo: `${DEL_ALBUM}cumple`, saldo: 900000, preparar: conMarcas },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Recién empezás: sin seguidores ni marcas.' },
  { clave: 'chico', nombre: 'A los 10 años', texto: 'Todavía no puede tener redes.', preparar: ({ usuario }) => { usuario.edad = 10; } },
  { clave: 'comun', nombre: 'A los 21', texto: 'Seis años de carrera, 161 seguidores y ninguna marca.', archivo: `${DEL_PLACARD}adulto` },
  { clave: 'curso', nombre: 'Semana de curso', texto: 'Esta semana hay un módulo para anotarse.', archivo: `${DEL_PLACARD}adulto`, saldo: 900000, preparar: conCurso },
];
