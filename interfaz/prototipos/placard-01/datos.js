// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

import { escudoDe } from '../comun/escudo.js';
import { ESTADOS, escalon } from '../comun/estados.js';

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const SUBE = 0.005; // menos que esto en la semana no se marca

const RELACIONES = [[75, 'Confía mucho en vos'], [50, 'Se llevan bien'], [25, 'Se están conociendo'], [0, 'Están distantes']];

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

const EDAD_DEL_RETIRO = 18; // la eligió Román (25/12/2026); el motor todavía deja retirarse a cualquier edad
/** Su carrera en pocos renglones, para despedirse. */
function retiroALaVista({ edad, debe, titulos }, { aniosDeCarrera, mejores, partidos, puntaje }) {
  if (edad < EDAD_DEL_RETIRO) return { desde: EDAD_DEL_RETIRO };
  return { debe, resumen: [['Años de carrera', aniosDeCarrera], ['Partidos ganados', `${partidos.ganados} de ${partidos.jugados}`], ['Títulos nacionales', titulos], mejores.nombreDeLaDivision && ['Lo más alto', divisionALaVista({ division: mejores.division, divisionTexto: mejores.nombreDeLaDivision }).completa], mejores.puestoNacional && ['Mejor puesto nacional', `${mejores.puestoNacional}°`], ['Puntaje de tu historia', Math.round(puntaje)]].filter(Boolean) };
}

/** Todo lo que se ve en el placard. */
export function placardALaVista({ ficha, inicio, ranking, consejos, entrenamiento, vida, legado, retrato, acciones }) {
  const [tecnica, fisico, mental] = ficha.grupos;
  const ganancias = new Map((entrenamiento?.acumulado?.ganancias ?? []).map((g) => [g.atributo, g.valor]));
  const { estado } = ficha;
  const accion = (id) => acciones.find((a) => a.id === id) ?? null;
  const { clubId, identidadDelClub } = inicio; const club = { clubId, club: inicio.club ?? 'Sin club', escudo: clubId ? escudoDe(clubId, inicio.club, identidadDelClub) : '' };
  return {
    fecha: inicio.fecha, saldo: inicio.saldo,
    carnet: {
      nombre: inicio.persona.completo, retrato, quien: inicio.persona.sexo === 'f' ? 'jugadora' : 'jugador', edad: ficha.edad, ...club, nivel: ficha.nivel, estilo: ESTILOS[ficha.estilo] ?? ficha.estilo, mano: mayuscula(ficha.mano), vida: { ...vida, escuela: accion('estudiarYTrabajar')?.disponible ? null : accion('estudiarYTrabajar')?.motivo ?? 'Hoy no se puede cambiar' },
      division: ranking.federado ? divisionALaVista(ranking) : null, puntos: ranking.puntos, posicion: ranking.posicionEnLaDivision, deCuantos: ranking.deCuantos,
      nacional: ranking.nacional.filter((r) => r.puesto), tmt: ranking.tmt?.torneos ? ranking.tmt : null, federarse: accion('pasarAFetemba'),
      partidos: ficha.partidos, titulos: ficha.titulosNacionales, recategorizacion: accion('pedirRecategorizacion'), retiro: retiroALaVista({ edad: ficha.edad, debe: inicio.saldo.startsWith('-'), titulos: ficha.titulosNacionales }, legado.vidaActual),
    },
    paleta: { ...grupoALaVista(tecnica, ganancias), material: accion('material') },
    zapatillas: grupoALaVista(fisico, ganancias),
    vincha: grupoALaVista(mental, ganancias),
    reloj: {
      energia: estado.energia, avisos: inicio.avisos,
      estados: ESTADOS.map(({ clave, nombre, escalones }) => { const [, , tono] = escalon(escalones, estado[clave]); return { clave, nombre, valor: estado[clave], tono }; }),
    },
    botiquin: { lesion: estado.lesion, volviendo: estado.volviendo, proteccion: estado.proteccion, lesiones: ficha.lesiones },
    camiseta: { ...club, profe: profeALaVista(consejos), pedirClases: accion('pedirClases'), dejarClases: accion('dejarClases'), pase: accion('pedirPase') },
  };
}
