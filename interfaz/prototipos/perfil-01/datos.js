// De lo que contesta la API a lo que muestra el perfil. Funciones puras: no tocan la pantalla.

import { escudoDe } from '../comun/escudo.js';
import { ESTADOS, escalon } from '../comun/estados.js';

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const MANOS = { m: { diestra: 'Diestro', zurda: 'Zurdo' }, f: { diestra: 'Diestra', zurda: 'Zurda' } };
const SUBE = 0.005; // menos que esto en la semana no se marca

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

/** Su carrera en pocos renglones, para despedirse. */
function retiroALaVista({ disponible, desdeEdad }, { debe, titulos }, { aniosDeCarrera, mejores, partidos, puntaje }) {
  if (!disponible) return { desde: desdeEdad };
  return { debe, resumen: [['Años de carrera', aniosDeCarrera], ['Partidos ganados', `${partidos.ganados} de ${partidos.jugados}`], ['Títulos nacionales', titulos], mejores.nombreDeLaDivision && ['Lo más alto', divisionALaVista({ division: mejores.division, divisionTexto: mejores.nombreDeLaDivision }).completa], mejores.puestoNacional && ['Mejor puesto nacional', `${mejores.puestoNacional}°`], ['Puntaje de tu historia', Math.round(puntaje)]].filter(Boolean) };
}

/** Todo lo que se ve en el perfil: el jugador de cuerpo entero y con qué mano juega (`figura`) y lo de cada pestaña. */
export function perfilALaVista({ barbas = [], ficha, inicio, ranking, entrenamiento, vida, legado, cara, entero, acciones }) {
  const ganancias = new Map((entrenamiento?.acumulado?.ganancias ?? []).map((g) => [g.atributo, g.valor]));
  const [tecnica, fisico, mental] = ficha.grupos.map((g) => grupoALaVista(g, ganancias));
  const accion = (id) => acciones.find((a) => a.id === id) ?? null;
  const { estado } = ficha; const { clubId, persona } = inicio; const estudiar = accion('estudiarYTrabajar');
  const estudio = { ...vida, escuela: estudiar?.disponible ? null : estudiar?.motivo ?? 'Hoy no se puede cambiar' };
  return {
    fecha: inicio.fecha, saldo: inicio.saldo, figura: { foto: entero, mano: inicio.persona.mano },
    quien: {
      nombre: persona.completo, retrato: cara, barbas, quien: persona.sexo === 'f' ? 'jugadora' : 'jugador', edad: ficha.edad, club: inicio.club ?? 'Sin club', escudo: clubId ? escudoDe(clubId, inicio.club, inicio.identidadDelClub) : '', nivel: ficha.nivel, estilo: ESTILOS[ficha.estilo] ?? ficha.estilo, mano: MANOS[persona.sexo][persona.mano], vida: estudio,
      division: ranking.federado ? divisionALaVista(ranking) : null, puntos: ranking.puntos, posicion: ranking.posicionEnLaDivision, deCuantos: ranking.deCuantos,
      nacional: ranking.nacional.filter((r) => r.puesto), tmt: ranking.tmt?.torneos ? ranking.tmt : null, federarse: accion('pasarAFetemba'),
      partidos: ficha.partidos, titulos: ficha.titulosNacionales, recategorizacion: accion('pedirRecategorizacion'), retiro: retiroALaVista(accion('retirarse'), { debe: inicio.saldo.startsWith('-'), titulos: ficha.titulosNacionales }, legado.vidaActual),
    },
    juego: { nivel: ficha.nivel, tecnica, fisico, mental, material: accion('material') },
    estoy: {
      edad: ficha.edad, energia: estado.energia, avisos: inicio.avisos, lesion: estado.lesion, volviendo: estado.volviendo, proteccion: estado.proteccion, lesiones: ficha.lesiones,
      estados: ESTADOS.map(({ clave, nombre, escalones }) => { const [, , tono] = escalon(escalones, estado[clave]); return { clave, nombre, valor: estado[clave], tono }; }),
    },
    estudio,
  };
}
