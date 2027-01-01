// Su pareja y sus hijos (v0.177.0), de jugador y de entrenador: cómo está con cada uno, el embarazo y si les está haciendo lugar esta semana.

import { HOGAR } from '../../data/hogar.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { aspectoDeUnHijo, parejaVista } from '../../engine/carrera/aspecto.js';
import { edadDelHijo, estadoDeLaRelacion, licenciaDeLaJugadora, tieneFamilia } from '../../engine/carrera/hogar.js';

const vinculo = (relacion) => ({ relacion: Math.round(relacion), estado: estadoDeLaRelacion(relacion), enCrisis: relacion < HOGAR.crisisDesde });

export function vistaDelHogar(partida, decisiones = {}) {
  const { hogar, mundo, etapa, usuario, semilla } = partida;
  const { pareja, hijos, embarazo } = hogar;
  const hoy = mundo.anio * SEMANAS_POR_ANIO + mundo.semana;
  const licencia = licenciaDeLaJugadora(partida);
  return {
    hayFamilia: tieneFamilia(partida),
    pareja: pareja && { nombre: pareja.nombre, sexo: pareja.sexo, conviven: pareja.conviven, ...parejaVista(pareja, usuario, semilla), ...vinculo(pareja.relacion) },
    hijos: hijos.map((h) => {
      const edad = edadDelHijo(partida, h);
      return { nombre: h.nombre, sexo: h.sexo, edad, aspecto: aspectoDeUnHijo(h, edad, usuario, semilla), ...vinculo(h.relacion) };
    }),
    embarazo: embarazo && { faltanSemanas: Math.max(0, embarazo.llega - hoy) },
    licencia: licencia && { estado: licencia, texto: licencia === 'parada' ? HOGAR.textos.licencia : 'Vuelve de a poco: todavía no entrena fuerte' },
    // El jugador le hace lugar con la franja `familia` en su semana; el entrenador, con el mensaje `familia`.
    ...(etapa === 'entrenador' ? { estaSemana: Boolean(decisiones.familia) } : {}),
  };
}
