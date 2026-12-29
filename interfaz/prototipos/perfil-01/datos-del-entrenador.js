// De lo que contesta la API a lo que muestra el perfil del entrenador. Funciones puras: no tocan la pantalla.

import { escudoDe } from '../comun/escudo.js';
import { mayuscula, plural } from './datos.js';

const PUESTOS = { ayudante: 'Ayudante', principal: 'Principal' };
const promedio = (lista) => Math.round(lista.reduce((suma, a) => suma + a.valor, 0) / lista.length);

/** Un grupo de atributos como los muestran las barras: con lo que aprendió haciendo, el mejor y el que más le falta. */
function grupoALaVista({ clave, nombre, atributos }) {
  const orden = [...atributos].sort((a, b) => b.valor - a.valor);
  return { clave, nombre, promedio: promedio(atributos), atributos: atributos.map((a) => ({ ...a, cambio: a.aprendido, mejor: a.clave === orden[0].clave, flojo: a.clave === orden.at(-1).clave })) };
}

/** Los cursos terminados y por dónde va en el que sigue. */
function cursosALaVista({ nivel, cursando, niveles }) {
  const sigue = niveles.find((n) => n.nivel === cursando);
  return { terminado: nivel ? `Nivel ${nivel}` : 'Todavía ninguno', enCurso: sigue?.modulosHechos ? `Nivel ${sigue.nivel}: ${sigue.modulosHechos} de ${plural(sigue.modulosTotales, 'módulo', 'módulos')}` : '' };
}

/** Todo lo que se ve en el perfil del entrenador: él de cuerpo entero (`figura`) y lo de cada pestaña. */
export function perfilDeEntrenadorALaVista({ barbas = [], estado, inicio, atributos, cursos, economia, vida, cara, entero }) {
  const { persona, fechaEscrita } = estado;
  const puesto = PUESTOS[persona.rol];
  return {
    fecha: mayuscula(fechaEscrita), saldo: economia.saldo, figura: { foto: entero, mano: persona.mano },
    quien: {
      quien: persona.sexo === 'f' ? 'entrenadora' : 'entrenador', nombre: persona.nombre, edad: persona.edad, puesto, nivel: atributos.nivel, retrato: cara, barbas,
      club: persona.club ?? 'Sin club', escudo: persona.clubId ? escudoDe(persona.clubId, persona.club, persona.identidadDelClub) : '',
      alumnos: inicio.alumnos.tiene, prestigio: inicio.prestigio, sueldo: inicio.sueldo, cursos: cursosALaVista(cursos), titulos: vida.titulos.map((t) => mayuscula(t.texto)),
    },
    atributos: { nivel: atributos.nivel, grupos: atributos.grupos.map(grupoALaVista) },
    pasantia: { ...atributos.pasantia, atributos: atributos.grupos.flatMap((g) => g.atributos.map(({ clave, nombre, valor }) => ({ clave, nombre, valor }))) },
    estudio: { ...vida, entrenador: true, escuela: null },
  };
}
