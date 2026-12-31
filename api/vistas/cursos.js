// La vista de los cursos de entrenador y las capacitaciones (v0.50.4), del jugador y del entrenador: en qué nivel está, qué módulos hizo, qué pide cada
// nivel (edad y práctica) y cuánto le falta, qué habilita, cuánto cuesta cada módulo y los próximos fines de semana con curso o capacitación del
// calendario, con si puede anotarse. Solo lee. El módulo de esta semana se pide con `decidir` (`curso: true`); la capacitación solo en la etapa
// entrenador (`capacitacion: true`). El motor también ofrece el módulo con el freno `cursoDisponible` cuando puede hacerlo.

import { ATRIBUTOS_DE_ENTRENADOR, CAPACITACION_CON_TEMA } from '../../data/atributosDeEntrenador.js';
import { CURSOS } from '../../data/entrenador.js';
import { PRECIOS } from '../../data/economia.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { ESCALERA } from '../../data/entrenador.js';
import { precio } from '../../engine/economia/cuenta.js';
import { costoDelModulo } from '../../engine/economia/costos.js';
import { nivelQueCursa, moduloDelEvento, puedeAnotarseAlModulo, aporteDeLaFormacion } from '../../engine/entrenador/cursos.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });
const ALCANCES = { seleccionJuvenil: 'Dirigir una categoría juvenil de la Selección', seleccionMayor: 'Dirigir la Selección Mayor', torneosInternacionales: 'Acompañar a tus alumnos a torneos internacionales' };

/** El tema de la capacitación anotada esta semana (`true` va al tema por defecto), o null. */
const temaElegido = ({ capacitacion }) => (!capacitacion ? null : ATRIBUTOS_DE_ENTRENADOR[capacitacion] ? capacitacion : CAPACITACION_CON_TEMA.temaPorDefecto);

export function vistaDeCursos(partida, decisiones = {}) {
  const { usuario, entrenador, economia, mundo } = partida;
  const esEntrenador = partida.etapa === 'entrenador';
  const formacion = esEntrenador ? entrenador.formacion : usuario.formacion;
  const practica = esEntrenador ? entrenador.practica : (usuario.experienciaEntrenador ?? 0);
  const cursa = nivelQueCursa(formacion);
  const quien = { edad: usuario.edad, practica };

  const niveles = Object.entries(CURSOS.niveles).map(([n, datos]) => {
    const nivel = Number(n);
    const hecho = formacion.nivel >= nivel;
    const modulos = hecho ? CURSOS.modulosPorNivel : (nivel === cursa ? (formacion.modulos[nivel] ?? []).length : 0);
    return {
      nivel, nombre: datos.nombre, alcance: datos.alcance, completo: hecho, enCurso: nivel === cursa, modulosHechos: modulos, modulosTotales: CURSOS.modulosPorNivel,
      modulosDelNivelQueHizo: nivel === cursa ? [...(formacion.modulos[nivel] ?? [])] : [],
      pide: { edad: datos.edadMinima, practica: datos.practicaMinima, nivelAnterior: datos.requiere },
      cumple: { edad: usuario.edad >= datos.edadMinima, practica: practica >= datos.practicaMinima, nivelAnterior: datos.requiere == null || formacion.nivel >= datos.requiere },
      costoPorModulo: dinero(costoDelModulo(economia, nivel, formacion)),
      habilita: (CURSOS.alcances[nivel] ?? []).map((a) => ({ clave: a, texto: ALCANCES[a] ?? a })),
      aporta: CURSOS.porNivel[nivel],
    };
  });

  const eventos = EVENTOS_CALENDARIO.filter((e) => e.tipo === 'cursoEntrenadores' || e.tipo === 'capacitacion')
    .map((e) => {
      const distancia = (e.semana - mundo.semana + SEMANAS_POR_ANIO) % SEMANAS_POR_ANIO;
      const esModulo = e.tipo === 'cursoEntrenadores';
      const puede = esModulo ? puedeAnotarseAlModulo(formacion, e, quien) : { ok: esEntrenador, motivo: esEntrenador ? undefined : 'Las capacitaciones son para quien ya es entrenador' };
      const modulo = esModulo ? moduloDelEvento(e) : null;
      return {
        tipo: e.tipo, texto: e.detalle, semana: e.semana, fecha: e.fecha ?? null, enSemanas: distancia, esEstaSemana: distancia === 0, nivel: modulo?.nivel ?? null, modulo: modulo?.modulo ?? null,
        costo: dinero(esModulo ? costoDelModulo(economia, modulo.nivel, formacion) : precio(economia, PRECIOS.capacitacion)),
        puedeAnotarse: puede.ok, motivoDeNo: puede.ok ? null : puede.motivo,
        anotadoEstaSemana: distancia === 0 && (esModulo ? Boolean(decisiones.curso) : Boolean(decisiones.capacitacion)),
        temas: esModulo ? null : Object.entries(ATRIBUTOS_DE_ENTRENADOR).map(([clave, a]) => ({ clave, nombre: a.nombre })),
      };
    })
    .sort((a, b) => a.enSemanas - b.enSemanas);

  const aporte = aporteDeLaFormacion(formacion);
  return {
    etapa: partida.etapa, nivel: formacion.nivel, cursando: cursa, capacitaciones: formacion.capacitaciones, practica,
    aporte: { lecturaTactica: Math.round(aporte.lecturaTactica * 10) / 10, nivelDeProfe: aporte.nivelDeProfe, cumplePlan: aporte.cumplePlan },
    escalera: esEntrenador && entrenador.rol === 'ayudante' ? { reducePorNivelSemanas: ESCALERA.reduccionPorNivel } : null,
    niveles, proximos: eventos, delaSemana: eventos.find((e) => e.esEstaSemana) ?? null,
    decisionesPuestas: { curso: Boolean(decisiones.curso), capacitacion: Boolean(decisiones.capacitacion), temaDeLaCapacitacion: temaElegido(decisiones) },
    decisiones: [
      { clave: 'curso', texto: 'Hacer el módulo del curso de esta semana', via: 'decidir', pide: 'true', restricciones: 'Solo si hay un módulo esta semana del nivel que cursás, con la edad y la práctica que pide; ocupa el fin de semana (sábado y domingo a la mañana: no entrenás ni jugás); se paga de la plata propia, y sin plata el motor lo saltea' },
      ...(esEntrenador ? [{ clave: 'capacitacion', texto: 'Ir a la capacitación de esta semana', via: 'decidir', pide: 'el tema (clave de un atributo) o `true`', restricciones: 'Solo si hay una capacitación esta semana; no pide nivel; sube el atributo elegido (con `true`, lectura táctica) y, la primera del año, suma lectura y contactos; se paga de la plata propia' }] : []),
      { clave: 'cursoDisponible', texto: 'Anotarme cuando el motor lo ofrece', via: 'freno', pide: 'freno `cursoDisponible` (`anotarme` o `ahora no`)', restricciones: 'Aparece solo cuando hay un módulo o una capacitación que se puede hacer; anotarme equivale a mandar `curso` o `capacitacion`' },
    ],
  };
}
