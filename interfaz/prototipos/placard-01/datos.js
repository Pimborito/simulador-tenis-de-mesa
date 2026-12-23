// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.


const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const SUBE = 0.005; // menos que esto en la semana no se marca

/** Cada estado con sus escalones, del mejor al peor: desde qué valor vale, qué se dice y de qué color. */
const ESTADOS = [
  { clave: 'energia', nombre: 'Energía', escalones: [[80, 'A tope', 'bien'], [55, 'Bien', 'bien'], [30, 'Justo', 'medio'], [0, 'Sin nafta', 'mal']] },
  { clave: 'animo', nombre: 'Ánimo', escalones: [[75, 'Con todo', 'bien'], [50, 'Bien', 'bien'], [25, 'Medio bajón', 'medio'], [0, 'Por el piso', 'mal']] },
  { clave: 'estres', nombre: 'Estrés', escalones: [[75, 'Al límite', 'mal'], [50, 'Mucha carga', 'medio'], [25, 'Normal', 'bien'], [0, 'Tranqui', 'bien']] },
  { clave: 'cansancio', nombre: 'Cansancio', escalones: [[75, 'Piernas de plomo', 'mal'], [50, 'Piernas pesadas', 'medio'], [25, 'Normal', 'bien'], [0, 'Piernas frescas', 'bien']] },
  { clave: 'ritmo', nombre: 'Ritmo', escalones: [[75, 'En ritmo', 'bien'], [40, 'Falta rodaje', 'medio'], [0, 'Falta competir', 'mal']] },
];
const RELACIONES = [[75, 'Confía mucho en vos'], [50, 'Se llevan bien'], [25, 'Se están conociendo'], [0, 'Están distantes']];
const escalon = (escalones, valor) => escalones.find(([desde]) => valor >= desde);

export const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const enPesos = (valor) => `$ ${Math.round(valor).toLocaleString('es-AR')}`;
const promedio = (lista) => Math.round(lista.reduce((suma, a) => suma + a.valor, 0) / lista.length);

/** Un grupo de atributos con lo que subió la última semana, su mejor atributo y el que más le falta. */
function grupoALaVista({ atributos }, ganancias) {
  const orden = [...atributos].sort((a, b) => b.valor - a.valor);
  return {
    promedio: promedio(atributos),
    atributos: atributos.map(({ clave, nombre, valor }) => ({ clave, nombre, valor, subio: (ganancias.get(clave) ?? 0) >= SUBE, mejor: clave === orden[0].clave, flojo: clave === orden.at(-1).clave })),
  };
}

/** La división en corto, para el renglón que ya dice "División", y completa. */
const divisionALaVista = ({ division, divisionTexto }) => (division === 'honor' ? { corta: 'Honor', completa: divisionTexto } : { corta: divisionTexto, completa: `${divisionTexto} división` });

function profeALaVista({ profe, consejos, sinProfe }) {
  if (!profe) return { sinProfe: sinProfe?.texto ?? 'Tu club no tiene un profe para vos.', consejo: null };
  return { nombre: profe.nombre, caracter: profe.caracter.nombre, especialidad: profe.especialidad.nombre, relacion: profe.relacion, relacionTexto: escalon(RELACIONES, profe.relacion)[1], consejo: consejos[0] ?? null };
}

/** Todo lo que se ve en el placard. */
export function placardALaVista({ ficha, inicio, ranking, consejos, entrenamiento, clubId, acciones }) {
  const [tecnica, fisico, mental] = ficha.grupos;
  const ganancias = new Map((entrenamiento?.acumulado?.ganancias ?? []).map((g) => [g.atributo, g.valor]));
  const { estado } = ficha;
  const accion = (id) => acciones.find((a) => a.id === id) ?? null;
  const club = { clubId, club: inicio.club };
  return {
    fecha: inicio.fecha, saldo: inicio.saldo,
    carnet: {
      nombre: inicio.persona.completo, edad: ficha.edad, ...club, nivel: ficha.nivel, estilo: ESTILOS[ficha.estilo] ?? ficha.estilo, mano: mayuscula(ficha.mano), ocupacion: inicio.ocupacion,
      division: ranking.federado ? divisionALaVista(ranking) : null, puntos: ranking.puntos, posicion: ranking.posicionEnLaDivision, deCuantos: ranking.deCuantos,
      nacional: ranking.nacional.filter((r) => r.puesto), tmt: ranking.tmt?.torneos ? ranking.tmt : null, federarse: accion('pasarAFetemba'),
      partidos: ficha.partidos, titulos: ficha.titulosNacionales,
    },
    paleta: { ...grupoALaVista(tecnica, ganancias), material: accion('material') },
    zapatillas: grupoALaVista(fisico, ganancias),
    vincha: grupoALaVista(mental, ganancias),
    reloj: {
      energia: estado.energia, avisos: inicio.avisos,
      estados: ESTADOS.map(({ clave, nombre, escalones }) => { const [, texto, tono] = escalon(escalones, estado[clave]); return { clave, nombre, valor: estado[clave], texto, tono }; }),
    },
    botiquin: { lesion: estado.lesion, volviendo: estado.volviendo, proteccion: estado.proteccion, lesiones: ficha.lesiones },
    camiseta: { ...club, profe: profeALaVista(consejos), pedirClases: accion('pedirClases'), dejarClases: accion('dejarClases'), pase: accion('pedirPase') },
  };
}
