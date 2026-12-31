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

const enLista = new Intl.ListFormat('es-AR');

/** Lo que pide la federación para ofrecerle una categoría de la Selección y cómo está él hoy. */
function seleccionALaVista({ tiene, cargo, oferta, categorias }) {
  if (tiene) return { texto: `Hoy dirigís la Selección ${cargo.categoria}.`, requisitos: [], categorias: [] };
  const [juveniles, mayores] = ['sub11', 'mayores'].map((clave) => categorias.find((c) => c.clave === clave));
  const puede = categorias.filter((c) => c.puedeDirigirla).map((c) => c.nombre);
  const texto = oferta ? `La federación te ofrece la Selección ${oferta.categoria}.`
    : puede.length ? `Ya cumplís para ${enLista.format(puede)}. La oferta puede llegar cuando se abre el libro de pases, pero no es seguro.`
      : 'Todavía no te pueden llamar. Para eso hace falta:';
  const curso = ({ pide, cumple }) => (cumple.curso ? `Nivel ${pide.nivelDeCurso}: ya lo tenés` : `Te falta el nivel ${pide.nivelDeCurso}`);
  return {
    texto,
    requisitos: [['Ser principal', juveniles.cumple.rol ? 'Ya lo sos' : 'Todavía no'], ['Curso', curso(juveniles)], ['Curso para Mayores', curso(mayores)]],
    categorias: categorias.map((c) => [c.nombre, c.cumple.prestigio ? `${c.pide.prestigio}: ya llegás` : `${c.pide.prestigio}`]),
  };
}

/** Todo lo que se ve en el perfil del entrenador: él de cuerpo entero (`figura`) y lo de cada pestaña. */
export function perfilDeEntrenadorALaVista({ barbas = [], estado, inicio, atributos, cursos, economia, tecnico, vida, cara, entero }) {
  const { persona, fechaEscrita } = estado;
  const puesto = PUESTOS[persona.rol];
  return {
    fecha: mayuscula(fechaEscrita), saldo: economia.saldo, figura: { foto: entero, mano: persona.mano },
    quien: {
      quien: persona.sexo === 'f' ? 'entrenadora' : 'entrenador', nombre: persona.nombre, edad: persona.edad, puesto, nivel: atributos.nivel, retrato: cara, barbas,
      club: persona.club ?? 'Sin club', escudo: persona.clubId ? escudoDe(persona.clubId, persona.club, persona.identidadDelClub) : '',
      alumnos: inicio.alumnos.tiene, prestigio: inicio.prestigio, sueldo: inicio.sueldo, cursos: cursosALaVista(cursos), titulos: vida.titulos.map((t) => mayuscula(t.texto)), seleccion: seleccionALaVista(tecnico),
    },
    atributos: { nivel: atributos.nivel, grupos: atributos.grupos.map(grupoALaVista) },
    estudio: { ...vida, entrenador: true, escuela: null },
  };
}
